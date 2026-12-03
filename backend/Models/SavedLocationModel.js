import mongoose from "mongoose";

const savedLocationSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  type: { 
    type: String, 
    enum: ['home', 'work', 'other'], 
    required: true 
  },
  label: { 
    type: String 
  }, // e.g., "Gym", "Office"
  address: { 
    type: String, 
    required: true 
  },
  coords: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true }
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Indexing userId for faster lookups
savedLocationSchema.index({ userId: 1 });

const SavedLocationModel = mongoose.model("SavedLocation", savedLocationSchema);
export default SavedLocationModel;