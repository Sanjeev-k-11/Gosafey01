import LostItemModel from "../Models/LostItemModel.js";
import SupportChatModel from "../Models/SupportChatModel.js";
import SupportTicketModel from "../Models/SupportTicketModel.js";
import UserModel from "../Models/UserModel.js";
import RideModel from "../Models/RideModel.js";
import { sendHybridPush } from "../utils/pushNotifier.js";
import AdminModel from "../Models/AdminModel.js";

export const createTicket = async (req, res) => {
  try {
    const ticket = await SupportTicketModel.create({ ...req.body, userId: req.user._id });
    await sendHybridPush({
      receiverId: req.user._id,
      role: "user",
      title: "Support Ticket Raised 🎫",
      body: `Your issue '${req.body.category}' has been received. Ticket ID: ${ticket._id.toString().slice(-6)}`,
      url: "/support"
    });

    const admins = await AdminModel.find({ deviceToken: { $ne: null } });
    admins.forEach(admin => {
      sendHybridPush({
        receiverId: admin._id,
        role: "admin",
        title: "New Ticket Received 🎫",
        body: `New ${req.body.category} issue from ${req.user.fullName || 'User'}`,
        url: "/admin/support" // Admin dashboard ka link
      });
    });
    res.status(201).json({ success: true, ticket });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const reportLostItem = async (req, res) => {
  try {
    const item = await LostItemModel.create({ ...req.body, userId: req.user._id });
    await sendHybridPush({
      receiverId: req.user._id,
      role: "user",
      title: "Lost Item Reported 📦",
      body: `We have received your report for '${req.body.itemName}'. Our team is looking into it.`,
      url: "/support"
    });

     const admins = await AdminModel.find({ deviceToken: { $ne: null } });
    admins.forEach(admin => {
      sendHybridPush({
        receiverId: admin._id,
        role: "admin",
        title: "Lost Item Alert 📦",
        body: `${req.user.fullName || 'User'} reported a lost item: ${req.body.itemName}`,
        url: "/admin/support"
      });
    });

    res.status(201).json({ success: true, item });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const getMySupportHistory = async (req, res) => {
  try {
    const tickets = await SupportTicketModel.find({ userId: req.user._id }).sort({ createdAt: -1 });
    const lostItems = await LostItemModel.find({ userId: req.user._id }).populate('rideId');
    res.json({ success: true, tickets, lostItems });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

// --- ADMIN ACTIONS ---

// export const adminGetAllTickets = async (req, res) => {
//   try {
//     const tickets = await SupportTicketModel.find().populate('userId', 'fullName phone').sort({ createdAt: -1 });
//     res.json({ success: true, tickets });
//   } catch (error) { res.status(500).json({ success: false, message: error.message }); }
// };


// ✅ ADMIN: Resolve / Close chat
export const adminResolveChat = async (req, res) => {
  try {
    const chat = await SupportChatModel.findByIdAndUpdate(
      req.params.id,
      {
        status: "closed",
        closedAt: new Date()
      },
      { new: true }
    ).populate('userId');

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found"
      });
    }

    const roleToNotify = chat.userId?.role === "driver" ? "driver" : "user";

    await sendHybridPush({
      receiverId: chat.userId?._id || chat.userId,
      role: roleToNotify, // 🔥 Auto detect: "driver" or "user"
      title: "Chat Resolved ✅",
      body: "Your support conversation has been marked as resolved and closed.",
      // URL bhi dynamic rakhte hain taaki sahi dashboard khule
      url: roleToNotify === "driver" ? "/driver/support" : "/support"
    });

    res.json({
      success: true,
      message: "Chat resolved successfully",
      chat
    });
  } catch (error) {
    console.error("Resolve chat error:", error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};



export const sendChatMessage = async (req, res) => {
  try {
    const { text, sender, userId } = req.body;  

    if (!text) return res.status(400).json({ success: false, message: "Message text is required" });

    // Prevent admin impersonation: only allow sender === 'admin' when authenticated via adminAuth (req.admin)
    const isAdminSender = Boolean(req.admin) && sender === 'admin';
    const effectiveSender = isAdminSender ? 'admin' : (req.role || 'user');
    const riderId = isAdminSender ? userId : req.user?._id;

    if (!riderId) {
      return res.status(400).json({ success: false, message: "Target user ID not found" });
    }

    const chat = await SupportChatModel.findOneAndUpdate(
      { userId: riderId },
      {
        $push: {
          messages: {
            sender: effectiveSender,
            text,
            timestamp: new Date()
          }
        },
        $set: {
          lastMessageAt: new Date(),
          status: 'open'
        }
      },
      { upsert: true, new: true }
    );

    if (effectiveSender === 'admin') {
      // 1. Notify User/Driver that Admin replied
      // Yahan role detect karna hoga (agar aapke chat model mein role store hai toh wahan se lein)
      await sendHybridPush({
        receiverId: riderId,
        role: "user", // Defaulting to user, change to "driver" if targeting driver
        title: "Support Team Replied 💬",
        body: text.length > 50 ? text.substring(0, 47) + "..." : text,
        url: "/support/chat"
      });
    } else {
      // 2. Notify Admins that a User sent a message
      const admins = await AdminModel.find({ deviceToken: { $ne: null } });
      admins.forEach(admin => {
        sendHybridPush({
          receiverId: admin._id,
          role: "admin",
          title: "Support Message 📩",
          body: `User: ${text.substring(0, 30)}...`,
          url: "/admin/support"
        });
      });
    }

    res.status(200).json({ success: true, chat });
  } catch (error) {
    console.error("CHAT_SEND_ERROR:", error.message);
    res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
  }
};


// 2. Fetch Chat History (Polling)
export const getChatHistory = async (req, res) => {
  try {
    const userId = req.query.userId || req.user._id;
    const chat = await SupportChatModel.findOne({ userId });
    res.status(200).json({ success: true, chat });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 3. Admin: Get all active help requests
export const adminGetActiveChats = async (req, res) => {
  try {
    const chats = await SupportChatModel.find({ status: 'open' })
      .populate('userId', 'fullName phone')
      .sort({ lastMessageAt: -1 });
    res.status(200).json({ success: true, chats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};



export const adminSearchUser = async (req, res) => {
  try {
    const { phone } = req.query;

    if (!phone) {
      return res.status(400).json({ success: false, message: "Phone number is required" });
    }

    // 1. Find User Profile
    const user = await UserModel.findOne({ phone: phone });

    if (!user) {
      return res.status(404).json({ success: false, message: "No user found with this number" });
    }

    // 2. Fetch User Stats (Completed Rides)
    const rideCount = await RideModel.countDocuments({ user: user._id, status: 'completed' });

    // 3. Fetch All Complaints and Issues (Support Tickets)
    // This includes 'App Issue', 'Driver Behavior', 'Overcharged', etc.
    const supportHistory = await SupportTicketModel.find({ userId: user._id })
      .sort({ createdAt: -1 });

    // 4. Group them for the Admin UI (Optional but helpful)
    const complaints = supportHistory.filter(t =>
      ['Driver Behavior', 'Overcharged', 'Route Issue', 'Safety'].includes(t.category)
    );
    const generalIssues = supportHistory.filter(t =>
      ['App Issue', 'Payment', 'Other'].includes(t.category)
    );

    res.status(200).json({
      success: true,
      user: {
        ...user._doc,
        totalCompletedRides: rideCount,
        complaints: complaints,       // Ride-specific complaints
        generalIssues: generalIssues, // Technical/App issues
        fullSupportHistory: supportHistory // Every ticket ever raised
      }
    });
  } catch (error) {
    console.error("ADMIN_SEARCH_ERROR:", error.message);
    res.status(500).json({ success: false, message: "Server error during user search" });
  }
};


export const adminGetResolvedHistory = async (req, res) => {
  try {
    // Find chats where status is 'closed'
    const chats = await SupportChatModel.find({ status: 'closed' })
      .populate('userId', 'fullName phone walletBalance createdAt')
      .sort({ updatedAt: -1 }); // Show most recently resolved first

    res.status(200).json({ success: true, chats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const adminResolveTicket = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body; // The response message from Admin

    const ticket = await SupportTicketModel.findByIdAndUpdate(
      id,
      {
        status: 'resolved',
        adminNotes: notes,
        resolvedAt: Date.now()
      },
      { new: true }
    );

    if (!ticket) return res.status(404).json({ success: false, message: "Ticket not found" });

    await sendHybridPush({
      receiverId: ticket.userId,
      role: "user",
      title: "Issue Resolved ✅",
      body: `Your ticket regarding '${ticket.category}' has been resolved. Notes: ${notes}`,
      url: "/support"
    });

    res.status(200).json({ success: true, message: "Issue resolved successfully", ticket });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Admin: Get all support tickets (With Pagination)
export const adminGetAllTickets = async (req, res) => {
  try {
    const { status, page = 1, limit = 50 } = req.query;
    const filter = status ? { status } : {};

    const skip = (page - 1) * limit;
    const totalTickets = await SupportTicketModel.countDocuments(filter);

    const tickets = await SupportTicketModel.find(filter)
      .populate('userId', 'fullName phone')
      .populate('rideId', 'pickup drop fare status')
      .populate({
        path: "rideId",
        select: "pickup drop fare status driver",
        populate: {
          path: "driver",
          select: "fullName phone"
        }
      })

      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      tickets,
      pagination: {
        total: totalTickets,
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalTickets / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};




export const driverGetTickets = async (req, res) => {
  try {
    // 1. Get Driver ID from the auth middleware
    // Note: Ensure your driverAuth middleware sets req.user or req.driver
    const driverId = req.user?._id || req.driver?._id;

    // 2. Find all Ride IDs where this driver was assigned
    const driverRides = await RideModel.find({ driver: driverId }).select("_id");
    const rideIds = driverRides.map(r => r._id);

    // 3. Find complaints linked to those specific rides
    const complaints = await SupportTicketModel.find({
      rideId: { $in: rideIds },
      // Optional: If you only want to show specific categories to the driver
      category: { $in: ['Driver Behavior', 'Overcharged', 'Route Issue', 'Safety', 'Late Arrival'] }
    })
      .populate("rideId", "_id fare status createdAt")
      .sort({ createdAt: -1 })
      .lean();

    // 4. Format data and STRICTLY HIDE USER DETAILS
    const formatted = complaints.map(c => ({
      _id: c._id,
      category: c.category,
      description: c.description,
      status: c.status,
      createdAt: c.createdAt,
      ride: {
        id: c.rideId?._id,
        fare: c.rideId?.fare,
        date: c.rideId?.createdAt
      },
      // Privacy Shield: Data is hidden from the Driver
      reportedBy: {
        name: "Verified Rider",
        phone: "Identity Redacted",
        avatar: null
      }
    }));

    res.status(200).json({
      success: true,
      totalComplaints: formatted.length,
      complaints: formatted
    });

  } catch (error) {
    console.error("DRIVER_GET_TICKETS_ERROR:", error.message);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};



export const getActiveChats = async (req, res) => {
  try {
    const chats = await SupportChatModel.find({ status: "open" })
      .populate({
        path: "userId",
        select: "fullName phone",
        model: "Driver" // 🔒 Explicit model
      })
      .sort({ lastMessageAt: -1 });

    // Remove deleted / invalid drivers
    const validChats = chats.filter(chat => chat.userId);

    res.status(200).json({
      success: true,
      chats: validChats
    });
  } catch (error) {
    console.error("GET_ACTIVE_CHATS_ERROR:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch active chats"
    });
  }
};


// Add/Update this in your controller file
export const adminGetResolvedDriverChats = async (req, res) => {
  try {
    // Find chats where status is 'closed'
    const chats = await SupportChatModel.find({ status: 'closed' })
      .populate({
        path: "userId",
        select: "fullName phone",
        model: "Driver" // Explicitly target the Driver model as per your requirements
      })
      .sort({ updatedAt: -1 });

    // Filter out any chats where the driver profile might have been deleted
    const validChats = chats.filter(chat => chat.userId);

    res.status(200).json({
      success: true,
      chats: validChats
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};