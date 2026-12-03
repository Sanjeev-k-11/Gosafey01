import jwt from "jsonwebtoken";

const adminAuth = (req, res, next) => {
  try {
    // ✅ Accept token from multiple headers
    const authHeader =
      req.headers.authorization ||
      req.headers.Authorization ||
      req.headers.token;

    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: "Admin token missing",
      });
    }

    // ✅ Support both "Bearer token" and "token"
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    const secret = process.env.JWT_SECRET || "Mednovarapido";
    const decoded = jwt.verify(token, secret);

    // ✅ Strict admin role check (reject tokens without role: "admin")
    if (decoded.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access only",
      });
    }

    // ✅ Attach admin safely
    req.admin = {
      id: decoded.id || decoded.adminId || decoded._id,
      email: decoded.email,
      role: decoded.role || "admin",
    };

    next();
  } catch (error) {
    console.error("AdminAuth error:", error.message);
    return res.status(401).json({
      success: false,
      message: "Invalid or expired admin token",
    });
  }
};

export default adminAuth;
