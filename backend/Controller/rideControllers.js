import mongoose from "mongoose";
import crypto from "crypto";
import PriceModel from "../Models/PriceModel.js";
import RideModel from "../Models/RideModel.js";
import { sendPushNotification } from "./notificationController.js";
import NotificationSettings from "../Models/NotificationSettingsModel.js";
import RouteTemplateModel from "../Models/RouteTemplateModel.js";
import DriverModel from "../Models/DriverModel.js";
import SettingsModel from "../Models/SettingsModel.js";
import axios from 'axios';
import OfferModel from "../Models/OfferModel.js";
import AdminSetting from "../Models/AdminSettingModel.js";
import { reportSuspiciousActivity } from "./UserController.js";
import UserModel from "../Models/UserModel.js";
import { sendHybridPush } from "../utils/pushNotifier.js";
import NotificationModel from "../Models/NotificationModel.js";
import FamousPlaceModel from "../Models/FamousPlaceModel.js";
import { uploadBufferToCloudinary } from "../config/cloudinary.js";
import Razorpay from "razorpay";
import TransactionModel from "../Models/TransactionModel.js";
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

export const rateRide = async (req, res) => {
  try {
    const { rideId, rating, comment } = req.body; // 'comment' matches your schema's field name

    if (!rideId || !rating) {
      return res.status(400).json({ success: false, message: "Ride ID and Rating are required" });
    }

    const ride = await RideModel.findOneAndUpdate(
      { _id: rideId, user: req.user._id },
      {
        $set: {
          "review.rating": Number(rating),
          "review.comment": comment || "",
          "review.reviewedAt": new Date()
        }
      },
      { new: true }
    );

    if (!ride) {
      return res.status(404).json({ success: false, message: "Ride not found or unauthorized" });
    }

    res.status(200).json({ success: true, message: "Review submitted!" });
  } catch (error) {
    console.error("RATE_ERROR:", error);
    res.status(500).json({ success: false, message: "Server Error: " + error.message });
  }
};

const computeServerDiscount = async (couponCode, originalFare) => {
  if (!couponCode || typeof couponCode !== "string") return 0;
  const offer = await OfferModel.findOne({ code: couponCode.trim().toUpperCase(), isActive: true });
  if (!offer || offer.isExpired() || offer.usedCount >= offer.usageLimit) return 0;
  if (originalFare < (offer.minFare || 0)) return 0;
  let discount = offer.discountType === "percentage"
    ? (originalFare * offer.discountValue) / 100
    : offer.discountValue;
  if (offer.maxDiscount > 0 && discount > offer.maxDiscount) {
    discount = offer.maxDiscount;
  }
  return Math.max(0, Math.min(originalFare, Math.round(discount)));
};


 
 export const bookNewRide = async (req, res) => {
  try {
    const { pickup, drop, vehicleType, city, distanceKm, durationMin, couponCode, discountApplied } = req.body;
    const userId = req.user._id;

    const user = await UserModel.findById(userId);
 
    const unpaidRide = await RideModel.findOne({
      user: userId,
      status: { $in: ["completed", "cancelled"] }, 
      paymentStatus: "pending",
      fare: { $gt: 0 }  
    });
 
    if (user.walletBalance < 0 || unpaidRide) {
      const debtAmount = user.walletBalance < 0 
        ? Math.abs(user.walletBalance) 
        : (unpaidRide ? unpaidRide.fare : 0);
      
      return res.status(400).json({
        success: false,
        message: `Clear Previous Dues 💳 | Please settle your pending debt of ₹${debtAmount} to book a new ride.`
      });
    }
 
    const config = await getPricingConfig(city, vehicleType, pickup.areaName);
    const commissionRate = config.platformCommissionPercent || 25;

    let fareCalculation = config.baseFare + (distanceKm * config.perKmRate) + (durationMin * config.perMinuteRate);
    if (fareCalculation < config.minimumFare) fareCalculation = config.minimumFare;
    fareCalculation *= config.surgeMultiplier;
    
    const originalFareWithGst = Math.round(fareCalculation + (fareCalculation * config.gstPercentage) / 100);
    const verifiedDiscount = await computeServerDiscount(couponCode, originalFareWithGst);
    const finalFareToCharge = Math.max(0, Math.round(originalFareWithGst - verifiedDiscount));

    // Calculate Platform Cut and Driver Share early for the manifest
    const estimatedCommission = Math.round(finalFareToCharge * (commissionRate / 100));
    const estimatedDriverEarnings = finalFareToCharge - estimatedCommission;

    // --- CREATE RIDE ---
    const newRide = await RideModel.create({
      user: userId,
      pickup: {
        address: pickup.address,
        location: { type: "Point", coordinates: [pickup.coords.longitude, pickup.coords.latitude] }
      },
      drop: {
        address: drop.address,
        location: { type: "Point", coordinates: [drop.coords.longitude, drop.coords.latitude] }
      },
      city,
      areaName: pickup.areaName || "Unknown",
      vehicleType,
      distanceKm,
      durationMin,
      fare: finalFareToCharge,
      commissionRateApplied: commissionRate,
      adminCommissionEarned: estimatedCommission,
      driverEarnings: estimatedDriverEarnings,
      discountApplied: discountApplied || 0,
      couponUsed: couponCode ? couponCode.toUpperCase() : null,
      otp: Math.floor(1000 + Math.random() * 9000).toString(),
      status: "requested",
      paymentStatus: "pending" 
    });
 
    if (couponCode) {
      await OfferModel.findOneAndUpdate(
        { code: couponCode.toUpperCase() }, 
        { $inc: { usedCount: 1 } }
      );
    }

    res.status(201).json({ success: true, ride: newRide });

  } catch (error) {
    console.error("BOOK_RIDE_ERROR:", error);
    res.status(500).json({ success: false, message: "Booking failed: " + error.message });
  }
};

// export const getUserRides = async (req, res) => {
//   try {
//     // If your schema uses 'user', use 'user' here too
//     const rides = await RideModel.find({ user: req.user._id }).sort({ createdAt: -1 });
//     res.json({ success: true, rides });
//   } catch (error) {
//     res.status(500).json({ success: false, message: error.message });
//   }
// };
// rideControllers.js
// @desc    Get latest 2 ride history for USER
// @route   GET /ride/user-rides
export const getUserRides = async (req, res) => {
  try {
    const userId = req.user._id;

    const rides = await RideModel.find({
      user: userId,
      status: { $in: ["completed", "cancelled"] } // ✅ history only
    })
      .populate({
        path: "driver",
        select: "fullName phone vehicle rating profilePhoto"
      })
      .sort({ createdAt: -1 }) // ✅ latest first
      .limit(20);               // ✅ ONLY 2 RIDES

    res.status(200).json({
      success: true,
      rides
    });
  } catch (error) {
    console.error("GET_USER_RIDES_ERROR:", error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// RideController.js ke upar import check karein

// rideControllers.js ke andar in functions ko update/add karein

// rideControllers.js ke andar cancelRide function ko aise update karein
 
export const cancelRide = async (req, res) => {
  try {
    const { rideId, reason } = req.body;
    const userId = req.user._id;

    const ride = await RideModel.findById(rideId);
    const user = await UserModel.findById(userId);

    if (!ride) return res.status(404).json({ success: false, message: "Ride not found" });
    if (["completed", "cancelled"].includes(ride.status)) return res.status(400).json({ success: false, message: "Ride already finalized" });

    let penalty = 0;

     if (ride.status === "ongoing") {
       penalty = Math.round((ride.fare * 0.4) + 50); 
    } else {
       penalty = 0;
    }
 
    if (penalty === 0) {
      ride.status = "cancelled";
      ride.cancelledBy = "user";
      ride.fare = 0; 
      ride.paymentStatus = "paid"; // Paid mark karna zaroori hai taaki debt error na aaye
      ride.cancelReason = reason || "User cancelled before trip start";
      await ride.save();
      return res.json({ success: true, message: "Ride cancelled for free. No penalty applied." });
    }
 
    const settings = await SettingsModel.findOne({ key: "global_config" });
    const commRate = settings ? settings.commissionRate : 25;
    const adminShare = Math.round(penalty * (commRate / 100));
    const driverShare = penalty - adminShare;
 
    if (user.walletBalance >= penalty) {
      user.walletBalance -= penalty;
      user.walletTransactions.push({
        amount: penalty,
        type: "debit",
        description: `Penalty: ${ride.status} ride cancel karne par`,
        timestamp: new Date()
      });

      if (ride.driver) {
        await DriverModel.findByIdAndUpdate(ride.driver, { $inc: { walletBalance: driverShare } });
        await TransactionModel.create({
          driverId: ride.driver, userId, rideId: ride._id, amount: driverShare,
          platformCommission: adminShare, type: "credit", paymentMethod: "wallet",
          status: "completed", description: "Cancellation penalty received"
        });
      }

      ride.status = "cancelled";
      ride.fare = penalty;
      ride.paymentStatus = "paid";
      ride.cancelledBy = "user";
      ride.cancelReason = reason || "Paid via Wallet";

      await user.save();
      await ride.save();
      return res.json({ success: true, message: `₹${penalty} penalty deducted from wallet.` });
    }

    // CASE C: TRIGGER RAZORPAY (Ongoing ride aur wallet khali hai)
    const options = { amount: penalty * 100, currency: "INR", receipt: `penalty_${rideId}` };
    const order = await razorpay.orders.create(options);

    res.json({
      success: false,
      requirePayment: true,
      amount: penalty,
      order: order,
      rideId: rideId
    });

  } catch (error) {
    console.error("CANCEL_ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

 
 

// --- 3. VERIFY ONLINE CANCELLATION PAYMENT ---
export const verifyCancelPenaltyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, rideId, amount } = req.body;
    const userId = req.user._id;

    if (!razorpay_payment_id) {
      return res.status(400).json({ success: false, message: "Payment ID is required" });
    }

    if (razorpay_order_id && razorpay_signature) {
      const body = razorpay_order_id + "|" + razorpay_payment_id;
      const expectedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(body.toString())
        .digest("hex");
      if (expectedSignature !== razorpay_signature) {
        return res.status(400).json({ success: false, message: "Invalid payment signature" });
      }
    }

    const ride = await RideModel.findById(rideId);
    if (!ride) return res.status(404).json({ success: false, message: "Ride not found" });
    if (ride.user?.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }
    if (ride.paymentStatus === "paid") {
      return res.json({ success: true, message: "Penalty already settled." });
    }

    const penaltyAmount = Number(ride.fare || amount || 0);
    const settings = await SettingsModel.findOne({ key: "global_config" });
    const commRate = settings ? settings.commissionRate : 25;
    const adminShare = Math.round(penaltyAmount * (commRate / 100));
    const driverShare = penaltyAmount - adminShare;

    // Driver ka wallet update
    if (ride.driver) {
      await DriverModel.findByIdAndUpdate(ride.driver, { $inc: { walletBalance: driverShare } });
      await TransactionModel.create({
        driverId: ride.driver, userId: ride.user, rideId: ride._id, amount: driverShare,
        platformCommission: adminShare, type: "credit", paymentMethod: "online",
        razorpay_payment_id,
        status: "completed", description: "Online cancellation penalty received"
      });
    }

    // USER KI WALLET HISTORY MEIN ENTRY DARJ KAREIN (Important for UI)
    await UserModel.findByIdAndUpdate(userId, {
      $push: {
        walletTransactions: {
          amount: penaltyAmount,
          type: "debit",
          description: `Penalty: ${ride.status} ride cancel karne par`,
          razorpay_payment_id,
          timestamp: new Date()
        }
      }
    });

    ride.status = "cancelled";
    ride.cancelledBy = "user";
    ride.paymentStatus = "paid";
    ride.paymentMethod = "online";
    ride.fare = penaltyAmount;
    await ride.save();

    res.json({ success: true, message: "Payment successful. History updated." });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


 export const getAvailableRides = async (req, res) => {
  try {
    const { city } = req.query; 
    const driverVehicleType = req.driver.vehicle.type;
 
    let filter = {
      status: "requested",
      vehicleType: driverVehicleType
    };
 
    if (city && city !== "undefined" && city !== "") { 
      const addressParts = city.split(/[,،\s]/)
        .map(part => part.trim())
        .filter(p => p.length > 2);  

       const searchPattern = addressParts.join('|');

      filter.$or = [
        { city: { $regex: searchPattern, $options: "i" } },
        { areaName: { $regex: searchPattern, $options: "i" } },
        { "pickup.address": { $regex: searchPattern, $options: "i" } }
      ];
    }

    // Sirf wahi rides dikhayein jo kisi driver ko assigned nahi hain
    const rides = await RideModel.find(filter).sort({ createdAt: -1 }).limit(20);
    
    res.json({ success: true, rides });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Driver accepts a ride
export const acceptRide = async (req, res) => {
  try {
    if (req.role !== "driver") {
      return res.status(403).json({ success: false, message: "Only drivers can accept rides" });
    }
    const { rideId } = req.body;
    const driverId = req.user._id; // From Usermiddleware

    const ride = await RideModel.findOneAndUpdate(
      { _id: rideId, status: "requested" },
      { $set: { status: "accepted", driver: driverId, acceptedAt: Date.now() } },
      { new: true }
    );

    if (!ride) {
      const exists = await RideModel.exists({ _id: rideId });
      if (!exists) return res.status(404).json({ success: false, message: "Ride not found" });
      return res.status(400).json({ success: false, message: "Ride already taken or cancelled" });
    }
    // 🔔 PUSH: Ride Accepted
    await sendHybridPush({
      receiverId: ride.user,
      role: "user",
      title: "Captain Assigned! 🏍️",
      body: "A captain has accepted your ride and is moving towards you.",
      url: "/ride-summary",
      data: { rideId: ride._id.toString() }
    });

    res.json({ success: true, message: "Ride accepted!", ride });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const startRide = async (req, res) => {
  try {
    if (req.role !== "driver") {
      return res.status(403).json({ success: false, message: "Only assigned driver can start the ride" });
    }
    const { rideId, otp } = req.body;
    const ride = await RideModel.findById(rideId);

    if (!ride) return res.status(404).json({ success: false, message: "Ride not found" });
    if (ride.driver?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Unauthorized: Not assigned to this ride" });
    }

    // Verify OTP
    if (ride.otp !== otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP. Please ask the rider for the correct code." });
    }

    ride.status = "ongoing";
    ride.startedAt = Date.now();
    await ride.save();

    await sendHybridPush({
      receiverId: ride.user,
      role: "user", // Default "user" hai, par likhna achha hai
      title: "Ride Started 🚀",
      body: "Your trip has started. Have a safe journey!",
      url: "/ride-summary",
      data: {
        rideId: ride._id.toString()
      }
    });

    res.json({ success: true, message: "Ride started! Navigation active.", ride });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const completeRide = async (req, res) => {
  try {
    if (req.role !== "driver") {
      return res.status(403).json({ success: false, message: "Only assigned driver can complete the ride" });
    }
    const { rideId } = req.body;
    const ride = await RideModel.findById(rideId);

    if (!ride) return res.status(404).json({ success: false, message: "Ride not found" });
    if (ride.driver?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Unauthorized: Not assigned to this ride" });
    }

    ride.status = "completed";
    ride.completedAt = Date.now();
    await ride.save();
    await sendHybridPush({
      receiverId: ride.user,
      role: "user",
      title: "Ride Completed ✅",
      body: "Thanks for riding with us. Please rate your trip.",
      url: "/myridehist", // 🔥 URL ko bahar rakhein, kyunki function isey alag se accept karta hai
      data: {
        rideId: ride._id.toString(),
      }
    });

    res.json({ success: true, message: "Ride completed successfully", ride });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// rideControllers.js
// @desc    Get latest 2 history rides for USER (completed + cancelled)
// @route   GET /ride/my-history
export const getMyHistory = async (req, res) => {
  try {
    const userId = req.user._id;

    const rides = await RideModel.find({
      user: userId,
      status: { $in: ["completed", "cancelled"] } // ✅ BOTH INCLUDED
    })
      .populate({
        path: "driver",
        select: "fullName phone vehicle rating profilePhoto"
      })
      .sort({ createdAt: -1 }) // ✅ latest first
      .limit(10);               // ✅ ALWAYS 2

    res.status(200).json({
      success: true,
      rides
    });
  } catch (error) {
    console.error("MY_HISTORY_ERROR:", error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const getRideStatus = async (req, res) => {
  try {
    const { rideId } = req.params;

    const ride = await RideModel.findById(rideId)
      .populate("user", "fullName phone")
      .populate("driver", "fullName phone vehicle rating profilePhoto location");

    if (!ride) {
      return res.status(404).json({
        success: false,
        message: "Ride not found"
      });
    }

    let allowed = false;

    // ✅ If USER is requesting
    if (
      req.role === "user" &&
      ride.user._id.toString() === req.user._id.toString()
    ) {
      allowed = true;
    }

    // ✅ If DRIVER is requesting
    if (
      req.role === "driver" &&
      ride.driver &&
      ride.driver._id.toString() === req.user._id.toString()
    ) {
      allowed = true;
    }

    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: "Not allowed to access this ride"
      });
    }

    res.status(200).json({
      success: true,
      ride
    });
  } catch (error) {
    console.error("getRideStatus error:", error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error"
    });
  }
};

// Add this to your rideControllers.js
export const getUserDashboardStats = async (req, res) => {
  try {
    const userId = req.user._id;

    // 1. Get all completed rides for distance and count
    const completedRides = await RideModel.find({
      user: userId,
      status: "completed"
    });

    // 2. Get recent trips (both completed and cancelled) for the list
    const recentTrips = await RideModel.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(5);

    // 3. Calculate Totals
    const totalDistance = completedRides.reduce((acc, ride) => acc + (ride.distanceKm || 0), 0);

    // Note: walletBalance comes directly from the req.user object 
    // which is populated by your Usermiddleware
    const stats = {
      walletBalance: req.user.walletBalance || 0,
      totalRides: completedRides.length,
      totalDistance: parseFloat(totalDistance.toFixed(1)),
      recentTrips: recentTrips
    };

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error("USER_DASHBOARD_STATS_ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load dashboard stats"
    });
  }
};

// @desc    Get the single active ride for the logged-in driver
// @route   GET /ride/current-active-driver
// @desc    Get the active ride (or unpaid completed ride) for driver
export const getCurrentActiveRideForDriver = async (req, res) => {
  try {
    const driverId = req.driver?._id;

    const ride = await RideModel.findOne({
      driver: driverId,
      $or: [
        { status: { $in: ["accepted", "arrived", "ongoing"] } },
        { status: "completed", paymentStatus: "pending" }
      ]
    }).populate({
      path: "user",
      select: "fullName phone profilePhoto"
    });

    res.status(200).json({
      success: true,
      ride: ride || null
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// --- rideControllers.js ---

export const checkNearbyDrivers = async (req, res) => {
  try {
    const { lat, lng, radius = 10 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ success: false, message: "Coordinates missing" });
    }

    // Find all online/approved drivers within radius
    const drivers = await DriverModel.find({
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: radius * 1000
        }
      },
      isOnline: true,
      accountStatus: "approved"
    }).select("vehicle.type");

    // Group availability by vehicle type
    const availability = {
      Bike: drivers.some(d => d.vehicle.type === "Bike"),
      Auto: drivers.some(d => d.vehicle.type === "Auto"),
      Cab: drivers.some(d => d.vehicle.type === "Cab")
    };

    const totalAvailable = drivers.length;

    res.status(200).json({
      success: true,
      count: totalAvailable,
      availability // Returns { Bike: true, Auto: false, Cab: true }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get the active ride for the logged-in user (Rider)
// @route   GET /ride/current-active-user
export const getCurrentActiveRideForUser = async (req, res) => {
  try {
    const userId = req.user._id;

    const ride = await RideModel.findOne({
      user: userId,
      status: { $in: ["requested", "accepted", "arrived", "ongoing"] },
      
    }).populate({
      path: "driver",
      select: "fullName phone vehicle rating profilePhoto"
    });

    res.status(200).json({
      success: true,
      ride: ride || null
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get comprehensive driver earnings and activity stats
// @route   GET /ride/driver-stats
export const getDriverStats = async (req, res) => {
  try {
    const driverId = req.driver._id; // ✅ FIXED

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 7);

    const monthStart = new Date();
    monthStart.setMonth(monthStart.getMonth() - 1);

    const stats = await RideModel.aggregate([
      {
        $match: {
          driver: new mongoose.Types.ObjectId(driverId),
          status: "completed"
        }
      },
      {
        $facet: {
          today: [
            { $match: { completedAt: { $gte: todayStart } } },
            {
              $group: {
                _id: null,
                earnings: { $sum: "$fare" },
                distance: { $sum: "$distanceKm" },
                count: { $sum: 1 }
              }
            }
          ],
          week: [
            { $match: { completedAt: { $gte: weekStart } } },
            {
              $group: {
                _id: null,
                earnings: { $sum: "$fare" },
                distance: { $sum: "$distanceKm" },
                count: { $sum: 1 }
              }
            }
          ],
          month: [
            { $match: { completedAt: { $gte: monthStart } } },
            {
              $group: {
                _id: null,
                earnings: { $sum: "$fare" },
                distance: { $sum: "$distanceKm" },
                count: { $sum: 1 }
              }
            }
          ],
          // Day vs Night
          dayNightSplit: [
            { $project: { hour: { $hour: "$completedAt" } } },
            {
              $group: {
                _id: {
                  $cond: [
                    { $and: [{ $gte: ["$hour", 6] }, { $lt: ["$hour", 18] }] },
                    "Day",
                    "Night"
                  ]
                },
                count: { $sum: 1 }
              }
            }
          ]
        }
      }
    ]);

    const result = {
      today: stats[0]?.today[0] || { earnings: 0, distance: 0, count: 0 },
      week: stats[0]?.week[0] || { earnings: 0, distance: 0, count: 0 },
      month: stats[0]?.month[0] || { earnings: 0, distance: 0, count: 0 },
      dayNight: stats[0]?.dayNightSplit || []
    };

    res.status(200).json({ success: true, stats: result });
  } catch (error) {
    console.error("DRIVER_STATS_ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};


const escapeRegex = (text = "") =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");


export const getPricingConfig = async (city, vehicleType, areaName = "") => {
  try {
    /* -------------------- 1. Normalize Inputs -------------------- */
    const cleanCity = city && city !== "Unknown" ? city.trim() : "";
    const cleanArea = areaName && areaName !== "Unknown" ? areaName.trim() : "";
    const vehicle = vehicleType || "Bike";

    console.log(
      `🔍 Pricing Search | City="${cleanCity}" | Area="${cleanArea}" | Vehicle=${vehicle}`
    );

    /* -------------------- 2. Global Commission -------------------- */
    const globalSettings = await SettingsModel.findOne({ key: "global_config" });
    const activeCommission = globalSettings?.commissionRate ?? 25;

    /* -------------------- 3. Flexible Match Conditions -------------------- */
    const orConditions = [];

    if (cleanCity) {
      orConditions.push(
        { city: { $regex: escapeRegex(cleanCity), $options: "i" } },
        { areaName: { $regex: escapeRegex(cleanCity), $options: "i" } }
      );
    }

    if (cleanArea) {
      orConditions.push(
        { city: { $regex: escapeRegex(cleanArea), $options: "i" } },
        { areaName: { $regex: escapeRegex(cleanArea), $options: "i" } }
      );
    }

    /* -------------------- 4. Primary DB Lookup -------------------- */
    let config = null;

    if (orConditions.length > 0) {
      config = await PriceModel.findOne({
        vehicleType: vehicle,
        isActive: true,
        $or: orConditions
      }).sort({ areaName: -1 });
    }

    /* -------------------- 5. Default Rule -------------------- */
    if (!config) {
      config = await PriceModel.findOne({
        vehicleType: vehicle,
        isActive: true,
        city: { $regex: /^default$/i }
      });
    }

    /* -------------------- 6. Any Rule for Vehicle -------------------- */
    if (!config) {
      config = await PriceModel.findOne({
        vehicleType: vehicle,
        isActive: true
      });
    }

    /* -------------------- 7. DB FOUND -------------------- */
    if (config) {
      const c = config.toObject();

      return {
        ...c,
        baseFare: Number(c.baseFare),
        perKmRate: Number(c.perKmRate),
        perMinuteRate: Number(c.perMinuteRate),
        gstPercentage: Number(c.gstPercentage ?? 5),
        surgeMultiplier: Number(c.surgeMultiplier || 1),
        platformCommissionPercent: activeCommission,
        isFallback: false
      };
    }

    /* -------------------- 8. SAFE EMERGENCY FALLBACK -------------------- */
    console.warn(`⚠️ Using emergency pricing for ${vehicle}`);

    const emergencyRates = {
      Bike: { baseFare: 0, perKmRate: 8, perMinuteRate: 1 },
      Auto: { baseFare: 0, perKmRate: 20, perMinuteRate: 1.5 },
      Cab: { baseFare: 0, perKmRate: 30, perMinuteRate: 2 }
    };

    const rate = emergencyRates[vehicle] || emergencyRates.Bike;

    return {
      ...rate,
      city: cleanCity || "Unknown",
      areaName: cleanArea || "Unknown",
      vehicleType: vehicle,
      gstPercentage: 5,
      surgeMultiplier: 1,
      platformCommissionPercent: activeCommission,
      isFallback: true
    };

  } catch (error) {
    console.error("❌ Pricing Logic Error:", error);
    throw error;
  }
};


// export const getFareEstimate = async (req, res) => {
//   try {
//     const { city, vehicleType, distanceKm, durationMin } = req.body;
//     const config = await getPricingConfig(city, vehicleType);

//     let fare = config.baseFare + (distanceKm * config.perKmRate) + (durationMin * config.perMinuteRate);
//     if (fare < config.minimumFare) fare = config.minimumFare;
//     fare *= config.surgeMultiplier;

//     const gst = (fare * config.gstPercentage) / 100;
//     const finalFare = Math.round(fare + gst);

//     // Calculate Platform Cut (25%) and Driver Share (75%)
//     const platformCharge = Math.round(finalFare * 0.25);
//     const driverShare = finalFare - platformCharge;

//     res.json({
//       success: true,
//       estimate: finalFare,
//       breakdown: {
//         base: config.baseFare,
//         tax: Math.round(gst),
//         platformCharge, // Show 25% deduction
//         driverEarnings: driverShare // Show 75% take home
//       }
//     });
//   } catch (error) {
//     res.status(500).json({ success: false, message: error.message });
//   }
// };



export const getFareEstimate = async (req, res) => {
  try {
    const { city, vehicleType, distanceKm, durationMin } = req.body;

    // 1. Fetch Pricing Config for the specific city/vehicle
    const config = await getPricingConfig(city, vehicleType);

    // 2. Fetch Global Commission Rate from SettingsModel
    const globalSettings = await SettingsModel.findOne({ key: "global_config" });
    const activeCommissionRate = globalSettings ? globalSettings.commissionRate : 25; // Fallback to 25 if DB is empty

    // 3. Calculate Base Fare
    let fare = config.baseFare + (distanceKm * config.perKmRate) + (durationMin * config.perMinuteRate);
    if (fare < config.minimumFare) fare = config.minimumFare;
    fare *= config.surgeMultiplier;

    const gst = (fare * config.gstPercentage) / 100;
    const totalFareWithTax = Math.round(fare + gst);

    // 5. FIX: Calculate Platform Cut using DYNAMIC Rate from Database
    const platformCharge = Math.round(totalFareWithTax * (activeCommissionRate / 100));
    const driverShare = totalFareWithTax - platformCharge;

    res.json({
      success: true,
      estimate: totalFareWithTax,
      commissionRateUsed: activeCommissionRate, // Optional: tell frontend which rate was used
      breakdown: {
        base: config.baseFare,
        distanceCharge: Math.round(distanceKm * config.perKmRate),
        timeCharge: Math.round(durationMin * config.perMinuteRate),
        tax: Math.round(gst),
        platformCharge, // This will now show 5% (or your DB value)
        driverEarnings: driverShare
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 3. Updated Insights (Deducting 25% for Net Profit)

 
export const getDriverInsights = async (req, res) => {
  try {
    const driverId = req.driver?._id || req.user?._id;

    if (!driverId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const now = new Date();
    const todayStart = new Date(now.setHours(0, 0, 0, 0));
    
    // Week Start (Pichle 7 din)
    const weekStart = new Date();
    weekStart.setDate(now.getDate() - 7);
    
    // Month Start (Is mahine ki 1 tareekh)
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const insights = await RideModel.aggregate([
      {
        $match: {
          driver: new mongoose.Types.ObjectId(driverId),
          status: "completed"
        }
      },
      {
        $facet: {
          heatmap: [{ $project: { _id: 0, coordinates: "$pickup.location.coordinates" } }],
          peakEarnings: [
            { $project: { hour: { $hour: "$completedAt" }, fare: "$fare" } },
            { $group: { _id: "$hour", totalEarned: { $sum: "$fare" } } },
            { $sort: { totalEarned: -1 } }, { $limit: 1 }
          ],
          stats: [
            {
              $group: {
                _id: null,
                totalGross: { $sum: "$fare" },
                totalCommission: { $sum: "$adminCommissionEarned" },
                totalNet: { $sum: "$driverEarnings" },
                totalDistance: { $sum: "$distanceKm" },
                
                // Today's Earnings (Dynamic)
                todayNet: { $sum: { $cond: [{ $gte: ["$completedAt", todayStart] }, "$driverEarnings", 0] } },
                todayDist: { $sum: { $cond: [{ $gte: ["$completedAt", todayStart] }, "$distanceKm", 0] } },
                
                // Weekly Earnings
                weekNet: { $sum: { $cond: [{ $gte: ["$completedAt", weekStart] }, "$driverEarnings", 0] } },
                
                // Monthly Earnings
                monthNet: { $sum: { $cond: [{ $gte: ["$completedAt", monthStart] }, "$driverEarnings", 0] } },
                
                rideCount: { $sum: 1 }
              }
            }
          ],
          history: [
            {
              $group: {
                _id: { month: { $month: "$completedAt" }, year: { $year: "$completedAt" } },
                earnings: { $sum: "$driverEarnings" }, // NET Earnings
                distance: { $sum: "$distanceKm" }
              }
            },
            { $sort: { "_id.year": -1, "_id.month": -1 } },
            { $limit: 6 }
          ]
        }
      }
    ]);

    const data = insights[0];
    const stats = data.stats[0] || { 
      totalGross: 0, totalCommission: 0, totalNet: 0, totalDistance: 0, 
      todayNet: 0, todayDist: 0, weekNet: 0, monthNet: 0, rideCount: 0 
    };

    const monthNames = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    res.status(200).json({
      success: true,
      performance: {
        totalEarnings: Math.round(stats.totalGross),
        netProfit: Math.round(stats.totalNet), // Real dynamic profit from DB
        platformFees: Math.round(stats.totalCommission), // Real dynamic commission
        efficiency: stats.totalDistance > 0 ? (stats.totalNet / stats.totalDistance).toFixed(1) : "0",
        avgRate: stats.totalGross > 0 ? Math.round((stats.totalCommission / stats.totalGross) * 100) : 25,
        today: {
          earnings: Math.round(stats.todayNet),
          distance: stats.todayDist.toFixed(1)
        },
        week: {
          earnings: Math.round(stats.weekNet)
        },
        month: {
          earnings: Math.round(stats.monthNet),
          distance: stats.totalDistance.toFixed(1)
        }
      },
      history: data.history.map(h => ({
        month: monthNames[h._id.month],
        earnings: Math.round(h.earnings),
        distance: h.distance.toFixed(1)
      })),
      heatmapData: {
        type: "FeatureCollection",
        features: data.heatmap.map(i => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: i.coordinates }
        }))
      },
      peakHour: data.peakEarnings[0] ? {
        hour: `${data.peakEarnings[0]._id}:00 - ${data.peakEarnings[0]._id + 1}:00`,
        amount: Math.round(data.peakEarnings[0].totalEarned)
      } : { hour: "N/A" }
    });
  } catch (error) {
    console.error("Aggregation Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

 export const driverArrived = async (req, res) => {
  try {
    const { rideId } = req.body;
    
    // Safety check for middleware data
    const driverId = req.driver?._id || req.driver?.id; 

    if (!rideId) {
      return res.status(400).json({ success: false, message: "Ride ID is required" });
    }

    // 1. Update Ride Status & Start Timer
    // Filter by status "accepted" so driver can't reset the timer after the ride starts
    const ride = await RideModel.findOneAndUpdate(
      { 
        _id: rideId, 
        driver: driverId, 
        status: "accepted" 
      },
      { 
        status: "arrived", 
        arrivedAt: new Date() // CRITICAL: Starts the 5-min No-Show clock
      },
      { new: true }
    ).populate("driver", "fullName");

    if (!ride) {
      return res.status(404).json({ 
        success: false, 
        message: "Ride not found or captain has already marked it as arrived." 
      });
    }

    // 2. Create In-App Notification (Wrapped in try-catch to prevent crashes)
    try {
      if (typeof createInternalNotification === "function") {
        await createInternalNotification(
          ride.user,
          "User",
          "Captain Arrived 📍",
          "Your ride is at the pickup location. Share your OTP to start.",
          "ride",
          ride._id
        );
      }
    } catch (e) { console.error("Internal Notification Failed:", e.message); }

    // 3. User Notification Preferences Check
    const riderSettings = await NotificationSettings.findOne({ userId: ride.user });

    // 4. Send Real-Time Push Notification
    if (!riderSettings || riderSettings.driverArrival) {
      await sendHybridPush({
        receiverId: ride.user,
        role: "user",
        title: "Captain Arrived! 📍",
        body: `Your captain is at pickup. Use OTP ${ride.otp} to start the trip.`,
        url: "/ride-summary",
        data: { rideId: ride._id.toString() }
      });
    }

    // 5. Success Response
    res.status(200).json({
      success: true,
      message: "Rider notified. 5-minute wait timer started.",
      ride
    });

  } catch (error) {
    console.error("DRIVER_ARRIVED_ERROR:", error);
    res.status(500).json({ success: false, message: "Internal Server Error: " + error.message });
  }
};


export const getAllRidesAdmin = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    // Filters (Optional)
    const { status, city, vehicleType } = req.query;
    let query = {};
    if (status) query.status = status;
    if (city) query.city = { $regex: city, $options: "i" };
    if (vehicleType) query.vehicleType = vehicleType;

    const totalRides = await RideModel.countDocuments(query);

    const rides = await RideModel.find(query)
      .populate("user", "fullName phone email")
      .populate("driver", "fullName phone vehicle")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      rides,
      pagination: {
        totalRides,
        currentPage: page,
        totalPages: Math.ceil(totalRides / limit),
        limit
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};



export const getAdminDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.setHours(0, 0, 0, 0));
    const startOfWeek = new Date();
    startOfWeek.setDate(now.getDate() - 7);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const stats = await RideModel.aggregate([
      {
        $facet: {
          // 1. Lifetime Stats (Overall)
          lifetime: [
            { $match: { status: "completed" } },
            {
              $group: {
                _id: null,
                totalEarnings: { $sum: "$fare" },
                totalRides: { $sum: 1 },
                totalDistance: { $sum: "$distanceKm" },
                avgFare: { $avg: "$fare" }
              }
            }
          ],
          // 2. Time-based Earnings
          earnings: [
            { $match: { status: "completed" } },
            {
              $group: {
                _id: null,
                today: { $sum: { $cond: [{ $gte: ["$completedAt", startOfToday] }, "$fare", 0] } },
                week: { $sum: { $cond: [{ $gte: ["$completedAt", startOfWeek] }, "$fare", 0] } },
                month: { $sum: { $cond: [{ $gte: ["$completedAt", startOfMonth] }, "$fare", 0] } },
                year: { $sum: { $cond: [{ $gte: ["$completedAt", startOfYear] }, "$fare", 0] } }
              }
            }
          ],
          // 3. Status & Analytics
          statusAnalytics: [
            { $group: { _id: "$status", count: { $sum: 1 } } }
          ],
          // 4. Day vs Night
          dayNight: [
            { $match: { status: "completed" } },
            { $project: { hour: { $hour: "$completedAt" } } },
            {
              $group: {
                _id: { $cond: [{ $and: [{ $gte: ["$hour", 6] }, { $lt: ["$hour", 18] }] }, "Day", "Night"] },
                count: { $sum: 1 }
              }
            }
          ],
          // 5. Peak Insights
          peakHour: [
            { $match: { status: "completed" } },
            { $project: { hour: { $hour: "$completedAt" } } },
            { $group: { _id: "$hour", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 1 }
          ],
          vehicleStats: [
            { $group: { _id: "$vehicleType", count: { $sum: 1 } } },
            { $sort: { count: -1 } }
          ],
          bestDay: [
            { $match: { status: "completed" } },
            { $project: { dayOfWeek: { $dayOfWeek: "$completedAt" } } },
            { $group: { _id: "$dayOfWeek", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 1 }
          ]
        }
      }
    ]);

    const days = ["", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const formatHour = (h) => (h % 12 || 12) + (h >= 12 ? " PM" : " AM");

    res.json({
      success: true,
      data: {
        lifetime: stats[0].lifetime[0] || { totalEarnings: 0, totalRides: 0, totalDistance: 0, avgFare: 0 },
        earnings: stats[0].earnings[0] || { today: 0, week: 0, month: 0, year: 0 },
        status: stats[0].statusAnalytics,
        dayNight: stats[0].dayNight,
        peakHour: stats[0].peakHour[0] ? formatHour(stats[0].peakHour[0]._id) : "N/A",
        bestDay: stats[0].bestDay[0] ? days[stats[0].bestDay[0]._id] : "N/A",
        topVehicle: stats[0].vehicleStats[0]?._id || "N/A"
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};



export const getAllRiders = async (req, res) => {
  try {
    // Hum aggregation use karenge taaki har user ki rides count ho sake
    const riders = await UserModel.aggregate([
      {
        $lookup: {
          from: "rides",         // Ride collection ka asli naam (usually lowercase plural)
          localField: "_id",     // User ki ID
          foreignField: "user",  // Ride model mein user/rider ki field ka naam
          as: "allRides"
        }
      },
      {
        $addFields: {
          // Sirf 'completed' rides count karni hai to filter lagayein, 
          // varna total ke liye: { $size: "$allRides" }
          totalRides: { $size: "$allRides" }
        }
      },
      {
        $project: { allRides: 0 } // Extra data remove karein
      }
    ]);

    res.json({ success: true, riders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// --- HELPER: Haversine Distance Calculation ---



// 2. Find Ongoing Rides (Route Matching within 3KM)




// 1. Save a new fixed route (Driver ek baar fill karega)


export const createRouteTemplate = async (req, res) => {
  try {
    const {
      routeName,
      pickupPoint,
      vehicleType,
      departureDate,
      departureTime,
      passengerLimit,
      stops
    } = req.body;

    // 1. Driver Authentication Check
    const driverId = req.driver?._id || req.driver?.id || req.user?._id;

    if (!driverId) {
      return res.status(401).json({ success: false, message: "Unauthorized: Driver not found" });
    }

    if (!stops || !Array.isArray(stops)) {
      return res.status(400).json({ success: false, message: "Stops are required" });
    }

    // 2. Calculations
    // Number() use karne se string values automatically number mein convert ho jayengi (preventing 500 error)
    const totalDistance = stops.reduce((acc, stop) => acc + Number(stop.distanceFromStart || 0), 0);
    const totalFare = stops.reduce((acc, stop) => acc + Number(stop.fare || 0), 0);

    // 3. Create Document with New Fields
    const newRoute = await RouteTemplateModel.create({
      driver: driverId,
      routeName,
      pickupPoint,
      vehicleType: vehicleType || "Auto",
      departureDate,
      departureTime,
      passengerLimit: Number(passengerLimit) || 1,
      stops: stops.map(s => ({
        stopName: s.stopName,
        distanceFromStart: Number(s.distanceFromStart),
        fare: Number(s.fare),
        estimatedMinutes: Number(s.estimatedMinutes || 0),
        order: Number(s.order)
      })),
      totalDistance: parseFloat(totalDistance.toFixed(1)),
      totalFare: Math.round(totalFare)
    });

    res.status(201).json({
      success: true,
      message: "Route schedule saved successfully!",
      route: newRoute
    });

  } catch (error) {
    console.error("SAVE_ROUTE_ERROR:", error);
    res.status(500).json({ success: false, message: "Server Error: " + error.message });
  }
};

// --- GET ALL ROUTES FOR DRIVER ---
export const getDriverRoutes = async (req, res) => {
  try {
    const driverId = req.driver?._id || req.driver?.id || req.user?._id;

    // Latest routes pehle dikhane ke liye sort({ createdAt: -1 })
    const routes = await RouteTemplateModel.find({ driver: driverId }).sort({ createdAt: -1 });

    res.status(200).json({ success: true, routes });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- GET ALL ROUTES ---
export const getMyRoutes = async (req, res) => {
  try {
    const driverId = req.driver?._id || req.driver?.id;

    const routes = await RouteTemplateModel.find({ driver: driverId }).sort({ createdAt: -1 });

    res.status(200).json({ success: true, routes });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 2. Get all saved routes for the logged-in driver

// 3. Delete a route
export const deleteRoute = async (req, res) => {
  try {
    await RouteTemplateModel.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Route deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// --- DELETE A ROUTE TEMPLATE ---
export const deleteRouteTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const driverId = req.driver?._id || req.user?._id;

    // 1. Find the route and check ownership
    const route = await RouteTemplateModel.findOne({ _id: id, driver: driverId });

    if (!route) {
      return res.status(404).json({
        success: false,
        message: "Route not found or you are not authorized to delete it."
      });
    }

    // 2. Security: Prevent deleting a trip that is currently LIVE
    if (route.isLive) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete a trip while it is LIVE. Please stop the trip first."
      });
    }

    // 3. Perform deletion
    await RouteTemplateModel.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: "Route deleted successfully"
    });
  } catch (error) {
    console.error("DELETE_ROUTE_ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};


// --- TRIP START KAREIN (Taki Users ko dikhne lage) ---
export const startRouteTrip = async (req, res) => {
  try {
    const { templateId, coords } = req.body;
    const driverId = req.driver?._id || req.user?._id;

    // 1. Pehle driver ki saari baaki trips ko offline karein (taaki ek baar mein ek hi live ho)
    await RouteTemplateModel.updateMany({ driver: driverId }, { isLive: false });

    // 2. Is specific template ko live karein
    const activeRoute = await RouteTemplateModel.findByIdAndUpdate(
      templateId,
      {
        isLive: true,
        currentLiveLocation: { type: "Point", coordinates: [coords[0], coords[1]] }
      },
      { new: true }
    );

    res.json({ success: true, message: "Trip is now LIVE! Users can see you.", route: activeRoute });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- TRIP STOP KAREIN (Taki Users ko dikhna band ho jaye) ---
export const stopRouteTrip = async (req, res) => {
  try {
    const driverId = req.driver?._id || req.user?._id;
    await RouteTemplateModel.updateMany({ driver: driverId }, { isLive: false });
    res.json({ success: true, message: "Trip Stopped. You are now offline for this route." });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


 
export const updateLiveLocation = async (req, res) => {
  try {
    const { coords, address } = req.body; // Mapbox se aaya hua real address aur coords
    const driverId = req.driver?._id || req.user?._id;

    if (!coords || coords.length !== 2) {
      return res.status(400).json({ success: false, message: "Invalid coordinates" });
    }

    // Prepare Update Data
    const updateData = {
      location: {
        type: "Point",
        coordinates: [Number(coords[0]), Number(coords[1])]
      }
    };
 
    if (address) {
      updateData.currentAddress = address;
    }

    // 1. Update Driver's Global Location & Address (for nearby search)
    const updatedDriver = await DriverModel.findByIdAndUpdate(
      driverId,
      { $set: updateData },
      { new: true }
    );

    if (!updatedDriver) {
        return res.status(404).json({ success: false, message: "Driver not found" });
    }
 
    await RouteTemplateModel.findOneAndUpdate(
      { driver: driverId, isLive: true },
      {
        $set: {
          currentLiveLocation: {
            type: "Point",
            coordinates: [Number(coords[0]), Number(coords[1])]
          }
        }
      }
    );

    res.status(200).json({
      success: true,
      message: "Location & Address Synced",
      location: updatedDriver.location,
      address: updatedDriver.currentAddress // Response mein naya address bhej rahe hain
    });

  } catch (error) {
    console.error("GPS_SYNC_ERROR:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// rideControllers.js mein is function ko replace karein
export const searchLiveRoutes = async (req, res) => {
  try {
    const { query, vehicleType } = req.query;
    let filter = { isLive: true };

    if (vehicleType && vehicleType !== 'All') filter.vehicleType = vehicleType;

    if (query) {
      filter.$or = [
        { pickupPoint: { $regex: query, $options: "i" } },
        { routeName: { $regex: query, $options: "i" } },
        { "stops.stopName": { $regex: query, $options: "i" } }
      ];
    }

    // ✅ FIX: Seedha find karein, aggregation nahi. 
    // Ab ye pichli completed rides ko count nahi karega.
    const routes = await RouteTemplateModel.find(filter)
      .populate("driver", "fullName phone profilePhoto rating vehicle");

    res.status(200).json({ success: true, routes });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// rideControllers.js mein is function ko replace karein
// export const bookFixedRouteRide = async (req, res) => {
//   try {
//     const { templateId, stopId } = req.body;
//     const userId = req.user._id;

//     // 1. Pending payment check (Aapka existing logic)
//     const hasUnpaidRide = await RideModel.findOne({
//       user: userId,
//       paymentStatus: "pending",
//       status: { $ne: "cancelled" }
//     });

//     if (hasUnpaidRide) {
//       return res.status(400).json({ success: false, message: "Previous payment is pending." });
//     }

//     // 2. Template details fetch karein
//     const template = await RouteTemplateModel.findById(templateId).populate("driver");
//     if (!template || !template.isLive) {
//       return res.status(400).json({ success: false, message: "This trip is no longer active." });
//     }

//     // 3. ✅ CAPACITY CHECK (Sold Out Validation)
//     const currentBookings = await RideModel.countDocuments({
//       routeTemplateId: templateId,
//       status: { $in: ["requested", "accepted", "arrived", "ongoing", "completed"] }
//     });

//     if (currentBookings >= template.passengerLimit) {
//       return res.status(400).json({ 
//         success: false, 
//         message: "Sold Out! This vehicle is fully booked. 🚌" 
//       });
//     }

//     // 4. Stop validation
//     const selectedStop = template.stops.find(s => s._id.toString() === stopId);
//     if (!selectedStop) {
//       return res.status(400).json({ success: false, message: "Invalid stop selected." });
//     }

//     // 5. Timing Calculation
//     const departureStr = `${template.departureDate}T${template.departureTime}:00`;
//     const departureDateObj = new Date(departureStr);
//     const reachTimeObj = new Date(departureDateObj.getTime() + selectedStop.estimatedMinutes * 60000);

//     // 6. Create Ride
//     const newRide = await RideModel.create({
//       user: userId,
//       driver: template.driver._id,
//       pickup: {
//         address: template.pickupPoint,
//         location: template.currentLiveLocation
//       },
//       drop: {
//         address: selectedStop.stopName,
//         location: { type: "Point", coordinates: [0, 0] }
//       },
//       city: "Fixed Route",
//       areaName: selectedStop.stopName,
//       vehicleType: template.vehicleType,
//       distanceKm: selectedStop.distanceFromStart,
//       durationMin: selectedStop.estimatedMinutes,
//       fare: selectedStop.fare,
//       otp: Math.floor(1000 + Math.random() * 9000).toString(),
//       status: "accepted", 
//       isFixedRoute: true,
//       routeTemplateId: templateId,
//       scheduledDeparture: {
//         date: template.departureDate,
//         time: template.departureTime
//       },
//       estimatedReachTime: reachTimeObj,
//       selectedStopDetails: {
//         stopName: selectedStop.stopName,
//         distanceFromStart: selectedStop.distanceFromStart,
//         estimatedMinutesFromStart: selectedStop.estimatedMinutes
//       }
//     });

//     res.status(201).json({ success: true, message: "Booking Confirmed! 🎟️", ride: newRide });
//   } catch (error) {
//     res.status(500).json({ success: false, message: error.message });
//   }
// };


export const bookFixedRouteRide = async (req, res) => {
  try {
    const { templateId, stopId } = req.body;
    const userId = req.user._id;

    // 1. Pending payment check (KEEPING YOUR LOGIC)
    const hasUnpaidRide = await RideModel.findOne({
      user: userId,
      paymentStatus: "pending",
      status: { $ne: "cancelled" }
    });

    if (hasUnpaidRide) {
      return res.status(400).json({ success: false, message: "Previous payment is pending." });
    }

    // 2. Template details fetch (KEEPING YOUR LOGIC)
    const template = await RouteTemplateModel.findById(templateId).populate("driver");
    if (!template || !template.isLive) {
      return res.status(400).json({ success: false, message: "This trip is no longer active." });
    }

    // 3. ✅ ATOMIC CAPACITY CHECK & INCREMENT (Prevents concurrent overbooking)
    const reservedTemplate = await RouteTemplateModel.findOneAndUpdate(
      { _id: templateId, $expr: { $lt: ["$bookedCount", "$passengerLimit"] } },
      { $inc: { bookedCount: 1 } },
      { new: true }
    );
    if (!reservedTemplate) {
      return res.status(400).json({
        success: false,
        message: `Sold Out! Round ${template.currentRound || 1} is fully booked. 🚌`
      });
    }

    // 4. Stop validation (KEEPING YOUR LOGIC)
    const selectedStop = template.stops.find(s => s._id.toString() === stopId);
    if (!selectedStop) {
      await RouteTemplateModel.findByIdAndUpdate(templateId, { $inc: { bookedCount: -1 } });
      return res.status(400).json({ success: false, message: "Invalid stop selected." });
    }

    // 5. Timing Calculation (KEEPING YOUR LOGIC)
    const departureStr = `${template.departureDate}T${template.departureTime}:00`;
    const departureDateObj = new Date(departureStr);
    const reachTimeObj = new Date(departureDateObj.getTime() + (selectedStop.estimatedMinutes || 0) * 60000);

    const globalSettings = await SettingsModel.findOne({ key: "global_config" });
    const busOrVehicleRate = globalSettings?.vehicleCommissions?.[template.vehicleType] ?? globalSettings?.commissionRate ?? 25;
    const lockedAdminCommission = Math.round((selectedStop.fare || 0) * (busOrVehicleRate / 100));

    // 6. Create Ride (UPDATED: Added roundNumber & locked vehicle commission)
    let newRide;
    try {
      newRide = await RideModel.create({
        user: userId,
        driver: template.driver._id,
        pickup: {
          address: template.pickupPoint,
          location: template.currentLiveLocation
        },
        drop: {
          address: selectedStop.stopName,
          location: { type: "Point", coordinates: [0, 0] }
        },
        city: "Fixed Route",
        areaName: selectedStop.stopName,
        vehicleType: template.vehicleType,
        distanceKm: selectedStop.distanceFromStart,
        durationMin: selectedStop.estimatedMinutes,
        fare: selectedStop.fare,
        commissionRateApplied: busOrVehicleRate,
        adminCommissionEarned: lockedAdminCommission,
        driverEarnings: (selectedStop.fare || 0) - lockedAdminCommission,
        otp: Math.floor(1000 + Math.random() * 9000).toString(),
        status: "accepted",
        isFixedRoute: true,
        routeTemplateId: templateId,
        // ✅ ROUND TRACKING
        roundNumber: template.currentRound || 1,
        scheduledDeparture: {
          date: template.departureDate,
          time: template.departureTime
        },
        estimatedReachTime: reachTimeObj,
        selectedStopDetails: {
          stopName: selectedStop.stopName,
          distanceFromStart: selectedStop.distanceFromStart,
          estimatedMinutesFromStart: selectedStop.estimatedMinutes
        }
      });
    } catch (createErr) {
      await RouteTemplateModel.findByIdAndUpdate(templateId, { $inc: { bookedCount: -1 } });
      throw createErr;
    }

    res.status(201).json({ success: true, message: "Booking Confirmed! 🎟️", ride: newRide });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// backend/controllers/routeController.js
// backend/controllers/rideControllers.js

export const resetRouteBookings = async (req, res) => {
  try {
    const { templateId } = req.body;

    // 1. Purani rides ko background mein complete mark karein (Safety ke liye)
    await RideModel.updateMany(
      { routeTemplateId: templateId, status: { $in: ["accepted", "ongoing"] } },
      { $set: { status: "completed", completedAt: new Date() } }
    );

    // 2. ✅ Round Update Logic
    // Isse seats 0 ho jayengi aur Round 1 se 2 ho jayega
    const updatedTemplate = await RouteTemplateModel.findByIdAndUpdate(
      templateId,
      {
        $set: { bookedCount: 0 },
        $inc: { currentRound: 1 }
      },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: `Round ${updatedTemplate.currentRound} Started! Seats reset to 0.`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// export const getTripManifest = async (req, res) => {
//   try {
//     const driverId = req.driver?._id || req.user?._id;

//     // 1. Driver ke saare active routes nikalna
//     const routes = await RouteTemplateModel.find({ driver: driverId }).sort({ departureTime: 1 });

//     // 2. Har route ke liye 'accepted' aur 'ongoing' rides nikalna
//     const manifest = await Promise.all(routes.map(async (route) => {
//       const bookings = await RideModel.find({
//         routeTemplateId: route._id,
//         status: { $in: ["accepted", "ongoing"] }
//       }).populate("user", "fullName phone profilePhoto");

//       return {
//         ...route._doc,
//         totalBookings: bookings.length,
//         passengers: bookings
//       };
//     }));

//     res.status(200).json({ success: true, manifest });
//   } catch (error) {
//     res.status(500).json({ success: false, message: error.message });
//   }
// };


export const getTripManifest = async (req, res) => {
  try {
    const driverId = req.driver?._id || req.user?._id;

    // 1. Database se Live Global Commission Rate fetch karein
    const settings = await SettingsModel.findOne({ key: "global_config" });
    const globalCommission = settings ? settings.commissionRate : 25; // Default 25 agar DB khali ho

    // 2. Driver ke saare active routes nikalna
    const routes = await RouteTemplateModel.find({ driver: driverId }).sort({ departureTime: 1 });

    // 3. Har route ke liye passengers nikalna
    const manifest = await Promise.all(routes.map(async (route) => {
      const bookings = await RideModel.find({
        routeTemplateId: route._id,
        status: { $in: ["accepted", "ongoing"] }
      }).populate("user", "fullName phone profilePhoto");

      return {
        ...route._doc,
        totalBookings: bookings.length,
        passengers: bookings
      };
    }));

    // Response mein manifest ke saath globalCommission bhi bhej rahe hain
    res.status(200).json({
      success: true,
      manifest,
      globalCommission
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getUserRideHistory = async (req, res) => {
  try {
    const userId = req.user._id;

    const history = await RideModel.find({
      user: userId,
      status: { $in: ["completed", "cancelled"] }
    })
      .populate("driver", "fullName phone vehicle profilePhoto")
      .sort({ createdAt: -1 }); // Latest rides first

    res.status(200).json({ success: true, history });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getDriverRideHistory = async (req, res) => {
  try {
    const driverId = req.driver?._id || req.user?._id;

    const history = await RideModel.find({
      driver: driverId,
      status: { $in: ["completed", "cancelled"] }
    })
      .populate("user", "fullName phone profilePhoto")
      .sort({ createdAt: -1 });

    // Summary calculation (Optional for Dashboard)
    const totalEarnings = history.reduce((acc, ride) => acc + (ride.status === 'completed' ? ride.fare : 0), 0);

    res.status(200).json({
      success: true,
      totalEarnings,
      history
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const completeGroupDrop = async (req, res) => {
  try {
    const { templateId, stopName } = req.body;
    const driverId = req.driver?._id || req.user?._id;

    const result = await RideModel.updateMany(
      {
        routeTemplateId: templateId,
        // Stop name exact match check karein
        "selectedStopDetails.stopName": stopName,
        // Status 'accepted' ya 'ongoing' dono chalenge
        status: { $in: ["accepted", "ongoing"] }
      },
      {
        $set: {
          status: "completed",
          completedAt: new Date()
        }
      }
    );

    res.status(200).json({
      success: true,
      message: `${result.modifiedCount} passengers dropped at ${stopName.split(',')[0]}`,
      count: result.modifiedCount
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Individual Ride Complete
export const completebus = async (req, res) => {
  try {
    const { rideId } = req.body;
    const ride = await RideModel.findByIdAndUpdate(
      rideId,
      { status: "completed", completedAt: new Date() },
      { new: true }
    );
    res.status(200).json({ success: true, message: "Passenger dropped successfully!", ride });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// export const completeGroupDrop = async (req, res) => {
//   try {
//     const { templateId, stopName } = req.body;
//     const driverId = req.driver?._id || req.user?._id;

//     // Un saari rides ko complete karo jo is driver ki hain, is route ki hain aur is stop par utarni hain
//     const result = await RideModel.updateMany(
//       { 
//         driver: driverId, 
//         routeTemplateId: templateId, 
//         "selectedStopDetails.stopName": stopName,
//         status: "ongoing" // Sirf unhe jo abhi gaadi mein hain
//       },
//       { 
//         $set: { 
//           status: "completed", 
//           completedAt: new Date() 
//         } 
//       }
//     );

//     res.status(200).json({ 
//       success: true, 
//       message: `${result.modifiedCount} passengers dropped at ${stopName.split(',')[0]}` 
//     });
//   } catch (error) {
//     res.status(500).json({ success: false, message: error.message });
//   }
// };

// @desc    Get Driver Earnings Stats
export const getDriverIncomeStats = async (req, res) => {
  try {
    const driverId = req.driver?._id || req.user?._id;
    if (!driverId) return res.status(401).json({ success: false, message: "Unauthorized" });

    const now = new Date();

    // Time Frames
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const stats = await RideModel.aggregate([
      {
        $match: {
          driver: new mongoose.Types.ObjectId(driverId),
          status: "completed",
          completedAt: { $exists: true }
        }
      },
      {
        $group: {
          _id: null,

          // 💰 Net Earnings (Fix: Use driverEarnings instead of fare)
          todayEarnings: {
            $sum: { $cond: [{ $gte: ["$completedAt", startOfToday] }, "$driverEarnings", 0] }
          },
          monthlyEarnings: {
            $sum: { $cond: [{ $gte: ["$completedAt", startOfMonth] }, "$driverEarnings", 0] }
          },
          yearlyEarnings: {
            $sum: { $cond: [{ $gte: ["$completedAt", startOfYear] }, "$driverEarnings", 0] }
          },
          lifetimeEarnings: { $sum: "$driverEarnings" },

          // 🚕 Ride counts (Remain the same)
          todayRides: {
            $sum: { $cond: [{ $gte: ["$completedAt", startOfToday] }, 1, 0] }
          },
          monthlyRides: {
            $sum: { $cond: [{ $gte: ["$completedAt", startOfMonth] }, 1, 0] }
          },
          yearlyRides: {
            $sum: { $cond: [{ $gte: ["$completedAt", startOfYear] }, 1, 0] }
          },
          lifetimeRides: { $sum: 1 }
        }
      }
    ]);

    const s = stats[0] || {};

    res.json({
      success: true,
      stats: {
        earnings: {
          // Math.round is used to keep the UI clean
          today: Math.round(s.todayEarnings || 0),
          monthly: Math.round(s.monthlyEarnings || 0),
          yearly: Math.round(s.yearlyEarnings || 0),
          lifetime: Math.round(s.lifetimeEarnings || 0)
        },
        rides: {
          today: s.todayRides || 0,
          monthly: s.monthlyRides || 0,
          yearly: s.yearlyRides || 0,
          lifetime: s.lifetimeRides || 0
        }
      }
    });

  } catch (error) {
    console.error("INCOME_STATS_ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};



export const getCurrentActiveRideFor = async (req, res) => {
  try {
    const userId = req.user._id; // Middleware se user ID

    // 1. User ki sabse latest ride dhoondhein (Jo cancelled na ho)
    const ride = await RideModel.findOne({
      user: userId,
      status: { $ne: "cancelled" }
    })
      .populate("driver", "fullName phone profilePhoto vehicle location rating") // Driver details for UI
      .sort({ createdAt: -1 }); // Sabse naye wali ride pehle

    if (!ride) {
      return res.status(200).json({ success: true, ride: null });
    }

    // 2. Logic: Konsi ride "Active" maani jayegi?
    const activeStatuses = ["requested", "accepted", "arrived", "ongoing"];

    // Agar ride abhi chal rahi hai
    if (activeStatuses.includes(ride.status)) {
      return res.status(200).json({ success: true, ride });
    }

    // 3. Special Case: Completed Ride (Thank You Screen ke liye)
    // Agar ride "completed" hai, par usey complete huye 5 minute se kam huye hain
    if (ride.status === "completed") {
      const now = new Date();
      const completedTime = new Date(ride.completedAt || ride.updatedAt);
      const diffInMinutes = (now - completedTime) / (1000 * 60);

      if (diffInMinutes < 5) { // 5 minute ka buffer time
        return res.status(200).json({ success: true, ride });
      }
    }

    // Agar ride purani hai ya buffer time khatam ho gaya, toh null bhein
    res.status(200).json({ success: true, ride: null });

  } catch (error) {
    console.error("ACTIVE_RIDE_ERROR:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};



export const reverseGeocode = async (req, res) => {
  try {
    let { lat, lng, templateId } = req.query;

    // Logic: If templateId is provided, fetch the bus's current GPS from DB
    if (templateId) {
      const liveRoute = await RouteTemplateModel.findById(templateId);
      if (liveRoute && liveRoute.currentLiveLocation?.coordinates) {
        // Mapbox uses [lng, lat]
        lng = liveRoute.currentLiveLocation.coordinates[0];
        lat = liveRoute.currentLiveLocation.coordinates[1];
      } else {
        return res.status(404).json({ success: false, message: "Live location not found for this route" });
      }
    }

    if (!lat || !lng) {
      return res.status(400).json({ success: false, message: "Coordinates missing" });
    }

    // Mapbox Geocoding API call
    const response = await axios.get(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json`,
      {
        params: {
          access_token: process.env.MAPBOX_TOKEN || "",
          types: 'poi,neighborhood,locality,address',
          limit: 1,
        }
      }
    );

    const feature = response.data.features[0];

    res.status(200).json({
      success: true,
      coords: { lat, lng },
      place: feature?.place_name || "Moving on Route",
      shortName: feature?.text || "Unknown Location"
    });

  } catch (error) {
    console.error("MAPBOX PROXY ERROR:", error.message);
    res.status(500).json({ success: false, message: "Geocoding failed" });
  }
};

export const updatePaymentStatus = async (req, res) => {
  try {
    const { rideId, status } = req.body; // status: 'paid' or 'pending'
    const ride = await RideModel.findByIdAndUpdate(
      rideId,
      { paymentStatus: status },
      { new: true }
    );
    res.status(200).json({ success: true, message: `Payment marked as ${status}`, ride });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};



// Backend controller snippet
export const markRideMissed = async (req, res) => {
  try {
    const { rideId, reason } = req.body;
    const ride = await RideModel.findByIdAndUpdate(
      rideId,
      {
        status: "cancelled",
        cancelReason: reason,
        cancelledAt: new Date()
      },
      { new: true }
    );
    res.status(200).json({ success: true, message: "Ride marked as missed", ride });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};





// @desc    Get Global Stats for Admin
export const getAdminGlobalStats = async (req, res) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.setHours(0, 0, 0, 0));

    const stats = await RideModel.aggregate([
      { $match: { status: "completed" } },
      {
        $group: {
          _id: null,
          totalEarnings: { $sum: "$fare" },
          totalRides: { $sum: 1 },
          todayEarnings: { $sum: { $cond: [{ $gte: ["$completedAt", startOfToday] }, "$fare", 0] } }
        }
      }
    ]);

    const activeDrivers = await RouteTemplateModel.countDocuments({ isLive: true });
    const totalDrivers = await DriverModel.countDocuments();

    res.json({
      success: true,
      stats: stats[0] || { totalEarnings: 0, totalRides: 0, todayEarnings: 0 },
      activeDrivers,
      totalDrivers
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get Every Active Route & Passenger Manifest (The "God View")
export const getAllLiveManifests = async (req, res) => {
  try {
    // 1. Get all routes that are currently LIVE
    const liveRoutes = await RouteTemplateModel.find({ isLive: true })
      .populate("driver", "fullName phone vehicle vehicleType");

    // 2. Attach passenger list to each route
    const fullManifest = await Promise.all(liveRoutes.map(async (route) => {
      const passengers = await RideModel.find({
        routeTemplateId: route._id,
        status: { $in: ["accepted", "ongoing"] }
      }).populate("user", "fullName phone profilePhoto");

      return {
        ...route._doc,
        passengers
      };
    }));

    res.status(200).json({ success: true, manifests: fullManifest });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Global Ride History (Searchable)
export const getAllRideHistory = async (req, res) => {
  try {
    const rides = await RideModel.find()
      .populate("user", "fullName phone")
      .populate("driver", "fullName phone")
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ success: true, rides });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const getAdminMasterManifest = async (req, res) => {
  try {
    // 1. Get current commission from DB
    let settings = await SettingsModel.findOne({ key: "global_config" });
    if (!settings) {
      settings = await SettingsModel.create({ key: "global_config", commissionRate: 25 });
    }

    // 2. Fetch all routes
    const routes = await RouteTemplateModel.find()
      .populate("driver", "fullName phone profilePhoto vehicle")
      .sort({ createdAt: -1 });

    // 3. Calculate data for each route (using locked ride commission when available)
    const manifest = await Promise.all(routes.map(async (route) => {
      const bookings = await RideModel.find({
        routeTemplateId: route._id,
        status: { $ne: "cancelled" }
      }).populate("user", "fullName phone");

      const routeVehicleRate = settings?.vehicleCommissions?.[route.vehicleType] ?? settings.commissionRate;
      const grossRevenue = bookings.reduce((sum, b) => sum + (b.fare || 0), 0);
      const adminCommission = bookings.reduce((sum, b) => {
        if (b.adminCommissionEarned > 0) return sum + b.adminCommissionEarned;
        return sum + Math.round((b.fare || 0) * (routeVehicleRate / 100));
      }, 0);

      return {
        ...route._doc,
        passengers: bookings,
        grossRevenue,
        adminCommission,
        appliedCommissionRate: routeVehicleRate
      };
    }));

    const vehicleCommissions = {
      Bike: settings.vehicleCommissions?.Bike ?? settings.commissionRate,
      Auto: settings.vehicleCommissions?.Auto ?? settings.commissionRate,
      Cab: settings.vehicleCommissions?.Cab ?? settings.commissionRate,
      Bus: settings.vehicleCommissions?.Bus ?? settings.commissionRate
    };

    res.status(200).json({
      success: true,
      manifest,
      currentCommission: settings.commissionRate,
      vehicleCommissions
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// @desc    Update Global & Per-Vehicle Commission Rate
// @route   POST /api/admin/update-settings
export const updateAdminSettings = async (req, res) => {
  try {
    const { commissionRate, vehicleCommissions } = req.body;

    if (commissionRate === undefined && !vehicleCommissions) {
      return res.status(400).json({ success: false, message: "Invalid commission rate" });
    }

    const updateSet = {};
    if (commissionRate !== undefined) {
      const rateNum = Number(commissionRate);
      if (isNaN(rateNum) || rateNum < 0 || rateNum > 100) {
        return res.status(400).json({ success: false, message: "Invalid commission rate" });
      }
      updateSet.commissionRate = rateNum;
    }

    if (vehicleCommissions && typeof vehicleCommissions === "object") {
      for (const v of ["Bike", "Auto", "Cab", "Bus"]) {
        if (vehicleCommissions[v] !== undefined) {
          const vRate = Number(vehicleCommissions[v]);
          if (isNaN(vRate) || vRate < 0 || vRate > 100) {
            return res.status(400).json({ success: false, message: `Invalid commission rate for ${v}` });
          }
          updateSet[`vehicleCommissions.${v}`] = vRate;
        }
      }
    }

    const settings = await SettingsModel.findOneAndUpdate(
      { key: "global_config" },
      { $set: updateSet },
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
    }

    res.status(200).json({
      success: true,
      message: "Commission updated successfully",
      commissionRate: settings.commissionRate,
      vehicleCommissions: settings.vehicleCommissions
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const finalizePayment = async (req, res) => {
  try {
    const { rideId, paymentMethod, amount } = req.body;

    // 1. Get the current global commission rate
    const settings = await SettingsModel.findOne({ key: "global_config" });
    const currentRate = settings ? settings.commissionRate : 25;

    // 2. Calculate the commission for THIS specific ride
    const adminProfit = Math.round(amount * (currentRate / 100));

    // 3. Update the ride and LOCK the commission values
    const updatedRide = await RideModel.findByIdAndUpdate(
      rideId,
      {
        status: "completed",
        paymentStatus: "paid",
        paymentMethod: paymentMethod,
        completedAt: new Date(),
        // LOCKING THE DATA HERE:
        commissionRateApplied: currentRate,
        adminCommissionEarned: adminProfit
      },
      { new: true }
    );

    // 4. Update Driver Wallet (Deducting locked profit)
    // ... your wallet deduction logic here ...

    res.json({ success: true, ride: updatedRide });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const getMonthlyAnalytics = async (req, res) => {
  try {
    const stats = await RideModel.aggregate([
      {
        $match: { status: "completed" }
      },
      {
        $group: {
          _id: {
            month: { $month: "$completedAt" },
            year: { $year: "$completedAt" }
          },
          totalRevenue: { $sum: "$fare" },
          totalAdminProfit: { $sum: "$adminCommissionEarned" },
          // This shows the average rate used during that specific month
          appliedRate: { $avg: "$commissionRateApplied" },
          totalRides: { $sum: 1 }
        }
      },
      { $sort: { "_id.year": -1, "_id.month": -1 } }
    ]);

    res.json({ success: true, stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};



 export const bookParcel = async (req, res) => {
  try {
    const {
      pickup,
      drop,
      vehicleType,
      parcelDetails,
      distanceKm,
      durationMin,
      couponCode,
      discountApplied
    } = req.body;

    const userId = req.user._id;
    const user = await UserModel.findById(userId);

    // 1. REFINED DEBT CHECK (Matches bookNewRide)
    // Only block if there's a finalized ride with fare > 0 and payment is pending
    const unpaidRide = await RideModel.findOne({
      user: userId,
      status: { $in: ["completed", "cancelled"] },
      paymentStatus: "pending",
      fare: { $gt: 0 } 
    });

    if (user.walletBalance < 0 || unpaidRide) {
      const debtAmount = user.walletBalance < 0 
        ? Math.abs(user.walletBalance) 
        : (unpaidRide ? unpaidRide.fare : 0);
      
      return res.status(400).json({
        success: false,
        message: `Clear Previous Dues 💳 | Please settle your pending debt of ₹${debtAmount} before booking a new delivery.`
      });
    }

    // 2. Input Validation
    if (!pickup || !drop || !parcelDetails || !parcelDetails.receiverPhone) {
      return res.status(400).json({ success: false, message: "Incomplete delivery details." });
    }

    // 3. Pricing & Commission Logic
    const config = await getPricingConfig(pickup.city || "Local", vehicleType, pickup.areaName);
    
    // Fetch Global Commission Rate
    const settings = await SettingsModel.findOne({ key: "global_config" });
    const commissionRate = settings ? settings.commissionRate : 25;

    // Formula: (Base + (Dist * Rate) + (Time * Rate)) * Surge
    let fareCalculation = config.baseFare + (distanceKm * config.perKmRate) + (durationMin * config.perMinuteRate);
    if (fareCalculation < config.minimumFare) fareCalculation = config.minimumFare;
    fareCalculation *= config.surgeMultiplier;

    // Add GST and Apply Server-Verified Discount
    const totalWithGst = Math.round(fareCalculation + (fareCalculation * config.gstPercentage) / 100);
    const verifiedDiscount = await computeServerDiscount(couponCode, totalWithGst);
    const finalFare = Math.max(0, Math.round(totalWithGst - verifiedDiscount));

    // Calculate Locked Earnings
    const adminCommission = Math.round(finalFare * (commissionRate / 100));
    const driverEarnings = finalFare - adminCommission;

    // 4. Create Parcel Ride Record
    const otp = Math.floor(1000 + Math.random() * 9000).toString();

    const newParcelRide = await RideModel.create({
      user: userId,
      pickup: {
        address: pickup.address,
        location: { type: "Point", coordinates: [pickup.coords.longitude, pickup.coords.latitude] }
      },
      drop: {
        address: drop.address,
        location: { type: "Point", coordinates: [drop.coords.longitude, drop.coords.latitude] }
      },
      city: pickup.city || "Local",
      areaName: pickup.areaName || "General Area",
      isParcel: true,
      parcelDetails,
      vehicleType,
      distanceKm: parseFloat(distanceKm),
      durationMin: parseInt(durationMin),
      fare: finalFare,
      commissionRateApplied: commissionRate, // Locked
      adminCommissionEarned: adminCommission, // Locked
      driverEarnings: driverEarnings, // Locked
      discountApplied: discountApplied || 0,
      couponUsed: couponCode ? couponCode.toUpperCase() : null,
      otp,
      status: "requested",
      paymentStatus: "pending"
    });

    // 5. Update Coupon Usage
    if (couponCode) {
      await OfferModel.findOneAndUpdate(
        { code: couponCode.toUpperCase() },
        { $inc: { usedCount: 1 } }
      );
    }

    // 6. Push Notification (Standardized Format)
    await sendHybridPush({
      receiverId: userId,
      role: "user",
      title: "Delivery Requested 📦",
      body: "We are assigning a courier to your location.",
      url: "/ride-summary",
      data: { rideId: newParcelRide._id.toString() }
    });

    res.status(201).json({ 
      success: true, 
      message: "Parcel delivery requested!", 
      ride: newParcelRide 
    });

  } catch (error) {
    console.error("PARCEL_BOOKING_ERROR:", error);
    res.status(500).json({ success: false, message: "Server Error: " + error.message });
  }
};


export const addFamousPlace = async (req, res) => {
  try {
    const { name, address, city, lng, lat } = req.body;
    const imageFile = req.file; // Multer se aane wali file

    // Validation
    if (!name || !address || !city || !lng || !lat) {
      return res.status(400).json({ success: false, message: "All text fields are required" });
    }

    if (!imageFile) {
      return res.status(400).json({ success: false, message: "Please upload an image file" });
    }

    // 1. Upload Image to Cloudinary
    let uploadedImageUrl;
    try {
      // imageFile.buffer ko Cloudinary par bhej rahe hain
      uploadedImageUrl = await uploadBufferToCloudinary(imageFile.buffer, "famous_places");
    } catch (uploadErr) {
      return res.status(500).json({ success: false, message: "Image Upload Failed: " + uploadErr.message });
    }

    // 2. Save to MongoDB
    const newPlace = await FamousPlaceModel.create({
      name,
      address,
      imageUrl: uploadedImageUrl, // Cloudinary ka URL yahan jayega
      city,
      location: {
        type: "Point",
        coordinates: [parseFloat(lng), parseFloat(lat)]
      }
    });

    res.status(201).json({
      success: true,
      message: "Destination Published! 🚀",
      place: newPlace
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 2. GET PLACES FOR USER (Active only)
export const getFamousPlaces = async (req, res) => {
  try {
    const places = await FamousPlaceModel.find({ isActive: true }).sort({ name: 1 });
    res.status(200).json({ success: true, places });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 3. GET ALL FOR ADMIN
export const getAllFamousPlacesAdmin = async (req, res) => {
  try {
    const places = await FamousPlaceModel.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, places });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 4. UPDATE PLACE
export const updateFamousPlace = async (req, res) => {
  try {
    const { name, address, imageUrl, city, lng, lat } = req.body;
    const updateData = {
      name, address, imageUrl, city,
      location: { type: "Point", coordinates: [parseFloat(lng), parseFloat(lat)] }
    };

    const updated = await FamousPlaceModel.findByIdAndUpdate(req.params.id, updateData, { new: true });
    res.json({ success: true, place: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 5. DELETE PLACE
export const deleteFamousPlace = async (req, res) => {
  try {
    await FamousPlaceModel.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const PENALTY_STANDARD = 25;
const PENALTY_CRITICAL = 50;
const NO_SHOW_WAIT_TIME = 300; // 5 minutes
const MAX_WAIT_REWARD = 30;
const MAX_DISTANCE_KM = 0.05; // 50 meters

export const logCallAttempt = async (req, res) => {
    try {
        const { rideId } = req.body;
        const ride = await RideModel.findByIdAndUpdate(
            rideId, 
            { $inc: { callAttempts: 1 } },
            { new: true }
        );
        if (!ride) return res.status(404).json({ success: false, message: "Ride not found" });
        res.json({ success: true, callAttempts: ride.callAttempts });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a = Math.sin(dLat / 2) ** 2 +
              Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
              Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

 export const driverCancelRide = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { rideId, reason, lat, lng } = req.body;
        const driverId = req.driver._id;

        const ride = await RideModel.findById(rideId).populate("user").session(session);
        const driver = await DriverModel.findById(driverId).session(session);

        if (!ride) throw new Error("Ride not found"); 
        
        // Security check: only the assigned driver can cancel
        if (ride.driver?.toString() !== driverId.toString()) {
            await session.abortTransaction();
            return res.status(403).json({ success: false, message: "Unauthorized: This is not your ride." });
        }

        // Prevent processing if already finished
        if (["completed", "cancelled"].includes(ride.status)) {
            await session.abortTransaction();
            return res.status(400).json({ success: false, message: "Ride is already finalized." });
        }

        const cancelMeta = {
            lat, lng,
            timestamp: new Date(),
            stateAtCancellation: ride.status,
            waitDurationSeconds: ride.arrivedAt ? Math.floor((Date.now() - new Date(ride.arrivedAt).getTime()) / 1000) : 0
        };

        // CRITICAL FIX: Add paymentStatus: "paid" so the user is not blocked from future bookings
        let updateData = { 
            status: "cancelled", 
            cancelledBy: "driver", 
            cancelReason: reason, 
            cancelMeta,
            paymentStatus: "paid" // Clears user debt
        };
 
        // ==========================================
        // CASE A: ONGOING (Driver cancels after starting)
        // ==========================================
        if (ride.status === "ongoing") {
            const PENALTY_CRITICAL = 50; 
            if (driver.walletBalance < PENALTY_CRITICAL) {
                throw new Error(`Insufficient balance (₹${driver.walletBalance}). ₹${PENALTY_CRITICAL} required to cancel ongoing ride.`);
            }
            driver.walletBalance -= PENALTY_CRITICAL;
            driver.warningCount = (driver.warningCount || 0) + 1;
            updateData.cancelReason = "CRITICAL_CANCEL_ONGOING";

            if (driver.warningCount >= 3) {
                driver.accountStatus = "suspended";
                driver.isBlocked = true;
            }

            await TransactionModel.create([{
                driverId, 
                userId: ride.user._id, 
                rideId,
                amount: PENALTY_CRITICAL, 
                type: "debit", 
                status: "completed",
                paymentMethod: "wallet",
                platformCommission: 0,
                description: "Penalty: Cancelled after trip started"
            }], { session });
        }
 
        // ==========================================
        // CASE B: RIDER NO-SHOW (Driver rewarded)
        // ==========================================
        else if (reason === "Rider No-Show (5min wait)") {
            const NO_SHOW_WAIT_TIME = 300; // 5 mins
            const MAX_WAIT_REWARD = 30;

            if (!ride.arrivedAt) throw new Error("You must reach pickup and tap 'Arrived' first.");
            
            if (cancelMeta.waitDurationSeconds < NO_SHOW_WAIT_TIME) {
                const waitRemaining = Math.ceil((NO_SHOW_WAIT_TIME - cancelMeta.waitDurationSeconds) / 60);
                throw new Error(`Wait Lock: Please wait ${waitRemaining} more min to claim compensation.`);
            }

            // Proximity Check (50 meters)
            const dist = calculateDistance(lat, lng, ride.pickup.location.coordinates[1], ride.pickup.location.coordinates[0]);
            if (dist > 0.05) throw new Error("GPS Error: You are too far from the pickup point to cancel as No-Show.");

            if ((ride.callAttempts || 0) < 1) throw new Error("Call Requirement: You must call the rider at least once.");

            const reward = Math.min(MAX_WAIT_REWARD, Math.round(ride.fare * 0.5));
            driver.walletBalance += reward;
            updateData.cancelledBy = "system";
            updateData.cancelReason = "USER_NO_SHOW_CONFIRMED";

            await UserModel.findByIdAndUpdate(ride.user._id, { $inc: { noShowCount: 1 } }).session(session);
            
            await TransactionModel.create([{
                driverId, 
                userId: ride.user._id, 
                rideId,
                amount: reward, 
                type: "credit", 
                status: "completed",
                paymentMethod: "wallet",
                platformCommission: 0,
                description: "Waiting reward: Rider No-Show"
            }], { session });
        }
 
        // ==========================================
        // CASE C: DRIVER FAULT (Breakdown/Emergency)
        // ==========================================
        else if (["Vehicle Issue / Breakdown", "Personal Emergency"].includes(reason)) {
            const PENALTY_STANDARD = 25;
            if (driver.walletBalance < PENALTY_STANDARD) {
                throw new Error(`Insufficient balance. ₹${PENALTY_STANDARD} required to cancel.`);
            }
            driver.walletBalance -= PENALTY_STANDARD;
            driver.cancelCount = (driver.cancelCount || 0) + 1;

            await TransactionModel.create([{
                driverId, 
                amount: PENALTY_STANDARD, 
                type: "debit", 
                status: "completed",
                paymentMethod: "wallet",
                platformCommission: 0,
                description: `Cancellation penalty: ${reason}`
            }], { session });
        }
 
        // Apply all updates to Ride and Driver
        Object.assign(ride, updateData);
        await ride.save({ session });
        await driver.save({ session });

        await session.commitTransaction();
        
        res.json({
            success: true,
            message: "Ride cancelled. User is now free to book again.",
            walletBalance: driver.walletBalance,
            isSuspended: driver.accountStatus === "suspended"
        });

    } catch (error) {
        await session.abortTransaction();
        res.status(400).json({ success: false, message: error.message });
    } finally {
        session.endSession();
    }
};
 