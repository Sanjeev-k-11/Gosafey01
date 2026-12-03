
import mongoose from "mongoose";
import EmergencyContactModel from "../Models/EmergencyContactModel.js";
import PanicAlertModel from "../Models/PanicAlertModel.js";
import RideModel from "../Models/RideModel.js";
import SafetySettingsModel from "../Models/SafetySettingsModel.js";
import UserModel from '../Models/UserModel.js'
import twilio from 'twilio'
import { sendHybridPush } from "../utils/pushNotifier.js";
import AdminModel from "../Models/AdminModel.js";
import axios from "axios";

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);



export const addContact = async (req, res) => {
  try {
    const userId = req.user._id;
    const { name, phone, relation, priority, isPanicWhitelisted } = req.body;

    // Check limit (e.g., max 5 contacts)
    const count = await EmergencyContactModel.countDocuments({ userId, isActive: true });
    if (count >= 5) {
      return res.status(400).json({ success: false, message: "Limit reached. Max 5 contacts allowed." });
    }

    const contact = await EmergencyContactModel.create({
      userId,
      name,
      phone,
      relation,
      priority: priority || 1,
      isPanicWhitelisted: isPanicWhitelisted !== undefined ? isPanicWhitelisted : true,
      panicCallOrder: count + 1 // Set order based on current count
    });

    res.status(201).json({ success: true, contact });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getContacts = async (req, res) => {
  try {
    const contacts = await EmergencyContactModel.find({
      userId: req.user._id,
      isActive: true
    }).sort({ priority: 1 });

    res.status(200).json({ success: true, contacts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteContact = async (req, res) => {
  try {
    const { id } = req.params;
    await EmergencyContactModel.findOneAndUpdate(
      { _id: id, userId: req.user._id },
      { isActive: false }
    );
    res.status(200).json({ success: true, message: "Contact removed" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const getSafetySettings = async (req, res) => {
  try {
    let settings = await SafetySettingsModel.findOne({ userId: req.user._id });

    if (!settings) {
      settings = await SafetySettingsModel.create({ userId: req.user._id });
    }

    res.status(200).json({ success: true, settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateSafetySettings = async (req, res) => {
  try {
    const settings = await SafetySettingsModel.findOneAndUpdate(
      { userId: req.user._id },
      { $set: req.body },
      { new: true, upsert: true }
    );
    res.status(200).json({ success: true, settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const sendWhatsAppSOS = async (phone, variables) => {
  try {
    await axios.post(
      "https://www.fast2sms.com/dev/whatsapp",
      {
        numbers: phone,
        message_id: 13985, // ✅ YOUR SOS TEMPLATE ID
        variables_values: variables
      },
      {
        headers: {
          authorization: process.env.FAST2SMS_API_KEY,
          "Content-Type": "application/json"
        }
      }
    );

    console.log("✅ WhatsApp Sent:", phone);

  } catch (err) {
    console.error("❌ Fast2SMS Error:",
      err.response?.data || err.message
    );
  }
};

export const triggerPanicAlert = async (req, res) => {
  try {
    const userId = req.user._id;
    const { longitude, latitude } = req.body;

    if (longitude == null || latitude == null) {
      return res.status(400).json({
        success: false,
        message: "Missing location coordinates"
      });
    }

    const timestamp = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
    });

    // 1️⃣ Get User
    const user = await UserModel.findById(userId);
    if (!user) throw new Error("User not found");

    // 2️⃣ Get Active Ride
    const activeRide = await RideModel.findOne({
      user: userId,
      status: { $in: ["accepted", "arrived", "ongoing"] },
    }).populate("driver", "fullName phone");

    // 3️⃣ Save Panic Event
    const panicEvent = await PanicAlertModel.create({
      userId,
      rideId: activeRide ? activeRide._id : null,
      location: {
        type: "Point",
        coordinates: [parseFloat(longitude), parseFloat(latitude)],
      },
      status: "active",
    });

    // 4️⃣ Get Emergency Contacts
    const contactsToAlert = await EmergencyContactModel.find({
      userId,
      isActive: true,
      isPanicWhitelisted: true,
    });

    // 5️⃣ Admin Push Notification
    try {
      const admins = await AdminModel.find({ deviceToken: { $ne: null } });

      admins.forEach(admin => {
        sendHybridPush({
          receiverId: admin._id,
          role: "admin",
          title: "CRITICAL SOS ALERT",
          body: `User ${user.fullName} triggered emergency.`,
          url: "/admin/dashboard",
          data: { alertId: panicEvent._id.toString() }
        });
      });

    } catch (pushErr) {
      console.error("Push Error:", pushErr.message);
    }

    // 6️⃣ Send WhatsApp via Fast2SMS
    if (contactsToAlert.length > 0) {

      const googleMapsLink =
        `https://www.google.com/maps?q=${latitude},${longitude}`;

      const rideDetails = activeRide
        ? `Ride ID ${activeRide._id} Driver ${activeRide.driver?.fullName || "Unassigned"} Phone ${activeRide.driver?.phone || "N/A"}`
        : "No active ride tracked";

      for (const contact of contactsToAlert) {

        let formattedPhone = contact.phone.toString();

        // Ensure Indian format 91XXXXXXXXXX
        if (!formattedPhone.startsWith("91")) {
          formattedPhone = `91${formattedPhone.replace(/^0+/, "")}`;
        }

        // ⚠ IMPORTANT: No commas inside values
        const variables = [
          user.fullName,
          user.phone,
          timestamp,
          googleMapsLink,
          rideDetails
        ].join("|");

        await sendWhatsAppSOS(formattedPhone, variables);
      }
    }

    return res.status(201).json({
      success: true,
      message: "SOS Dispatched Successfully"
    });

  } catch (error) {
    console.error("🚨 SOS Controller Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error"
    });
  }
};



export const requestAudioPermission = async () => {
  try {
    // This triggers the real browser popup
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    // We stop the stream immediately because we only wanted to verify 
    // that the user has granted permission for future rides.
    stream.getTracks().forEach(track => track.stop());
    return true;
  } catch (err) {
    console.error("Mic Permission Error:", err);
    toast.error("Microphone access was denied. Please enable it in browser settings.");
    return false;
  }
};

export const toggleSetting = async (field) => {
  const currentVal = settings[field];

  if (field === 'audioRecordingEnabled' && !currentVal) {
    const isGranted = await requestAudioPermission();
    if (!isGranted) return; // Stop if they click "Block"
  }

  if (field === 'autoShareTrips' && !currentVal) {
    if (contacts.length === 0) {
      toast.error("Please add at least one emergency contact before enabling auto-share.");
      return;
    }
  }

  const newVal = !currentVal;
  setSettings(prev => ({ ...prev, [field]: newVal }));

  try {
    await authAxios.patch('/safety/settings', { [field]: newVal });
    toast.success(`${field === 'audioRecordingEnabled' ? 'Audio' : 'Auto-share'} security enabled`);
  } catch (err) {
    toast.error("Failed to sync settings with server");
    // Revert UI on failure
    setSettings(prev => ({ ...prev, [field]: currentVal }));
  }
};


// Controllers/safetyController.js

// @desc    Admin: Get all active panic alerts for the dashboard
export const adminGetActivePanicAlerts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 40; // Show 6 alerts per page
    const skip = (page - 1) * limit;

    const totalAlerts = await PanicAlertModel.countDocuments({ status: 'active' });

    const alerts = await PanicAlertModel.find({ status: 'active' })
      .populate('userId', 'fullName phone')
      .populate({
        path: 'rideId',
        populate: { path: 'driver', select: 'fullName phone vehicle' }
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      alerts,
      totalPages: Math.ceil(totalAlerts / limit),
      currentPage: page
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update existing triggerPanicAlert to return more details for the file log
export const triggerPanicAlerts = async (req, res) => {
  try {
    const userId = req.user._id;
    const { longitude, latitude } = req.body;

    // 1. Check for Active Ride and Populate Driver (with deviceToken for push)
    const activeRide = await RideModel.findOne({
      user: userId,
      status: { $in: ["accepted", "arrived", "ongoing"] }
    }).populate('driver', 'fullName phone deviceToken');

    // 2. Save panic event to DB
    const panicEvent = await PanicAlertModel.create({
      userId,
      rideId: activeRide ? activeRide._id : null,
      location: { type: "Point", coordinates: [longitude, latitude] },
      status: 'active'
    });

    /* ================= 🔥 PUSH NOTIFICATIONS ================= */

    // A. Notify All Admins
    const admins = await AdminModel.find({ deviceToken: { $ne: null } });
    admins.forEach(admin => {
      sendHybridPush({
        receiverId: admin._id,
        role: "admin",
        title: "🚨 SOS EMERGENCY ALERT",
        body: `Rider ${req.user.fullName} is in danger! Check live location now.`,
        url: "/admin/dashboard", // Admin panel ka panic tracking page
        data: { alertId: panicEvent._id.toString() }
      });
    });

    // B. Notify Assigned Driver (if any)
    if (activeRide && activeRide.driver) {
      sendHybridPush({
        receiverId: activeRide.driver._id,
        role: "driver",
        title: "⚠️ SECURITY ALERT",
        body: "Your current rider has triggered an SOS. Stay on route and await instructions.",
        url: "/driver/dashboard"
      });
    }
    /* ========================================================= */

    // Data for local logging/file saving on frontend
    const logData = {
      alertId: panicEvent._id,
      user: req.user.fullName,
      phone: req.user.phone,
      location: { lat: latitude, lng: longitude },
      rideId: activeRide ? activeRide._id : "No active ride",
      driver: activeRide ? (activeRide.driver?.fullName || "Unassigned") : "N/A",
      time: new Date().toLocaleString()
    };

    res.status(201).json({
      success: true,
      message: "SOS Dispatched. Security team notified.",
      logData
    });
  } catch (error) {
    console.error("SOS_TRIGGER_ERROR:", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Controllers/safetyController.js

export const resolvePanicAlert = async (req, res) => {
  try {
    const { id } = req.params;
    const alert = await PanicAlertModel.findByIdAndUpdate(
      id,
      { status: 'resolved', resolvedAt: new Date() },
      { new: true }
    );

    if (!alert) return res.status(404).json({ success: false, message: "Alert not found" });

    await sendHybridPush({
      receiverId: alert.userId,
      role: "user",
      title: "SOS Resolved ✅",
      body: "Your emergency alert has been marked as resolved by our security team.",
      url: "/dashboard"
    });
    res.status(200).json({ success: true, message: "Emergency resolved", alert });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};