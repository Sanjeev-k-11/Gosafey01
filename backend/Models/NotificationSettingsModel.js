import mongoose from "mongoose";

const notificationSettingsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    rideUpdates: { type: Boolean, default: true },
    driverArrival: { type: Boolean, default: true },
    promotions: { type: Boolean, default: false },
    walletAlerts: { type: Boolean, default: true },
    appUpdates: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const NotificationSettings = mongoose.model("NotificationSettings", notificationSettingsSchema);
export default NotificationSettings;