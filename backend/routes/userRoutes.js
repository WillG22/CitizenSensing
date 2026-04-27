import express from "express";
import pool from "../db.js";
import authMiddleware from "../middleware/authMiddleware.js";
import upload from "../middleware/upload.js";
import fetch from "node-fetch";



const router = express.Router();
router.get("/me", authMiddleware, async (req, res) => {

  try {
      const userId = req.user.id;
    const result = await pool.query(
      `SELECT id, name, email, role, status FROM users WHERE id = $1`,
      [userId]
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching current user" });
  }
});
// ── Get all users (admin only) ───────────────────────────────────────────────
router.get("/", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
SELECT 
  u.*,
  COUNT(r.id) AS report_count,
  COUNT(*) FILTER (WHERE r.rejections > r.confirms) AS rejected_reports_count
FROM users u
LEFT JOIN reports r ON r.user_id = u.id
GROUP BY u.id;
    `);
    res.json(result.rows);
  } catch (err) {
    console.error("Error fetching users:", err);
    res.status(500).json({ message: "Error fetching users", detail: err.message });
  }
});

// ── Get single user ──────────────────────────────────────────────────────────
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.*, COUNT(r.id)::int AS report_count
       FROM users u
       LEFT JOIN reports r ON r.user_id = u.id
       WHERE u.id = $1
       GROUP BY u.id`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: "User not found" });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching user" });
  }
});

// ── Update user (role, status, admin_note) ───────────────────────────────────
router.patch("/:id", authMiddleware, async (req, res) => {
  try {
    const { role, status, admin_note } = req.body;
    const result = await pool.query(
      `UPDATE users
       SET role = COALESCE($1, role),
           status = COALESCE($2, status),
           admin_note = COALESCE($3, admin_note)
       WHERE id = $4
       RETURNING id, name, email, role, status, admin_note, postcode, created_at`,
      [role, status, admin_note, req.params.id]
    );


    if (result.rows.length === 0) return res.status(404).json({ message: "User not found" });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error updating user" });
  }
});

// ── Delete user ──────────────────────────────────────────────────────────────
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    await pool.query("DELETE FROM users WHERE id = $1", [req.params.id]);
    res.json({ message: "User deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error deleting user" });
  }
});



export default router;