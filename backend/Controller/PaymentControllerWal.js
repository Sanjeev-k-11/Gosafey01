import DriverModel from "../Models/DriverModel.js";
import RideModel from "../Models/RideModel.js";
import TransactionModel from "../Models/TransactionModel.js";
import PayoutModel from "../Models/PayoutModel.js";
// import Razorpay from "razorpay";
import crypto from "crypto";
import DriverIncentiveProgress from "../Models/DriverIncentiveModel.js";
import mongoose from "mongoose";
import SettingsModel from "../Models/SettingsModel.js";
// import RazorpayPkg from "razorpay";
import UserModel from "../Models/UserModel.js";
import RefundRequestModel from "../Models/RefundRequestModel.js";
import { uploadBufferToCloudinary } from "../config/cloudinary.js";
// const Razorpay = RazorpayPkg.default || RazorpayPkg;
import Razorpay from "razorpay";
import axios from "axios";
// Add this line at the top of PaymentControllerWal.js
import { sendHybridPush } from "../utils/pushNotifier.js";
export const markAsPaid = async (req, res) => {
  try {
    const { payoutId, transactionId } = req.body;

    if (!transactionId) {
      return res.status(400).json({ success: false, message: "Transaction ID (UTR) is required" });
    }

    const payout = await PayoutModel.findById(payoutId);
    if (!payout) return res.status(404).json({ success: false, message: "Payout request not found" });

    // Update status
    payout.status = "paid";
    payout.transactionId = transactionId;
    payout.paidAt = new Date();
    await payout.save();

    res.json({ success: true, message: "Payout status updated to PAID" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const exportPayoutsCSV = async (req, res) => {
  try {
    const payouts = await PayoutModel.find().populate('driverId', 'fullName phone');

    let csv = "Driver Name,Phone,Amount,UPI ID,Status,Date\n";
    payouts.forEach(p => {
      csv += `${p.driverId?.fullName || 'N/A'},${p.driverId?.phone || 'N/A'},${p.amount || 0},${p.upiId || ''},${p.status},${p.createdAt ? p.createdAt.toLocaleDateString() : ''}\n`;
    });

    res.header('Content-Type', 'text/csv');
    res.attachment('driver_payouts.csv');
    res.send(csv);
  } catch (error) {
    res.status(500).send("Export failed");
  }
};

export const getWalletHistory = async (req, res) => {
  try {
    // req.driver._id comes from your driverAuth middleware
    const driverId = req.driver?._id;

    if (!driverId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    // Find transactions for this driver, sorted by latest first
    const history = await TransactionModel.find({ driverId })
      .sort({ createdAt: -1 })
      .limit(50); // Limit to last 50 for performance

    res.status(200).json({
      success: true,
      history
    });
  } catch (error) {
    console.error("Wallet History Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};


const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

console.log("RAZORPAY READY:", typeof razorpay.contacts);

export const createRechargeOrder = async (req, res) => {
  try {
    const { amount } = req.body; // Amount in INR
    const options = {
      amount: amount * 100, // to paise
      currency: "INR",
      receipt: `recharge_${Date.now()}`,
    };
    const order = await razorpay.orders.create(options);
    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};




// export const finalizePayment = async (req, res) => {
//   try {
//     const { rideId, paymentMethod, amount } = req.body;
//     const driverId = req.driver?._id || req.user?._id;

//     const ride = await RideModel.findById(rideId);
//     const driver = await DriverModel.findById(driverId);

//     if (!ride || !driver) return res.status(404).json({ success: false, message: "Data not found" });

//     const fareAmount = Number(amount);

//     // FIX: Use the commission rate saved in the ride, or fallback to a default
//     // Do NOT hardcode 0.25 here
//     const rate = ride.commissionRateApplied || 25; 
//     const commission = Math.round(fareAmount * (rate / 100)); 

//     if (paymentMethod === "cash") {
//       if (driver.walletBalance < commission) {
//         return res.status(400).json({ success: false, message: "Insufficient Balance" });
//       }
//       driver.walletBalance -= commission;
//     }

//     ride.status = "completed";
//     ride.paymentStatus = "paid"; 
//     ride.paymentMethod = paymentMethod;
//     ride.completedAt = new Date();

//     // Ensure the earned commission is saved correctly based on the DYNAMIC rate
//     ride.adminCommissionEarned = commission;

//     await TransactionModel.create({
//       rideId,
//       driverId,
//       userId: ride.user,
//       amount: fareAmount,
//       platformCommission: commission, // Saved dynamically
//       paymentMethod,
//       type: paymentMethod === "cash" ? "debit" : "credit",
//       status: "completed"
//     });

//     await ride.save();
//     await driver.save();

//     res.status(200).json({
//       success: true,
//       message: "Payment processed",
//       walletBalance: driver.walletBalance,
//       ride 
//     });

//   } catch (error) {
//     res.status(500).json({ success: false, message: error.message });
//   }
// };


// File: Controller/PaymentControllerWal.js

// File: Controller/PaymentControllerWal.js

export const finalizePayment = async (req, res) => {
  try {
    const { rideId, paymentMethod, amount } = req.body;
    const driverId = req.driver._id;

    const settings = await SettingsModel.findOne({ key: "global_config" });
    const globalRate = settings ? settings.commissionRate : 25;

    const ride = await RideModel.findById(rideId);
    const driver = await DriverModel.findById(driverId);

    if (!ride || !driver) {
      return res.status(404).json({ success: false, message: "Ride or Driver not found" });
    }

    if (ride.driver && ride.driver.toString() !== driverId.toString()) {
      return res.status(403).json({ success: false, message: "Unauthorized: You are not assigned to this ride" });
    }

    if (ride.paymentStatus === "paid") {
      return res.status(400).json({ success: false, message: "Ride payment already settled", walletBalance: driver.walletBalance });
    }

    const finalFare = Number(amount || ride.fare);
    const vehicleRate = settings?.vehicleCommissions?.[ride.vehicleType] ?? globalRate;
    const appliedRate = ride.commissionRateApplied > 0 ? ride.commissionRateApplied : vehicleRate;

    const adminCommission = Math.round(finalFare * (appliedRate / 100));
    const driverNetEarnings = finalFare - adminCommission;

    let walletChange = 0;

    if (paymentMethod === "cash") {
      if (driver.walletBalance < adminCommission) {
        return res.status(400).json({
          success: false,
          message: `Inadequate balance. Need ₹${adminCommission} in wallet.`
        });
      }
      driver.walletBalance -= adminCommission;
      walletChange = adminCommission;
    } else {
      driver.walletBalance += driverNetEarnings;
      walletChange = driverNetEarnings;
    }


    ride.status = "completed";
    ride.paymentStatus = "paid";
    ride.paymentMethod = paymentMethod;
    ride.fare = finalFare;
    ride.commissionRateApplied = appliedRate;
    ride.adminCommissionEarned = adminCommission;
    ride.driverEarnings = driverNetEarnings;
    ride.completedAt = new Date();

    await ride.save();
    await driver.save();

    await TransactionModel.create({
      rideId,
      driverId,
      userId: ride.user,
      amount: walletChange,
      platformCommission: adminCommission,
      paymentMethod,
      type: paymentMethod === "cash" ? "debit" : "credit",
      status: "completed"
    });

    res.status(200).json({
      success: true,
      message: "Ride settled successfully",
      walletBalance: driver.walletBalance
    });

  } catch (error) {
    console.error("FINALIZE_PAYMENT_ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const verifyRecharge = async (req, res) => {
  try {
    const { amount, razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;
    const driverId = req.driver._id;

    if (!razorpay_payment_id) {
      return res.status(400).json({ success: false, message: "Payment ID is required" });
    }

    // Prevent replay attack
    const existingTx = await TransactionModel.findOne({ razorpay_payment_id });
    if (existingTx) {
      return res.status(400).json({ success: false, message: "Payment already processed" });
    }

    // Verify signature if order_id & signature are supplied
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

    // Fetch payment from Razorpay to verify capture status & authoritative amount
    let verifiedAmount = 0;
    try {
      const rzpPayment = await razorpay.payments.fetch(razorpay_payment_id);
      if (!rzpPayment || (rzpPayment.status !== "captured" && rzpPayment.status !== "authorized")) {
        return res.status(400).json({ success: false, message: "Payment not captured by Razorpay" });
      }
      verifiedAmount = Number(rzpPayment.amount) / 100;
    } catch (rzpErr) {
      return res.status(400).json({ success: false, message: "Razorpay verification failed: " + rzpErr.message });
    }

    if (!verifiedAmount || verifiedAmount <= 0 || (amount && Number(amount) !== verifiedAmount)) {
      return res.status(400).json({ success: false, message: "Invalid or mismatched payment amount" });
    }

    const driver = await DriverModel.findByIdAndUpdate(
      driverId,
      { $inc: { walletBalance: verifiedAmount } },
      { new: true }
    );

    await TransactionModel.create({
      driverId,
      amount: verifiedAmount,
      platformCommission: 0,
      paymentMethod: "online_recharge",
      type: "credit",
      status: "completed",
      razorpay_payment_id,
      razorpay_order_id,
      userId: driverId
    });

    res.json({ success: true, balance: driver.walletBalance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const requestPayout = async (req, res) => {
  try {
    const { amount, upiId, fullName } = req.body;
    const driverId = req.driver?._id;

    // 1. Validate Input
    if (!amount || !upiId) {
      return res.status(400).json({ success: false, message: "Amount and UPI ID are required." });
    }

    const withdrawAmount = Number(amount);

    // 2. Strict Balance Check
    if (isNaN(withdrawAmount) || withdrawAmount < 200) {
      return res.status(400).json({ success: false, message: "Minimum withdrawal is ₹200." });
    }

    // Atomic balance deduction to prevent race-condition double-spend
    const driver = await DriverModel.findOneAndUpdate(
      { _id: driverId, walletBalance: { $gte: withdrawAmount } },
      { $inc: { walletBalance: -withdrawAmount }, $set: { upiId } },
      { new: true }
    );

    if (!driver) {
      const exists = await DriverModel.exists({ _id: driverId });
      if (!exists) return res.status(404).json({ success: false, message: "Driver not found." });
      return res.status(400).json({ success: false, message: "Insufficient wallet balance." });
    }

    // 3. Create Payout Record
    const payout = await PayoutModel.create({
      driverId,
      amount: withdrawAmount,
      upiId,
      status: "pending"
    });

    // 5. Create Transaction Log
    await TransactionModel.create({
      driverId,
      rideId: new mongoose.Types.ObjectId(), // Dummy ID or link to a ride if needed
      userId: driverId,
      amount: withdrawAmount,
      platformCommission: 0,
      type: "debit",
      paymentMethod: "qr", // Using 'qr' or 'cash' as per your enum
      status: "completed"
    });

    res.json({
      success: true,
      message: "Payout request sent. Wallet updated.",
      walletBalance: driver.walletBalance
    });
  } catch (error) {
    console.error("Payout Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
// PaymentControllerWal.js mein settleDriverPayout ko update ya naya banayein

  
export const settlePayoutRazorpay = async (req, res) => {
  try {
    const { payoutId } = req.body;

    // 1. Payout aur Driver details nikalen
    const payout = await PayoutModel.findById(payoutId).populate("driverId");
    if (!payout) return res.status(404).json({ success: false, message: "Request not found" });

    const driver = payout.driverId;

    // 2. Check karein kya driver Razorpay se linked hai?
    if (!driver.razorpayFundAccountId) {
      return res.status(400).json({ success: false, message: "Driver is not linked to RazorpayX System" });
    }

    // 3. Razorpay API Payout Call
    const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');

    const response = await axios.post(
      "https://api.razorpay.com/v1/payouts",
      {
        account_number: process.env.RAZORPAY_X_ACCOUNT_NUMBER, // .env mein ye hona zaroori hai
        fund_account_id: driver.razorpayFundAccountId,
        amount: payout.amount * 100, // INR to Paise
        currency: "INR",
        mode: "IMPS",
        purpose: "payout",
        queue_if_low_balance: true,
        reference_id: payout._id.toString(),
        narration: "Driver Payout Settlement"
      },
      { 
        headers: { 
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/json' 
        } 
      }
    );

    // 4. DB Update
    payout.status = "paid";
    payout.transactionId = response.data.id;
    payout.paidAt = new Date();
    payout.adminNotes = "Auto-Paid via RazorpayX";
    await payout.save();

    res.json({ success: true, message: "Payout successful via RazorpayX", data: response.data });

  } catch (error) {
    console.error("RAZORPAYX_ERROR:", error.response?.data || error.message);
    res.status(400).json({ 
      success: false, 
      message: error.response?.data?.error?.description || "Razorpay API error" 
    });
  }
};


export const getAdminFinancialStats = async (req, res) => {
  try {
    const { page = 1, limit = 100, filter = 'lifetime', search = "" } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    let dateQuery = {};
    const now = new Date();
    if (filter === 'week') {
      dateQuery.createdAt = { $gte: new Date(now.setDate(now.getDate() - 7)) };
    } else if (filter === 'month') {
      dateQuery.createdAt = { $gte: new Date(now.setMonth(now.getMonth() - 1)) };
    } else if (filter === 'year') {
      dateQuery.createdAt = { $gte: new Date(now.setFullYear(now.getFullYear() - 1)) };
    }

    const pipeline = [
      { $match: dateQuery },

      {
        $lookup: {
          from: "drivers",
          localField: "driverId",
          foreignField: "_id",
          as: "driverDetails"
        }
      },
      { $unwind: { path: "$driverDetails", preserveNullAndEmptyArrays: true } },

      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "userDetails"
        }
      },
      { $unwind: { path: "$userDetails", preserveNullAndEmptyArrays: true } },

      {
        $lookup: {
          from: "rides",
          localField: "rideId",
          foreignField: "_id",
          as: "rideDetails"
        }
      },
      { $unwind: { path: "$rideDetails", preserveNullAndEmptyArrays: true } },

      {
        $match: search ? {
          $or: [
            { "driverDetails.fullName": { $regex: search, $options: "i" } },
            { "driverDetails.phone": { $regex: search, $options: "i" } },
            { "_id": mongoose.isValidObjectId(search) ? new mongoose.Types.ObjectId(search) : null }
          ]
        } : {}
      }
    ];

    const results = await TransactionModel.aggregate([
      ...pipeline,
      {
        $facet: {
          metadata: [{ $count: "total" }],
          summary: [
            {
              $group: {
                _id: null,
                totalGross: { $sum: { $ifNull: ["$rideDetails.fare", "$amount"] } }, // Real Ride Fare
                totalFee: { $sum: "$platformCommission" },
                totalTransactions: { $sum: 1 }
              }
            }
          ],
          data: [
            { $sort: { createdAt: -1 } },
            { $skip: skip },
            { $limit: parseInt(limit) },
            {
              $project: {
                _id: 1,
                amount: 1,
                platformCommission: 1,
                paymentMethod: 1,
                type: 1,
                createdAt: 1,
                driverId: {
                  fullName: "$driverDetails.fullName",
                  phone: "$driverDetails.phone"
                },
                userId: {
                  fullName: "$userDetails.fullName",
                  phone: "$userDetails.phone"
                },
                rideId: {
                  fare: "$rideDetails.fare",
                  pickup: "$rideDetails.pickup",
                  drop: "$rideDetails.drop",
                  commissionRateApplied: "$rideDetails.commissionRateApplied"
                }
              }
            }
          ]
        }
      }
    ]);

    const finalResult = results[0];
    const totalLogs = finalResult.metadata[0]?.total || 0;

    res.status(200).json({
      success: true,
      summary: finalResult.summary[0] || { totalGross: 0, totalFee: 0, totalTransactions: 0 },
      logs: finalResult.data,
      pagination: {
        totalLogs,
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalLogs / limit)
      }
    });

  } catch (error) {
    console.error("ADMIN_FINANCIAL_ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};


export const getLeaderboard = async (req, res) => {
  try {
    const { type, search, filter = "lifetime" } = req.query;

    // 1. Setup Date Filter
    let dateQuery = {};
    const now = new Date();
    if (filter === "week") {
      dateQuery.createdAt = { $gte: new Date(now.setDate(now.getDate() - 7)) };
    } else if (filter === "month") {
      dateQuery.createdAt = { $gte: new Date(now.setMonth(now.getMonth() - 1)) };
    } else if (filter === "year") {
      dateQuery.createdAt = { $gte: new Date(now.setFullYear(now.getFullYear() - 1)) };
    }

    const pipeline = [
      { $match: dateQuery },

      {
        $lookup: {
          from: "rides", // Check your collection name in DB (usually 'rides')
          localField: "rideId",
          foreignField: "_id",
          as: "rideDetails"
        }
      },
      { $unwind: "$rideDetails" },

      // Filter by Search (City/Area)
      {
        $match: search ? {
          $or: [
            { "rideDetails.city": { $regex: search, $options: "i" } },
            { "rideDetails.areaName": { $regex: search, $options: "i" } }
          ]
        } : {}
      },

      // --- CRITICAL FIX: Use Ride fields for calculations ---
      {
        $group: {
          _id: "$driverId",
          rideCount: { $sum: 1 },
          // Fare from Ride model
          totalGross: { $sum: "$rideDetails.fare" },
          // Commission from Ride model
          totalFees: { $sum: "$rideDetails.adminCommissionEarned" },
          // Net Profit for Driver from Ride model
          netProfit: { $sum: "$rideDetails.driverEarnings" }
        }
      },

      // Join Driver Profile for display
      {
        $lookup: {
          from: "drivers",
          localField: "_id",
          foreignField: "_id",
          as: "driver"
        }
      },
      { $unwind: "$driver" },

      // Sort by Highest Net Profit
      { $sort: { netProfit: -1 } },

      {
        $project: {
          _id: 1,
          rideCount: 1,
          totalGross: 1,
          totalFees: 1,
          netProfit: 1,
          "driver.fullName": 1,
          "driver.profilePhoto": 1,
          "driver.vehicle": 1
        }
      }
    ];

    const result = await TransactionModel.aggregate(pipeline);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("LEADERBOARD_ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all payout requests for the logged-in driver
// @route   GET /payouts/wallet/payout-history
// Controller/PaymentController.js
export const getPayoutHistory = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20; // Show 5 per page for mobile comfort
    const skip = (page - 1) * limit;

    const total = await PayoutModel.countDocuments({ driverId: req.driver._id });
    const payouts = await PayoutModel.find({ driverId: req.driver._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      payouts,
      pagination: {
        total,
        currentPage: page,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) { res.status(500).json({ success: false }); }
};




export const getPendingPayouts = async (req, res) => {
  try {
    const { page = 1, filter = 'all', search = "" } = req.query;
    const limit = 50;
    const skip = (page - 1) * limit;

    let dateFilter = { status: "pending" };
    const now = new Date();

    if (filter === 'today') {
      dateFilter.createdAt = { $gte: new Date(now.setHours(0, 0, 0, 0)) };
    } else if (filter === 'week') {
      dateFilter.createdAt = { $gte: new Date(now.setDate(now.getDate() - 7)) };
    } else if (filter === 'month') {
      dateFilter.createdAt = { $gte: new Date(now.setMonth(now.getMonth() - 1)) };
    }

    const requests = await PayoutModel.find(dateFilter)
      .populate("driverId", "fullName phone walletBalance upiId")
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit);

    const total = await PayoutModel.countDocuments(dateFilter);

    res.json({ success: true, requests, totalPages: Math.ceil(total / limit) });
  } catch (error) { res.status(500).json({ success: false }); }
};
// 2. Settle Payment (Save Transaction Details)
export const settleDriverPayout = async (req, res) => {
  try {
    const { payoutId, transactionId, adminNote, paidFromAccount } = req.body;

    const payout = await PayoutModel.findById(payoutId);
    if (!payout) return res.status(404).json({ success: false, message: "Request not found" });

    // Update the Payout Record
    payout.status = "paid";
    payout.transactionId = transactionId; // The UTR/Ref Number
    payout.paidAt = new Date();
    payout.adminNotes = `${adminNote} | Paid from: ${paidFromAccount}`;

    // Save who paid (Admin ID from middleware)
    payout.paidBy = req.admin.id;

    await payout.save();
    await sendHybridPush({
      receiverId: payout.driverId,
      role: "driver",
      title: "Payout Paid 🎉",
      body: `₹${payout.amount} credited successfully`,
      url: "/payout-history"
    });

    res.json({ success: true, message: "Payment Settled Successfully!" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPayoutHistoryadmin = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 50; // Requirement: 50 per page
    const skip = (page - 1) * limit;
    const search = req.query.search || "";

    const pipeline = [
      { $match: { status: "paid" } },
      {
        $lookup: {
          from: "drivers",
          localField: "driverId",
          foreignField: "_id",
          as: "driver"
        }
      },
      { $unwind: "$driver" },
      {
        $match: {
          $or: [
            { "driver.fullName": { $regex: search, $options: "i" } },
            { "driver.phone": { $regex: search, $options: "i" } },
            { "upiId": { $regex: search, $options: "i" } },
            { "transactionId": { $regex: search, $options: "i" } }
          ]
        }
      },
      { $sort: { paidAt: -1 } },
      {
        $facet: {
          metadata: [{ $count: "total" }],
          data: [{ $skip: skip }, { $limit: limit }]
        }
      }
    ];

    const result = await PayoutModel.aggregate(pipeline);
    const payouts = result[0].data;
    const total = result[0].metadata[0]?.total || 0;

    res.json({
      success: true,
      payouts,
      totalPages: Math.ceil(total / limit),
      totalRecords: total
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
 
export const adminLinkDriverToRazorpay = async (req, res) => {
  try {
    const { driverId } = req.body;
    const driver = await DriverModel.findById(driverId);
    if (!driver) return res.status(404).json({ success: false, message: "Driver not found" });

    const auth = {
      username: process.env.RAZORPAY_KEY_ID,
      password: process.env.RAZORPAY_KEY_SECRET
    };

    // 1. Data Cleaning
    const cleanPhone = driver.phone.replace(/\D/g, '').slice(-10);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const driverEmail = (driver.email && emailRegex.test(driver.email)) 
      ? driver.email 
      : `driver${cleanPhone}@taxiapp.com`;

    // 2. Create/Fetch Contact
    let contactId = driver.razorpayContactId;
    if (!contactId) {
      const contactRes = await axios.post("https://api.razorpay.com/v1/contacts", {
        name: driver.fullName,
        contact: cleanPhone,
        email: driverEmail,
        type: "vendor",
        reference_id: driver._id.toString()
      }, { auth });
      contactId = contactRes.data.id;
    }

    // 3. Fund Account Logic (BANK ACCOUNT KO PEHLI PRIORITY)
    let fundAccountData = null;

    // Check if Bank Details exist (Priority 1)
    if (driver.payoutSettings?.accountNumber && driver.payoutSettings?.ifscCode) {
      console.log("Linking via Bank Account...");
      fundAccountData = {
        contact_id: contactId,
        account_type: "bank_account",
        bank_account: {
          name: driver.fullName,
          ifsc: driver.payoutSettings.ifscCode.toUpperCase().trim(),
          account_number: driver.payoutSettings.accountNumber.trim()
        }
      };
    } 
    // If no Bank details, then check UPI (Priority 2)
    else if (driver.upiId && driver.upiId.includes('@')) {
      console.log("Linking via UPI...");
      fundAccountData = {
        contact_id: contactId,
        account_type: "vpa",
        vpa: { address: driver.upiId.trim().toLowerCase() }
      };
    } else {
      return res.status(400).json({ 
        success: false, 
        message: "Driver has no valid Bank Details or UPI ID." 
      });
    }

    // Call Razorpay API
    const fundAccountRes = await axios.post(
      "https://api.razorpay.com/v1/fund_accounts", 
      fundAccountData, 
      { auth }
    );

    // 4. Save to DB
    driver.razorpayContactId = contactId;
    driver.razorpayFundAccountId = fundAccountRes.data.id;
    driver.razorpayAccountId = fundAccountRes.data.id;
    await driver.save();

    return res.json({ 
      success: true, 
      message: `Successfully linked via ${fundAccountData.account_type === 'vpa' ? 'UPI' : 'Bank Account'}` 
    });

  } catch (error) {
    console.error("RAZORPAY ERROR:", error.response?.data || error.message);
    const desc = error.response?.data?.error?.description || "Razorpay API error. Check Bank/UPI details.";
    return res.status(400).json({ success: false, message: desc });
  }
};


export const createUserWalletOrder = async (req, res) => {
  try {
    const { amount } = req.body; // In INR
    if (!amount || amount < 10) return res.status(400).json({ success: false, message: "Min amount ₹10" });

    const options = {
      amount: Math.round(amount * 100), // convert to paise
      currency: "INR",
      receipt: `user_rc_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);
    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const verifyUserWalletPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, amount } = req.body;
    const userId = req.user._id;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ success: false, message: "Missing payment verification fields" });
    }

    // Prevent replay attack
    const existingTx = await TransactionModel.findOne({ razorpay_payment_id });
    if (existingTx) {
      return res.status(400).json({ success: false, message: "Payment already credited" });
    }

    // A. Security Check: Signature Verification
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest("hex");

    const isAuthentic = expectedSignature === razorpay_signature;

    if (!isAuthentic) {
      console.error("PAYMENT_VERIFY_FAILED: Signature Mismatch");
      return res.status(400).json({ success: false, message: "Invalid payment signature" });
    }

    // Authoritative amount from Razorpay payment record
    let verifiedAmount = Number(amount);
    try {
      const rzpPayment = await razorpay.payments.fetch(razorpay_payment_id);
      if (rzpPayment && rzpPayment.amount) {
        verifiedAmount = Number(rzpPayment.amount) / 100;
      }
    } catch (rzpErr) {
      console.warn("Razorpay fetch fallback:", rzpErr.message);
    }

    if (!verifiedAmount || verifiedAmount <= 0) {
      return res.status(400).json({ success: false, message: "Invalid payment amount" });
    }

    // B. Database Update: User Wallet Balance (atomic replay guard via $ne)
    const user = await UserModel.findOneAndUpdate(
      { _id: userId, "walletTransactions.razorpay_payment_id": { $ne: razorpay_payment_id } },
      {
        $inc: { walletBalance: verifiedAmount },
        $push: {
          walletTransactions: {
            amount: verifiedAmount,
            type: 'credit',
            description: "Wallet Top-up via Razorpay",
            razorpay_payment_id: razorpay_payment_id,
            timestamp: new Date()
          }
        }
      },
      { new: true }
    );

    if (!user) {
      return res.status(400).json({ success: false, message: "Payment already processed or user not found" });
    }

    // C. Create Global Transaction Log
    try {
      await TransactionModel.create({
        userId: userId,
        amount: verifiedAmount,
        platformCommission: 0,
        type: "credit",
        paymentMethod: "online_recharge",
        status: "completed",
        razorpay_payment_id: razorpay_payment_id,
        razorpay_order_id: razorpay_order_id,
        description: `Wallet recharge: ${razorpay_payment_id}`
      });
    } catch (txError) {
      console.error("Log Creation Silent Error:", txError.message);
    }

    // D. Push Notification
    try {
      await sendHybridPush({
        receiverId: userId,
        role: "user",
        title: "Wallet Top-up Successful 💳",
        body: `₹${verifiedAmount} has been added to your wallet.`,
        url: "/wallet"
      });
    } catch (pushError) {
      console.error("Notification Error:", pushError.message);
    }

    return res.json({ 
      success: true, 
      balance: user.walletBalance, 
      message: "Payment verified and wallet updated!" 
    });

  } catch (err) {
    console.error("CRITICAL_VERIFY_ERROR:", err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};


 

export const getAllUserWalletTransactions = async (req, res) => {
  try {
    const { search, page = 1, limit = 50 } = req.query;
    const skip = (page - 1) * limit;

    // Aggregation pipeline to extract transactions from the array inside users
    const pipeline = [
      { $unwind: "$walletTransactions" }, // Turn array into individual documents
      { $match: { "walletTransactions.type": "credit" } }, // Only show money added
      {
        $lookup: {
          from: "users", // Join with user info
          localField: "_id",
          foreignField: "_id",
          as: "userDetails"
        }
      },
      { $unwind: "$userDetails" },
      {
        $project: {
          _id: "$walletTransactions._id",
          userName: "$userDetails.fullName",
          phone: "$userDetails.phone",
          amount: "$walletTransactions.amount",
          description: "$walletTransactions.description",
          razorpay_payment_id: "$walletTransactions.razorpay_payment_id",
          timestamp: "$walletTransactions.timestamp",
        }
      },
      { $sort: { timestamp: -1 } },
      { $skip: skip },
      { $limit: parseInt(limit) }
    ];

    const transactions = await UserModel.aggregate(pipeline);

    // Calculate total money collected
    const stats = await UserModel.aggregate([
      { $unwind: "$walletTransactions" },
      { $match: { "walletTransactions.type": "credit" } },
      { $group: { _id: null, totalAdded: { $sum: "$walletTransactions.amount" } } }
    ]);

    res.status(200).json({
      success: true,
      transactions,
      totalCollected: stats[0]?.totalAdded || 0
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};



// export const requestWalletRefund = async (req, res) => {
//   try {
//     const { amount, method, paymentId, reason } = req.body;
//     const user = req.user; // From Usermiddleware

//     // 1. Validation: Check if amount is valid
//     if (amount <= 0) return res.status(400).json({ success: false, message: "Invalid amount" });

//     // 2. Validation: Check if user has enough balance
//     if (user.walletBalance < amount) {
//       return res.status(400).json({ success: false, message: "Insufficient wallet balance" });
//     }

//     let qrCodeUrl = "";
//     // 3. Handle QR Code upload if present
//     if (req.file) {
//       qrCodeUrl = await uploadBufferToCloudinary(req.file.buffer, "refund_qrs");
//     }

//     // 4. Create Request
//     const refund = await RefundRequestModel.create({
//       userId: user._id,
//       amount: Number(amount),
//       method,
//       paymentId: paymentId || "",
//       qrCodeUrl,
//       reason,
//       status: 'pending'
//     });

//     // 5. Optional: Deduct balance immediately or wait for approval?
//     // Usually, we deduct it now so they can't double-spend it.
//     user.walletBalance -= Number(amount);
//     await user.save();

//     res.status(201).json({ success: true, message: "Refund request submitted. Funds locked for processing." });
//   } catch (error) {
//     res.status(500).json({ success: false, message: error.message });
//   }
// };

// PaymentControllerWal.js update karein

export const requestWalletRefund = async (req, res) => {
  try {
    const { amount, method, paymentId, reason } = req.body; // method can be 'original_source' or 'manual'
    const user = req.user;

    const refundAmount = Number(amount);
    if (!refundAmount || refundAmount <= 0) return res.status(400).json({ success: false, message: "Invalid amount" });

    // Agar user "Original Source" choose karta hai, toh paymentId compulsory hai
    if (method === 'original_source' && !paymentId) {
      return res.status(400).json({ success: false, message: "Payment ID is required for original source refund" });
    }

    // Atomic balance deduction to prevent race condition double-refund
    const updatedUser = await UserModel.findOneAndUpdate(
      { _id: user._id, walletBalance: { $gte: refundAmount } },
      { $inc: { walletBalance: -refundAmount } },
      { new: true }
    );
    if (!updatedUser) {
      return res.status(400).json({ success: false, message: "Insufficient balance" });
    }

    let qrCodeUrl = "";
    if (req.file) {
      qrCodeUrl = await uploadBufferToCloudinary(req.file.buffer, "refund_qrs");
    }

    const refund = await RefundRequestModel.create({
      userId: user._id,
      amount: refundAmount,
      method, // 'original_source', 'upi', 'bank_transfer'
      paymentId: paymentId || "",
      qrCodeUrl,
      reason,
      status: 'pending'
    });

    await sendHybridPush({
      receiverId: user._id,
      role: "user",
      title: "Refund Request Received 📩",
      body: `Your refund request for ₹${amount} is pending. We will notify you once processed.`,
      url: "/statusrewallet"
    });

    res.status(201).json({ success: true, message: "Refund request submitted." });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// In Controller/PaymentControllerWal.js

export const getRefundHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    
    // 1. Fetch Data
    const refunds = await RefundRequestModel.find({ userId })
      .sort({ createdAt: -1 })
      .lean(); // Convert to plain object for modification

    // 2. Helper to add Days
    const addDays = (date, days) => {
      const result = new Date(date);
      result.setDate(result.getDate() + days);
      return result;
    };

    // 3. Process Timeline for each refund
    const processedRefunds = refunds.map(refund => {
      const created = new Date(refund.createdAt);
      const isProcessed = refund.status === 'processed';
      const isRejected = refund.status === 'rejected';

      // Calculate Expected Dates
      const gatewayDate = isProcessed ? refund.processedAt : addDays(created, 2);
      const bankDate = isProcessed ? addDays(new Date(refund.processedAt), 5) : addDays(created, 7);

      return {
        ...refund,
        // Frontend-ready Timeline Data
        trackingSteps: [
          {
            title: "Refund Initiated",
            date: created,
            status: "completed",
            desc: "Request received by system"
          },
          {
            title: "Razorpay Processing",
            date: gatewayDate,
            status: isProcessed ? "completed" : (isRejected ? "failed" : "current"),
            desc: isProcessed ? "Approved by Gateway" : "Processing with Bank Gateway"
          },
          {
            title: "Bank Credit",
            date: bankDate,
            status: isProcessed ? "current" : (isRejected ? "failed" : "pending"),
            desc: isProcessed 
              ? "Amount credited to source account" 
              : `Expected by ${bankDate.toLocaleDateString('en-IN', {day:'numeric', month:'short'})}`
          }
        ]
      };
    });

    res.status(200).json({ success: true, refunds: processedRefunds });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// 1. Get all pending refunds for Admin
export const getAdminPendingRefunds = async (req, res) => {
  try {
    const requests = await RefundRequestModel.find({ status: 'pending' })
      .populate('userId', 'fullName phone email')
      .sort({ createdAt: 1 });
    res.json({ success: true, requests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//  export const settleRefundRequest = async (req, res) => {
//   try {
//     const { refundId, status, adminTransactionId, adminNote } = req.body;
//     const adminEmail = req.admin.email; // Assuming adminAuth middleware provides req.admin

//     const refund = await RefundRequestModel.findById(refundId);
//     if (!refund) return res.status(404).json({ success: false, message: "Request not found" });

//     if (status === 'processed') {
//       if (!adminTransactionId) {
//         return res.status(400).json({ success: false, message: "Transaction ID is required for processing" });
//       }
//       refund.status = 'processed';
//       refund.adminTransactionId = adminTransactionId;
//     } else if (status === 'rejected') {
//       // If rejected, refund the money back to the user's wallet
//       await UserModel.findByIdAndUpdate(refund.userId, {
//         $inc: { walletBalance: refund.amount }
//       });
//       refund.status = 'rejected';
//     }

//     refund.adminNote = adminNote;
//     refund.processedBy = adminEmail;
//     refund.processedAt = new Date();
//     await refund.save();

//     res.json({ success: true, message: `Refund marked as ${status}` });
//   } catch (error) {
//     res.status(500).json({ success: false, message: error.message });
//   }
// };

// PaymentControllerWal.js update karein

export const settleRefundRequest = async (req, res) => {
  try {
    const { refundId, status, adminNote } = req.body;
    const adminEmail = req.admin.email;

    const refund = await RefundRequestModel.findById(refundId);
    if (!refund) return res.status(404).json({ success: false, message: "Request not found" });
    if (refund.status !== 'pending') {
      return res.status(400).json({ success: false, message: `Refund request already ${refund.status}` });
    }

    if (status === 'processed') {

      // AGAR METHOD ORIGINAL SOURCE HAI
      if (refund.method === 'original_source') {
        try {
          // Razorpay API Call: Automatic refund to bank/source
          const razorpayRefund = await razorpay.payments.refund(refund.paymentId, {
            amount: refund.amount * 100, // paise mein convert karein
            notes: { reason: refund.reason, requestId: refund._id.toString() }
          });

          refund.adminTransactionId = razorpayRefund.id; // Razorpay refund ID save karein
        } catch (rzpError) {
          console.error("Razorpay Refund Error:", rzpError);
          return res.status(400).json({
            success: false,
            message: "Razorpay refund failed: " + (rzpError.error ? rzpError.error.description : rzpError.message)
          });
        }
      } else {
        // Manual method ke liye transaction ID admin khud bhejega
        if (!req.body.adminTransactionId) {
          return res.status(400).json({ success: false, message: "Transaction ID required for manual refund" });
        }
        refund.adminTransactionId = req.body.adminTransactionId;
      }

      refund.status = 'processed';

    } else if (status === 'rejected') {
      // Balance wapas user ke wallet mein daal dein
      await UserModel.findByIdAndUpdate(refund.userId, {
        $inc: { walletBalance: refund.amount }
      });
      refund.status = 'rejected';
    }

    refund.adminNote = adminNote;
    refund.processedBy = adminEmail;
    refund.processedAt = new Date();
    await refund.save();

    await sendHybridPush({
      receiverId: refund.userId,
      role: "user",
      title: status === 'processed' ? "Refund Successful ✅" : "Refund Rejected ❌",
      body: status === 'processed'
        ? `Great news! Your refund of ₹${refund.amount} has been processed successfully.`
        : `Your refund request of ₹${refund.amount} was rejected. Amount returned to wallet.`,
      url: "/statusrewallet"
    });

    res.json({ success: true, message: `Refund ${status} successfully` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getEligibleRefundTransactions = async (req, res) => {
  try {
    const user = await UserModel.findById(req.user._id);
    // Sirf wahi transactions dikhayein jo 'credit' (add money) thi
    const credits = user.walletTransactions.filter(t => t.type === 'credit' && t.razorpay_payment_id);

    res.json({ success: true, transactions: credits });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAdminRefundHistory = async (req, res) => {
  try {
    const { search, status, method, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    // 1. Build Query
    let query = {};
    if (status && status !== 'all') query.status = status;
    if (method && method !== 'all') query.method = method;

    // 2. Powerful Search using Aggregation
    const pipeline = [
      { $match: query },
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user"
        }
      },
      { $unwind: "$user" },
      {
        $match: search ? {
          $or: [
            { "user.fullName": { $regex: search, $options: "i" } },
            { "user.phone": { $regex: search, $options: "i" } },
            { "adminTransactionId": { $regex: search, $options: "i" } },
            { "paymentId": { $regex: search, $options: "i" } }
          ]
        } : {}
      },
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          metadata: [{ $count: "total" }],
          data: [{ $skip: skip }, { $limit: parseInt(limit) }]
        }
      }
    ];

    const result = await RefundRequestModel.aggregate(pipeline);
    const history = result[0].data;
    const total = result[0].metadata[0]?.total || 0;

    res.json({
      success: true,
      history,
      totalPages: Math.ceil(total / limit),
      totalRecords: total
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const getAdminFinancialSummary = async (req, res) => {
  try {

    const inflowData = await UserModel.aggregate([
      { $unwind: "$walletTransactions" },
      { $match: { "walletTransactions.type": "credit" } },
      { $group: { _id: null, total: { $sum: "$walletTransactions.amount" }, count: { $sum: 1 } } }
    ]);

    // 2. Refund Stats
    const refundStats = await RefundRequestModel.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 }, totalAmount: { $sum: "$amount" } } }
    ]);

    // 3. 7-Day Inflow Trend for Chart
    const threeSixtyFiveDaysAgo = new Date();
    threeSixtyFiveDaysAgo.setDate(threeSixtyFiveDaysAgo.getDate() - 365);

    const chartData = await UserModel.aggregate([
      { $unwind: "$walletTransactions" },
      {
        $match: {
          "walletTransactions.type": "credit",
          "walletTransactions.timestamp": { $gte: threeSixtyFiveDaysAgo }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$walletTransactions.timestamp" } },
          amount: { $sum: "$walletTransactions.amount" }
        }
      },
      { $sort: { "_id": 1 } }
    ]);

    res.json({
      success: true,
      summary: {
        totalInflow: inflowData[0]?.total || 0,
        totalTransactions: inflowData[0]?.count || 0,
        refunds: refundStats
      },
      chart: chartData.map(item => ({ day: item._id, amount: item.amount }))
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};



export const getAdminWalletTransactions = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 50 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    let query = {};
    if (status && status !== 'all') query.status = status;

    const pipeline = [
      { $match: query },
      {
        $lookup: {
          from: "User",
          localField: "userId",
          foreignField: "_id",
          as: "user"
        }
      },
      {
        $lookup: {
          from: "drivers",
          localField: "driverId",
          foreignField: "_id",
          as: "driver"
        }
      },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
      { $unwind: { path: "$driver", preserveNullAndEmptyArrays: true } },

      {
        $match: search ? {
          $or: [
            { "user.fullName": { $regex: search, $options: "i" } },
            { "user.phone": { $regex: search, $options: "i" } },
            { "driver.fullName": { $regex: search, $options: "i" } },
            { "driver.phone": { $regex: search, $options: "i" } },
            { "razorpay_payment_id": { $regex: search, $options: "i" } }
          ]
        } : {}
      },
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          metadata: [{ $count: "total" }],
          data: [{ $skip: skip }, { $limit: parseInt(limit) }]
        }
      }
    ];

    const result = await TransactionModel.aggregate(pipeline);
    const transactions = result[0].data;
    const total = result[0].metadata[0]?.total || 0;

    const stats = await TransactionModel.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]);

    res.json({
      success: true,
      data: transactions,
      stats,
      pagination: { total, currentPage: parseInt(page), totalPages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAdminFinancial = async (req, res) => {
  try {
    const userWallet = await UserModel.aggregate([
      { $group: { _id: null, total: { $sum: "$walletBalance" } } }
    ]);
    const driverWallet = await DriverModel.aggregate([
      { $group: { _id: null, total: { $sum: "$walletBalance" } } }
    ]);
    const inflowStats = await TransactionModel.aggregate([
      { $match: { status: "completed", paymentMethod: "online_recharge" } },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);

    res.json({
      success: true,
      summary: {
        userLiability: userWallet[0]?.total || 0,
        driverLiability: driverWallet[0]?.total || 0,
        totalSystemLiability: (userWallet[0]?.total || 0) + (driverWallet[0]?.total || 0),
        totalLifetimeInflow: inflowStats[0]?.total || 0
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// PaymentControllerWal.js mein is function ko replace karein
export const createCommissionOrder = async (req, res) => {
  try {
    const { rideId } = req.body;
    console.log("Commission Order Request for RideID:", rideId); // Debugging

    if (!rideId) {
        return res.status(400).json({ success: false, message: "Ride ID missing" });
    }

    const ride = await RideModel.findById(rideId);
    if (!ride) return res.status(404).json({ success: false, message: "Ride not found" });

    // Commission Logic
    const settings = await SettingsModel.findOne({ key: "global_config" });
    const vehicleRate = settings?.vehicleCommissions?.[ride.vehicleType] ?? settings?.commissionRate ?? 25;
    const appliedRate = ride.commissionRateApplied > 0 ? ride.commissionRateApplied : vehicleRate;
    const commissionAmount = Math.round(ride.fare * (appliedRate / 100));

    if (commissionAmount < 1) {
       return res.status(400).json({ success: false, message: "Commission too low" });
    }

    const options = {
      amount: commissionAmount * 100, // INR to Paise
      currency: "INR",
      receipt: `comm_${rideId.toString().slice(-6)}_${Date.now()}`,
      notes: { 
        rideId: rideId.toString(), 
        type: "direct_commission_pay" 
      }
    };

    const order = await razorpay.orders.create(options);
    console.log("Razorpay Order Created:", order.id);
    
    res.json({ success: true, order, commissionAmount });

  } catch (err) {
    console.error("RAZORPAY_ORDER_ERROR:", err); // Ye aapke backend console mein error dikhayega
    res.status(500).json({ success: false, message: err.message });
  }
};



export const verifyCommissionPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, rideId } = req.body;
    const driverId = req.driver._id;

    console.log("Verifying Payment for Ride:", rideId); // Debug Log

    // 1. Data Validation
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !rideId) {
        return res.status(400).json({ success: false, message: "Missing required payment details" });
    }

    // 2. Signature verification
    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(sign.toString())
      .digest("hex");

    if (razorpay_signature !== expectedSign) {
      console.log("Signature Mismatch!"); 
      return res.status(400).json({ success: false, message: "Payment verification failed (Signature mismatch)" });
    }

    // 3. Fetch Data
    const ride = await RideModel.findById(rideId);
    if (!ride) {
        console.log("Ride Not Found in DB:", rideId);
        return res.status(404).json({ success: false, message: "Ride record not found" });
    }
    if (ride.driver && ride.driver.toString() !== driverId.toString()) {
        return res.status(403).json({ success: false, message: "Unauthorized: Not assigned to this ride" });
    }
    if (ride.paymentStatus === "paid") {
        const currentDriver = await DriverModel.findById(driverId);
        return res.json({ success: true, message: "Ride already settled", walletBalance: currentDriver?.walletBalance || 0 });
    }

    const driver = await DriverModel.findById(driverId);
    const settings = await SettingsModel.findOne({ key: "global_config" });
    
    const appliedRate = ride.commissionRateApplied > 0 ? ride.commissionRateApplied : (settings?.vehicleCommissions?.[ride.vehicleType] ?? settings?.commissionRate ?? 25);
    const commission = Math.round(ride.fare * (appliedRate / 100));

    // 4. Update Ride Status
    ride.status = "completed";
    ride.paymentStatus = "paid";
    ride.paymentMethod = "online_commission"; 
    ride.adminCommissionEarned = commission;
    ride.completedAt = new Date();
    await ride.save();

    // 5. Create Transaction Log
    // Dhyaan dein: userId field ride object mein 'user' naam se ho sakti hai
    await TransactionModel.create({
      rideId: ride._id,
      driverId: driverId,
      userId: ride.user || ride.userId, // Apne Ride model ke hisaab se check karein
      amount: commission,
      platformCommission: commission,
      paymentMethod: "online",
      type: "debit",
      status: "completed",
      description: "Direct Platform fee paid via Razorpay"
    });

    console.log("Ride Settled Successfully via Online Payment");

    res.json({ 
      success: true, 
      message: "Commission paid and ride settled!", 
      walletBalance: driver.walletBalance 
    });

  } catch (err) {
    console.error("VERIFY_PAYMENT_CRASH_ERROR:", err); // Ye log aapko VS Code terminal mein dikhega
    res.status(500).json({ success: false, message: "Internal Server Error: " + err.message });
  }
};

  
 

 
export const getRazorpayAdminStats = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
    const headers = { 'Authorization': `Basic ${auth}` };

    // 1. Razorpay Live Data (Balance & Settlements)
    let liveBalance = 0;
    let settlements = [];
    try {
      const balRes = await axios.get("https://api.razorpay.com/v1/balance", { headers });
      liveBalance = balRes.data.balance / 100;
      
      const settlementsRes = await axios.get(`https://api.razorpay.com/v1/settlements?count=${limit}`, { headers });
      settlements = settlementsRes.data.items || [];
    } catch (e) {
      console.log("Razorpay API Error:", e.message);
    }

    // 2. SOURCE 1: TransactionModel (Ride Commissions, Online Recharges, etc.)
    const globalTransactions = await TransactionModel.find()
      .populate('userId', 'fullName phone')
      .populate('driverId', 'fullName phone')
      .lean();

    // 3. SOURCE 2: UserModel (Personal Wallet History)
    // Aggregation use karke array ko bahar nikalenge
    const userWalletEntries = await UserModel.aggregate([
      { $unwind: "$walletTransactions" },
      {
        $project: {
          _id: "$walletTransactions._id",
          userId: { 
            _id: "$_id", 
            fullName: "$fullName", 
            phone: "$phone" 
          },
          amount: "$walletTransactions.amount",
          type: "$walletTransactions.type", // credit or debit
          description: "$walletTransactions.description",
          razorpay_payment_id: "$walletTransactions.razorpay_payment_id",
          createdAt: "$walletTransactions.timestamp", // Harmonize 'timestamp' to 'createdAt'
          paymentMethod: "wallet_personal",
          status: "completed"
        }
      }
    ]);
 
    const unifiedMap = new Map();

    // Pehle Global Transactions bharo
    globalTransactions.forEach(tx => {
      // Key ya toh razorpay_id hogi ya Mongo _id
      const key = tx.razorpay_payment_id || tx._id.toString();
      unifiedMap.set(key, {
        ...tx,
        source: "GlobalLog"
      });
    });

    // Phir User Wallet Entries bharo (Sirf wahi jo Map mein nahi hain)
    userWalletEntries.forEach(ux => {
      const key = ux.razorpay_payment_id || ux._id.toString();
      if (!unifiedMap.has(key)) {
        unifiedMap.set(key, {
          ...ux,
          source: "UserWallet"
        });
      }
    });

    // Map ko wapas array mein convert karke Sort (Latest First) karein
    let finalTransactions = Array.from(unifiedMap.values())
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit);

    // 5. Calculate Stats from Unified Data
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const todayTxns = finalTransactions.filter(t => new Date(t.createdAt) >= startOfToday);
    const todayInflow = todayTxns
      .filter(t => t.type === 'credit') // Sirf paisa aane wala count karein
      .reduce((acc, curr) => acc + curr.amount, 0);

    // 6. Fetch Refunds
    const refunds = await RefundRequestModel.find()
      .populate('userId', 'fullName phone')
      .sort({ createdAt: -1 })
      .limit(limit);

    // 7. Success Response
    res.json({
      success: true,
      live: {
        balance: liveBalance,
        settlements: settlements
      },
      db: {
        todayInflow,
        todayCount: todayTxns.length,
        transactions: finalTransactions,
        refunds
      }
    });

  } catch (error) {
    console.error("DASHBOARD_MERGE_ERROR:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

 


export const adminAdjustWallet = async (req, res) => {
  try {
    const { targetId, role, action, amount, reason } = req.body;

    // 1. Logs check karein (VS Code terminal mein dikhega)
    console.log("Admin Adjust Request:", req.body);

    // 2. Validation
    if (!targetId || !role || !action || !amount) {
      return res.status(400).json({ success: false, message: "Missing fields" });
    }

    if (!mongoose.Types.ObjectId.isValid(targetId)) {
      return res.status(400).json({ success: false, message: "Invalid MongoDB ID" });
    }

    const value = Number(amount);
    let account;

    // 3. User/Driver Balance Update Logic
    if (role === "user") {
      account = await UserModel.findById(targetId);
      if (!account) return res.status(404).json({ success: false, message: "User not found" });

      account.walletBalance += action === "credit" ? value : -value;
      
      // Update User History
      if (account.walletTransactions) {
        account.walletTransactions.push({
          amount: value,
          type: action,
          description: reason || "Admin Manual Adjustment",
          timestamp: new Date()
        });
      }
      await account.save();
    } 
    else if (role === "driver") {
      account = await DriverModel.findById(targetId);
      if (!account) return res.status(404).json({ success: false, message: "Driver not found" });

      account.walletBalance += action === "credit" ? value : -value;
      await account.save();
    }

    // 4. Transaction Log (SABSE IMPORTANT PART)
    // Hum wahi pattern use kar rahe hain jo 'verifyRecharge' mein kaam kar raha tha
    
    const transactionData = {
      amount: value,
      type: action, // 'credit' or 'debit'
      status: "completed",
      description: reason || "Admin Adjustment",
      paymentMethod: "online_recharge", // YE VALID VALUE HAI (aapke verifyRecharge function se liya hai)
      platformCommission: 0,
      
      // IDs set karna
      userId: targetId, // User ho ya Driver, ID yahan jayegi (Schema requirement)
      rideId: new mongoose.Types.ObjectId(), // Dummy Ride ID generate kar rahe hain
    };

    if (role === "driver") {
      transactionData.driverId = targetId;
    }

    // Isko try-catch mein wrap kiya hai taaki crash na ho, balki error dikhaye
    try {
      await TransactionModel.create(transactionData);
    } catch (txError) {
      console.log("Transaction Create Error:", txError.message);
      // Transaction fail hone par bhi hum process rok nahi rahe, bas log kar rahe hain
    }

    console.log("Wallet Adjusted Successfully");

    res.json({
      success: true,
      message: `Wallet ${action} successful. New Balance: ${account.walletBalance}`,
      newBalance: account.walletBalance
    });

  } catch (error) {
    // Ye ERROR aapko Terminal mein dikhega, aur Frontend pe Message jayega
    console.error("CRITICAL BACKEND ERROR:", error); 
    res.status(500).json({ 
      success: false, 
      message: error.message || "Internal Server Error" 
    });
  }
};