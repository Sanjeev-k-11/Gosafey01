import mongoose from "mongoose";

const securityLogSchema = new mongoose.Schema({
  staff: { type: mongoose.Schema.Types.ObjectId, ref: "Staff", required: true },
  action: { type: String, required: true }, // LOGIN_SUCCESS, ACCOUNT_LOCKED, etc.
  ipAddress: String,
  deviceInfo: String,
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model("SecurityLog", securityLogSchema);