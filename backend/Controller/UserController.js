import UserModel from "../Models/UserModel.js";
import jwt from "jsonwebtoken";
import SavedLocationModel from "../Models/SavedLocationModel.js";
import AdminSetting from "../Models/AdminSettingModel.js";
import { sendHybridPush } from "../utils/pushNotifier.js";
import RideModel from "../Models/RideModel.js";
import axios from "axios";


const JWT_SECRET = process.env.JWT_SECRET || "Mednovarapido";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "365d";

const signToken = (id) => {
  return jwt.sign({ id }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
};

const loginUser = async (req, res) => {
  const { phone, otp, deviceToken } = req.body;

  try {
    const user = await UserModel.findOne({ phone });

    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.loginOtp != otp || user.otpExpires < Date.now()) {
      return res.status(401).json({ message: "Invalid or expired OTP" });
    }

    user.loginOtp = null;
    user.otpExpires = null;

    let restorationMessage = "Login successful";

    if (user.isDeleted) {
      const days30 = 30 * 24 * 60 * 60 * 1000;

      if (Date.now() - new Date(user.deleteRequestedAt) <= days30) {
        user.isDeleted = false;
        user.deleteRequestedAt = null;
        restorationMessage = "Account restored successfully";
      } else {
        return res.status(403).json({ message: "Account permanently deleted" });
      }
    }

    user.isPhoneVerified = true;
    if (deviceToken) user.deviceToken = deviceToken;

    await user.save();

    const token = signToken(user._id);

    res.json({
      success: true,
      message: restorationMessage,
      token,
      data: { user }
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const sendOtp = async (req, res) => {
  const { fullName, phone } = req.body;

  try {
    let user = await UserModel.findOne({ phone });

    if (user && user.isBlocked) {
      return res.status(403).json({
        status: "fail",
        message: "This mobile number is restricted."
      });
    }

    if (!user) {
      user = await UserModel.create({ fullName, phone });
    }

    const otp = Math.floor(100000 + Math.random() * 900000);

    user.loginOtp = otp;
    user.otpExpires = Date.now() + 10 * 60 * 1000;
    await user.save();

    await axios.post("https://www.fast2sms.com/dev/whatsapp", {
      numbers: phone,
      message_id: 13720,   // YOUR TEMPLATE MESSAGE ID
      variables_values: otp.toString()
    },
      {
        headers: {
          authorization: process.env.FAST2SMS_API_KEY,
          "Content-Type": "application/json"
        }
      }
    );

    res.json({
      success: true,
      message: "OTP sent via WhatsApp"
    });

  } catch (error) {
    console.log(error.response?.data);
    res.status(500).json({ error: "OTP sending failed" });
  }
};
const checkUser = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({
        status: "fail",
        message: "Phone number required"
      });
    }

    const user = await UserModel.findOne({ phone });

    res.status(200).json({
      status: "success",
      exists: !!user   // true or false
    });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

const getProfile = async (req, res) => {
  res.status(200).json({
    status: "success",
    data: req.user
  });
};
const updateProfile = async (req, res) => {
  try {
    const { fullName, email } = req.body;

    const user = await UserModel.findByIdAndUpdate(
      req.user._id,
      { fullName, email },
      { new: true, runValidators: true }
    );

    res.status(200).json({ status: "success", data: user });
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

// @desc    Get User Dashboard Stats (Wallet, Distance, Rides)
// @route   GET /user/dashboard-stats
const getUserDashboardStats = async (req, res) => {
  try {
    const userId = req.user._id;

    // 1. Fetch last 3 rides for Recent Activity
    const recentTrips = await RideModel.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(3);

    // 2. Aggregate Stats (Total Distance & Ride Count)
    const stats = await RideModel.aggregate([
      { $match: { user: userId, status: "completed" } },
      {
        $group: {
          _id: null,
          totalDistance: { $sum: "$distanceKm" },
          totalRides: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        walletBalance: req.user.walletBalance || 0,
        totalRides: stats[0]?.totalRides || 0,
        totalDistance: stats[0]?.totalDistance || 0,
        recentTrips
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add or Update a saved location
const addSavedLocation = async (req, res) => {
  try {
    const { type, label, address, coords } = req.body;
    const userId = req.user._id;

    // Logic: If user is saving 'home' or 'work', overwrite the old one
    if (type === 'home' || type === 'work') {
      await SavedLocationModel.findOneAndDelete({ userId, type });
    }

    const newLocation = await SavedLocationModel.create({
      userId,
      type,
      label: type === 'other' ? label : type.charAt(0).toUpperCase() + type.slice(1),
      address,
      coords
    });

    res.status(201).json({ success: true, data: newLocation });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all saved locations for a user
const getSavedLocations = async (req, res) => {
  try {
    const locations = await SavedLocationModel.find({ userId: req.user._id });
    res.status(200).json({ success: true, data: locations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a location by its own ID
const deleteSavedLocation = async (req, res) => {
  try {
    const { locationId } = req.params;
    await SavedLocationModel.findOneAndDelete({ _id: locationId, userId: req.user._id });
    res.status(200).json({ success: true, message: "Location deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// Send OTP for account deletion
// const sendDeletionOtp = async (req, res) => {
//   try {
//     const { phone } = req.user; // Get from Auth Middleware

//     await client.verify.v2
//       .services(process.env.TWILIO_VERIFY_SERVICE_SID)
//       .verifications.create({ to: `+91${phone}`, channel: "sms" });

//     res.status(200).json({ 
//       status: "success", 
//       message: "Termination OTP sent to your registered number." 
//     });
//   } catch (error) {
//     res.status(500).json({ status: "error", message: error.message });
//   }
// };

// Verify OTP and set to Deactivation State
// const verifyAndDeactivate = async (req, res) => {
//   const { otp } = req.body;
//   const userId = req.user._id;

//   try {
//     const verification = await client.verify.v2
//       .services(process.env.TWILIO_VERIFY_SERVICE_SID)
//       .verificationChecks.create({ to: `+91${req.user.phone}`, code: otp });

//     if (verification.status !== "approved") {
//       return res.status(401).json({ status: "fail", message: "Invalid Security Code" });
//     }

//     // Set status to pending_deletion and store current time
//     await UserModel.findByIdAndUpdate(userId, {
//       accountStatus: "pending_deletion",
//       deletionRequestedAt: new Date(),
//       deviceToken: null // Logout user
//     });

//     res.status(200).json({
//       status: "success",
//       message: "Account deactivated. Record will be purged in 30 days if you don't login."
//     });
//   } catch (error) {
//     res.status(500).json({ status: "error", message: error.message });
//   }
// };



const sendDeletionOtp = async (req, res) => {
  try {
    const { phone } = req.user;

    const otp = Math.floor(100000 + Math.random() * 900000);

    await UserModel.findByIdAndUpdate(req.user._id, {
      deleteOtp: otp,
      deleteOtpExpires: Date.now() + 10 * 60 * 1000
    });

    await axios.post(
      "https://www.fast2sms.com/dev/whatsapp",
      {
        numbers: "91" + phone,
        message_id: 13720,
        variables_values: otp.toString()
      },
      {
        headers: {
          authorization: process.env.FAST2SMS_API_KEY,
          accept: "application/json",
          "Content-Type": "application/json"
        }
      }
    );

    res.json({ success: true, message: "Deletion OTP sent" });

  } catch (err) {
    console.log(err.response?.data);
    res.status(500).json({ error: "Deletion OTP failed" });
  }
};

const verifyAndDeactivate = async (req, res) => {
  try {
    const { otp } = req.body;

    const user = await UserModel.findById(req.user._id);

    if (!user || user.deleteOtp != otp || user.deleteOtpExpires < Date.now()) {
      return res.status(401).json({ message: "Invalid or expired OTP" });
    }

    user.deleteOtp = null;
    user.deleteOtpExpires = null;
    user.isDeleted = true;
    user.deleteRequestedAt = new Date();
    user.deviceToken = null;

    await user.save();

    await sendHybridPush({
      receiverId: user._id,
      role: "user",
      title: "Account Deactivated ⚠️",
      body: "Your account is scheduled for deletion. You have 30 days to restore it.",
      url: "/login"
    });

    res.json({
      success: true,
      message: "Account deactivated. You can restore within 30 days."
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// 1. Get all suspicious users for Admin Dashboard
// Controllers/FraudController.js

const getFraudulentUsers = async (req, res) => {
  try {
    // 1. Database se settings nikalein
    let settings = await AdminSetting.findOne();
    if (!settings) {
      settings = await AdminSetting.create({ autoBlockEnabled: false });
    }

    // 2. Fraudulent users nikalein
    const users = await UserModel.find({
      $or: [
        { fraudScore: { $gt: 0 } },
        { isBlocked: true }
      ]
    }).sort({ fraudScore: -1 });

    res.status(200).json({
      success: true,
      data: users,
      autoBlockStatus: settings.autoBlockEnabled // Yeh bhejni zaroori hai
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 2. Toggle Auto-Block Setting
const toggleAutoBlock = async (req, res) => {
  try {
    const { enabled } = req.body;
    let settings = await AdminSetting.findOne();
    if (!settings) settings = new AdminSetting();

    settings.autoBlockEnabled = enabled;
    await settings.save();

    res.status(200).json({ success: true, autoBlockEnabled: settings.autoBlockEnabled });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 3. Manual Block/Unblock
const updateBlockStatus = async (req, res) => {
  try {
    const { userId, isBlocked, reason } = req.body;

    const user = await UserModel.findByIdAndUpdate(
      userId,
      {
        isBlocked,
        blockReason: isBlocked ? reason : "",
        // If unblocking, maybe reduce fraud score slightly
        fraudScore: isBlocked ? 100 : 0
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    await sendHybridPush({
      receiverId: user._id,
      role: "user",
      title: isBlocked ? "Account Suspended 🚫" : "Account Reactivated ✅",
      body: isBlocked
        ? `Your account has been blocked: ${reason}`
        : "Your account has been restored. You can now book rides.",
      url: "/dashboard"
    });

    res.status(200).json({ success: true, message: `User ${isBlocked ? 'Blocked' : 'Unblocked'}`, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


const reportSuspiciousActivity = async (userId, reason, weight) => {
  const user = await UserModel.findById(userId);
  const settings = await AdminSetting.findOne();

  if (!user) return;

  user.fraudScore += weight;
  user.suspiciousActivityLog.push({ reason, timestamp: new Date() });

  // Auto-Block Logic
  if (settings?.autoBlockEnabled && user.fraudScore >= settings.fraudThreshold) {
    user.isBlocked = true;
    user.blockReason = "Auto-blocked due to high fraud score: " + reason;

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    await sendHybridPush({
      receiverId: user._id,
      role: "user",
      title: "Security Alert 🛡️",
      body: "Your account has been restricted due to multiple suspicious activities.",
      url: "/help"
    });

  }

  await user.save();
};


const updateLocationAddress = async (req, res) => {
  try {
    const { address, coords } = req.body;
    await UserModel.findByIdAndUpdate(req.user._id, { 
      currentAddress: address,
      lastLocation: coords 
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
export {
  checkUser, loginUser, sendOtp, updateProfile, getProfile, getUserDashboardStats, deleteSavedLocation, getSavedLocations, addSavedLocation,
  sendDeletionOtp, verifyAndDeactivate, getFraudulentUsers, updateBlockStatus, toggleAutoBlock, reportSuspiciousActivity, updateLocationAddress
}