import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema({
  // We use a fixed string "global_config" to ensure we only have 1 document
  key: { type: String, default: "global_config", unique: true },
  commissionRate: { type: Number, default: 25 },
  vehicleCommissions: {
    Bike: { type: Number, default: 25 },
    Auto: { type: Number, default: 25 },
    Cab: { type: Number, default: 25 },
    Bus: { type: Number, default: 25 }
  }
}, { timestamps: true });

const SettingsModel = mongoose.models.Settings || mongoose.model("Settings", settingsSchema);
export default SettingsModel;