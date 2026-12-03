import mongoose from "mongoose";

const pushSubscriptionSchema = new mongoose.Schema({
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: "ownerType" // 👈 dynamic reference
  },

  ownerType: {
    type: String,
    enum: ["User", "Driver"],
    required: true
  },

  subscription: {
    endpoint: String,
    expirationTime: Number,
    keys: {
      p256dh: String,
      auth: String
    }
  },

  notificationSettings: {
    rideUpdates: { type: Boolean, default: true },
    driverArrival: { type: Boolean, default: true },
    walletAlerts: { type: Boolean, default: true },
    promotions: { type: Boolean, default: false }
  }

}, { timestamps: true });

export default mongoose.model("PushSubscription", pushSubscriptionSchema);
