import mongoose from "mongoose";

const adminSettingSchema = new mongoose.Schema({
  autoBlockEnabled: { type: Boolean, default: false },
  fraudThreshold: { type: Number, default: 80 },  
});

const AdminSetting = mongoose.model("AdminSetting", adminSettingSchema);
export default AdminSetting;