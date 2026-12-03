import jwt from "jsonwebtoken";
import AdminModel from "../Models/AdminModel.js";
import DriverModel from "../Models/DriverModel.js";
import UserModel from "../Models/UserModel.js";

const FCMMiddleware = async (req, res, next) => {
  try {
    /* ================= TOKEN READ ================= */
    const authHeader =
      req.headers.authorization ||
      req.headers.Authorization ||
      req.headers.token;

    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: "Authorization token missing",
      });
    }

    const token = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    /* ================= VERIFY JWT ================= */
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "Mednovarapido");

    const id = decoded.id || decoded._id || decoded.adminId;
    const roleFromToken = decoded.role; // admin | driver | user (if present)

    let account = null;
    let role = null;

    /* ================= ROLE RESOLUTION ================= */

    // 1️⃣ ADMIN
    if (roleFromToken === "admin") {
      account = await AdminModel.findById(id);
      role = "admin";
    }

    // 2️⃣ DRIVER
    if (!account) {
      account = await DriverModel.findById(id);
      if (account) role = "driver";
    }

    // 3️⃣ USER
    if (!account) {
      account = await UserModel.findById(id);
      if (account) role = "user";
    }

    if (!account) {
      return res.status(401).json({
        success: false,
        message: "Account not found",
      });
    }

    /* ================= SECURITY CHECKS ================= */

    if (account.isBlocked) {
      return res.status(403).json({
        success: false,
        isBlocked: true,
        message:
          account.blockReason ||
          "Account blocked due to policy violation",
      });
    }

    if (account.accountStatus === "pending_deletion") {
      return res.status(403).json({
        success: false,
        message: "Account pending deletion",
      });
    }

    /* ================= ACTIVITY UPDATE ================= */
    account.lastActiveAt = new Date();
    await account.save({ validateBeforeSave: false });

    /* ================= ATTACH TO REQUEST ================= */
    req.auth = {
      id: account._id,
      role,
      email: account.email || null,
    };

    // Backward-compat helpers
    if (role === "admin") req.admin = account;
    if (role === "driver") req.driver = account;
    if (role === "user") req.user = account;

    next();
  } catch (error) {
    console.error("AUTH ERROR:", error.message);

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please login again.",
      });
    }

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

export default FCMMiddleware;
