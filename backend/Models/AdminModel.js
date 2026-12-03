import mongoose from "mongoose";

const adminSchema = new mongoose.Schema({
  name: { type: String, default: "System Admin" },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  deviceToken: { type: String, default: null }, 
      nameChangeCount: { type: Number, default: 0 }, // Track changes

}, { timestamps: true });

const AdminModel = mongoose.models.admin || mongoose.model("admin", adminSchema);
export default AdminModel;