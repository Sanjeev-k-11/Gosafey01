import jwt from "jsonwebtoken";
import UserModel from "../Models/UserModel.js";
import DriverModel from "../Models/DriverModel.js";

export const Usermiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ success: false, message: "Authorization required" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "Mednovarapido");

    // 1. DATABASE LOOKUP 
    // Optimization: If you include 'role' in your JWT payload during login, 
    // you can avoid searching both collections.
    let account = await DriverModel.findById(decoded.id);
    let role = "driver";

    if (!account) {
      account = await UserModel.findById(decoded.id);
      role = "user";
    }

    if (!account) {
      return res.status(401).json({ success: false, message: "Account not found" });
    }

    // 2. SECURITY CHECK: BLOCK LOGIC
    // Stop blocked users/drivers immediately
    if (account.isBlocked) {
      return res.status(403).json({
        success: false,
        isBlocked: true,
        message: `Access Denied: ${account.blockReason || "Account restricted due to policy violation."}`
      });
    }

    // 3. ACCOUNT STATUS CHECK
    // Prevent access if account is pending deletion or deactivated
    if (account.accountStatus === "pending_deletion" || account.isDeleted) {
      return res.status(403).json({
        success: false,
        message: "This account is scheduled for deletion. Login again to cancel deletion."
      });
    }

    // 4. ACTIVITY TRACKING (For the 30-Day Rule)
    // Update lastActiveAt on every request so they don't get auto-blocked
    account.lastActiveAt = new Date();
    
    // Use validateBeforeSave: false to avoid triggering password/schema validations 
    // on a simple timestamp update
    await account.save({ validateBeforeSave: false });

    // 5. ATTACH TO REQUEST
    req.user = account; // Generic access
    req.role = role;
    
    // Helpers for specific logic
    if (role === "driver") req.driver = account; 
    if (role === "user") req.rider = account;

    next();

  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ success: false, message: "Session expired. Please login again." });
    }
    return res.status(401).json({ success: false, message: "Invalid Security Token" });
  }
};