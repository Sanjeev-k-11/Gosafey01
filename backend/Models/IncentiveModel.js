// Models/IncentiveModel.js
import mongoose from "mongoose";

const incentiveSchema = new mongoose.Schema({
  title: { type: String, required: true }, // e.g., "Daily Milestone"
  description: String,
  type: { 
    type: String, 
    enum: ["milestone", "per_ride_bonus"], 
    required: true 
  },
  targetCount: { type: Number, default: 0 }, // e.g., 10 for "10 rides"
  rewardAmount: { type: Number, required: true }, // e.g., 200
  startTime: String, // For Peak hours: "18:00"
  endTime: String,   // For Peak hours: "21:00"
  validityType: { type: String, enum: ["daily", "weekly", "permanent"], default: "daily" },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

export const IncentiveModel = mongoose.model("Incentive", incentiveSchema);

// Models/DriverBonusModel.js
const driverBonusSchema = new mongoose.Schema({
  driver: { type: mongoose.Schema.Types.ObjectId, ref: "Driver", required: true },
  incentive: { type: mongoose.Schema.Types.ObjectId, ref: "Incentive" },
  amount: Number,
  type: String, // "milestone" or "peak_bonus"
  rideId: { type: mongoose.Schema.Types.ObjectId, ref: "Ride" }, // Optional: if per-ride bonus
  date: { type: String }, // e.g., "2023-10-27" for daily tracking
}, { timestamps: true });

export const DriverBonusModel = mongoose.model("DriverBonus", driverBonusSchema);