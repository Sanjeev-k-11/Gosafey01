import mongoose from "mongoose"; 


const lostItemSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', required: true },
  itemName: String,
  itemDescription: String,
  status: { type: String, enum: ['reported', 'found', 'returned', 'not_found'], default: 'reported' },
  adminAction: String
}, { timestamps: true });

export default mongoose.model("LostItem", lostItemSchema);