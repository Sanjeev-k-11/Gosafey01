import mongoose from "mongoose";

const offerSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true },
  description: { type: String, required: true },
  discountType: { type: String, enum: ["percentage", "fixed"], default: "percentage" },
  discountValue: { type: Number, required: true }, // e.g., 20 (%) or 50 (flat INR)
  maxDiscount: { type: Number, default: 0 },       // Useful for percentage: "20% off up to ₹100"
  minFare: { type: Number, default: 0 },           // Coupon only works if fare > minFare
  expiryDate: { type: Date, required: true },
  usageLimit: { type: Number, default: 1000 },     // Total times this coupon can be used
  usedCount: { type: Number, default: 0 },
  perUserLimit: { type: Number, default: 1 },      // Times a single user can use this
  firstRideOnly: { type: Boolean, default: false },
  city: { type: String, default: "All" },          // City-specific offers
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

// Helper to check if expired
offerSchema.methods.isExpired = function () {
  return new Date() > this.expiryDate;
};

export default mongoose.model("Offer", offerSchema);