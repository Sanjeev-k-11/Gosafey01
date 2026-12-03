import mongoose from "mongoose";

const supportTicketSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride' }, // Optional
  category: { 
    type: String, 
    enum: ['App Issue', 'Payment', 'Safety', 'Driver Behavior', 'Overcharged', 'Route Issue', 'Other'],
    required: true 
  },
  subject: String,
  description: String,
  attachments: [String], // URLs to Cloudinary/S3
  status: { type: String, enum: ['open', 'pending', 'resolved', 'closed'], default: 'open' },
  priority: { type: String, enum: ['low', 'medium', 'high', 'emergency'], default: 'low' },
  adminNotes: String,
  chatHistory: [{
    sender: { type: String, enum: ['user', 'admin'] },
    message: String,
    timestamp: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

export default mongoose.model("SupportTicket", supportTicketSchema);