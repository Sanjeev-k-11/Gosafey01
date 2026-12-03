import jwt from "jsonwebtoken";
import UserModel from "../Models/UserModel.js";
import DriverModel from "../Models/DriverModel.js";

export const GeneralAuthMiddleware = async (req, res, next) => {
  try {

    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ success: false, message: "No token provided" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "Mednovarapido");
    const accountId = decoded.id || decoded._id;

    // Try USER first
    const user = await UserModel.findById(accountId);

    if (user) {
      if (user.isBlocked || user.isDeleted || user.accountStatus === "pending_deletion") {
        return res.status(403).json({ success: false, message: "Account is restricted or deactivated" });
      }
      req.user = user;
      req.role = "user";
      return next();
    }

    // Try DRIVER
    const driver = await DriverModel.findById(accountId);

    if (driver) {
      if (driver.isBlocked || driver.accountStatus === "suspended") {
        return res.status(403).json({ success: false, message: "Driver account is restricted" });
      }
      req.driver = driver;
      req.role = "driver";
      return next();
    }

    return res.status(401).json({
      success: false,
      message: "Unauthorized token"
    });

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
};
