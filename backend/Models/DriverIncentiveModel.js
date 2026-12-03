import mongoose from "mongoose";

const driverIncentiveProgressSchema = new mongoose.Schema(
  {
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Driver",
      required: true,
      index: true
    },

    incentive: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Incentive",
      required: true
    },

    status: {
      type: String,
      enum: ["active", "achieved", "claimed"],
      default: "active",
      index: true
    },

    activatedAt: {
      type: Date,
      default: Date.now
    },

    claimedAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);
 
driverIncentiveProgressSchema.index(
  { driver: 1, incentive: 1 },
  { unique: true }
);
 
const DriverIncentiveProgress =
  mongoose.models.DriverIncentiveProgress ??
  mongoose.model("DriverIncentiveProgress", driverIncentiveProgressSchema);

export default DriverIncentiveProgress;
