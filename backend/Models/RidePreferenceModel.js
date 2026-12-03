import mongoose from "mongoose";

const ridePreferenceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    // 🚕 Vehicle Choice
    preferredVehicle: {
      type: String,
      enum: ["Bike", "Auto", "Cab", "Any","Car"],
      default: "Bike",
    },
    // ❄️ Comfort (Cabs only)
    acPreference: {
      type: Boolean,
      default: true,
    },
    // 🤫 Behavior
    silentRide: {
      type: Boolean,
      default: false, // Driver should not engage in unnecessary talk
    },
    // 🪖 Safety (Bikes only)
    helmetRequired: {
      type: Boolean,
      default: true, // Rider wants a helmet provided
    },
  },
  { timestamps: true }
);

const RidePreferenceModel = mongoose.model("RidePreference", ridePreferenceSchema);
export default RidePreferenceModel;