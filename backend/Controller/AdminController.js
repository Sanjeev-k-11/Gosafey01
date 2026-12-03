import jwt from "jsonwebtoken";
import UserModel from "../Models/UserModel.js";
import DriverModel from "../Models/DriverModel.js";
import PanicAlertModel from "../Models/PanicAlertModel.js";
import SupportTicketModel from "../Models/SupportTicketModel.js";
import RideModel from "../Models/RideModel.js";
import AdminModel from "../Models/AdminModel.js";
import bcrypt from "bcrypt";
import { sendHybridPush } from "../utils/pushNotifier.js";
import XLSX from 'xlsx';
import PayoutModel from "../Models/PayoutModel.js";
import Ledger from "../Models/Ledger.js";
import crypto from "crypto";
import TransactionModel from "../Models/TransactionModel.js";
import RouteTemplateModel from "../Models/RouteTemplateModel.js";
import SavedLocationModel from "../Models/SavedLocationModel.js";
import axios from "axios";


const JWT_SECRET = process.env.JWT_SECRET || "Mednovarapido";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "24h";

const sendAdminToken = (admin, res) => {
  const token = jwt.sign(
    {
      id: admin._id,
      email: admin.email,
      role: "admin"
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  res.status(200).json({
    success: true,
    token,
    admin: {
      id: admin._id,
      name: admin.name,
      email: admin.email
    }
  });
};

  
 const adminLogin = async (req, res) => {
    try {
        const { email, password, deviceToken } = req.body;

         let adminCount = await AdminModel.countDocuments();

        if (adminCount === 0) {
             if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD ) {
                const hashedPassword = await bcrypt.hash(password, 10);
                const newAdmin = await AdminModel.create({
                    email: process.env.ADMIN_EMAIL,
                    password: hashedPassword,
                    name: process.env.ADMIN_Name,
                    deviceToken: deviceToken || null
                });

                console.log("🚀 First Admin Created Successfully!");
                return sendAdminToken(newAdmin, res);
            } else {
                return res.status(401).json({ success: false, message: "Invalid Credentials for Setup" });
            }
        }
        const admin = await AdminModel.findOne({ email });

        if (!admin) {
            return res.status(401).json({ success: false, message: "Admin not found" });
        } 
 
        const isMatch = await bcrypt.compare(password, admin.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }
        if (deviceToken) {
            admin.deviceToken = deviceToken;
            await admin.save();
        }
        return sendAdminToken(admin, res);

    } catch (error) {
        console.error("Admin Login Error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};
  

 
  const updateAdminProfile = async (req, res) => {
    try {
        const { name, oldPassword, newPassword } = req.body;
        const adminId = req.admin.id;  

        const admin = await AdminModel.findById(adminId);
        if (!admin) return res.status(404).json({ success: false, message: "Admin not found" });

        let updateData = {}; 
        if (name && name !== admin.name) {
            if (admin.nameChangeCount >= 2) {
                return res.status(400).json({ success: false, message: "Name change limit reached (Max 2)" });
            }
            updateData.name = name;
            updateData.nameChangeCount = admin.nameChangeCount + 1;
        }
 
        if (newPassword) {
            if (!oldPassword) {
                return res.status(400).json({ success: false, message: "Current password is required" });
            }
            // Verify old password
            const isMatch = await bcrypt.compare(oldPassword, admin.password);
            if (!isMatch) {
                return res.status(400).json({ success: false, message: "Current password is incorrect" });
            }
            // Hash new password
            updateData.password = await bcrypt.hash(newPassword, 10);
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({ success: false, message: "No changes provided" });
        }

        const updatedAdmin = await AdminModel.findByIdAndUpdate(
            adminId, 
            { $set: updateData }, 
            { new: true }
        ).select("-password");
 
        res.status(200).json({ 
            success: true, 
            message: "Profile updated successfully!", 
            admin: updatedAdmin 
        });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const getAdminProfile = async (req, res) => {
    try {
        const admin = await AdminModel.findById(req.admin.id).select("-password");
        res.json({ success: true, admin });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const getAllRiders = async (req, res) => {
    try {
        const riders = await UserModel.aggregate([
            { 
                $match: { role: "user" } 
            },
            {
                $lookup: {
                    from: "rides",
                    localField: "_id",
                    foreignField: "user",
                    as: "rideHistory"
                }
            },
            {
                $addFields: {
                    totalRides: { $size: "$rideHistory" }
                }
            },
            {
                $project: {
                    rideHistory: 0,
                    otp: 0,
                    otpExpires: 0,
                    password: 0
                }
            },
            { 
                $sort: { createdAt: -1 } 
            }
        ]);

        res.status(200).json({
            success: true,
            count: riders.length,
            riders
        });
    } catch (error) {
        console.error("GET_ALL_RIDERS_ERROR:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

 

//get user id 

const getRiderDetails = async (req, res) => {
    try {
        const rider = await UserModel.findById(req.params.id).select("-otp -otpExpires");
        
        if (!rider) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        res.status(200).json({ success: true, rider });
    } catch (error) {
        res.status(500).json({ success: false, message: "Invalid ID format or Server Error" });
    }
};

 const toggleBlockRider = async (req, res) => {
    try {
        const rider = await UserModel.findById(req.params.id);
        
        if (!rider) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // Toggle the isBlocked status
        rider.isBlocked = !rider.isBlocked;
        await rider.save();

      if (!driver) {
      return res.status(404).json({ success: false, message: "Driver not found" });
    }
    await sendHybridPush({
            receiverId: rider._id,
            role: "user",
            title: rider.isBlocked ? "Account Suspended 🚫" : "Account Reactivated ✅",
            body: rider.isBlocked 
                ? "Your account has been suspended due to policy violations. Contact support for details."
                : "Great news! Your account has been restored. You can now book rides again.",
            url: "/dashboard"
        });

        res.status(200).json({ 
            success: true, 
            message: `User has been ${rider.isBlocked ? 'Blocked' : 'Unblocked'}`,
            isBlocked: rider.isBlocked 
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const deleteRider = async (req, res) => {
    try {
        const rider = await UserModel.findByIdAndDelete(req.params.id);
        
        if (!rider) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        res.status(200).json({ success: true, message: "User deleted permanently" });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};



// Controllers/AdminController.js
  const getInactiveBlockedDrivers = async (req, res) => {
  try {
    const drivers = await DriverModel.find({
      isBlocked: true,
      blockReason: { $regex: /inactive|30 days/i } // Filters for inactivity blocks
    }).select('fullName phone lastActiveAt blockReason profilePhoto vehicle');

    res.status(200).json({ success: true, drivers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

  const unblockDriver = async (req, res) => {
  try {
    const { driverId, reason } = req.body;

    const driver = await DriverModel.findByIdAndUpdate(
      driverId,
      {
        isBlocked: false,
        blockReason: "",
        lastActiveAt: new Date(), // Reset their timer so they aren't blocked again tomorrow
        fraudScore: 0
      },
      { new: true }
    );
    if (!driver) {
      return res.status(404).json({ success: false, message: "Driver not found" });
    }
    await sendHybridPush({
      receiverId: driver._id,
      role: "driver",
      title: "Back on the Road! 🏍️",
      body: "Admin has approved your restoration request. You can now go online and accept rides.",
      url: "/driver/dashboard"
    });

    res.status(200).json({ 
      success: true, 
      message: `Driver ${driver.fullName} restored.`,
      driver 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
 
 const getAdminMasterDashboard = async (req, res) => {
  try {
    const [
      activePanicAlerts,
      pendingVerifications, // List of actual drivers
      openComplaints,
      pendingRefundsCount,
      activeRides // Actual list of live rides
    ] = await Promise.all([
      PanicAlertModel.find({ status: "active" }).populate("userId", "fullName phone"),
      
      // Changed from count to find() to show them on dashboard
      DriverModel.find({ accountStatus: "pending" }).select("fullName vehicle phone createdAt"),
      
      SupportTicketModel.find({ status: "open" })
        .populate("userId", "fullName phone")
        .sort({ createdAt: -1 }).limit(10),
      
      RideModel.countDocuments({ paymentStatus: "pending", status: "completed" }),
      
      // Fetching actual active rides for the "Live Trip Logs"
      RideModel.find({ status: { $in: ["accepted", "arrived", "ongoing"] } })
        .populate("user", "fullName")
        .populate("driver", "fullName vehicle")
        .sort({ updatedAt: -1 }).limit(10)
    ]);

    res.json({
      success: true,
      stats: {
        totalPanic: activePanicAlerts.length,
        totalPendingDrivers: pendingVerifications.length,
        totalComplaints: openComplaints.length,
        totalActiveRides: activeRides.length,
        unpaidRides: pendingRefundsCount 
      },
      criticalAlerts: {
        panic: activePanicAlerts,
        complaints: openComplaints
      },
      // New data fields for the frontend
      activeRides, 
      pendingDrivers: pendingVerifications
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};





// 1. GET DRIVERS WITH ADVANCED FILTERS
  const getDriversAdvanced = async (req, res) => {
  try {
    const { search, blockType, isOnline, vehicleType } = req.query;
    let query = {};

    // Search by Name or Phone
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } }
      ];
    }

    // Filter by Block Category
    if (blockType && blockType !== "all") {
      query.blockType = blockType;
      query.isBlocked = true;
    }

    // Filter by Online status
    if (isOnline !== undefined && isOnline !== "") {
      query.isOnline = isOnline === "true";
    }
    
    // Filter by Vehicle
    if (vehicleType) query["vehicle.type"] = vehicleType;

    const drivers = await DriverModel.find(query).sort({ updatedAt: -1 });
    res.json({ success: true, count: drivers.length, drivers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 2. MANUAL BLOCK (Admin chooses temp or permanent)
  const adminManualBlock = async (req, res) => {
  try {
    const { driverId, reason, type } = req.body; // type: "temporary" or "permanent"

    const driver = await DriverModel.findById(driverId);
    if (!driver) return res.status(404).json({ success: false, message: "Driver not found" });

    driver.isBlocked = true;
    driver.isOnline = false;
    driver.blockReason = reason;
    driver.blockType = type;

    if (type === "temporary") driver.tempBlockCount += 1;

    await driver.save();

    await sendHybridPush({
      receiverId: driver._id,
      role: "driver",
      title: "Account Blocked",
      body: `Reason: ${reason}`,
      url: "/profile"
    });

    res.json({ success: true, message: `Driver blocked as ${type}` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 3. ADMIN UNBLOCK
  const adminUnblockDriver = async (req, res) => {
  try {
    const { driverId } = req.body;
    const driver = await DriverModel.findById(driverId);

    if (!driver) return res.status(404).json({ success: false, message: "Driver not found" });

    // Business Logic: If permanent, maybe add a "superAdmin" check here
    driver.isBlocked = false;
    driver.blockReason = "";
    driver.blockType = "none";
    driver.lastRideDate = new Date(); // Reset their 3-day timer

    await driver.save();

    await sendHybridPush({
      receiverId: driver._id,
      role: "driver",
      title: "Account Unblocked ✅",
      body: "Your account is now active. You can start taking rides.",
      url: "/dashboard"
    });

    res.json({ success: true, message: "Driver unblocked successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

 
const flattenAndClean = (records) => {
    return records.map(record => {
        const doc = record._doc || record; // Handle mongoose document vs plain object
        const flat = {};

        const worker = (obj, prefix = '') => {
            for (let key in obj) {
                // 1. SKIP SENSITIVE DATA
                if (['password', 'otp', 'otpExpires', 'deviceToken', 'currentSessionId', '__v'].includes(key)) continue;

                const value = obj[key];
                const newKey = prefix ? `${prefix}_${key}` : key;

                if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
                    worker(value, newKey);
                } else {
                    // 2. REPLACE NULL/UNDEFINED WITH "N/A"
                    flat[newKey] = (value === null || value === undefined || value === "") ? "N/A" : value;
                }
            }
        };

        worker(doc);
        return flat;
    });
};

const exportDataToExcel = async (req, res) => {
    try {
        const { type } = req.query; // riders, drivers, rides, payouts
        let data = [];
        let filename = "Report";

        // 1. FETCH DATA BASED ON TYPE
        if (type === 'riders') {
            data = await UserModel.find({ role: 'user' }).sort({ createdAt: -1 });
            filename = "Rider_Database";
        } 
        else if (type === 'drivers') {
            data = await DriverModel.find().sort({ createdAt: -1 });
            filename = "Captain_Registry";
        } 
        else if (type === 'rides') {
            data = await RideModel.find()
                .populate('user', 'fullName phone')
                .populate('driver', 'fullName phone')
                .sort({ createdAt: -1 });
            filename = "Ride_History_Logs";
        } 
        else if (type === 'payouts') {
            data = await PayoutModel.find()
                .populate('driverId', 'fullName phone')
                .sort({ createdAt: -1 });
            filename = "Financial_Payout_Ledger";
        }

        if (!data || data.length === 0) {
            return res.status(404).json({ success: false, message: "No records found to export" });
        }

        // 2. PROCESS DATA (Flatten & Clean)
        const cleanData = flattenAndClean(data);

        // 3. GENERATE EXCEL BUFFER
        const worksheet = XLSX.utils.json_to_sheet(cleanData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Data_Export");

        // Set column widths automatically (optional)
        const max_width = cleanData.reduce((w, r) => Math.max(w, Object.keys(r).length), 10);
        worksheet["!cols"] = Array(max_width).fill({ wch: 20 });

        const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

        // 4. SEND AS DOWNLOADABLE FILE
        res.setHeader('Content-Disposition', `attachment; filename=${filename}_${Date.now()}.xlsx`);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        
        return res.send(buffer);

    } catch (error) {
        console.error("EXPORT_ERROR:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};



 
 
const addLedgerEntry = async (req, res) => {
    try {
        const { title, amount, type, date, category, paymentMethod, notes, tax, discount } = req.body;

        // Generate a unique Voucher Number automatically if not provided
        const voucherNo = req.body.voucherNo || `VCH-${crypto.randomBytes(3).toString('hex').toUpperCase()}-${Date.now()}`;

        const numAmount = parseFloat(amount) || 0;
        const numTax = parseFloat(tax) || 0;
        const numDiscount = parseFloat(discount) || 0;
        const entryDate = date ? new Date(date) : new Date();

        const newEntry = new Ledger({
            ...req.body,
            voucherNo, // Use the generated ID
            amount: numAmount,
            tax: numTax,
            discount: numDiscount,
            netAmount: (numAmount + numTax) - numDiscount,
            month: entryDate.getMonth() + 1,
            year: entryDate.getFullYear(),
            addedBy: {
                adminId: req.admin.id,
                adminName: req.admin.name || "Admin"
            }
        });

        await newEntry.save();
        res.status(201).json({ success: true, message: "Entry added", data: newEntry });
    } catch (error) {
        console.error("Ledger Add Error Trace:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// 2. GET ALL ENTRIES (With Filters for Month, Year, Type)
const getLedgerEntries = async (req, res) => {
    try {
        const { month, year, type, category } = req.query;
        let query = { isDeleted: false };

        if (month) query.month = parseInt(month);
        if (year) query.year = parseInt(year);
        if (type) query.type = type;
        if (category) query.category = category;

        const entries = await Ledger.find(query).sort({ date: -1 });
        
        // Calculate Totals for the current view
        const totalIncome = entries.filter(e => e.type === 'income').reduce((sum, e) => sum + e.netAmount, 0);
        const totalExpense = entries.filter(e => e.type === 'expense').reduce((sum, e) => sum + e.netAmount, 0);

        res.json({ 
            success: true, 
            data: entries, 
            summary: { totalIncome, totalExpense, balance: totalIncome - totalExpense } 
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 3. UPDATE ENTRY (With History Tracking)
const updateLedgerEntry = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body; // Reason for editing is important for audit
        const oldEntry = await Ledger.findById(id);

        if (!oldEntry) return res.status(404).json({ success: false, message: "Entry not found" });

        // Save old amount to history before updating
        const editLog = {
            adminName: req.admin.name,
            editedAt: new Date(),
            oldAmount: oldEntry.amount,
            reason: reason || "Regular Update"
        };

        const updatedEntry = await Ledger.findByIdAndUpdate(
            id,
            { 
                $set: req.body,
                $push: { editedHistory: editLog }
            },
            { new: true, runValidators: true }
        );

        // Re-save to trigger netAmount pre-save hook
        await updatedEntry.save();

        res.json({ success: true, message: "Entry updated", data: updatedEntry });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 4. SOFT DELETE ENTRY
const deleteLedgerEntry = async (req, res) => {
    try {
        const { id } = req.params;
        await Ledger.findByIdAndUpdate(id, { 
            isDeleted: true,
            deletedAudit: { adminName: req.admin.name, deletedAt: new Date() }
        });
        res.json({ success: true, message: "Entry moved to trash" });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 5. MONTHLY STATS (Charts ke liye data)
const getMonthlyStats = async (req, res) => {
    try {
        const { year } = req.query;
        const currentYear = year ? parseInt(year) : new Date().getFullYear();

        const stats = await Ledger.aggregate([
            { $match: { year: currentYear, isDeleted: false, status: "approved" } },
            { $group: {
                _id: "$month",
                income: { $sum: { $cond: [{ $eq: ["$type", "income"] }, "$netAmount", 0] } },
                expense: { $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$netAmount", 0] } }
            }},
            { $sort: { "_id": 1 } }
        ]);

        res.json({ success: true, stats });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};


// Controllers/AdminController.js

  const getMasterAuditData = async (req, res) => {
    try {
        const { query } = req.query; // Name or Phone
        if (!query) return res.status(400).json({ success: false, message: "Search term required" });

        let profile = null;
        let role = null;

        // 1. Search in Users First
        profile = await UserModel.findOne({
            $or: [{ phone: query }, { fullName: { $regex: query, $options: "i" } }]
        });
        role = 'user';

        // 2. If not found, search in Drivers
        if (!profile) {
            profile = await DriverModel.findOne({
                $or: [{ phone: query }, { fullName: { $regex: query, $options: "i" } }]
            });
            role = 'driver';
        }

        if (!profile) return res.status(404).json({ success: false, message: "Identity not found in system" });

        const id = profile._id;
        let audit = { profile, role, rides: [], money: [], support: [], safety: [], extra: {} };

        if (role === 'user') {
            const [rides, tx, tickets, panic, locations] = await Promise.all([
                RideModel.find({ user: id }).sort({ createdAt: -1 }).limit(50),
                TransactionModel.find({ userId: id }).sort({ createdAt: -1 }),
                SupportTicketModel.find({ userId: id }).sort({ createdAt: -1 }),
                PanicAlertModel.find({ userId: id }).sort({ createdAt: -1 }),
                SavedLocationModel.find({ userId: id })
            ]);
            audit.rides = rides;
            audit.money = tx;
            audit.support = tickets;
            audit.safety = panic;
            audit.extra.locations = locations;
        } else {
            // DRIVER AUDIT
            const [rides, tx, payouts, routes, tickets] = await Promise.all([
                RideModel.find({ driver: id }).sort({ createdAt: -1 }).limit(50),
                TransactionModel.find({ driverId: id }).sort({ createdAt: -1 }),
                PayoutModel.find({ driverId: id }).sort({ createdAt: -1 }),
                RouteTemplateModel.find({ driver: id }),
                SupportTicketModel.find({ rideId: { $in: await RideModel.find({ driver: id }).distinct('_id') } })
            ]);
            audit.rides = rides;
            audit.money = [...tx, ...payouts];
            audit.extra.routes = routes;
            audit.support = tickets;
        }

        res.json({ success: true, data: audit });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

 

 
 
const getInfrastructureStats = async (req, res) => {
    try {
        let smsData = { success: false, balance: 0, isLow: false, errorMsg: null };
        let mapboxData = {
            success: false,
            maps: { usage: 0, limit: 50000 },
            search: { usage: 0, limit: 100000 },
            navigation: { usage: 0, limit: 100000 },
            errorMsg: null
        };

        // --- 1. FAST2SMS SECTION ---
        const fast2smsKey = process.env.FAST2SMS_API_KEY;
        if (fast2smsKey) {
            try {
                const smsRes = await axios.get('https://www.fast2sms.com/dev/wallet', {
                    params: { authorization: fast2smsKey.trim() }
                });
                if (smsRes.data && smsRes.data.return === true) {
                    smsData.success = true;
                    smsData.balance = parseFloat(smsRes.data.wallet);
                    smsData.isLow = smsData.balance < 50;
                }
            } catch (err) {
                smsData.errorMsg = "SMS Gateway Connection Error";
            }
        }

        // --- 2. MAPBOX SECTION (BACKEND SECURE API) ---
        // Backend ke liye Secret Token (sk.) hona chahiye WITHOUT URL RESTRICTIONS
        const mapboxSkToken = process.env.MAPBOX_SECRET_TOKEN?.trim();

if (!mapboxSkToken) {
    mapboxData.errorMsg = "❌ MAPBOX_SECRET_TOKEN missing in .env";
} else {
    try {
        // Debugging: Check if token is loading
        console.log("Testing Mapbox with Token starting with:", mapboxSkToken.substring(0, 5));

        const verifyRes = await axios.get(
            "https://api.mapbox.com/geocoding/v5/mapbox.places/india.json",
            {
                params: {
                    access_token: mapboxSkToken,
                    limit: 1
                },
                headers: {
                    // Ye headers browser ko simulate karte hain
                    'User-Agent': 'Mozilla/5.0',
                    'Referer': 'http://localhost:5176' // Apne Dashboard ka URL yahan likho
                },
                timeout: 8000
            }
        );

        if (verifyRes.status === 200) {
            mapboxData.success = true;
            console.log("✅ Mapbox Verified Successfully");
        }
    } catch (err) {
        console.error("❌ Mapbox API Error Status:", err.response?.status);
        console.error("❌ Error Detail:", err.response?.data || err.message);
        
        // Error handling based on status
        if (err.response?.status === 403) {
            mapboxData.errorMsg = "Forbidden: Token has URL restrictions or invalid scope.";
        } else {
            mapboxData.errorMsg = err.response?.data?.message || "Connection Failed";
        }
    }
}

        // Return combined data
        res.status(200).json({ 
            success: true, 
            data: { sms: smsData, mapbox: mapboxData } 
        });

    } catch (error) {
        console.error("Infra Health Route Error:", error);
        res.status(500).json({ success: false, message: "Server unreachable" });
    }
};

 
 
 
  

export {adminLogin,getAllRiders,getRiderDetails, toggleBlockRider, deleteRider,getInactiveBlockedDrivers,unblockDriver,getAdminMasterDashboard,
    adminUnblockDriver,adminManualBlock,getDriversAdvanced,updateAdminProfile,getAdminProfile,exportDataToExcel,getMonthlyStats,deleteLedgerEntry,updateLedgerEntry,
    getLedgerEntries,addLedgerEntry,getMasterAuditData,getInfrastructureStats
}