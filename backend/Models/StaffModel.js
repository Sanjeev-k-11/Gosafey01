import mongoose from "mongoose";

const staffSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true
    },
    phone: {
      type: String,
      unique: true,
      sparse: true
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false
    },
    profileImage: {
      type: String
    },
    role: {
      type: String,
      enum: ["staff", "manager", "admin", "superadmin"],
      default: "staff",
      index: true
    },
    employeeId: {
      type: String,
      unique: true
    },
    department: {
      type: String,
      enum: ["HR", "Operations", "Support", "Finance", "Technical", "Sales","Marketing"]
    },
    designation: {
      type: String
    },
    employmentType: {
      type: String,
      enum: ["full-time", "part-time", "contract", "intern"]
    },
    joiningDate: Date,
    relievingDate: Date,
    salary: {
      type: Number,
      min: 0
    },
    bankDetails: {
      accountHolderName: String,
      accountNumber: String,
      ifscCode: String,
      bankName: String
    },
    governmentIdType: {
      type: String,
      enum: ["aadhaar", "pan", "passport", "driving_license"]
    },
    governmentIdNumber: String,
    isVerified: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: ["active", "inactive", "suspended", "terminated"],
      default: "active"
    },
    isDeleted: {
      type: Boolean,
      default: false
    },
    lastLogin: Date,
    loginAttempts: {
      type: Number,
      default: 0
    },
    lockUntil: Date,
    passwordChangedAt: Date,
    twoFactorEnabled: {
      type: Boolean,
      default: false
    },
    deviceToken: String,
    totalWorkingDays: {
      type: Number,
      default: 0
    },
    totalPresentDays: {
      type: Number,
      default: 0
    },
    totalAbsentDays: {
      type: Number,
      default: 0
    },
    performanceRating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },
    totalTasksCompleted: {
      type: Number,
      default: 0
    },
    warnings: {
      type: Number,
      default: 0
    },
    emergencyContact: {
      name: String,
      relationship: String,
      phone: String
    },
    address: {
      street: String,
      city: String,
      state: String,
      pincode: String,
      country: String
    },
    adminNotes: {
      type: String
    }
  },
  {
    timestamps: true
  }
);

staffSchema.virtual("isLocked").get(function () {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

staffSchema.index({ department: 1, role: 1 });
staffSchema.index({ status: 1 });

const StaffModel = mongoose.model("Staff", staffSchema);

export default StaffModel;