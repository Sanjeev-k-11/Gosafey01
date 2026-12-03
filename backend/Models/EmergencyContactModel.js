import mongoose from "mongoose";

const emergencyContactSchema = new mongoose.Schema(
  {
    
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
 
    name: {
      type: String,
      required: true,
      trim: true
    },

    phone: {
      type: String,
      required: true,
      match: [/^\d{10}$/, "Invalid phone number"]
    },

    countryCode: {
      type: String,
      default: "+91"
    },

    relation: {
      type: String,
      required: true,
      enum: ["Father", "Mother", "Brother", "Sister", "Friend", "Spouse", "Other"]
    },
 
    priority: {
      type: Number,
      default: 1,
      min: 1,
      max: 5
    },
 
    isPanicWhitelisted: {
      type: Boolean,
      default: true  
    },

    panicCallOrder: {
      type: Number,
      default: 1,  
      min: 1
    },

    receivePanicMedia: {
      type: Boolean,
      default: true  
    },

    panicAlertMethod: {
      type: String,
      enum: ["call", "sms", "whatsapp", "all"],
      default: "all"  
    },

    lastPanicNotifiedAt: Date,

    panicNotificationCount: {
      type: Number,
      default: 0
    },
 
    isTrusted: { type: Boolean, default: true },
    shareLiveLocation: { type: Boolean, default: true },
    shareTripDetails: { type: Boolean, default: true },
    autoNotifyOnSOS: { type: Boolean, default: true },

    notifyOnRideStart: { type: Boolean, default: false },
    notifyOnRideEnd: { type: Boolean, default: false },
    notifyOnRideDelay: { type: Boolean, default: true },

    autoSOSOnGeofenceExit: { type: Boolean, default: false },
    silentSOSAllowed: { type: Boolean, default: true },
 
    escalationEnabled: { type: Boolean, default: true },
    escalationDelaySeconds: { type: Number, default: 30 },
 
    preferredContactMethod: {
      type: String,
      enum: ["call", "sms", "whatsapp"],
      default: "call"
    },

    whatsappEnabled: { type: Boolean, default: false },
    emailBackup: { type: String, lowercase: true, trim: true },
 
    availableTime: {
      type: String,
      enum: ["always", "day", "night"],
      default: "always"
    },
    doNotDisturb: { type: Boolean, default: false },
 
    lastNotifiedAt: Date,
    notifyCount: { type: Number, default: 0 },
 
    isActive: { type: Boolean, default: true },
 
    lastUpdatedBy: {
      type: String,
      enum: ["user", "admin", "system"],
      default: "user"
    }
  },
  { timestamps: true }
);
 
emergencyContactSchema.index({ userId: 1, priority: 1, isActive: 1, isPanicWhitelisted: 1 });

const EmergencyContactModel = mongoose.model(
  "EmergencyContact",
  emergencyContactSchema
);

export default EmergencyContactModel;