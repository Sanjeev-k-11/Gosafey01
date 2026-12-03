import mongoose from "mongoose";

const safetySettingsSchema = new mongoose.Schema(
  {
    // 🔗 Link to the User
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // One settings document per user
      index: true
    },

    // 🎤 Audio Safety
    audioRecordingEnabled: {
      type: Boolean,
      default: false
    },

    // 📍 Automation
    autoShareTrips: {
      type: Boolean,
      default: false // If true, notifies trusted contacts every time a ride starts
    },
notificationSettings: {
    rideUpdates: { type: Boolean, default: false },
    driverArrival: { type: Boolean, default: false },
    walletAlerts: { type: Boolean, default: false },
    promotions: { type: Boolean, default: false },
  },
    shareLocationWithPolice: {
      type: Boolean,
      default: false
    },

    // 🔐 Verification
    isRidePinRequired: {
      type: Boolean,
      default: true // Always require PIN by default for safety
    },

    // 🕒 Notifications
    notifyContactsOnDelay: {
      type: Boolean,
      default: true // Notify if the ride takes 15+ mins longer than estimated
    },

    // 📊 History & Analytics
    lastSosTriggeredAt: {
      type: Date,
      default: null
    },

    totalSosTriggers: {
      type: Number,
      default: 0
    }
  },
  { 
    timestamps: true 
  }
);

const SafetySettingsModel = mongoose.model("SafetySettings", safetySettingsSchema);

export default SafetySettingsModel;