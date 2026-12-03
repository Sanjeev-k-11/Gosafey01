import mongoose from "mongoose";

const AppDetailsSchema = new mongoose.Schema(
  {
   
    description: {
      type: String,
      default: "Premium Transit Platform",
    },

    overviewImage: {
      type: String,
      default: "",
    },

    vision: {
      type: String,
      default: "To redefine global mobility.",
    },

    mission: {
      type: String,
      default: "Connecting people through intelligent routing.",
    },
 
    highlights: [
      {
        type: String,
      },
    ],
 
    founders: [
      {
        name: String,
        role: String,
        bio: String,
        image: String,
      },
    ],
 
    features: [
      {
        label: String,
        subLabel: String,
      },
    ],
 
    version: {
      type: String,
      default: "1.0.0",
    },

    supportEmail: {
      type: String,
      default: "support@rapido.com",
    },

    contact: {
      type: String,
      default: "+91 9534757076",
    },
 
    safetyAndPrivacy: {
      type: String,
      default: "We value your privacy and are committed to protecting your personal information.",
    },
 
    safetyPrivacyProtocols: [
      {
        type: String,
      },
    ],
 
    policyLastUpdated: {
      type: Date,
      default: Date.now,
    },
 
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",  
    },
    externalLinks: [{
        name: { type: String, required: true },
        url: { type: String, required: true },
        logo: { type: String }  
    }],
  },
  { timestamps: true }
);

export default mongoose.model("AppDetails", AppDetailsSchema);