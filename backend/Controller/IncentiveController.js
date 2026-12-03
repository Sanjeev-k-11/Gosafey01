import mongoose from "mongoose";
import { IncentiveModel, DriverBonusModel } from "../Models/IncentiveModel.js";
import RideModel from "../Models/RideModel.js";
import DriverIncentiveProgress from "../Models/DriverIncentiveModel.js";
import DriverModel from "../Models/DriverModel.js";
import { sendHybridPush } from "../utils/pushNotifier.js";

 
/* ================= HELPER ================= */

const isTimeInRange = (start, end, current) => {
  if (start <= end) return current >= start && current <= end;
  return current >= start || current <= end; // overnight case
};

/* ================= AUTO INCENTIVE ENGINE ================= */
const processIncentives = async (ride) => {
  const driverId = ride.driver;
  const now = new Date();
  const currentTime = now.toTimeString().slice(0, 5);

  const activeRules = await IncentiveModel.find({ isActive: true });

  for (const rule of activeRules) {
    /* 1. ONE-TIME USE CHECK: Has driver already claimed this ID? */
    const alreadyClaimed = await DriverBonusModel.findOne({
      driver: driverId,
      incentive: rule._id
    });

    if (alreadyClaimed) continue; // Skip this rule if driver already used it

    /* 2. PEAK HOUR BONUS (Only if rule allows) */
    if (rule.type === "per_ride_bonus") {
      if (isTimeInRange(rule.startTime, rule.endTime, currentTime)) {
        await DriverBonusModel.create({
          driver: driverId,
          incentive: rule._id,
          amount: rule.rewardAmount,
          type: "peak_bonus",
          rideId: ride._id
        });
        ride.driverEarnings += rule.rewardAmount;

         sendHybridPush({
          receiverId: driverId,
          role: "driver",
          title: "Peak Hour Bonus! ⚡",
          body: `You earned an extra ₹${rule.rewardAmount} for this trip.`,
          url: "/driver/wallet"
        });
      }
    }

    /* 3. MILESTONE BONUS (Fresh count from rule creation) */
    if (rule.type === "milestone") {
      // Logic: Only count rides that happened AFTER this rule was created
      const completedRides = await RideModel.countDocuments({
        driver: driverId,
        status: "completed",
        completedAt: { $gte: rule.createdAt } // 🔥 Fix: Don't count past rides

      });

      if (completedRides >= rule.targetCount) {
        await DriverBonusModel.create({
          driver: driverId,
          incentive: rule._id,
          amount: rule.rewardAmount,
          type: "milestone"
          
        });
        sendHybridPush({
          receiverId: driverId,
          role: "driver",
          title: "Goal Achieved! 🏆",
          body: `Congratulations! You've completed ${rule.targetCount} rides. Claim your ₹${rule.rewardAmount} bonus now!`,
          url: "/driverIncentive"
        });
         
      }
    }
  }

  await ride.save();
};
 
/* ================= COMPLETE RIDE ================= */

export const completeRide = async (req, res) => {
  try {
    const { rideId } = req.body;

    const ride = await RideModel.findById(rideId);
    if (!ride) return res.status(404).json({ success: false, message: "Ride not found" });
    if (ride.status === "completed") {
      return res.status(400).json({ success: false, message: "Ride already completed" });
    }

    ride.status = "completed";
    ride.completedAt = new Date();

    // Example commission
    ride.driverEarnings = ride.fare * 0.8;

    await processIncentives(ride);

    res.json({
      success: true,
      message: "Ride completed. Earnings & incentives applied.",
      ride
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

 // Controller/rideControllers.js or wherever your logic is

 
export const getIncentiveMenuData = async (req, res) => {
  try {
    // 1. Safety check for Driver ID from middleware
    const driverId = req.driver?._id || req.user?._id;
    if (!driverId) return res.status(401).json({ success: false, message: "Unauthorized" });

    // 2. Fetch all Active Rules
    const allRules = await IncentiveModel.find({ isActive: true });

    const dashboard = await Promise.all(
      allRules.map(async (rule) => {
        try {
          // 3. Find progress for this specific driver and rule
          const progressRecord = await  DriverIncentiveProgress.findOne({
            driver: driverId,
            incentive: rule._id
          });

          let status = "not_started";
          let progress = 0;

          if (progressRecord) {
            status = progressRecord.status;

            // 4. Only count rides if status is active or achieved
            if (rule.type === "milestone") {
              progress = await RideModel.countDocuments({
                driver: driverId,
                status: "completed",
                completedAt: { $gte: progressRecord.activatedAt }
              });
            }

            // 5. Auto-update to 'achieved' if target met
            // Use Math.max/targetCount safety to prevent division by zero
            const target = rule.targetCount || 1;
            if (status === "active" && progress >= target) {
              progressRecord.status = "achieved";
              await progressRecord.save();
              status = "achieved";
            }
          }

          return {
            id: rule._id,
            title: rule.title,
            reward: rule.rewardAmount,
            target: rule.targetCount || 1,
            currentProgress: progress,
            status: status, // not_started | active | achieved | claimed
            type: rule.type,
            createdAt: rule.createdAt
          };
        } catch (err) {
          // If one rule fails, don't crash the whole loop
          return null; 
        }
      })
    );

    // Filter out any null values from failed loops
    const filteredDashboard = dashboard.filter(item => item !== null);

    res.json({
      success: true,
      incentives: filteredDashboard
    });

  } catch (error) {
    console.error("SERVER_ERROR_GET_INCENTIVES:", error.message);
    res.status(500).json({
      success: false,
      message: "Internal Server Error. Please check backend logs."
    });
  }
};

// 2. CLAIM REWARD (Add to Wallet manually)
 // Controller/incentiveController.js

export const claimIncentiveReward = async (req, res) => {
  try {
    const { incentiveId } = req.body;
    const driverId = req.driver._id;

    // 1. Progress record dhundein
    const progressRecord = await DriverIncentiveProgress.findOne({
      driver: driverId,
      incentive: incentiveId
    });

    if (!progressRecord) {
      return res.status(404).json({ success: false, message: "Record not found. Activate first." });
    }

    // 2. Pehle se claimed toh nahi hai?
    if (progressRecord.status === "claimed") {
      return res.status(400).json({ success: false, message: "You have already claimed this bonus." });
    }

    // 3. Original incentive rule aur reward amount nikalein
    const rule = await IncentiveModel.findById(incentiveId);
    if (!rule) return res.status(404).json({ success: false, message: "Incentive rule not found." });

    // 4. Double check progress (Safety check)
    // Counting rides after activation
    const currentCount = await RideModel.countDocuments({
      driver: driverId,
      status: "completed",
      completedAt: { $gte: progressRecord.activatedAt }
    });

    if (currentCount < rule.targetCount) {
      return res.status(400).json({ success: false, message: "Challenge not yet achieved." });
    }

    // 5. ATOMIC CLAIM + MONEY TRANSACTION: Wallet Update
    const claimedProgress = await DriverIncentiveProgress.findOneAndUpdate(
      { _id: progressRecord._id, status: { $ne: "claimed" } },
      { $set: { status: "claimed", claimedAt: new Date() } },
      { new: true }
    );

    if (!claimedProgress) {
      return res.status(400).json({ success: false, message: "You have already claimed this bonus." });
    }

    const driver = await DriverModel.findByIdAndUpdate(
      driverId,
      { $inc: { walletBalance: rule.rewardAmount } },
      { new: true }
    );
    if (!driver) return res.status(404).json({ success: false, message: "Driver not found." });

    // 6. History Record banayein (For "My History" tab)
    await DriverBonusModel.create({
      driver: driverId,
      incentive: incentiveId,
      amount: rule.rewardAmount,
      type: rule.type
    });

     await sendHybridPush({
      receiverId: driverId,
      role: "driver",
      title: "Bonus Credited! 💰",
      body: `₹${rule.rewardAmount} has been added to your wallet. Keep it up, Captain!`,
      url: "/driver/wallet"
    });

    res.status(200).json({ 
      success: true, 
      message: `₹${rule.rewardAmount} successfully added to your wallet!`, 
      walletBalance: driver.walletBalance 
    });

  } catch (error) {
    console.error("Claim Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const activateIncentive = async (req, res) => {
  try {
    const { incentiveId } = req.body;
    const driverId = req.driver._id; // From driverAuth middleware

    // 1. Check if the incentive rule exists and is currently live
    const rule = await IncentiveModel.findById(incentiveId);
    if (!rule || !rule.isActive) {
      return res.status(404).json({ 
        success: false, 
        message: "This incentive is no longer available." 
      });
    }

    // 2. Check if the driver has already activated or claimed this incentive
    const existingProgress = await DriverIncentiveProgress.findOne({
      driver: driverId,
      incentive: incentiveId
    });

    if (existingProgress) {
      return res.status(400).json({ 
        success: false, 
        message: "You have already started or claimed this challenge." 
      });
    }

    // 3. Create the progress record
    // This sets 'activatedAt' to NOW. 
    // Future ride counts will use: completedAt >= activatedAt
    await DriverIncentiveProgress.create({
      driver: driverId,
      incentive: incentiveId,
      status: "active",
      activatedAt: new Date()
    });

    await sendHybridPush({
      receiverId: driverId,
      role: "driver",
      title: "Challenge Started! 🏁",
      body: "Good luck, Captain! Your rides from now on will count towards this bonus.",
      url: "/driverIncentive"
    });

    res.status(200).json({
      success: true,
      message: "Challenge Activated! Good luck, Captain. 🚀"
    });

  } catch (error) {
    console.error("activateIncentive Error:", error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error: " + error.message
    });
  }
};

// GET /ride/incentive-history
export const getIncentiveHistory = async (req, res) => {
  try {
    const driverId = req.driver._id;
    const history = await DriverBonusModel.find({ driver: driverId })
      .populate('incentive', 'title type')
      .sort({ createdAt: -1 });

    res.json({ success: true, history });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
/* ================= DRIVER STATS ================= */

export const getDriverStats = async (req, res) => {
  try {
    const driverId = req.driver._id;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const rideStats = await RideModel.aggregate([
      {
        $match: {
          driver: new mongoose.Types.ObjectId(driverId),
          status: "completed",
          completedAt: { $gte: todayStart }
        }
      },
      {
        $group: {
          _id: null,
          rideEarnings: { $sum: "$driverEarnings" },
          totalRides: { $sum: 1 }
        }
      }
    ]);

    const bonusStats = await DriverBonusModel.aggregate([
      {
        $match: {
          driver: new mongoose.Types.ObjectId(driverId),
          createdAt: { $gte: todayStart }
        }
      },
      {
        $group: {
          _id: null,
          totalBonuses: { $sum: "$amount" }
        }
      }
    ]);

    const rides = rideStats[0] || { rideEarnings: 0, totalRides: 0 };
    const bonuses = bonusStats[0] || { totalBonuses: 0 };

    res.json({
      success: true,
      stats: {
        totalEarnings: rides.rideEarnings + bonuses.totalBonuses,
        rideEarnings: rides.rideEarnings,
        bonusEarnings: bonuses.totalBonuses,
        ridesCompleted: rides.totalRides
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


 
/* ======================================================
   ADMIN: CREATE INCENTIVE RULE
====================================================== */

export const createIncentiveRule = async (req, res) => {
  try {
    const {
      title,
      type,                // "per_ride_bonus" | "milestone"
      rewardAmount,
      targetCount,         // required for milestone
      startTime,           // "HH:mm" (peak bonus)
      endTime,             // "HH:mm" (peak bonus)
      isActive = true
    } = req.body;

    // ---------- VALIDATIONS ----------
    if (!title || !type || !rewardAmount) {
      return res.status(400).json({
        success: false,
        message: "Title, type and reward amount are required"
      });
    }

    if (!["per_ride_bonus", "milestone"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid incentive type"
      });
    }

    if (type === "milestone" && !targetCount) {
      return res.status(400).json({
        success: false,
        message: "Milestone incentives require targetCount"
      });
    }

    if (type === "per_ride_bonus" && (!startTime || !endTime)) {
      return res.status(400).json({
        success: false,
        message: "Peak bonuses require startTime and endTime"
      });
    }

    // ---------- CREATE RULE ----------
    const rule = await IncentiveModel.create({
      title,
      type,
      rewardAmount,
      targetCount: type === "milestone" ? targetCount : null,
      startTime: type === "per_ride_bonus" ? startTime : null,
      endTime: type === "per_ride_bonus" ? endTime : null,
      isActive
    });



    res.status(201).json({
      success: true,
      message: "Incentive rule created successfully",
      rule
    });

  } catch (error) {
    console.error("Create incentive error:", error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

/* ======================================================
   ADMIN: TOGGLE INCENTIVE (ENABLE / DISABLE)
====================================================== */

export const toggleIncentiveStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const rule = await IncentiveModel.findById(id);
    if (!rule) {
      return res.status(404).json({
        success: false,
        message: "Incentive rule not found"
      });
    }

    rule.isActive = !rule.isActive;
    await rule.save();

    res.json({
      success: true,
      message: `Incentive ${rule.isActive ? "activated" : "deactivated"}`,
      isActive: rule.isActive
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

/* ======================================================
   ADMIN: DELETE INCENTIVE RULE
====================================================== */

export const deleteIncentiveRule = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await IncentiveModel.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Incentive rule not found"
      });
    }

    res.json({
      success: true,
      message: "Incentive rule deleted"
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
