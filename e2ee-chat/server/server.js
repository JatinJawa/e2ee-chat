import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";

import authRoutes from "./routes/authRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import keyRoutes from "./routes/keyRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import { securityMiddleware } from "./middleware/security.js";
import { globalLimiter } from "./middleware/rateLimit.js";

dotenv.config();
const app = express();

app.set("trust proxy", 1);
app.use(securityMiddleware);
app.use(express.json({ limit: "1mb" }));
app.use(globalLimiter);

app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/keys", keyRoutes);
app.use("/api/user", userRoutes);

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/e2eechat";

async function start() {
  try {
    await mongoose.connect(MONGO_URI, {});
    console.log("✅ MongoDB connected");

    mongoose.connection.on("error", (err) => {
      console.error("❌ MongoDB connection error:", err);
    });

    mongoose.connection.on("disconnected", () => {
      console.warn("⚠️ MongoDB disconnected");
    });

    app.get("/", (req, res) => {
      res.send("E2EE Chat API is running");
    });

    app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
  } catch (err) {
    console.error("❌ Failed to connect to MongoDB:", err?.message || err);
    process.exit(1);
  }
}

start();
