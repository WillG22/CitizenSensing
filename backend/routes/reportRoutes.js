import express from "express";
import pool from "../db.js";
import authMiddleware from "../middleware/authMiddleware.js";
import upload from "../middleware/upload.js";
import fetch from "node-fetch";



const getCoordsFromPostcode = async (postcode) => {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&q=${postcode}`
  );

  const data = await res.json();

  if (!data.length) return null;

  return {
    lat: parseFloat(data[0].lat),
    lng: parseFloat(data[0].lon),
  };
};

const router = express.Router();

// const updateUserModeration = async (userId) => {

//   // 1. count BAD reports (hidden = true)
//   const badRes = await pool.query(
//     `
//     SELECT COUNT(*)::int AS count
//     FROM reports
//     WHERE user_id = $1 AND hidden = true
//     `,
//     [userId]
//   );

//   // 2. count GOOD reports (hidden = false)
//   const goodRes = await pool.query(
//     `
//     SELECT COUNT(*)::int AS count
//     FROM reports
//     WHERE user_id = $1 AND hidden = false
//     `,
//     [userId]
//   );

//   const bad = badRes.rows[0].count;
//   const good = goodRes.rows[0].count;

//   let status = "active";

//   if (bad >= 6) {
//     status = "banned";
//   } else if (bad > good) {
//     status = "flagged";
//   }

//   await pool.query(
//     `UPDATE users SET status = $1 WHERE id = $2`,
//     [status, userId]
//   );
// };

// const updateReportModeration = async (reportId) => {

//   // 1. Update report status + hidden
//   await pool.query(
//     `
//     UPDATE reports
//     SET 
//       status = CASE
//         WHEN rejections > confirms THEN 'flagged'
//         ELSE 'pending'
//       END,
//       hidden = CASE
//         WHEN rejections >= 3 THEN TRUE
//         ELSE FALSE
//       END
//     WHERE id = $1
//     `,
//     [reportId]
//   );

//   // 2. Get report owner
//   const reportRes = await pool.query(
//     `SELECT user_id FROM reports WHERE id = $1`,
//     [reportId]
//   );

//   const userId = reportRes.rows[0].user_id;

//   // 3. Count BAD reports
//   const rejectedRes = await pool.query(
//     `
//     SELECT COUNT(*)::int AS count
//     FROM reports
//     WHERE user_id = $1
//     AND rejections > confirms
//     `,
//     [userId]
//   );

//   // 4. Count GOOD reports
//   const confirmedRes = await pool.query(
//     `
//     SELECT COUNT(*)::int AS count
//     FROM reports
//     WHERE user_id = $1
//     AND confirms >= rejections
//     `,
//     [userId]
//   );

//   const rejectedCount = rejectedRes.rows[0].count;
//   const confirmedCount = confirmedRes.rows[0].count;
//   const total = rejectedCount + confirmedCount;

//   console.log("USER STATS:", { userId, rejectedCount, confirmedCount });

//   // 5. Auto-flag (reversible)
//   if (total >= 3 && rejectedCount > confirmedCount) {
//     await pool.query(
//       `UPDATE users SET status = 'flagged' WHERE id = $1`,
//       [userId]
//     );
//   } else {
//     await pool.query(
//       `
//       UPDATE users 
//       SET status = 'active'
//       WHERE id = $1 AND status = 'flagged'
//       `,
//       [userId]
//     );
//   }
// };

//  Drop-in replacement for your moderation functions 
// Place these near the top of reportRoute.js, replacing your existing versions

const updateUserModeration = async (userId) => {
  // Count reports where rejections outnumber confirms (bad reports)
  const badRes = await pool.query(
    `SELECT COUNT(*)::int AS count
     FROM reports
     WHERE user_id = $1 AND rejections > confirms`,
    [userId]
  );

  // Count reports where confirms >= rejections (good/neutral reports)
  const goodRes = await pool.query(
    `SELECT COUNT(*)::int AS count
     FROM reports
     WHERE user_id = $1 AND confirms >= rejections`,
    [userId]
  );

  const bad  = badRes.rows[0].count;
  const good = goodRes.rows[0].count;

  let status = "active";

  if (bad >= 6) {
    // Auto-ban: 6 or more disputed reports
    status = "banned";
  } else if (bad > 0 && bad > good) {
    // Auto-flag: more bad than good reports
    status = "flagged";
  }

  await pool.query(
    `UPDATE users SET status = $1 WHERE id = $2`,
    [status, userId]
  );
};


//  Fixed confirm route ─
// Replace your existing router.post("/:id/confirm", ...) with this

router.post("/:id/confirm", authMiddleware, async (req, res) => {
  try {
    const reportId = parseInt(req.params.id);
    const userId   = req.user.id;

    // If already confirmed → undo
    const existingConfirm = await pool.query(
      "SELECT id FROM report_confirmations WHERE report_id = $1 AND user_id = $2",
      [reportId, userId]
    );

    if (existingConfirm.rows.length > 0) {
      await pool.query(
        "DELETE FROM report_confirmations WHERE report_id = $1 AND user_id = $2",
        [reportId, userId]
      );
      await pool.query(
        "UPDATE reports SET confirms = GREATEST(confirms - 1, 0) WHERE id = $1",
        [reportId]
      );

      // Re-run moderation for report owner after undo
      const reportRes = await pool.query("SELECT user_id FROM reports WHERE id = $1", [reportId]);
      await updateUserModeration(reportRes.rows[0].user_id);

      return res.json({ confirmed: false });
    }

    // Remove rejection if it exists (can't do both)
    const existingReject = await pool.query(
      "SELECT id FROM report_rejections WHERE report_id = $1 AND user_id = $2",
      [reportId, userId]
    );

    if (existingReject.rows.length > 0) {
      await pool.query(
        "DELETE FROM report_rejections WHERE report_id = $1 AND user_id = $2",
        [reportId, userId]
      );
      await pool.query(
        "UPDATE reports SET rejections = GREATEST(rejections - 1, 0) WHERE id = $1",
        [reportId]
      );
    }

    // Add confirmation
    await pool.query(
      "INSERT INTO report_confirmations (report_id, user_id) VALUES ($1, $2)",
      [reportId, userId]
    );
    await pool.query(
      "UPDATE reports SET confirms = confirms + 1 WHERE id = $1",
      [reportId]
    );

    // Update report status based on new counts
    await pool.query(
      `UPDATE reports
       SET status = CASE
         WHEN rejections > confirms THEN 'flagged'
         ELSE 'pending'
       END,
       hidden = CASE
         WHEN rejections >= 3 THEN TRUE
         ELSE FALSE
       END
       WHERE id = $1`,
      [reportId]
    );

    // Only update the REPORT OWNER's moderation, not the confirmer 
    const reportRes = await pool.query("SELECT user_id FROM reports WHERE id = $1", [reportId]);
    await updateUserModeration(reportRes.rows[0].user_id);

    res.json({ confirmed: true });

  } catch (err) {
    console.error("Confirm error:", err);
    res.status(500).json({ message: "Error confirming report" });
  }
});

router.post("/:id/reject", authMiddleware, async (req, res) => {
  try {
    const reportId = parseInt(req.params.id);
    const userId   = req.user.id;

    // If already rejected undo
    const existingReject = await pool.query(
      "SELECT id FROM report_rejections WHERE report_id = $1 AND user_id = $2",
      [reportId, userId]
    );

    if (existingReject.rows.length > 0) {
      await pool.query(
        "DELETE FROM report_rejections WHERE report_id = $1 AND user_id = $2",
        [reportId, userId]
      );
      await pool.query(
        "UPDATE reports SET rejections = GREATEST(rejections - 1, 0) WHERE id = $1",
        [reportId]
      );

      // Re-run moderation for report owner after undo
      const reportRes = await pool.query("SELECT user_id FROM reports WHERE id = $1", [reportId]);
      await updateUserModeration(reportRes.rows[0].user_id);

      return res.json({ rejected: false });
    }


    const existingConfirm = await pool.query(
      "SELECT id FROM report_confirmations WHERE report_id = $1 AND user_id = $2",
      [reportId, userId]
    );

    if (existingConfirm.rows.length > 0) {
      await pool.query(
        "DELETE FROM report_confirmations WHERE report_id = $1 AND user_id = $2",
        [reportId, userId]
      );
      await pool.query(
        "UPDATE reports SET confirms = GREATEST(confirms - 1, 0) WHERE id = $1",
        [reportId]
      );
    }

    // Add rejection
    await pool.query(
      "INSERT INTO report_rejections (report_id, user_id) VALUES ($1, $2)",
      [reportId, userId]
    );
    await pool.query(
      "UPDATE reports SET rejections = rejections + 1 WHERE id = $1",
      [reportId]
    );

    // Update report status based on new counts
    await pool.query(
      `UPDATE reports
       SET status = CASE
         WHEN rejections > confirms THEN 'flagged'
         ELSE 'pending'
       END,
       hidden = CASE
         WHEN rejections >= 3 THEN TRUE
         ELSE FALSE
       END
       WHERE id = $1`,
      [reportId]
    );

    // Only update the REPORT OWNER's moderation, not the rejecter 
    const reportRes = await pool.query("SELECT user_id FROM reports WHERE id = $1", [reportId]);
    const reportOwnerId = reportRes.rows[0].user_id;

    await updateUserModeration(reportOwnerId);

    // Check if user should now be banned and log it
    const userRes = await pool.query("SELECT status, name, email FROM users WHERE id = $1", [reportOwnerId]);
    console.log(`User ${userRes.rows[0].email} moderation status: ${userRes.rows[0].status}`);

    res.json({ rejected: true });

  } catch (err) {
    console.error("Reject error:", err);
    res.status(500).json({ message: "Error rejecting report" });
  }
});


// Create report
router.post("/", authMiddleware, upload.single("image"), async (req, res) => {
  try {
    const {
      title,
      category,
      subcategory,
      description,
      severity,
      date,
      time,
      latitude,
      longitude,
      address,
    } = req.body;

    const userId = req.user.id;
    const imagePath = req.file ? req.file.filename : null;

    // Use today's date as fallback if date is empty
    const safeDate = date && date.trim() !== "" ? date : new Date().toISOString().split("T")[0];
    const safeTime = time && time.trim() !== "" ? time : "00:00";


    const newReport = await pool.query(
      `INSERT INTO reports
        (user_id, title, category, subcategory, description, severity, date, time, latitude, longitude, address, image)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING *`,
      [
        userId,
        title,
        category,
        subcategory || null,
        description,
        severity || "Low",
        safeDate,
        safeTime,
        latitude,
        longitude,
        address,
        imagePath,
      ]
    );

    const userRes = await pool.query(
      "SELECT status FROM users WHERE id = $1",
      [userId]
    );

    const status = userRes.rows[0]?.status;

    if (status === "banned") {
      return res.status(403).json({
        message: "Your account is banned. You cannot submit reports.",
      });
    }

    if (status === "flagged") {
      return res.status(403).json({
        message: "Your account is under review. You cannot submit reports right now.",
      });
    }

    

    res.status(201).json(newReport.rows[0]);
  } catch (err) {
    console.error("Error creating report:", err);
    res.status(500).json({ message: "Error creating report", detail: err.message });
  }
});

// Get all reports
router.get("/", async (req, res) => {
  try {
    const reports = await pool.query(
      "SELECT * FROM reports WHERE hidden = FALSE ORDER BY created_at DESC"
    );
    res.json(reports.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching reports" });
  }
});



router.get("/nearby-postcode", async (req, res) => {
  try {
    const { postcode, radius = 1 } = req.query;

  

    const geoRes = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${postcode}`,
      {
        headers: { "User-Agent": "fyp-app" },
      }
    );

    const geoData = await geoRes.json();

    if (!geoData.length) {
      return res.status(404).json({ message: "Postcode not found" });
    }

    const lat = parseFloat(geoData[0].lat);
    const lng = parseFloat(geoData[0].lon);

    const radiusMeters = radius * 1609;

    const result = await pool.query(
      `
      SELECT *,
      (
        6371000 * acos(
          cos(radians($1)) *
          cos(radians(latitude)) *
          cos(radians(longitude) - radians($2)) +
          sin(radians($1)) *
          sin(radians(latitude))
        )
      ) AS distance
      FROM reports
      WHERE latitude IS NOT NULL 
        AND longitude IS NOT NULL
        AND (
          6371000 * acos(
            cos(radians($1)) *
            cos(radians(latitude)) *
            cos(radians(longitude) - radians($2)) +
            sin(radians($1)) *
            sin(radians(latitude))
          )
        ) < $3
      ORDER BY distance ASC
      `,
      [lat, lng, radiusMeters]
    );

    res.json(result.rows);

  } catch (err) {
    console.error("NEARBY ERROR:", err);
    res.status(500).json({ message: "Error fetching nearby reports" });
  }
});

router.get("/my", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const reports = await pool.query(
      "SELECT * FROM reports WHERE user_id = $1 ORDER BY id DESC",
      [userId]
    );

    res.json(reports.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch user reports" });
  }
});

router.get("/recent", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, email, created_at
      FROM users
      ORDER BY created_at DESC
      LIMIT 5
    `);

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching users" });
  }
});

router.put("/:id/status", authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const reportId = req.params.id;

    const updatedReport = await pool.query(
      `UPDATE reports
       SET status = $1
       WHERE id = $2
       RETURNING *`,
      [status, reportId]
    );
if (status === 'resolved') {
  await pool.query(
    'UPDATE reports SET status = $1, resolved_at = NOW() WHERE id = $2',
    [status, req.params.id]
  );
} else {
  await pool.query(
    'UPDATE reports SET status = $1 WHERE id = $2',
    [status, req.params.id]
  );
}
    res.json(updatedReport.rows[0]);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error updating status" });
  }
});



// router.post("/:id/confirm", authMiddleware, async (req, res) => {
//   try {
//     const reportId = parseInt(req.params.id);
//     const userId   = req.user.id;

//     // If already confirmed → undo
//     const existingConfirm = await pool.query(
//       "SELECT id FROM report_confirmations WHERE report_id = $1 AND user_id = $2",
//       [reportId, userId]
//     );

//     if (existingConfirm.rows.length > 0) {
//       await pool.query(
//         "DELETE FROM report_confirmations WHERE report_id = $1 AND user_id = $2",
//         [reportId, userId]
//       );

//       await pool.query(
//         "UPDATE reports SET confirms = GREATEST(confirms - 1, 0) WHERE id = $1",
//         [reportId]
//       );

//       return res.json({ confirmed: false });
//     }

//     // 🔥 REMOVE rejection if it exists
//     const existingReject = await pool.query(
//       "SELECT id FROM report_rejections WHERE report_id = $1 AND user_id = $2",
//       [reportId, userId]
//     );

//     if (existingReject.rows.length > 0) {
//       await pool.query(
//         "DELETE FROM report_rejections WHERE report_id = $1 AND user_id = $2",
//         [reportId, userId]
//       );

//       await pool.query(
//         "UPDATE reports SET rejections = GREATEST(rejections - 1, 0) WHERE id = $1",
//         [reportId]
//       );
//     }

//     // Add confirmation
//     await pool.query(
//       "INSERT INTO report_confirmations (report_id, user_id) VALUES ($1, $2)",
//       [reportId, userId]
//     );

//     await pool.query(
//       "UPDATE reports SET confirms = confirms + 1 WHERE id = $1",
//       [reportId]
//     );
//     await updateReportModeration(reportId);

// const reportRes = await pool.query(
//   "SELECT user_id FROM reports WHERE id = $1",
//   [reportId]
// );

// await updateUserModeration(reportRes.rows[0].user_id);
//     await pool.query(
//   `
//   UPDATE reports
//   SET status = CASE
//     WHEN rejections > confirms THEN 'flagged'
//     WHEN confirms >= rejections THEN 'pending'
//     ELSE status
//   END
//   WHERE id = $1
//   `,
//   [reportId]
// );

// await updateReportModeration(reportId);
// await updateUserModeration(userId);

//     res.json({ confirmed: true });

//   } catch (err) {
//     console.error("Confirm error:", err);
//     res.status(500).json({ message: "Error confirming report" });
//   }
// });
// router.post("/:id/upvote", authMiddleware, async (req, res) => {
//   try {
//     const reportId = parseInt(req.params.id);
//     const userId   = req.user.id;
 
//     const existing = await pool.query(
//       "SELECT id FROM report_upvotes WHERE report_id = $1 AND user_id = $2",
//       [reportId, userId]
//     );
 
//     if (existing.rows.length > 0) {
//       await pool.query(
//         "DELETE FROM report_upvotes WHERE report_id = $1 AND user_id = $2",
//         [reportId, userId]
//       );
//       await pool.query(
//         "UPDATE reports SET upvotes = GREATEST(upvotes - 1, 0) WHERE id = $1",
//         [reportId]
//       );
//       return res.json({ upvoted: false });
//     }
 
//     await pool.query(
//       "INSERT INTO report_upvotes (report_id, user_id) VALUES ($1, $2)",
//       [reportId, userId]
//     );
//     await pool.query(
//       "UPDATE reports SET upvotes = upvotes + 1 WHERE id = $1",
//       [reportId]
//     );
//     return res.json({ upvoted: true });
//   } catch (err) {
//     console.error("Upvote error:", err);
//     res.status(500).json({ message: "Error upvoting report" });
//   }
// });
 
// router.post("/:id/reject", authMiddleware, async (req, res) => {
//   try {
//     const reportId = parseInt(req.params.id);
//     const userId   = req.user.id;

//     // If already rejected → undo
//     const existingReject = await pool.query(
//       "SELECT id FROM report_rejections WHERE report_id = $1 AND user_id = $2",
//       [reportId, userId]
//     );

//     if (existingReject.rows.length > 0) {
//       await pool.query(
//         "DELETE FROM report_rejections WHERE report_id = $1 AND user_id = $2",
//         [reportId, userId]
//       );

//       await pool.query(
//         "UPDATE reports SET rejections = GREATEST(rejections - 1, 0) WHERE id = $1",
//         [reportId]
//       );

//       return res.json({ rejected: false });
//     }

//     // 🔥 REMOVE confirmation if it exists
//     const existingConfirm = await pool.query(
//       "SELECT id FROM report_confirmations WHERE report_id = $1 AND user_id = $2",
//       [reportId, userId]
//     );

//     if (existingConfirm.rows.length > 0) {
//       await pool.query(
//         "DELETE FROM report_confirmations WHERE report_id = $1 AND user_id = $2",
//         [reportId, userId]
//       );

//       await pool.query(
//         "UPDATE reports SET confirms = GREATEST(confirms - 1, 0) WHERE id = $1",
//         [reportId]
//       );
//     }

//     // Add rejection
//     await pool.query(
//       "INSERT INTO report_rejections (report_id, user_id) VALUES ($1, $2)",
//       [reportId, userId]
//     );

//     await pool.query(
//       "UPDATE reports SET rejections = rejections + 1 WHERE id = $1",
      
//       [reportId]
//     );
//     await updateReportModeration(reportId);

// const reportRes = await pool.query(
//   "SELECT user_id FROM reports WHERE id = $1",
//   [reportId]
// );

// await updateUserModeration(reportRes.rows[0].user_id);
// await pool.query(
//   `
//   UPDATE reports
//   SET status = CASE
//     WHEN rejections > confirms THEN 'flagged'
//     ELSE status
//   END
//   WHERE id = $1
//   `,
//   [reportId]
// );

// await updateReportModeration(reportId);
// await updateUserModeration(userId);

//     res.json({ rejected: true });

//   } catch (err) {
//     console.error("Reject error:", err);
//     res.status(500).json({ message: "Error rejecting report" });
//   }
// });

// Update report (status, admin_note)
router.patch("/:id", authMiddleware, async (req, res) => {
  const { status, admin_note } = req.body;
  const resolved_at = status === "resolved" ? new Date() : null;

  const result = await pool.query(
    `UPDATE reports
     SET status     = COALESCE($1::text, status),
         admin_note = COALESCE($2::text, admin_note),
         updated_at = NOW(),
         resolved_at = CASE WHEN $1 = 'resolved' THEN $3 ELSE resolved_at END
     WHERE id = $4
     RETURNING *`,
    [status || null, admin_note || null, resolved_at, req.params.id]
  );
  res.json(result.rows[0]);
});

// Delete report
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const reportId = req.params.id;
    const userId = req.user.id;

    const result = await pool.query(
      "SELECT user_id FROM reports WHERE id = $1",
      [reportId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Report not found" });
    }

    const report = result.rows[0];

    // allow owner OR admin
    if (report.user_id !== userId && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized" });
    }

    await pool.query("DELETE FROM reports WHERE id = $1", [reportId]);

    res.json({ message: "Deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error deleting report" });
  }
});

router.get("/user/:id", authMiddleware, async (req, res) => {
  const result = await pool.query(
    "SELECT * FROM reports WHERE user_id = $1 ORDER BY created_at DESC",
    [req.params.id]
  );
  res.json(result.rows);
});

// GET /api/reports/analytics/resolution-time
router.get('/analytics/resolution-time', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        category,
        ROUND(AVG(
          EXTRACT(EPOCH FROM (updated_at - created_at)) / 86400
        )::numeric, 1) AS avg_days
      FROM reports
      WHERE status = 'resolved'
        AND updated_at IS NOT NULL
      GROUP BY category
      ORDER BY avg_days DESC
    `);

    res.json(result.rows);
  } catch (err) {
    console.error('Resolution time error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;