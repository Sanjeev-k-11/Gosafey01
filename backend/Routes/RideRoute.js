import express from "express"; 
import { Usermiddleware } from "../middleware/authMiddleware.js";
import { acceptRide, addFamousPlace, bookNewRide, cancelRide, checkNearbyDrivers, completeRide, deleteFamousPlace, driverArrived, getAdminDashboardStats, getAllFamousPlacesAdmin, getAllRiders, getAllRidesAdmin, getAvailableRides, getCurrentActiveRideFor, getCurrentActiveRideForDriver, getCurrentActiveRideForUser, getDriverInsights, getDriverRideHistory, getDriverStats, getFareEstimate, getMyHistory, getRideStatus, getUserDashboardStats, getUserRideHistory, getUserRides, rateRide, reverseGeocode, startRide, updateFamousPlace, verifyCancelPenaltyPayment } from "../Controller/rideControllers.js";
import driverAuth from "../middleware/driverAuth.js";
import { GeneralAuthMiddleware } from "../middleware/GeneralAuthMiddleware.js";
import { getRidePreferences, updateRidePreferences } from "../Controller/notificationController.js";
import adminAuth from "../middleware/adminAuth.js";
import { finalizePayment } from "../Controller/paymentController.js";
import { activateIncentive, claimIncentiveReward, getIncentiveHistory, getIncentiveMenuData } from "../Controller/IncentiveController.js";
 import upload from "../middleware/multer.js";

const RideRouter = express.Router();
  
RideRouter.post("/estimate",Usermiddleware, getFareEstimate );
RideRouter.post("/book",Usermiddleware, bookNewRide);
RideRouter.get("/my-historys", Usermiddleware,getUserRides);
RideRouter.post("/cancel", Usermiddleware, cancelRide);
RideRouter.get("/available",driverAuth, getAvailableRides);
RideRouter.post("/accept", Usermiddleware, acceptRide);
RideRouter.post("/start-trip", Usermiddleware, startRide)
RideRouter.post("/complete-trip", Usermiddleware, completeRide)
RideRouter.get("/my-history", GeneralAuthMiddleware, getMyHistory);
RideRouter.post('/rate', Usermiddleware, rateRide);
RideRouter.get("/status/:rideId", Usermiddleware , getRideStatus)
RideRouter.get("/current-active-driver", driverAuth, getCurrentActiveRideForDriver);
RideRouter.get("/current-active-user", Usermiddleware, getCurrentActiveRideForUser);
RideRouter.get("/check-drivers", Usermiddleware, checkNearbyDrivers);
RideRouter.get("/driver-stats", driverAuth, getDriverStats);
RideRouter.get("/driver-insights", driverAuth, getDriverInsights);
RideRouter.post("/arrived", driverAuth, driverArrived);
RideRouter.get("/driver-incentives", driverAuth, getIncentiveMenuData);
RideRouter.post('/activate-incentive',driverAuth,activateIncentive)
RideRouter.post("/claim-incentive", driverAuth, claimIncentiveReward)
RideRouter.get('/incentive-history',driverAuth,getIncentiveHistory)
RideRouter.get("/dashboard-stats", Usermiddleware, getUserDashboardStats);
RideRouter.get("/ridess", Usermiddleware, getRidePreferences);
RideRouter.patch("/ridess", Usermiddleware, updateRidePreferences);
RideRouter.get("/admin/all-rides", adminAuth,getAllRidesAdmin);
RideRouter.get("/admin/dashboard-stats", adminAuth, getAdminDashboardStats);
RideRouter.get('/riderss', adminAuth, getAllRiders);

RideRouter.post("/finalize-payment", driverAuth, finalizePayment);
RideRouter.get('/ride-history', Usermiddleware, getUserRideHistory);
RideRouter.get('/current-active', Usermiddleware, getCurrentActiveRideFor);
RideRouter.get('/reverse-geocode',  reverseGeocode);
RideRouter.post("/verify-cancel-penalty", Usermiddleware, verifyCancelPenaltyPayment);
RideRouter.get("/driver-history", driverAuth, getDriverRideHistory);

RideRouter.get("/famous-places-admin", adminAuth, getAllFamousPlacesAdmin);
RideRouter.post("/famous-places", adminAuth, upload.single("image"), addFamousPlace);
RideRouter.put("/famous-places/:id", adminAuth, updateFamousPlace);
RideRouter.delete("/famous-places/:id", adminAuth, deleteFamousPlace);
export default RideRouter;