import mongoose from "mongoose";

const keySchema = new mongoose.Schema({
  username: { type: String, required: true, lowercase: true, index: true },
  deviceId: { type: String, required: true },
  publicKey: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const Key = mongoose.model("Key", keySchema);
export default Key;