import express from "express";
import pool from "./db.js";
import authRoutes from "./routes/auth.js";
import authMiddleware from "./middleware/authMiddleware.js";
import cors from "cors";
import dotenv from "dotenv";
import reportRoutes from "./routes/reportRoutes.js";
import userRoutes from "./routes/userRoutes.js";

import path from "path";
import { fileURLToPath } from "url";

dotenv.config();


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

app.use(cors());

app.use("/api/auth", authRoutes);

app.use("/api/users", userRoutes);
app.use("/api/reports", reportRoutes);
app.get("/", (req, res) => {
  res.send("API running 🚀");
});

app.use("/uploads", express.static("uploads"));
app.get("/api/protected", authMiddleware, (req, res) => {
  res.json({ message: "You accessed a protected route", user: req.user });
});
app.get("/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database not connected" });
  }
});

app.listen(5000, () => {
  console.log("Server running on port 5001");
});
