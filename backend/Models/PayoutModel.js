import mongoose from "mongoose";

const payoutSchema = new mongoose.Schema({
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: "Driver", required: true },
  amount: { type: Number, required: true },
  status: { type: String, enum: ["pending", "paid", "rejected"], default: "pending" },
  paymentMethod: { type: String, default: "UPI" },
  upiId: String, // Driver's UPI ID at the time of request
  adminNotes: String,
  transactionId: String, // The UTR/Ref number from GPay/PhonePe
  paidAt: Date
}, { timestamps: true });

const PayoutModel = mongoose.models.Payout || mongoose.model("Payout", payoutSchema);
export default PayoutModel;