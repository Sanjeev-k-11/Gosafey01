import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema({
  staff: { type: mongoose.Schema.Types.ObjectId, ref: "Staff", required: true },
  date: { type: Date, required: true },
  status: { 
    type: String, 
    enum: ["present", "absent", "leave", "half-day"], 
    required: true 
  },
  checkInTime: String,
  checkOutTime: String,
  notes: String
}, { timestamps: true });

attendanceSchema.index({ staff: 1, date: 1 }, { unique: true });

export default mongoose.model("Attendance", attendanceSchema);