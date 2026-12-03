import mongoose from "mongoose";

const supportChatSchema = new mongoose.Schema(
  {
    userId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true,
      index: true 
    },
    messages: [
      {
        sender: { type: String, enum: ['user', 'admin'], required: true },
        text: { type: String, required: true },
        timestamp: { type: Date, default: Date.now }
      }
    ],
    status: { 
      type: String, 
      enum: ['open', 'closed'], 
      default: 'open' 
    },
    lastMessageAt: { 
      type: Date, 
      default: Date.now 
    }
  },
  { timestamps: true }
);

// ✅ TTL INDEX (Auto-Delete after 3 days of inactivity)
// This will delete the document 259,200 seconds after the lastMessageAt timestamp.
supportChatSchema.index({ lastMessageAt: 1 }, { expireAfterSeconds: 259200 });

const SupportChatModel = mongoose.model("SupportChat", supportChatSchema);

export default SupportChatModel;