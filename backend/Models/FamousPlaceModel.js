import mongoose from "mongoose";

const FamousPlaceSchema = new mongoose.Schema({
  name: { type: String, required: true },
  address: { type: String, required: true },
  imageUrl: { type: String, required: true }, // Cloudinary URL
  city: { type: String, required: true },
  location: {
    type: { type: String, default: "Point" },
    coordinates: { type: [Number], required: true }, // [longitude, latitude]
  },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

FamousPlaceSchema.index({ location: "2dsphere" });

export default mongoose.model("FamousPlace", FamousPlaceSchema);