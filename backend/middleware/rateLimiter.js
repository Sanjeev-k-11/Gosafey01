import rateLimit, { ipKeyGenerator } from "express-rate-limit";

// Rate limit by IP address to prevent brute force / script abuse
export const ipOtpRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: 10, // Limit each IP to 10 OTP requests per 15 minutes
  message: {
    success: false,
    message: "Too many OTP requests from this IP. Please try again after 15 minutes."
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit by phone number to prevent SMS spam / flooding a specific number
export const phoneOtpRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes window
  max: 3, // Limit each phone number to 3 OTP requests per 5 minutes
  keyGenerator: (req) => {
    // Return phone number as the key, fallback to authenticated user's phone, user ID, or IPv6-safe IP
    return req.body?.phone || req.user?.phone || req.user?._id?.toString() || ipKeyGenerator(req.ip);
  },
  message: {
    success: false,
    message: "Too many OTP requests for this phone number. Please try again after 5 minutes."
  },
  standardHeaders: true,
  legacyHeaders: false,
});
