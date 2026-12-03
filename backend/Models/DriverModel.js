import mongoose from "mongoose";

const driverSchema = new mongoose.Schema({

  fullName: {
    type: String,
    required: true,
    trim: true
  },
  walletBalance: {
    type: Number,
    default: 0
  },
  driverOtp: Number,
  driverOtpExpires: Date,
  razorpayAccountId: {
    type: String,
    default: null
  },
  upiId: { type: String, default: "" },
  totalEarnings: { type: Number, default: 0 },

  payoutSettings: {
    upiId: String,
    bankName: String,
    accountNumber: String,
    ifscCode: String
  },
  password: { type: String, required: true },
  notificationPrefs: {
    audioAlerts: { type: Boolean, default: true },
    vibration: { type: Boolean, default: true },
    systemMaintenance: { type: Boolean, default: true },
    policyUpdates: { type: Boolean, default: true },
    accountWarnings: { type: Boolean, default: true }
  },
  phone: {
    type: String,
    required: true,
    unique: true,
    match: [/^\d{10}$/, "Invalid phone number"]
  },
  currentSessionId: {
    type: String,
    default: null
  },
  currentAddress: {
    type: String,
    default: ""
  },

  email: {
    type: String,
    lowercase: true,
    trim: true
  },

  profilePhoto: {
    url: String,
    verified: {
      type: Boolean,
      default: false
    }
  },
  blockType: {
    type: String,
    enum: ["none", "temporary", "permanent"],
    default: "none"
  },
  tempBlockCount: {
    type: Number,
    default: 0
  },
  lastRideDate: {
    type: Date,
    default: Date.now
  },

  vehicle: {
    type: {
      type: String,
      enum: ["Bike", "Auto", "Cab", "Car", "Van", "Truck", "MiniTruck", "Bus"],
      default: "Bike"
    },
    model: String,
    plateNumber: {
      type: String,
      uppercase: true,
      unique: true
    },
    color: String
  },

  // Add this inside your driverSchema in DriverModel.js
  legalAcceptance: {
    accepted: { type: Boolean, default: false },
    acceptedAt: { type: Date },
    ipAddress: { type: String },
    agreementVersion: { type: String, default: "v2026.02" }
  },


  documents: {
    license: {
      url: String,
      number: String,
      expiryDate: Date,
      status: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending"
      }
    },
    rcBook: {
      url: String,
      number: String,
      status: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending"
      }
    },
    aadhar: {
      url: String,
      maskedNumber: String,
      status: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending"
      }
    }
  },


  accountStatus: {
    type: String,
    enum: ["pending", "approved", "suspended"],
    default: "pending"
  },
  razorpayContactId: { type: String, default: null },
  razorpayFundAccountId: { type: String, default: null },


  isOnline: {
    type: Boolean,
    default: false
  },

  rating: {
    average: {
      type: Number,
      default: 5
    },
    totalReviews: {
      type: Number,
      default: 0
    }
  },

  emergencyContact: {
    name: String,
    phone: String
  },


  location: {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point"
    },
    coordinates: {
      type: [Number],
      default: [0, 0]
    }
  },
  fraudScore: { type: Number, default: 0 },
  lastActiveAt: { type: Date, default: Date.now },
  isBlocked: { type: Boolean, default: false },
  blockReason: { type: String, default: "" },
  cancellationCount: { type: Number, default: 0 },
  warningCount: { type: Number, default: 0 },

  deviceToken: {
    type: String,
    default: null
  },

  lastLogin: Date

}, { timestamps: true });

driverSchema.index({ location: "2dsphere" });

const DriverModel =
  mongoose.models.Driver || mongoose.model("Driver", driverSchema);

export default DriverModel;
