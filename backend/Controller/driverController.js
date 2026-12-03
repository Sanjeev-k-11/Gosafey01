import jwt from "jsonwebtoken";
import DriverModel from "../Models/DriverModel.js";
import crypto from "crypto"; // Built-in Node.js module
import bcrypt from "bcrypt";
import axios from "axios";
import { uploadBufferToCloudinary } from "../config/cloudinary.js";

import PriceModel from "../Models/PriceModel.js";
import SettingsModel from "../Models/SettingsModel.js";
import { sendHybridPush } from "../utils/pushNotifier.js";


 const sendOtpDriver = async (req, res) => {
  try {
    const { phone, purpose } = req.body;

    if (!phone) return res.status(400).json({ success: false, message: "Phone number required" });

    // चेक करें क्या ये ड्राइवर पहले से डेटाबेस में है?
    const existingDriver = await DriverModel.findOne({ phone });

    // Prevent registration OTP request if driver is already registered (has password set)
    if (existingDriver && existingDriver.password && purpose !== "reset") {
      return res.status(400).json({ success: false, message: "Mobile number is already registered as a driver" });
    }

    const otp = Math.floor(100000 + Math.random() * 900000);

    let updateData = {
      driverOtp: otp,
      driverOtpExpires: Date.now() + 10 * 60 * 1000
    };

    // अगर ड्राइवर नया है, तो उसे एक Unique Temporary Plate Number दे दें
    // ताकि MongoDB 'duplicate null' एरर न दे
    if (!existingDriver) {
      updateData["vehicle.plateNumber"] = "TEMP_" + phone;
    }

    await DriverModel.findOneAndUpdate(
      { phone },
      { $set: updateData },
      { upsert: true, new: true }
    );

    // Fast2SMS API Call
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
          "Content-Type": "application/json"
        }
      }
    );

    res.json({ success: true, message: "OTP sent via WhatsApp" });

  } catch (err) {
    console.log("OTP ERROR:", err.response?.data || err.message);
    res.status(500).json({ success: false, message: "OTP failed" });
  }
};

const registerDriver = async (req, res) => {
  try {
    const {
      fullName,
      phone,
      email,
      vehicleType,
      vehicleModel,
      plateNumber,
      otp,
      password,
      termsAccepted,
      agreementVersion
    } = req.body;

    const files = req.files;

    // 1. Password validation
    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters"
      });
    }

    // 2. Agreement validation
    if (!termsAccepted || termsAccepted !== "true") {
      return res.status(400).json({
        success: false,
        message: "You must accept the Master Service Agreement"
      });
    }

    // 3. File validation
    if (!files || !files.license || !files.rcBook || !files.aadhar || !files.profilePhoto) {
      return res.status(400).json({
        success: false,
        message: "All documents and profile photo required"
      });
    }

    // 4. OTP verification (Fast2SMS DB OTP)
    const otpRecord = await DriverModel.findOne({
      phone,
      driverOtp: { $exists: true }
    });

    if (!otpRecord || otpRecord.driverOtp != otp || otpRecord.driverOtpExpires < Date.now()) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired OTP"
      });
    }

    // 5. Prevent double registration
    if (otpRecord.password) {
      return res.status(409).json({
        success: false,
        message: "Phone already registered"
      });
    }

    // 6. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 7. Upload documents
    const [licenseUrl, rcUrl, aadharUrl, profilePhotoUrl] = await Promise.all([
      uploadBufferToCloudinary(files.license[0].buffer, "driver_docs/license"),
      uploadBufferToCloudinary(files.rcBook[0].buffer, "driver_docs/rc"),
      uploadBufferToCloudinary(files.aadhar[0].buffer, "driver_docs/aadhar"),
      uploadBufferToCloudinary(files.profilePhoto[0].buffer, "driver_docs/profiles")
    ]);

    // 8. Update SAME OTP driver record
    otpRecord.fullName = fullName;
    otpRecord.email = email;
    otpRecord.password = hashedPassword;

    otpRecord.profilePhoto = {
      url: profilePhotoUrl,
      verified: false
    };

    otpRecord.vehicle = {
      type: vehicleType,
      model: vehicleModel,
      plateNumber: plateNumber ? plateNumber.toUpperCase() : ""
    };

    otpRecord.documents = {
      license: { url: licenseUrl, status: "pending" },
      rcBook: { url: rcUrl, status: "pending" },
      aadhar: { url: aadharUrl, status: "pending" }
    };

    otpRecord.legalAcceptance = {
      accepted: true,
      acceptedAt: new Date(),
      ipAddress: req.ip || "0.0.0.0",
      agreementVersion: agreementVersion || "v2026.02"
    };

    otpRecord.accountStatus = "pending";
    otpRecord.currentSessionId = crypto.randomUUID();

    // Clear OTP
    otpRecord.driverOtp = null;
    otpRecord.driverOtpExpires = null;

    await otpRecord.save();

    const driver = otpRecord;

    // 9. JWT
    const token = jwt.sign(
      { id: driver._id, role: "driver" },
      process.env.JWT_SECRET,
      { expiresIn: "90d" }
    );

    res.status(201).json({
      success: true,
      message: "Registration successful",
      token,
      sessionId: driver.currentSessionId
    });

  } catch (error) {
    console.error("REGISTRATION_ERROR:", error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};



const loginDriver = async (req, res) => {
  try {
    const { phone, password, deviceToken } = req.body;
    const driver = await DriverModel.findOne({ phone });
    if (!driver) return res.status(404).json({ success: false, message: "Driver not found" });
    const isMatch = await bcrypt.compare(password, driver.password);
    if (!isMatch) return res.status(401).json({ success: false, message: "Invalid credentials" });

    if (driver.accountStatus === "rejected") {
      return res.status(403).json({ success: false, message: "Your application was rejected. Please contact support." });
    }

    if (driver.isBlocked) {
      return res.status(403).json({
        success: false,
        message: `Your account is ${driver.blockType}ly blocked.`,
        reason: driver.blockReason || "No specific reason provided. Please contact the administrator.",
        blockType: driver.blockType
      });
    }

    if (deviceToken) driver.deviceToken = deviceToken;
    driver.currentSessionId = crypto.randomUUID();
    driver.lastActiveAt = new Date();
    await driver.save();

    const token = jwt.sign(
      { id: driver._id, role: "driver" },
      process.env.JWT_SECRET,
      { expiresIn: "90d" }
    );

    res.status(200).json({
      success: true,
      token,
      sessionId: driver.currentSessionId,
      driver
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


const resetPassword = async (req, res) => {
  try {
    const { phone, otp, newPassword } = req.body;

    const driver = await DriverModel.findOne({ phone });

    if (!driver || driver.driverOtp != otp || driver.driverOtpExpires < Date.now()) {
      return res.status(401).json({ success: false, message: "Invalid OTP" });
    }

    driver.password = await bcrypt.hash(newPassword, 10);
    driver.driverOtp = null;
    driver.driverOtpExpires = null;

    await driver.save();

    res.json({ success: true, message: "Password reset successful" });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const checkSession = async (req, res) => {
  try {
    // req.user is populated by your authMiddleware
    const driver = await DriverModel.findById(req.driver.id);

    // The frontend sends the sessionId it stored during login in the headers
    const clientSessionId = req.headers['x-session-id'];

    if (!driver || driver.currentSessionId !== clientSessionId) {
      // If the ID in DB is different from the one in the Captain's phone
      return res.status(200).json({ conflict: true });
    }

    res.status(200).json({ conflict: false });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// const getAllDrivers = async (req, res) => {
//   try {
//     const { status } = req.query;

//     const filter =
//       status && status !== "all"
//         ? { accountStatus: status }
//         : {};

//     const drivers = await DriverModel.find(filter).sort({ createdAt: -1 });

//     res.status(200).json({ success: true, drivers });
//   } catch (error) {
//     res.status(500).json({ success: false, message: error.message });
//   }
// };



// @desc    Get all drivers with advanced filters
// @route   GET /admin/drivers
const getAllDrivers = async (req, res) => {
  try {
    const { search, area, isBlocked, isOnline } = req.query;
    let query = {}; // Assuming you have a separate DriverModel or filter by role

    // 1. Search by Name or Vehicle Plate/Model
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { "vehicle.plateNumber": { $regex: search, $options: "i" } },
        { "vehicle.model": { $regex: search, $options: "i" } }
      ];
    }

    // 2. Filter by Area (Address)
    if (area) {
      query.currentAddress = { $regex: area, $options: "i" };
    }

    // 3. Filter by Block Status
    if (isBlocked !== undefined && isBlocked !== "") {
      query.isBlocked = isBlocked === "true";
    }

    // 4. Filter by Online Status
    if (isOnline !== undefined && isOnline !== "") {
      query.isOnline = isOnline === "true";
    }

    const drivers = await DriverModel.find(query).sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: drivers.length, drivers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// const verifyDriver = async (req, res) => {
//   try {
//     const { driverId, status } = req.body; // status: 'approved' or 'rejected'

//     if (!['approved', 'rejected', 'pending'].includes(status)) {
//       return res.status(400).json({ success: false, message: "Invalid status" });
//     }

//     const driver = await DriverModel.findByIdAndUpdate(
//       driverId,
//       { accountStatus: status },
//       { new: true }
//     );

//     if (!driver) {
//       return res.status(404).json({ success: false, message: "Driver not found" });
//     }

//     res.status(200).json({
//       success: true,
//       message: `Driver status updated to ${status}`,
//       driver
//     });
//   } catch (error) {
//     res.status(500).json({ success: false, message: error.message });
//   }
// };


// Controllers/DriverController.js

const verifyDriver = async (req, res) => {
  try {
    const { driverId, status } = req.body; // status: 'approved' or 'rejected'

    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    // Prepare update object
    const updateData = { accountStatus: status };

    // IF APPROVED: Automatically verify all internal documents too
    if (status === 'approved') {
      updateData["documents.license.status"] = "approved";
      updateData["documents.rcBook.status"] = "approved";
      updateData["documents.aadhar.status"] = "approved";
      updateData["profilePhoto.verified"] = true; // Fixes the verified: false issue
    } else if (status === 'rejected') {
      updateData["documents.license.status"] = "rejected";
      updateData["documents.rcBook.status"] = "rejected";
      updateData["documents.aadhar.status"] = "rejected";
      updateData["profilePhoto.verified"] = false;
    }

    const driver = await DriverModel.findByIdAndUpdate(
      driverId,
      { $set: updateData },
      { new: true }
    );

    if (!driver) {
      return res.status(404).json({ success: false, message: "Driver not found" });
    }
    await sendHybridPush({
      receiverId: driver._id,
      role: "driver",
      title: status === "approved" ? "Account Approved ✅" : "Account Rejected ❌",
      body:
        status === "approved"
          ? "You can now go online and start rides"
          : "Your documents were rejected. Please re-upload.",
      url: "/profile-status"
    });

    res.status(200).json({
      success: true,
      message: `Driver and all documents marked as ${status}`,
      driver
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const toggleDriverStatus = async (req, res) => {
  try {

    const driverId = req.driver?.id;

    if (!driverId) {
      return res.status(401).json({
        success: false,
        message: "Driver not authenticated"
      });
    }
    const checkDriver = await DriverModel.findById(driverId);
    if (!checkDriver) {
      return res.status(404).json({ success: false, message: "Driver not found" });
    }

    if (checkDriver.isBlocked) {
      return res.status(403).json({
        success: false,
        message: `Account Restricted: ${checkDriver.blockReason || "Please contact support."}`,
      });
    }

    const { isOnline, coords, address } = req.body;

    // Validate isOnline input
    if (typeof isOnline !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isOnline must be boolean"
      });
    }

    // 2. Prepare the Update Object
    const updateData = { isOnline, lastActiveAt: new Date() };

    if (isOnline === true) {
      if (coords && coords.latitude && coords.longitude) {
        updateData.location = {
          type: "Point",
          coordinates: [
            parseFloat(coords.longitude),
            parseFloat(coords.latitude)
          ]
        };

      }


      if (address) {
        updateData.currentAddress = address;
      }
    } else {
      updateData.currentAddress = "Offline";
    }

    const driver = await DriverModel.findByIdAndUpdate(
      driverId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select("-documents"); // Exclude sensitive documents from response

    if (!driver) {
      return res.status(404).json({
        success: false,
        message: "Driver not found"
      });
    }

    await sendHybridPush({
      receiverId: driverId,
      role: "driver",
      title: isOnline ? "You are Online 🟢" : "You are Offline 🔴",
      body: isOnline ? "You are now available for rides" : "You stopped receiving ride requests",
      url: "/dashboard"
    });

    return res.json({
      success: true,
      message: isOnline ? "Duty Started" : "Duty Stopped",
      driver: {
        isOnline: driver.isOnline,
        currentAddress: driver.currentAddress,
        location: driver.location,
        lastActiveAt: driver.lastActiveAt
      }
    });

  } catch (error) {
    console.error("Toggle Status Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while updating status"
    });
  }
};




const toggleStatus = async (req, res) => {
  try {
    const { isOnline } = req.body;

    // Make sure you use req.driver.id (from your middleware)
    const updatedDriver = await DriverModel.findByIdAndUpdate(
      req.driver._id,
      { isOnline },
      { new: true }
    );

    res.json({
      success: true,
      message: "Status Updated",
      isOnline: updatedDriver.isOnline
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// Get Driver Profile (Data for dashboard)
const getDriverProfile = async (req, res) => {
  try {
    const driver = await DriverModel.findById(req.driver.id).select('-documents');
    res.json({ success: true, driver });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Create or Update a Pricing Rule
const upsertPriceConfig = async (req, res) => {
  try {
    const { city, areaName, vehicleType } = req.body;

    // Agar request mein platformCommissionPercent nahi hai, toh global settings se uthayein
    if (!req.body.platformCommissionPercent) {
      const globalSettings = await SettingsModel.findOne({ key: "global_config" });
      req.body.platformCommissionPercent = globalSettings ? globalSettings.commissionRate : 25;
    }

    const config = await PriceModel.findOneAndUpdate(
      { city, areaName, vehicleType },
      { ...req.body },
      { upsert: true, new: true, runValidators: true }
    );

    res.status(200).json({ success: true, message: "Pricing rule saved", config });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get all rules for Admin Dashboard
const getAllPriceConfigs = async (req, res) => {
  try {
    const configs = await PriceModel.find().sort({ city: 1, vehicleType: 1 });
    res.status(200).json({ success: true, configs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// RIDER: Fare Estimation Logic
// ==========================================

//   const calculateFareEstimate = async (req, res) => {
//   try {
//     const { city, areaName, vehicleType, distanceKm, durationMin } = req.body;

//     // 1. Find the specific rule
//     const config = await PriceModel.findOne({ city, areaName, vehicleType, isActive: true });

//     if (!config) {
//       return res.status(404).json({ success: false, message: "Service not available in this area for selected vehicle." });
//     }

//     // 2. Base Calculation
//     // Base + (Distance * Rate) + (Time * Rate)
//     let fare = config.baseFare + (distanceKm * config.perKmRate) + (durationMin * config.perMinuteRate);

//     // 3. Ensure Minimum Fare
//     if (fare < config.minimumFare) {
//       fare = config.minimumFare;
//     }

//     // 4. Time-Based Multipliers (Peak & Night)
//     const now = new Date();
//     const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

//     // Peak Hour Check
//     if (currentTime >= config.peakHours.start && currentTime <= config.peakHours.end) {
//       fare *= config.peakHourMultiplier;
//     }

//     // Night Charge Check (Example: 11 PM to 5 AM)
//     const hour = now.getHours();
//     if (hour >= 23 || hour <= 5) {
//       fare *= config.nightChargeMultiplier;
//     }

//     // 5. Surge Multiplier (Demand based)
//     fare *= config.surgeMultiplier;

//     // 6. Apply Discount
//     let discount = 0;
//     if (config.discountPercentage > 0) {
//       discount = (fare * config.discountPercentage) / 100;
//       if (discount > config.maxDiscountAmount) {
//         discount = config.maxDiscountAmount;
//       }
//     }
//     fare -= discount;

//     // 7. Add GST (Tax)
//     const gstAmount = (fare * config.gstPercentage) / 100;
//     const finalFare = fare + gstAmount;

//     // 8. Breakdown for Transparency
//     res.status(200).json({
//       success: true,
//       estimation: {
//         totalFare: Math.round(finalFare),
//         breakdown: {
//           base: config.baseFare,
//           distanceCharge: distanceKm * config.perKmRate,
//           timeCharge: durationMin * config.perMinuteRate,
//           surge: config.surgeMultiplier > 1 ? `x${config.surgeMultiplier}` : "Normal",
//           discount: Math.round(discount),
//           tax: Math.round(gstAmount),
//         },
//         driverEarnings: Math.round(fare * (1 - config.platformCommissionPercent / 100))
//       }
//     });

//   } catch (error) {
//     res.status(500).json({ success: false, message: error.message });
//   }
// };


const updateDriverProfile = async (req, res) => {
  try {
    const driverId = req.driver?.id || req.driver?._id;

    if (!driverId) {
      return res.status(401).json({ success: false, message: "Driver authentication failed" });
    }

    const { fullName, email, vehicleModel, vehicleColor, emergencyPhone } = req.body;

    const updateData = {};
    if (fullName) updateData.fullName = fullName;
    if (email) updateData.email = email;
    if (vehicleModel) updateData["vehicle.model"] = vehicleModel;
    if (vehicleColor) updateData["vehicle.color"] = vehicleColor;
    if (emergencyPhone) updateData["emergencyContact.phone"] = emergencyPhone;

    const updatedDriver = await DriverModel.findByIdAndUpdate(
      driverId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select("-documents -password");

    if (!updatedDriver) {
      return res.status(404).json({ success: false, message: "Driver account not found" });
    }

    res.json({
      success: true,
      message: "Profile updated successfully",
      driver: updatedDriver
    });

  } catch (error) {
    console.error("UPDATE_PROFILE_ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};


const toggleDriverBlock = async (req, res) => {
  try {
    const { id } = req.params;
    const driver = await DriverModel.findById(id);

    if (!driver) {
      return res.status(404).json({ success: false, message: "Driver not found" });
    }

    // Status flip logic
    driver.isBlocked = !driver.isBlocked;
    await driver.save();

    await sendHybridPush({
      receiverId: driver._id,
      role: "driver",
      title: driver.isBlocked ? "Account Blocked ⚠️" : "Account Unblocked ✅",
      body: driver.isBlocked
        ? "Your account has been restricted. Contact support."
        : "Your account is active again.",
      url: "/support"
    });
    res.status(200).json({
      success: true,
      isBlocked: driver.isBlocked,
      message: `Driver is now ${driver.isBlocked ? 'Blocked' : 'Authorized'}`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   PUT /api/driver/update-profile
const updateDriverProfiles = async (req, res) => {
  try {
    const { email, currentAddress, emergencyContact } = req.body;

    // 🔒 Safety check
    if (!req.driver || !req.driver._id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized driver",
      });
    }

    // Prepare update object safely
    const updateData = {};

    if (email) updateData.email = email;
    if (currentAddress) updateData.currentAddress = currentAddress;

    // Only update emergencyContact if values exist
    if (
      emergencyContact &&
      (emergencyContact.name || emergencyContact.phone)
    ) {
      updateData.emergencyContact = {
        name: emergencyContact.name || "",
        phone: emergencyContact.phone || "",
      };
    }

    const updatedDriver = await DriverModel.findByIdAndUpdate(
      req.driver._id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!updatedDriver) {
      return res.status(404).json({
        success: false,
        message: "Driver not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      driver: updatedDriver,
    });

  } catch (error) {
    console.error("UPDATE DRIVER ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// --- RE-UPLOAD DOCUMENT CONTROLLER ---
const reuploadDocument = async (req, res) => {
  try {
    const driver = await DriverModel.findById(req.driver._id).select(
      "documents accountStatus"
    );

    if (!driver) {
      return res.status(404).json({ success: false, message: "Driver not found" });
    }

    return res.json({
      success: true,
      documents: driver.documents,
      status: driver.accountStatus
    });
  } catch (err) {
    console.error("GET DOCUMENT ERROR:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const updatePayoutSettings = async (req, res) => {
  try {
    const driverId = req.driver._id || req.driver.id;
    const { upiId, bankName, accountNumber, ifscCode } = req.body;

    // We use dot-notation to update specific sub-fields safely
    const updateData = {};

    // Update top-level field
    if (upiId !== undefined) updateData.upiId = upiId;

    // Update nested payoutSettings fields
    if (upiId !== undefined) updateData["payoutSettings.upiId"] = upiId;
    if (bankName !== undefined) updateData["payoutSettings.bankName"] = bankName;
    if (accountNumber !== undefined) updateData["payoutSettings.accountNumber"] = accountNumber;
    if (ifscCode !== undefined) updateData["payoutSettings.ifscCode"] = ifscCode;

    const updatedDriver = await DriverModel.findByIdAndUpdate(
      driverId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select("-documents"); // Exclude heavy docs from response

    if (!updatedDriver) {
      return res.status(404).json({ success: false, message: "Driver not found" });
    }
    await sendHybridPush({
      receiverId: driverId,
      role: "driver",
      title: "Payout Details Updated 💳",
      body: "Your bank / UPI details have been saved",
      url: "/payout-settings"
    });


    res.status(200).json({
      success: true,
      message: "Payment methods updated successfully",
      driver: updatedDriver
    });
  } catch (error) {
    console.error("PAYOUT UPDATE ERROR:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};


// @desc    Update Driver Notification Preferences
// @route   PUT /api/driver/update-notification-prefs
// @access  Private (Driver Only)
const updateNotificationSettings = async (req, res) => {
  try {
    const driverId = req.driver._id || req.driver.id;
    const { notificationPrefs } = req.body;

    if (!notificationPrefs) {
      return res.status(400).json({
        success: false,
        message: "Notification data is required"
      });
    }

    // Using dot notation in $set ensures we only update the 
    // notificationPrefs object without touching things like 'vehicle' or 'documents'
    const updatedDriver = await DriverModel.findByIdAndUpdate(
      driverId,
      {
        $set: {
          notificationPrefs: {
            audioAlerts: notificationPrefs.audioAlerts,
            vibration: notificationPrefs.vibration,
            systemMaintenance: notificationPrefs.systemMaintenance,
            policyUpdates: notificationPrefs.policyUpdates,
            accountWarnings: notificationPrefs.accountWarnings
          }
        }
      },
      { new: true, runValidators: true }
    ).select("-documents"); // Exclude documents to keep response light

    if (!updatedDriver) {
      return res.status(404).json({ success: false, message: "Driver not found" });
    }

    res.status(200).json({
      success: true,
      message: "Notification preferences saved permanently",
      driver: updatedDriver
    });
  } catch (error) {
    console.error("NOTIFICATION_UPDATE_ERROR:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};



// Get Global Config (Commission Rate)
const getGlobalSettings = async (req, res) => {
  try {
    let settings = await SettingsModel.findOne({ key: "global_config" });
    if (!settings) {
      settings = await SettingsModel.create({ key: "global_config", commissionRate: 25 });
    }
    res.json({ success: true, settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- UPDATE GLOBAL SETTINGS (With PriceModel Sync & Per-Vehicle Support) ---
const updateGlobalSettings = async (req, res) => {
  try {
    const { commissionRate, vehicleCommissions, syncRegional = true } = req.body;

    if (commissionRate === undefined && !vehicleCommissions) {
      return res.status(400).json({ success: false, message: "Commission rate is required" });
    }

    const updateFields = {};
    if (commissionRate !== undefined) {
      const rateAsNumber = Number(commissionRate);
      if (isNaN(rateAsNumber) || rateAsNumber < 0 || rateAsNumber > 100) {
        return res.status(400).json({ success: false, message: "Invalid commission rate" });
      }
      updateFields.commissionRate = rateAsNumber;
    }

    if (vehicleCommissions && typeof vehicleCommissions === "object") {
      for (const v of ["Bike", "Auto", "Cab", "Bus"]) {
        if (vehicleCommissions[v] !== undefined) {
          const vRate = Number(vehicleCommissions[v]);
          if (isNaN(vRate) || vRate < 0 || vRate > 100) {
            return res.status(400).json({ success: false, message: `Invalid commission rate for ${v}` });
          }
          updateFields[`vehicleCommissions.${v}`] = vRate;
        }
      }
    }

    // 1. Global Settings Table update karein
    const settings = await SettingsModel.findOneAndUpdate(
      { key: "global_config" },
      { $set: updateFields },
      { upsert: true, new: true }
    );

    if (vehicleCommissions && typeof vehicleCommissions === "object") {
      for (const v of ["Bike", "Auto", "Cab", "Bus"]) {
        if (vehicleCommissions[v] !== undefined) {
          await PriceModel.updateMany(
            { vehicleType: v },
            { $set: { platformCommissionPercent: Number(vehicleCommissions[v]) } }
          );
        }
      }
    } else if (syncRegional && commissionRate !== undefined) {
      await PriceModel.updateMany(
        {},
        { $set: { platformCommissionPercent: Number(commissionRate) } }
      );
    }

    await sendHybridPush({
      receiverId: "ADMIN",
      role: "admin",
      title: "Commission Updated ⚙️",
      body: `Global commission updated (${settings.commissionRate}% | Bus: ${settings.vehicleCommissions?.Bus ?? settings.commissionRate}%)`,
      url: "/admin/settings"
    });

    res.json({
      success: true,
      message: "Commission settings updated successfully",
      settings
    });
  } catch (error) {
    console.error("Global Update Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- UPDATED FARE ESTIMATE LOGIC ---

const calculateFareEstimate = async (req, res) => {
  try {
    const { city, vehicleType, distanceKm, durationMin, areaName } = req.body;

    // 1. Get Price Config for City/Vehicle
    const config = await PriceModel.findOne({ city, vehicleType, isActive: true });
    if (!config) {
      return res.status(404).json({ success: false, message: "Pricing not configured for this region." });
    }

    // 2. Get Global Commission Rate
    const globalSettings = await SettingsModel.findOne({ key: "global_config" });
    const commissionRate = globalSettings ? globalSettings.commissionRate : 25;

    // 3. Calculation
    let fare = config.baseFare + (distanceKm * config.perKmRate) + (durationMin * config.perMinuteRate);
    if (fare < config.minimumFare) fare = config.minimumFare;

    // Multipliers
    const now = new Date();
    const hour = now.getHours();
    if (hour >= 23 || hour <= 5) fare *= config.nightChargeMultiplier;
    fare *= config.surgeMultiplier;

    // 4. Tax & Totals
    const gstAmount = (fare * config.gstPercentage) / 100;
    const totalFare = Math.round(fare + gstAmount);

    // 5. Platform Cut (The Fix)
    const platformCharge = Math.round(totalFare * (commissionRate / 100));
    const driverEarnings = totalFare - platformCharge;

    res.json({
      success: true,
      estimate: totalFare,
      breakdown: {
        base: config.baseFare,
        distanceCharge: Math.round(distanceKm * config.perKmRate),
        tax: Math.round(gstAmount),
        platformCut: platformCharge, // Fixed 5% or DB value
        driverEarnings: driverEarnings
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


const changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const driverId = req.driver.id;

    const driver = await DriverModel.findById(driverId);
    if (!driver) {
      return res.status(404).json({ success: false, message: "Driver not found" });
    }

    const isMatch = await bcrypt.compare(oldPassword, driver.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Current password is incorrect" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    driver.password = hashedPassword;

    driver.currentSessionId = crypto.randomUUID();
    await driver.save();

    res.status(200).json({ success: true, message: "Password updated successfully. Please re-login." });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export {
  loginDriver, registerDriver, getAllDrivers, verifyDriver, toggleDriverStatus, getDriverProfile, toggleStatus, calculateFareEstimate, getAllPriceConfigs, upsertPriceConfig,
  updateDriverProfile, toggleDriverBlock, updateDriverProfiles, reuploadDocument, updatePayoutSettings, updateNotificationSettings, checkSession, sendOtpDriver,
  updateGlobalSettings, getGlobalSettings, resetPassword, changePassword

}







