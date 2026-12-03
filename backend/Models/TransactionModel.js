import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema({
  rideId: { type: mongoose.Schema.Types.ObjectId, ref: "Ride", required: false },
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: "Driver", required: false },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: false },
  amount: { type: Number, required: true },
  platformCommission: { type: Number, required: true },
  rideFare: { type: Number },
  paymentMethod: { type: String, enum: ["cash", "qr", "razorpay", "wallet", "online_recharge", "online_commission", "upi", "online"], required: true },
  type: { type: String, enum: ["credit", "debit"], required: true },
  status: { type: String, default: "completed" },
  razorpay_payment_id: { type: String },
  razorpay_order_id: { type: String },
  razorpay_signature: { type: String },
  description: { type: String }, // उदाहरण: "Wallet Top-up" या "Ride Payment"

}, { timestamps: true });

// The || check prevents "OverwriteModelError"
const TransactionModel = mongoose.models.Transaction || mongoose.model("Transaction", transactionSchema);
export default TransactionModel;