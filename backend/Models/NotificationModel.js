import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
  recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', required: true },
  title: String,
  message: String,
  type: { 
    type: String, 
    enum: ['RIDE_REQUEST', 'SOS_REPLY', 'SUPPORT_CHAT', 'INCENTIVE', 'COMPLAINT'],
    required: true 
  },
  metadata: {
    rideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride' },
    chatId: String,
  },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Notification", notificationSchema);