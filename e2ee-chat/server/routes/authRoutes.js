import express from "express";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import sodium from "libsodium-wrappers";

import User from "../models/User.js";
import { validateRegister, validateLogin } from "../middleware/validators.js";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "superStrongSecretKey";

/**
 * ✅ Ensure a public key bundle exists in the "keys" collection (case-insensitive username).
 * Stores ONLY the public key. Never stores private keys.
 */
async function ensureKeyBundleForUsername(username) {
  const keysCollection = mongoose.connection.collection("keys");
  const lowerUsername = username.toLowerCase();

  // Check if a bundle already exists (case-insensitive)
  const existing = await keysCollection.findOne({
    username: { $regex: `^${lowerUsername}$`, $options: "i" },
  });

  if (existing) {
    console.log(`⚙️ Existing key bundle found for ${lowerUsername}`);
    return existing;
  }

  // Generate new public key
  await sodium.ready;
  const keyPair = sodium.crypto_box_keypair();
  const deviceId = `device_${Date.now()}_${Math.floor(Math.random() * 100000)}`;

  const doc = {
    username: lowerUsername,
    deviceId,
    publicKey: sodium.to_base64(keyPair.publicKey, sodium.base64_variants.ORIGINAL),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await keysCollection.insertOne(doc);
  console.log(`🔑 Auto-generated key bundle for new user ${lowerUsername}`);
  return doc;
}

// --- REGISTER ---
router.post("/register", validateRegister, async (req, res) => {
  try {
    let { username, email, password } = req.body;
    username = username.toLowerCase();

    // Check duplicates
    const existingUser = await User.findOne({ email });
    if (existingUser)
      return res.status(400).json({ error: "Email already in use" });

    // Hash password
    const hashed = await bcrypt.hash(password, 10);
    const newUser = new User({ username, email, password: hashed });
    await newUser.save();

    // Create key bundle (safe to run even if exists)
    try {
      await ensureKeyBundleForUsername(newUser.username);
    } catch (e) {
      console.warn("⚠️ Failed to ensure key bundle after register:", e?.message || e);
    }

    const token = jwt.sign({ id: newUser._id }, JWT_SECRET, { expiresIn: "30m" });
    res.status(201).json({
      token,
      user: { id: newUser._id, username, email },
    });
  } catch (err) {
    console.error("❌ Register error:", err);

    if (err.code === 11000)
      return res.status(400).json({ error: "Email already in use" });

    if (err.name === "ValidationError") {
      const errors = Object.values(err.errors).map(e => e.message).join(", ");
      return res.status(400).json({ error: `Validation error: ${errors}` });
    }

    res.status(500).json({ error: "Registration failed" });
  }
});

// --- LOGIN ---
router.post("/login", validateLogin, async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: "User not found" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: "Invalid credentials" });

    // Ensure key bundle exists
    try {
      await ensureKeyBundleForUsername(user.username);
    } catch (e) {
      console.warn("⚠️ Failed to ensure key bundle after login:", e?.message || e);
    }

    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: "30m" });
    res.json({
      token,
      user: { id: user._id, username: user.username, email: user.email },
    });
  } catch (err) {
    console.error("❌ Login error:", err);
    res.status(500).json({ error: "Login failed" });
  }
});

export default router;
