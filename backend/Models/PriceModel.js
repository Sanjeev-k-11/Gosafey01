import mongoose from "mongoose";

const priceSchema = new mongoose.Schema(
  {
    // ================= LOCATION =================
    city: {
      type: String,
      required: true,
      index: true
    },

    areaName: {
      type: String,
      required: true
    },

    // ================= VEHICLE TYPE =================
    vehicleType: {
      type: String,
      enum: ["Bike", "Auto", "Cab", "Bus"],
      required: true
    },

    // ================= BASE PRICING =================
    baseFare: {
      type: Number,
      default: 40
    },

    minimumFare: {
      type: Number,
      default: 50
    },

    minimumDistanceKm: {
      type: Number,
      default: 1.5
    },

    perKmRate: {
      type: Number,
      default: 12
    },

    perMinuteRate: {
      type: Number,
      default: 2
    }, 

    // ================= TIME BASED PRICING =================
    nightChargeMultiplier: {
      type: Number,
      default: 1
    },

    peakHourMultiplier: {
      type: Number,
      default: 1
    },

    peakHours: {
      start: String, // "18:00"
      end: String    // "21:00"
    },

    // ================= SURGE / DEMAND =================
    surgeMultiplier: {
      type: Number,
      default: 1
    },

    maxSurgeLimit: {
      type: Number,
      default: 3
    },

    // ================= DISCOUNTS =================
    discountPercentage: {
      type: Number,
      default: 0
    },

    maxDiscountAmount: {
      type: Number,
      default: 50
    },

    // ================= PLATFORM =================
    platformCommissionPercent: {
      type: Number,
      default: 15
    },

    cancellationFee: {
      type: Number,
      default: 20
    },

    // ================= TAX =================
    gstPercentage: {
      type: Number,
      default: 5
    }, 
    // ================= STATUS =================
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

// Prevent duplicate pricing rules
priceSchema.index(
  { city: 1, areaName: 1, vehicleType: 1 },
  { unique: true }
);

const PriceModel =
  mongoose.models.PriceModel || mongoose.model("PriceModel", priceSchema);

export default PriceModel;
