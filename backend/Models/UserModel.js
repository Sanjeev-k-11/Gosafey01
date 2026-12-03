// /models/UserModel.js

import mongoose from "mongoose";

const userSchema = new mongoose.Schema({

  fullName: {
    type: String,
    required: true,
    trim: true
  },

  phone: {
    type: String,
    required: true,
    unique: true,
    match: [/^\d{10}$/, "Please enter a valid 10 digit phone number"]
  },

  countryCode: {
    type: String,
    default: "+91"
  },

  isPhoneVerified: {
    type: Boolean,
    default: false
  },


  email: {
    type: String,
    lowercase: true,
    trim: true,
    unique: false,
  },

  // OTP info (select: false ensures it's not returned by default queries)
  otp: {
    type: String,
    select: false
  },
  isBlocked: {
    type: Boolean,
    default: false
  },
  totalRides: {
    type: Number,
    default: 0
  },

  otpExpires: {
    type: Date,
    select: false // Also select: false for security
  },

  deviceToken: {
    type: String,
    default: null
  },
  loginOtp: Number,
  deleteOtp: Number,
  deleteOtpExpires: Date,

  location: {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point"
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      default: [0, 0]
    }
  },
  deletionRequestedAt: {
    type: Date,
    default: null
  },
  accountStatus: {
    type: String,
    enum: ["active", "pending_deletion"],
    default: "active"
  },

  profileCompleted: {
    type: Number,
    default: 30
  },
  walletBalance: {
    type: Number,
    default: 0
  },
  walletTransactions: [{
    amount: Number,
    type: { type: String, enum: ['credit', 'debit'] },
    description: String,
    razorpay_payment_id: String,
    timestamp: { type: Date, default: Date.now }
  }],
  role: {
    type: String,
    enum: ["user", "driver"],
    default: "user"
  },
  ipAddress: { type: String },
  deviceFingerprint: { type: String },
  paymentFailureCount: { type: Number, default: 0 },
  suspiciousActivityLog: [{
    reason: String,
    timestamp: { type: Date, default: Date.now }
  }],
  fraudScore: { type: Number, default: 0 },
  lastActiveAt: { type: Date, default: Date.now },
  isBlocked: { type: Boolean, default: false },
  blockReason: { type: String, default: "" },
  cancellationCount: { type: Number, default: 0 },
  warningCount: { type: Number, default: 0 },
  isDeleted: { type: Boolean, default: false },
  deleteRequestedAt: { type: Date, default: null },
  // UserModel.js ke andar fields add karein
  dailyCancelCount: {
    type: Number,
    default: 0
  },
  lastCancelDate: {
    type: Date,
    default: null
  }
},
  { timestamps: true }
);

// Geo index for location-based services (Rapido-style)
userSchema.index({ location: "2dsphere" });

// Export the model
const UserModel = mongoose.models.User || mongoose.model("User", userSchema);
export default UserModel;