import Staff from "../Models/StaffModel.js"
import bcrypt from "bcrypt";
import { uploadBufferToCloudinary } from "../config/cloudinary.js";
import Attendance from "../Models/AttendanceModel.js";
import Payroll from "../Models/PayrollModel.js"; 
import SecurityLog from "../Models/SecurityLogModel.js";
 
export const createStaff = async (req, res) => {
  try {
    const { 
      name, email, phone, password, role, employeeId, 
      department, designation, employmentType, salary, 
      governmentIdType, governmentIdNumber, joiningDate 
    } = req.body;

    // Check for existing staff
    const existingStaff = await Staff.findOne({ 
      $or: [{ email }, { phone }, { employeeId }] 
    });

    if (existingStaff) {
      return res.status(400).json({ success: false, message: "Email, Phone or Employee ID already registered" });
    }

    // 1. Handle File Uploads
    const files = req.files;
    let profilePhotoUrl = "";
    let govtIdPhotoUrl = "";

    if (!files || !files.profilePhoto) {
        return res.status(400).json({ success: false, message: "Profile photo is required" });
    }

    // Upload to Cloudinary
    const uploadPromises = [];
    
    // Profile Photo
    uploadPromises.push(uploadBufferToCloudinary(files.profilePhoto[0].buffer, "staff/profiles"));
    
    // Government ID Photo (Optional/Required check)
    if (files.govtIdPhoto) {
        uploadPromises.push(uploadBufferToCloudinary(files.govtIdPhoto[0].buffer, "staff/documents"));
    }

    const [uploadedProfile, uploadedGovtId] = await Promise.all(uploadPromises);
    profilePhotoUrl = uploadedProfile;
    govtIdPhotoUrl = uploadedGovtId || "";

    // 2. Hash Password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Parse Nested Objects (FormData sends these as strings or individual fields)
    // If your frontend sends them as JSON strings:
    const bankDetails = typeof req.body.bankDetails === 'string' ? JSON.parse(req.body.bankDetails) : req.body.bankDetails;
    const address = typeof req.body.address === 'string' ? JSON.parse(req.body.address) : req.body.address;
    const emergencyContact = typeof req.body.emergencyContact === 'string' ? JSON.parse(req.body.emergencyContact) : req.body.emergencyContact;

    // 4. Create Staff Object
    const newStaff = new Staff({
      name,
      email,
      phone,
      password: hashedPassword,
      role,
      employeeId,
      department,
      designation,
      employmentType,
      salary,
      joiningDate,
      profileImage: profilePhotoUrl,
      governmentIdType,
      governmentIdNumber,
      governmentIdPhoto: govtIdPhotoUrl, // Ensure this field exists in your Schema
      bankDetails,
      address,
      emergencyContact,
      status: "active"
    });

    await newStaff.save();

    res.status(201).json({ 
      success: true, 
      message: "Staff created successfully with documents" 
    });

  } catch (error) {
    console.error("Staff Creation Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// 2. GET ALL STAFF (Filtered by active/not deleted)
export const getAllStaff = async (req, res) => {
  try {
    const staff = await Staff.find({ isDeleted: false }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: staff.length, data: staff });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 3. GET SINGLE STAFF DETAILS
export const getStaffById = async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.id);
    if (!staff || staff.isDeleted) {
      return res.status(404).json({ success: false, message: "Staff member not found" });
    }
    res.status(200).json({ success: true, data: staff });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 4. UPDATE STAFF DETAILS
export const updateStaff = async (req, res) => {
  try {
    const { password } = req.body;
    const dataToUpdate = { ...req.body };

    // If password is being updated, hash it
    if (password) {
      const salt = await bcrypt.genSalt(10);
      dataToUpdate.password = await bcrypt.hash(password, salt);
    } else {
      delete dataToUpdate.password; // Don't overwrite with empty string
    }

    const updatedStaff = await Staff.findByIdAndUpdate(
      req.params.id,
      { $set: dataToUpdate },
      { new: true, runValidators: true }
    );

    if (!updatedStaff) {
      return res.status(404).json({ success: false, message: "Staff not found" });
    }

    res.status(200).json({ success: true, message: "Staff updated successfully", data: updatedStaff });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 5. BLOCK / SUSPEND STAFF (Toggle Status)
export const toggleStaffBlock = async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.id);
    if (!staff) return res.status(404).json({ success: false, message: "Staff not found" });

    // Toggle between active and suspended
    staff.status = staff.status === "active" ? "suspended" : "active";
    await staff.save();

    res.status(200).json({ 
      success: true, 
      message: `Staff has been ${staff.status}`, 
      status: staff.status 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 6. DELETE STAFF (Soft Delete)
export const deleteStaff = async (req, res) => {
  try {
    const staff = await Staff.findByIdAndUpdate(
      req.params.id, 
      { isDeleted: true, status: "terminated" },
      { new: true }
    );

    if (!staff) return res.status(404).json({ success: false, message: "Staff not found" });

    res.status(200).json({ success: true, message: "Staff deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
 


export const getDepartmentStats = async (req, res) => {
  try {
    const stats = await Staff.aggregate([
      // 1. Filter out deleted staff
      { $match: { isDeleted: false } }, 
      
      // 2. Group by department
      {
        $group: {
          _id: { $ifNull: ["$department", "Unassigned"] }, // Handle staff with no department
          totalStaff: { $sum: 1 },
          activeStaff: { $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] } },
          suspendedStaff: { $sum: { $cond: [{ $eq: ["$status", "suspended"] }, 1, 0] } },
          managerCount: { $sum: { $cond: [{ $eq: ["$role", "manager"] }, 1, 0] } },
          
          // Use ifNull to prevent errors if salary is missing
          totalSalary: { $sum: { $ifNull: ["$salary", 0] } },
          
          // Average Performance
          avgPerformance: { $avg: { $ifNull: ["$performanceRating", 0] } },
          
          // Safe Attendance Calculation
          avgAttendance: { 
            $avg: { 
              $cond: [
                { $gt: [{ $ifNull: ["$totalWorkingDays", 0] }, 0] }, 
                { 
                  $multiply: [
                    { $divide: [ { $ifNull: ["$totalPresentDays", 0] }, { $ifNull: ["$totalWorkingDays", 1] } ] }, 
                    100
                  ] 
                }, 
                0 
              ] 
            }
          }
        }
      },
      
      // 3. Final Sort
      { $sort: { _id: 1 } }
    ]);

    if (!stats) {
      return res.status(404).json({ success: false, message: "No stats found" });
    }

    res.status(200).json({ success: true, data: stats });
  } catch (error) {
    console.error("Aggregation Error:", error); // This helps you see the real error in your terminal
    res.status(500).json({ success: false, message: error.message });
  }
};



   
export const markAttendance = async (req, res) => {
  try {
    const { staffId, date, status, notes } = req.body;
    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);

    const attendance = await Attendance.findOneAndUpdate(
      { staff: staffId, date: attendanceDate },
      { staff: staffId, date: attendanceDate, status, notes },
      { upsert: true, new: true }
    );

    res.status(200).json({ success: true, message: `Marked as ${status}`, attendance });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 2. Monthly Report & Salary Calculation
export const getMonthlyAttendanceSummary = async (req, res) => {
  try {
    const { month, year, department } = req.query;
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    let filter = { isDeleted: false };
    if (department && department !== "all") filter.department = department;

    const staffList = await Staff.find(filter);

    const summary = await Promise.all(staffList.map(async (person) => {
      const records = await Attendance.find({
        staff: person._id,
        date: { $gte: startDate, $lte: endDate }
      });

      const presents = records.filter(r => r.status === "present").length;
      const absents = records.filter(r => r.status === "absent").length;
      const leaves = records.filter(r => r.status === "leave").length;

      // Deduction Logic: Sirf Absent ke paise katenge (Leaves are considered paid here)
      const dailyRate = (person.salary || 0) / 30;
      const deduction = Math.round(absents * dailyRate);
      const netSalary = (person.salary || 0) - deduction;

      return {
        _id: person._id,
        name: person.name,
        employeeId: person.employeeId,
        department: person.department,
        presents,
        absents,
        leaves,
        baseSalary: person.salary,
        deduction,
        netSalary
      };
    }));

    res.status(200).json({ success: true, data: summary });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

 
export const updatePerformance = async (req, res) => {
  try {
    const { staffId, performanceRating, totalTasksCompleted, warnings, adminNotes } = req.body;

    const updatedStaff = await Staff.findByIdAndUpdate(
      staffId,
      { 
        $set: { 
          performanceRating, 
          totalTasksCompleted, 
          warnings, 
          adminNotes 
        } 
      },
      { new: true }
    );

    res.status(200).json({ 
      success: true, 
      message: "Node Efficiency Synchronized", 
      data: updatedStaff 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Increment Task Completion
export const incrementTask = async (req, res) => {
  try {
    const staff = await Staff.findByIdAndUpdate(
      req.params.id,
      { $inc: { totalTasksCompleted: 1 } },
      { new: true }
    );
    if (!staff) {
      return res.status(404).json({ success: false, message: "Staff member not found" });
    }
    res.status(200).json({ success: true, count: staff.totalTasksCompleted });
  } catch (error) {
    res.status(500).json({ success: false });
  }
};


 
// 1. Generate Payroll for a Department/Month
export const generatePayroll = async (req, res) => {
  try {
    const { month, year, department } = req.body;

    // Filter staff
    let staffFilter = { isDeleted: false };
    if (department && department !== "all") staffFilter.department = department;
    const staffMembers = await Staff.find(staffFilter);

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    const daysInMonth = endDate.getDate();

    const payrollResults = await Promise.all(staffMembers.map(async (person) => {
      // Get Attendance for this month
      const attendanceRecords = await Attendance.find({
        staff: person._id,
        date: { $gte: startDate, $lte: endDate }
      });

      const presentDays = attendanceRecords.filter(r => r.status === "present").length;
      const absentDays = attendanceRecords.filter(r => r.status === "absent").length;
      
      // Basic Math
      const baseSalary = person.salary || 0;
      const dailyRate = baseSalary / daysInMonth;
      const attendanceDeduction = Math.round(absentDays * dailyRate);

      // Dummy Earnings/Deductions (As per your Schema)
      const earnings = {
        basic: Math.round(baseSalary * 0.5),
        hra: Math.round(baseSalary * 0.2),
        allowances: Math.round(baseSalary * 0.1),
        overtime: 0
      };

      const deductionsBreakdown = {
        attendanceDeduction,
        tax: Math.round(baseSalary * 0.05), // 5% Tax
        pf: Math.round(baseSalary * 0.08),  // 8% PF
        esi: 0,
        other: 0
      };

      const totalDeduction = Object.values(deductionsBreakdown).reduce((a, b) => a + b, 0);
      const totalEarnings = Object.values(earnings).reduce((a, b) => a + b, 0) + (baseSalary * 0.2); // adjusting for remaining 20%
      const finalSalary = Math.round(baseSalary - totalDeduction);

      // Save to DB (Upsert logic: Update if exists, else create)
      return await Payroll.findOneAndUpdate(
        { staff: person._id, month, year },
        {
          staff: person._id,
          department: person.department,
          designation: person.designation,
          month, year,
          baseSalary,
          totalWorkingDays: daysInMonth,
          totalPresentDays: presentDays,
          earnings,
          deductionsBreakdown,
          totalDeduction,
          finalSalary,
          status: "generated"
        },
        { upsert: true, new: true }
      );
    }));

    res.status(200).json({ success: true, message: "Payroll Generated", data: payrollResults });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 2. Update Status (Approve/Pay)
export const updatePayrollStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, paymentMethod, transactionId } = req.body;

    const payroll = await Payroll.findByIdAndUpdate(
      id,
      { status, paymentMethod, transactionId, paymentDate: new Date(), isLocked: status === "paid" },
      { new: true }
    );

    res.status(200).json({ success: true, message: `Status updated to ${status}`, data: payroll });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 3. Get Monthly Payroll Report
export const getMonthlyPayroll = async (req, res) => {
  try {
    const { month, year } = req.query;
    const payrolls = await Payroll.find({ month, year }).populate("staff", "name profileImage employeeId");
    res.status(200).json({ success: true, data: payrolls });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

 

// 1. Manual Lock/Unlock override
export const toggleNodeLock = async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.id);
    if (!staff) return res.status(404).json({ success: false, message: "Node not found" });

    if (staff.lockUntil && staff.lockUntil > Date.now()) {
      // Unlock logic
      staff.lockUntil = undefined;
      staff.loginAttempts = 0;
    } else {
      // Lock logic (Manual lock for 24 hours)
      staff.lockUntil = Date.now() + 24 * 60 * 60 * 1000;
    }

    await staff.save();
    res.status(200).json({ success: true, data: staff });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 2. Force Global Logout (Purge Device Token)
export const purgeSession = async (req, res) => {
  try {
    await Staff.findByIdAndUpdate(req.params.id, { deviceToken: null });
    res.status(200).json({ success: true, message: "Session Purged" });
  } catch (error) {
    res.status(500).json({ success: false });
  }
};

// 3. Get Security Audit Logs
export const getSecurityLogs = async (req, res) => {
  try {
    const logs = await SecurityLog.find({ staff: req.params.id })
      .sort({ createdAt: -1 })
      .limit(10);
    res.status(200).json({ success: true, data: logs });
  } catch (error) {
    res.status(500).json({ success: false });
  }
};


export const getGeneralAnalytics = async (req, res) => {
  try {
    const totalStaff = await Staff.countDocuments({ isDeleted: false });
    const activeStaff = await Staff.countDocuments({ status: 'active', isDeleted: false });
    
    const payrollSum = await Payroll.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: null, total: { $sum: "$finalSalary" } } }
    ]);

    const avgPerformance = await Staff.aggregate([
      { $group: { _id: null, avg: { $avg: "$performanceRating" } } }
    ]);

    res.json({
      success: true,
      data: {
        totalStaff,
        activeStaff,
        totalPayout: payrollSum[0]?.total || 0,
        avgPerformance: avgPerformance[0]?.avg || 0
      }
    });
  } catch (err) { res.status(500).json({ success: false }); }
};

// 2. Attendance Analytics
export const getAttendanceAnalytics = async (req, res) => {
  try {
    const { month, year } = req.query;
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0);

    const data = await Attendance.aggregate([
      { $match: { date: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);
    res.json({ success: true, data });
  } catch (err) { res.status(500).json({ success: false }); }
};

// 3. Department Wise Payroll
export const getPayrollAnalytics = async (req, res) => {
  try {
    const { month, year } = req.query;
    const data = await Payroll.aggregate([
      { $match: { month: Number(month), year: Number(year) } },
      {
        $group: {
          _id: "$department",
          amount: { $sum: "$finalSalary" }
        }
      }
    ]);
    res.json({ success: true, data });
  } catch (err) { res.status(500).json({ success: false }); }
};