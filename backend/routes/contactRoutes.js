// import express from "express";
// import pool from "../db.js";
// import authMiddleware from "../middleware/authMiddleware.js";
// import upload from "../middleware/upload.js";
// import fetch from "node-fetch";

// const router = express.Router();

// router.post("/api/contact", async (req, res) => {
//   const { firstName, lastName, email, reason, message } = req.body;
//    const newUser = await pool.query(
//       "INSERT INTO users (name, surname, email, reason, message) VALUES ($1, $2, $3, $4) RETURNING id, name, email, postcode, role",
//       [name, email, hashedPassword, postcode]
//     );

//   console.log("Contact form:", { firstName, lastName, email, reason, message });
//   res.json({ message: "Received" });
// });

// export default router;