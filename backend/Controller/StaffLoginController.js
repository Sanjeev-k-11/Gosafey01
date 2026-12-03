import Staff from "../Models/StaffModel.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export const staffLogin = async (req, res) => {
  try {
    const { email, password, deviceToken } = req.body;
    const staff = await Staff.findOne({ email }).select("+password");

    if (!staff) {
      return res.status(400).json({
        success: false,
        message: "Invalid Email or Password",
      })}
    if (staff.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Account Suspended or Inactive",
      })}
    if (staff.lockUntil && staff.lockUntil > Date.now()) {
      return res.status(403).json({
        success: false,
        message: "Account Locked. Try again later.",
      })}
    const isMatch = await bcrypt.compare(password, staff.password);
    if (!isMatch) {
      staff.loginAttempts += 1;

      if (staff.loginAttempts >= 5) {
        staff.lockUntil = Date.now() + 15 * 60 * 1000;
      }

      await staff.save();

      return res.status(400).json({
        success: false,
        message: "Invalid Email or Password",
      });
    }
    staff.loginAttempts = 0;
    staff.lockUntil = undefined;
    staff.lastLogin = new Date();
    if (deviceToken) {
      staff.deviceToken = deviceToken;
    }

    await staff.save();
    const token = jwt.sign(
      {
        id: staff._id,
        role: staff.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(200).json({
      success: true,
      token,
      staff: {
        id: staff._id,
        name: staff.name,
        role: staff.role,
        profileImage: staff.profileImage,
      },
    });

  } catch (error) {
    console.error("Staff Login Error:", error.message);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};