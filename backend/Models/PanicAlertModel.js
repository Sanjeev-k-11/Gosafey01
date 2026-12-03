import mongoose from "mongoose";

const panicAlertSchema = new mongoose.Schema(
  {
    // 👤 The user who triggered the SOS
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    // 🚕 If the emergency happened during an active ride
    rideId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ride",
      default: null
    },

    // 📍 Real-time location when the button was pressed
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point"
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true
      }
    },

    // 🚦 Current state of the emergency incident
    status: {
      type: String,
      enum: ["active", "resolved", "false_alarm", "investigating"],
      default: "active"
    },

    // 🎤 Link to audio recording (if "Audio Recording" was enabled in Safety Settings)
    audioUrl: {
      type: String,
      default: ""
    },

    // 📸 Link to help picture/snapshot if captured
    evidenceImageUrl: {
      type: String,
      default: ""
    },

    // 📝 Admin or System notes regarding the incident
    notes: {
      type: String,
      trim: true
    },

    // 🕒 When the incident was closed
    resolvedAt: {
      type: Date
    },

    // 👮 Who closed the incident
    resolvedBy: {
      type: String,
      enum: ["user", "admin", "system", "police"],
      default: "system"
    }
  },
  { 
    timestamps: true // Automatically creates createdAt and updatedAt
  }
);

// 🚀 Geospatial Index for Mapbox/Map searches (Demand Hotspots)
panicAlertSchema.index({ location: "2dsphere" });

const PanicAlertModel = mongoose.model("PanicAlert", panicAlertSchema);

export default PanicAlertModel;