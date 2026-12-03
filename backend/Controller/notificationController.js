import webpush from 'web-push';
import PushSubscription from '../Models/PushSubscriptionModel.js';
import NotificationSettings from '../Models/NotificationSettingsModel.js'; // Ensure this is imported
import dotenv from 'dotenv';
import RidePreferenceModel from '../Models/RidePreferenceModel.js';
import RideModel from "../Models/RideModel.js";
import mongoose from "mongoose";

 import EmergencyContactModel from "../Models/EmergencyContactModel.js";
import PanicAlertModel from "../Models/PanicAlertModel.js";
import SafetySettingsModel from "../Models/SafetySettingsModel.js";
import UserModel from '../Models/UserModel.js';
import DriverModel from '../Models/DriverModel.js';
import AdminModel from '../Models/AdminModel.js';
import { sendHybridPush } from '../utils/pushNotifier.js';
 import axios from "axios";
 dotenv.config();

// 1. VAPID Configuration
const publicVapidKey = process.env.VAPID_PUBLIC_KEY;
const privateVapidKey = process.env.VAPID_PRIVATE_KEY;

if (publicVapidKey && privateVapidKey) {
  webpush.setVapidDetails(
    process.env.VAPID_EMAIL || 'mailto:support@yourdomain.com',
    publicVapidKey,
    privateVapidKey
  );
}

export const sendPushNotification = async (userId, payload) => {
  try {
    // Corrected model name: PushSubscription
    const subs = await PushSubscription.find({ userId });
    
    if (!subs || subs.length === 0) return;

    const pushPromises = subs.map(sub => 
      webpush.sendNotification(sub.subscription, JSON.stringify(payload))
        .catch(err => {
            // If subscription is 410 (Gone) or 404 (Not Found), remove it from DB
            if (err.statusCode === 410 || err.statusCode === 404) {
                return PushSubscription.deleteOne({ _id: sub._id });
            }
            console.error("Single device push error:", err.message);
        })
    );

    await Promise.all(pushPromises);
  } catch (error) {
    console.error("Push delivery system error:", error);
  }
};

 
export const subscribeUserDevice = async (req, res) => {
  try {
    const { subscription } = req.body;
    const userId = req.user?._id ||  req.driver?._id;
    if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

    if (!subscription || !subscription.endpoint) {
        return res.status(400).json({ success: false, message: "Invalid subscription object" });
    }

    // Check if this specific browser endpoint is already saved for this user
    const existingSub = await PushSubscription.findOne({ 
        userId, 
        "subscription.endpoint": subscription.endpoint 
    });

    if (!existingSub) {
      await PushSubscription.create({ userId, subscription });
    }

    res.status(201).json({ success: true, message: "Device synced for real-time alerts" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}; 
 
 
export const getNotification = async (req, res) => {
  try {
    const userId = req.user._id;
    
    // Find in NotificationSettings collection
    const data = await SafetySettingsModel.findOne({ userId });

    res.json({
      success: true,
      settings: data || {
        rideUpdates: false,
        driverArrival: false,
        walletAlerts: false,
        promotions: false,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error fetching settings" });
  }
};

export const updateNotification = async (req, res) => {
  try {
    const userId = req.user._id;
    // req.body is { rideUpdates: true, driverArrival: true, ... }
    const settingsUpdates = req.body; 

    const updated = await SafetySettingsModel.findOneAndUpdate(
      { userId },
      { 
        $set: { 
          notificationSettings: settingsUpdates // This puts the payload into the sub-object
        } 
      },
      { new: true, upsert: true }
    );

    // Return the whole document (frontend will extract notificationSettings)
    res.json({ success: true, settings: updated });
  } catch (err) {
    console.error("Update Error:", err);
    res.status(500).json({ success: false, message: "Error saving settings" });
  }
};



export const getNotificationSettings = async (req, res) => {
  try {
    const userId = req.user._id;
    let settings = await NotificationSettings.findOne({ userId });

    if (!settings) {
      settings = await NotificationSettings.create({
        userId,
        rideUpdates: true,
        driverArrival: true,
        promotions: false,
        walletAlerts: true,
        appUpdates: true,
      });
    }

    res.status(200).json({ success: true, settings });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch settings" });
  }
};
 
export const updateNotificationSettings = async (req, res) => {
  try {
    const userId = req.user._id;
    const settings = await NotificationSettings.findOneAndUpdate(
      { userId },
      { $set: req.body },
      { new: true, upsert: true }
    );

    res.status(200).json({ success: true, settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
 
// export const testPushNotification = async (req, res) => {
//   try {
//     const payload = {
//       title: "System Alert 🛡️",
//       message: "Real-time push notifications are working correctly!",
//       url: "/dashboard"
//     };
    
//     await sendPushNotification(req.user._id, payload);
//     res.json({ success: true, message: "Test notification sent" });
//   } catch (error) {
//     res.status(500).json({ success: false, message: error.message });
//   }
// };


// Is payload structure ko use karein
export const testPushNotification = async (req, res) => {
  try {
    const payload = {
      title: "Ride Alert 🛡️",
      body: "Aapki ride start ho chuki hai!",
      icon: "https://your-domain.com/logo.png", 
      badge: "https://your-domain.com/badge.png", 
      data: {
        url: "/bookride", 
      },
      vibrate: [200, 100, 200] 
    };
    
    await sendPushNotification(req.user._id, payload);
    res.json({ success: true, message: "Test notification sent" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getRidePreferences = async (req, res) => {
  try {
    const userId = req.user._id;

    let preferences = await RidePreferenceModel.findOne({ userId });

    // Auto-create defaults if first time visiting the page
    if (!preferences) {
      preferences = await RidePreferenceModel.create({ userId });
    }

    res.status(200).json({
      success: true,
      preferences,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
 
export const updateRidePreferences = async (req, res) => {
  try {
    const userId = req.user._id;
    const updateData = req.body;

    const preferences = await RidePreferenceModel.findOneAndUpdate(
      { userId },
      { $set: updateData },
      { new: true, upsert: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: "Ride preferences updated",
      preferences,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};



export const addDriverContact = async (req, res) => {
  try {
    if (!req.driver) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: driver not found"
      });
    }

    const { name, phone, relation } = req.body;

    if (!name || !phone || !relation) {
      return res.status(400).json({
        success: false,
        message: "All fields are required"
      });
    }

    const contact = await EmergencyContactModel.create({
      userId: req.driver._id,
      name,
      phone,
      relation,
      isActive: true
    });

    return res.status(201).json({
      success: true,
      contact
    });

  } catch (error) {
    console.error("ADD CONTACT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

 
export const getDriverContacts = async (req, res) => {
  try {
    const contacts = await EmergencyContactModel.find({ 
      userId: req.driver._id, 
      isActive: true 
    });
    res.status(200).json({ success: true, contacts });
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
        message_id: 13985, // Your Driver SOS Template ID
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

 

export const triggerDriverPanic = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const driverId = req.driver?._id;
    const { longitude, latitude } = req.body;

    // ✅ SAFER VALIDATION (fix 0 bug)
    if (longitude == null || latitude == null) {
      throw new Error("Location coordinates are missing");
    }

    // 1️⃣ Get Driver
    const driver = await DriverModel.findById(driverId);
    if (!driver) throw new Error("Driver not found");

    // 2️⃣ Identify Active Ride
    const activeRide = await RideModel.findOne({
      driver: driverId,
      status: { $in: ["accepted", "arrived", "ongoing"] }
    }).populate("user", "fullName phone");

    // 3️⃣ Save Panic Event
    const panicEvent = await PanicAlertModel.create([{
      userId: driverId,
      userType: "driver",
      rideId: activeRide ? activeRide._id : null,
      location: {
        type: "Point",
        coordinates: [
          parseFloat(longitude),
          parseFloat(latitude)
        ]
      },
      status: "active"
    }], { session });

    // 4️⃣ Timestamp (India)
    const timestamp = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata"
    });

    // 5️⃣ Google Maps Link
    const googleMapsLink =
      `https://www.google.com/maps?q=${latitude},${longitude}`;

    // 6️⃣ Ride Details (No commas)
    const rideDetails = activeRide
      ? `RideID:${activeRide._id} Passenger:${activeRide.user.fullName} Phone:${activeRide.user.phone}`
      : "No active ride";

    // 7️⃣ Clean & Prepare Variables (PIPE separated)
    const clean = (text) =>
      text?.toString().replace(/[|]/g, "") || "";

    const variables = [
      clean(driver.fullName),
      clean(driver.phone),
      clean(timestamp),
      clean(googleMapsLink),
      clean(rideDetails)
    ].join("|");

    console.log("📦 WhatsApp Variables:", variables);

    // 8️⃣ Notify Admins (Push + WhatsApp)
    const admins = await AdminModel.find({
      deviceToken: { $ne: null }
    });

    for (const admin of admins) {

      // Push
      sendHybridPush({
        receiverId: admin._id,
        role: "admin",
        title: "🚨 DRIVER SOS ALERT",
        body: `Driver ${driver.fullName} triggered emergency.`,
        url: "/admin/dashboard",
        data: { alertId: panicEvent[0]._id.toString() }
      });

      // WhatsApp (if admin phone exists)
      if (admin.phone) {
        let adminPhone = admin.phone.toString();
        if (!adminPhone.startsWith("91")) {
          adminPhone =
            `91${adminPhone.replace(/^0+/, "")}`;
        }
        await sendWhatsAppSOS(adminPhone, variables);
      }
    }

    // 9️⃣ Notify Passenger (if active ride)
    if (activeRide?.user?.phone) {
      let passengerPhone =
        activeRide.user.phone.toString();

      if (!passengerPhone.startsWith("91")) {
        passengerPhone =
          `91${passengerPhone.replace(/^0+/, "")}`;
      }

      await sendWhatsAppSOS(passengerPhone, variables);
    }

    await session.commitTransaction();
    session.endSession();

    return res.status(201).json({
      success: true,
      message: "Driver SOS triggered successfully",
      alertId: panicEvent[0]._id
    });

  } catch (error) {

    await session.abortTransaction();
    session.endSession();

    console.error("🚨 Driver SOS Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Critical SOS System Error"
    });
  }
};
 

export const getDriverContactss = async (req, res) => {
  try {
    // 1. Check if middleware actually provided the driver object
    // If you use driverAuth, it's usually req.driver. If you use userAuth, it's req.user.
    const driverData = req.driver || req.user; 

    if (!driverData) {
      return res.status(401).json({ success: false, message: "Driver identity not found in request" });
    }

    const contacts = await EmergencyContactModel.find({ 
      userId: driverData._id, 
      isActive: true 
    }).sort({ createdAt: -1 });

    res.status(200).json({ success: true, contacts });
  } catch (error) {
    console.error("GET_CONTACTS_ERROR:", error); // This shows the real error in your terminal
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getDriverSafetySettings = async (req, res) => {
  try {
    const driverData = req.driver || req.user;

    if (!driverData) {
      return res.status(401).json({ success: false, message: "Driver identity not found" });
    }

    let settings = await SafetySettingsModel.findOne({ userId: driverData._id });
    
    if (!settings) {
      settings = await SafetySettingsModel.create({ 
        userId: driverData._id, 
        userType: 'driver' 
      });
    }

    res.status(200).json({ success: true, settings });
  } catch (error) {
    console.error("GET_SETTINGS_ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateDriverSafetySettings = async (req, res) => {
  try {
    const settings = await SafetySettingsModel.findOneAndUpdate(
      { userId: req.driver._id },
      { $set: req.body },
      { new: true, upsert: true }
    );
    res.status(200).json({ success: true, settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

 
 
export const adminGetPanicAlerts = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    // 1. Build Query
    let query = {};
    
    // Filter by status (active or resolved)
    if (status) query.status = status;

    // Search functionality (Regex search on Name, Phone, or Alert ID)
    if (search) {
      query.$or = [
        { "_id": mongoose.isValidObjectId(search) ? search : undefined },
        { "status": { $regex: search, $options: 'i' } }
      ];
      
      // Note: Searching inside populated fields requires a more complex aggregation 
      // or fetching IDs first. For simplicity, we search IDs and basic fields here.
    }

    // 2. Execute with Pagination
    const totalAlerts = await PanicAlertModel.countDocuments(query);
    const alerts = await PanicAlertModel.find(query)
      .populate('userId', 'fullName phone')
      .populate({
        path: 'rideId',
        populate: { path: 'user', select: 'fullName phone' }
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({ 
      success: true, 
      alerts,
      pagination: {
        total: totalAlerts,
        pages: Math.ceil(totalAlerts / limit),
        currentPage: Number(page)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const resolvePanicAlert = async (req, res) => {
  try {
    const { id } = req.params;
    const alert = await PanicAlertModel.findByIdAndUpdate(
      id,
      { status: 'resolved', resolvedAt: new Date() },
      { new: true }
    );
    res.status(200).json({ success: true, message: "Emergency marked as resolved", alert });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


 