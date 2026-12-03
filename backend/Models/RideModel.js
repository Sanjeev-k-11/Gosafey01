import mongoose from "mongoose";

const rideSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: "Driver", default: null },
    pickup: {
      address: { type: String, required: true },
      location: {
        type: { type: String, enum: ["Point"], default: "Point" },
        coordinates: { type: [Number], required: true }
      }
    },
    drop: {
      address: { type: String, required: true },
      location: {
        type: { type: String, enum: ["Point"], default: "Point" },
        coordinates: { type: [Number], required: true }
      }
    },
    city: { type: String, required: true },
    areaName: { type: String, required: true },
    vehicleType: { 
      type: String, 
      enum: ["Bike", "Auto", "Cab", "CabXL", "Bus", "Van", "Premium", "MiniTruck", "Truck", "Car"], 
      required: true 
    },
    
    // --- FINANCIALS ---
    fare: { type: Number, required: true },
    distanceKm: { type: Number, required: true },
    durationMin: { type: Number, required: true },
    commissionRateApplied: { type: Number, default: 0 }, 
    adminCommissionEarned: { type: Number, default: 0 },
    driverEarnings: { type: Number, default: 0 },
    discountApplied: { type: Number, default: 0 },
    couponUsed: { type: String, default: null },

    // --- PARCEL LOGIC ---
    isParcel: { type: Boolean, default: false },
    parcelDetails: {
      category: { type: String, enum: ["Food", "Doc", "Gadget", "Gift", "Other"] },
      size: { type: String, enum: ["Small", "Medium", "Large"] },
      receiverName: { type: String },
      receiverPhone: { type: String },
      instruction: { type: String }
    },

    // --- SECURITY & STATUS ---
    otp: { type: String, required: true },
    status: {
      type: String,
      enum: ["requested", "accepted", "arrived", "ongoing", "completed", "cancelled"],
      default: "requested"
    }, 
    paymentStatus: {
      type: String,
      enum: ["pending", "paid"],
      default: "pending"
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'online', 'wallet', 'online_commission'],
      default: "cash"
    },

    // --- FIXED ROUTE / BUS LOGIC ---
    isFixedRoute: { type: Boolean, default: false },  
    routeTemplateId: { type: mongoose.Schema.Types.ObjectId, ref: "RouteTemplate" }, 
    roundNumber: { type: Number, default: 1 },
    scheduledDeparture: {
      date: { type: String }, 
      time: { type: String } 
    },
    estimatedReachTime: { type: Date },   
    selectedStopDetails: {
      stopName: { type: String },
      distanceFromStart: { type: Number },
      estimatedMinutesFromStart: { type: Number }
    },

    // --- HARDENED CANCELLATION & AUDIT ---
    cancelReason: { type: String, default: "" },
    cancelledBy: { type: String, enum: ["user", "driver", "system"], default: null },
    callAttempts: { type: Number, default: 0 },
    // cancelMeta stores GPS and state during the cancellation for proof
    cancelMeta: {
      lat: Number,
      lng: Number,
      timestamp: Date,
      stateAtCancellation: String,
      waitDurationSeconds: Number
    },

    // --- SHARING LOGIC ---
    isSharing: { type: Boolean, default: false },
    parentRideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride' },
    isFull: { type: Boolean, default: false },

    // --- LIFECYCLE TIMESTAMPS ---
    acceptedAt: Date,
    arrivedAt: Date,
    startedAt: Date,
    completedAt: Date,
    cancelledAt: Date,

    // --- FEEDBACK ---
    review: {
      rating: { type: Number, min: 1, max: 5 },
      comment: { type: String, trim: true },
      reviewedAt: { type: Date }
    }
  },
  { timestamps: true }
);

// Indexes for performance and Geospatial queries
rideSchema.index({ "pickup.location": "2dsphere" });
rideSchema.index({ "drop.location": "2dsphere" });
rideSchema.index({ status: 1 });
rideSchema.index({ user: 1 });
rideSchema.index({ driver: 1 });
rideSchema.index({ createdAt: -1 });
rideSchema.index({ routeTemplateId: 1 }); 

const RideModel = mongoose.models.Ride || mongoose.model("Ride", rideSchema);
export default RideModel;