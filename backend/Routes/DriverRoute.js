import express from "express";
import { calculateFareEstimate, changePassword, checkSession, getAllDrivers, getAllPriceConfigs, getDriverProfile, getGlobalSettings, loginDriver, registerDriver, resetPassword, reuploadDocument, sendOtpDriver, toggleDriverBlock, toggleDriverStatus,  updateDriverProfile, updateDriverProfiles, updateGlobalSettings, updateNotificationSettings, updatePayoutSettings, upsertPriceConfig, verifyDriver } from "../Controller/driverController.js";
import upload from "../middleware/multer.js";
import adminAuth from "../middleware/adminAuth.js";
import driverAuth from "../middleware/driverAuth.js";
import { ipOtpRateLimiter, phoneOtpRateLimiter } from "../middleware/rateLimiter.js";
import { Usermiddleware } from "../middleware/authMiddleware.js";
import { addDriverContact, getDriverContacts, getDriverContactss,   getDriverSafetySettings, subscribeUserDevice, triggerDriverPanic, updateDriverSafetySettings } from "../Controller/notificationController.js";
import { completebus, completeGroupDrop, createRouteTemplate, deleteRouteTemplate, driverCancelRide, getDriverIncomeStats, getDriverRideHistory, getDriverRoutes, getTripManifest, logCallAttempt, markRideMissed, resetRouteBookings, startRouteTrip, stopRouteTrip, updateLiveLocation, updatePaymentStatus } from "../Controller/rideControllers.js";

const DriverRoute = express.Router();

DriverRoute.post( 
  "/register",
  upload.fields([
    { name: "license", maxCount: 1 },
    { name: "rcBook", maxCount: 1 },
    { name: "aadhar", maxCount: 1 },
      { name: "profilePhoto", maxCount: 1 }

  ]),
  registerDriver
);
DriverRoute.post("/send-otp", ipOtpRateLimiter, phoneOtpRateLimiter, sendOtpDriver);
DriverRoute.post("/login", loginDriver);
DriverRoute.post("/reset-password", resetPassword);
DriverRoute.patch('/toggle-block/:id', adminAuth, toggleDriverBlock);
DriverRoute.get('/drivers',adminAuth, getAllDrivers);

DriverRoute.post('/verify-driver',adminAuth, verifyDriver);
DriverRoute.get('/profile', driverAuth, getDriverProfile);
DriverRoute.post('/toggle-status', driverAuth, toggleDriverStatus);
DriverRoute.put("/update-profile", driverAuth, updateDriverProfile);
DriverRoute.put("/update", driverAuth, updateDriverProfiles);
DriverRoute.get("/documents",driverAuth,reuploadDocument)
DriverRoute.put("/update-payout", driverAuth, updatePayoutSettings);
 DriverRoute.put("/update-notification-prefs", driverAuth, updateNotificationSettings);
 DriverRoute.get("/list", adminAuth, getAllPriceConfigs);
DriverRoute.post("/upsert", adminAuth, upsertPriceConfig); 
DriverRoute.post("/estimate",Usermiddleware, calculateFareEstimate);

DriverRoute.get("/global-settings", adminAuth, getGlobalSettings);
DriverRoute.put("/global-settings", adminAuth, updateGlobalSettings);
DriverRoute.post("/contacts", driverAuth, addDriverContact);
DriverRoute.get("/contacts", driverAuth, getDriverContactss);
 
DriverRoute.post("/panic/trigger", driverAuth, triggerDriverPanic);
  
DriverRoute.get("/settings", driverAuth, getDriverSafetySettings);
DriverRoute.patch("/settings", driverAuth, updateDriverSafetySettings);
 
DriverRoute.post("/subscribe", driverAuth, subscribeUserDevice);
DriverRoute.get("/check-session", driverAuth, checkSession);
DriverRoute.post('/save-route', driverAuth, createRouteTemplate);
DriverRoute.get('/my-routes', driverAuth, getDriverRoutes);
DriverRoute.post('/start-trip', driverAuth, startRouteTrip);
DriverRoute.post('/stop-trip', driverAuth, stopRouteTrip);
DriverRoute.post('/update-live-location', driverAuth, updateLiveLocation);
DriverRoute.get('/trip-manifest', driverAuth, getTripManifest);
DriverRoute.post('/complete-group', driverAuth, completeGroupDrop);
DriverRoute.get('/income-stats', driverAuth, getDriverIncomeStats);
DriverRoute.post('/complete',driverAuth,completebus)
DriverRoute.get('/ride-history', driverAuth, getDriverRideHistory);
DriverRoute.post('/update-payment', driverAuth, updatePaymentStatus)
DriverRoute.post('/mark-missed',driverAuth,markRideMissed)
DriverRoute.delete("/delete-route/:id", driverAuth, deleteRouteTemplate);
DriverRoute.post("/reset-route-bookings",driverAuth, resetRouteBookings);
DriverRoute.post("/change-password",driverAuth, changePassword);
DriverRoute.post("/log-call",driverAuth, logCallAttempt);
DriverRoute.post("/driver-cancel",driverAuth, driverCancelRide);
export default DriverRoute;
