import mongoose from "mongoose";

const promoSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },

    description: {
      type: String,
      default: ""
    },

    discountType: {
      type: String,
      enum: ["PERCENT", "FLAT"],
      required: true
    },

    discountValue: {
      type: Number,
      required: true
    },

    maxDiscountAmount: {
      type: Number,
      default: 0 // Used only for percentage type
    },

    minRideAmount: {
      type: Number,
      default: 0
    },

    validFrom: {
      type: Date,
      required: true
    },

    validTill: {
      type: Date,
      required: true
    },

    usageLimit: {
      type: Number,
      default: 0 // 0 = unlimited
    },

    usedCount: {
      type: Number,
      default: 0
    },

    perUserLimit: {
      type: Number,
      default: 1
    },

    applicableVehicleTypes: {
      type: [String],
      default: ["Bike", "Auto", "Cab"]
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

export default mongoose.model("Promo", promoSchema);
