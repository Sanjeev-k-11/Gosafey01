import jwt from "jsonwebtoken";
import Staff from "../Models/StaffModel.js";

const staffAuth = async (req, res, next) => {
  try {
    // ✅ Accept token from multiple headers
    const authHeader =
      req.headers.authorization ||
      req.headers.Authorization ||
      req.headers.token;

    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: "Staff token missing",
      });
    }

    // ✅ Support both "Bearer token" and raw token
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // ✅ Verify role is NOT admin-only
    if (!decoded.role || decoded.role === "admin" || decoded.role === "superadmin") {
      return res.status(403).json({
        success: false,
        message: "Staff access only",
      });
    }

    // ✅ Fetch staff from DB (important for lock check)
    const staff = await Staff.findById(decoded.id);

    if (!staff) {
      return res.status(401).json({
        success: false,
        message: "Staff not found",
      });
    }

    // ✅ Check if suspended
    if (staff.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Account suspended",
      });
    }

    // ✅ Check if locked
    if (staff.lockUntil && staff.lockUntil > Date.now()) {
      return res.status(403).json({
        success: false,
        message: "Account locked",
      });
    }

    // ✅ Attach staff safely
    req.staff = {
      id: staff._id,
      email: staff.email,
      role: staff.role,
      name: staff.name,
    };

    next();
  } catch (error) {
    console.error("StaffAuth error:", error.message);
    return res.status(401).json({
      success: false,
      message: "Invalid or expired staff token",
    });
  }
};

export default staffAuth;