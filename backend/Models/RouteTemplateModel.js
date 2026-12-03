import mongoose from "mongoose";

const routeTemplateSchema = new mongoose.Schema({
  driver: { type: mongoose.Schema.Types.ObjectId, ref: "Driver", required: true },
  routeName: { type: String, required: true },
  pickupPoint: { type: String, required: true },
  vehicleType: { type: String, default: "Auto" },

  // --- Naye Fields ---
  departureDate: { type: String, required: true }, // e.g., "2025-12-30"
  departureTime: { type: String, required: true }, // e.g., "14:30"
  passengerLimit: { type: Number, default: 1, required: true }, // ✅ Added this
  bookedCount: { type: Number, default: 0 }, // ✅ Track current bookings
  // Models/RouteTemplateModel.js
  currentRound: { type: Number, default: 1 },
  bookedCount: { type: Number, default: 0 }, // Is round mein kitne log hain
  stops: [{
    stopName: String,
    distanceFromStart: Number,
    fare: Number,
    estimatedMinutes: Number, // Har stop ka samay (frontend se)
    order: Number
  }],

  totalDistance: { type: Number, default: 0 },
  totalFare: { type: Number, default: 0 },

  isLive: {
    type: Boolean,
    default: false
  },
  currentLiveLocation: {
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: { type: [Number], default: [0, 0] }
  }
}, { timestamps: true });

routeTemplateSchema.index({ currentLiveLocation: "2dsphere" });

const RouteTemplateModel = mongoose.models.RouteTemplate || mongoose.model("RouteTemplate", routeTemplateSchema);
export default RouteTemplateModel;