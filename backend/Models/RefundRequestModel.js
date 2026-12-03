import mongoose from "mongoose";

const RefundRequestSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  method: { type: String, enum: ['upi', 'qr_code','original_source'], required: true },
  paymentId: { type: String }, // For UPI ID / PhonePe Number
  qrCodeUrl: { type: String }, // Cloudinary URL for uploaded QR image
  reason: { type: String, required: true },
  processedBy: { type: String }, // Stores Admin Email
  adminTransactionId: { type: String },
  status: { 
    type: String, 
    enum: ['pending', 'processed', 'rejected','Completed'], 
    default: 'pending' 
  },
  adminNote: { type: String },
  processedAt: { type: Date }
}, { timestamps: true });

export default mongoose.model("RefundRequestUser", RefundRequestSchema);