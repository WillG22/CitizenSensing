import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../db.js";
import authMiddleware from "../middleware/authMiddleware.js";

import crypto from "crypto";
const router = express.Router();

// SIGNUP ROUTE
router.post("/signup", async (req, res) => {
  try {
    const { name, email, postcode, password } = req.body;

    // 1. Check if user already exists
    const existingUser = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ message: "User already exists" });
    }

    // 2. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 3. Insert user into database
    const newUser = await pool.query(
      "INSERT INTO users (name, email, password, postcode) VALUES ($1, $2, $3, $4) RETURNING id, name, email, postcode, role",
      [name, email, hashedPassword, postcode]
    );

    // 4. Generate JWT
    const token = jwt.sign(
      { id: newUser.rows[0].id, role: newUser.rows[0].role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.status(201).json({
      message: "User created successfully",
      token,
      user: newUser.rows[0],
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// LOGIN ROUTE
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Find user
    const userResult = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    if (userResult.rows.length === 0) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const user = userResult.rows[0];

    // 2. Compare password
    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // 3. Generate token
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        postcode: user.postcode,
        role: user.role
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/change-password",authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    // 1. Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Missing fields" });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }

    // 2. Get current password hash
    const userRes = await pool.query(
      "SELECT password FROM users WHERE id = $1",
      [userId]
    );

    if (userRes.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const hashedPassword = userRes.rows[0].password;

    // 3. Compare current password
    const isMatch = await bcrypt.compare(currentPassword, hashedPassword);

    if (!isMatch) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    // 4. Hash new password
    const newHashedPassword = await bcrypt.hash(newPassword, 10);

    // 5. Update password
    await pool.query(
      "UPDATE users SET password = $1 WHERE id = $2",
      [newHashedPassword, userId]
    );

    res.json({ message: "Password updated successfully" });

  } catch (err) {
    console.error("CHANGE PASSWORD ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});


router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    const userRes = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );

    // Always return success (prevents email enumeration)
    if (userRes.rows.length === 0) {
      return res.json({ message: "If that email exists, a reset code has been sent." });
    }

    const userId = userRes.rows[0].id;

    // Generate 6-digit code
    const token = Math.floor(100000 + Math.random() * 900000).toString();

    const expiry = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    await pool.query(
      `
      UPDATE users
      SET reset_token = $1,
          reset_token_expiry = $2
      WHERE id = $3
      `,
      [token, expiry, userId]
    );

    // 🚨 DEV ONLY — remove later
    console.log("RESET CODE:", token);

    res.json({ message: "Reset code sent" });

  } catch (err) {
    console.error("FORGOT PASSWORD ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});



router.post("/reset-password", async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ message: "Missing fields" });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }

    const userRes = await pool.query(
      `
      SELECT id, reset_token_expiry
      FROM users
      WHERE reset_token = $1
      `,
      [token]
    );

    if (userRes.rows.length === 0) {
      return res.status(400).json({ message: "Invalid reset code" });
    }

    const user = userRes.rows[0];

    // ⏰ Check expiry
    if (new Date(user.reset_token_expiry) < new Date()) {
      return res.status(400).json({ message: "Reset code expired" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await pool.query(
      `
      UPDATE users
      SET password = $1,
          reset_token = NULL,
          reset_token_expiry = NULL
      WHERE id = $2
      `,
      [hashedPassword, user.id]
    );

    res.json({ message: "Password updated successfully" });

  } catch (err) {
    console.error("RESET PASSWORD ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
