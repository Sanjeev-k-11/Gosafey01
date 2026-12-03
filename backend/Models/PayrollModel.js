import mongoose from "mongoose";

const payrollSchema = new mongoose.Schema(
  {
    // Staff Reference
    staff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Staff",
      required: true,
      index: true
    },

    // Snapshot of current position (useful for historical reports)
    department: {
      type: String,
      required: true
    },
    designation: {
      type: String,
      required: true
    },

    // Time Period
    month: { 
      type: Number, 
      required: true,
      min: 1,
      max: 12
    },
    year: { 
      type: Number, 
      required: true 
    },

    // Base Calculation
    baseSalary: { 
      type: Number, 
      required: true,
      min: 0
    },
    totalWorkingDays: {
      type: Number,
      default: 0
    },
    totalPresentDays: {
      type: Number,
      default: 0
    },

    // Earnings Breakdown
    earnings: {
      basic: { type: Number, default: 0 },
      hra: { type: Number, default: 0 },
      allowances: { type: Number, default: 0 },
      overtime: { type: Number, default: 0 }
    },

    // Deductions Breakdown
    deductionsBreakdown: {
      attendanceDeduction: { type: Number, default: 0 },
      tax: { type: Number, default: 0 },
      pf: { type: Number, default: 0 },
      esi: { type: Number, default: 0 },
      other: { type: Number, default: 0 }
    },

    bonus: { 
      type: Number, 
      default: 0 
    },

    // Final Totals
    totalDeduction: {
      type: Number,
      default: 0
    },
    finalSalary: {
      type: Number,
      required: true
    },

    // Process Status
    status: {
      type: String,
      enum: ["generated", "approved", "paid"],
      default: "generated",
      index: true
    },

    // Payment Records
    paymentDate: {
      type: Date
    },
    paymentMethod: {
      type: String,
      enum: ["bank_transfer", "cash", "upi"],
      default: "bank_transfer"
    },
    transactionId: {
      type: String,
      trim: true
    },

    // Artifacts
    payslipUrl: {
      type: String
    },

    // Integrity Lock (Prevents editing after payment is disbursed)
    isLocked: {
      type: Boolean,
      default: false
    }
  },
  { 
    timestamps: true // Track created at and updated at
  }
);

// CRITICAL: Prevent duplicate payroll entries for the same staff in the same month/year
payrollSchema.index({ staff: 1, month: 1, year: 1 }, { unique: true });

// Index for filtering reports by month and year efficiently
payrollSchema.index({ month: 1, year: 1 });

const Payroll = mongoose.model("Payroll", payrollSchema);

export default Payroll;