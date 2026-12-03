import jwt from "jsonwebtoken";
import Driver from "../Models/DriverModel.js";

const driverAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "No token provided"
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "Mednovarapido");

    // 🔥 FETCH FULL DRIVER DOCUMENT
    const driver = await Driver.findById(decoded.id).select(
      "fullName phone vehicle city currentAddress isOnline rating isBlocked blockReason accountStatus"
    );

    if (!driver) {
      return res.status(401).json({
        success: false,
        message: "Driver not found"
      });
    }

    if (driver.isBlocked) {
      return res.status(403).json({
        success: false,
        isBlocked: true,
        message: `Access Denied: ${driver.blockReason || "Driver account is blocked."}`
      });
    }

    if (driver.accountStatus === "suspended") {
      return res.status(403).json({
        success: false,
        message: "Driver account is currently suspended."
      });
    }

    // ✅ Attach FULL driver to request
    req.driver = driver;

    next();
  } catch (error) {
    console.error("DRIVER AUTH ERROR:", error.message);
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
};

export default driverAuth;
