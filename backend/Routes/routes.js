import express from 'express'
import { addSavedLocation, checkUser, deleteSavedLocation, getProfile, getSavedLocations, getUserDashboardStats, loginUser, sendDeletionOtp, sendOtp, updateLocationAddress, updateProfile, verifyAndDeactivate } from '../Controller/UserController.js';
import { Usermiddleware } from '../middleware/authMiddleware.js';
import { ipOtpRateLimiter, phoneOtpRateLimiter } from '../middleware/rateLimiter.js';
import { createOnlineOrder, finalizeCashPayment, handleRazorpayWebhook } from '../Controller/paymentController.js';
import driverAuth from '../middleware/driverAuth.js';
import { getAppDetails } from '../Controller/appDetailsController.js';
import { bookFixedRouteRide, bookParcel, searchLiveRoutes } from '../Controller/rideControllers.js';
import { getAvailableOffers, getLoginAd, validateCoupon } from '../Controller/OfferController.js';
import { createUserWalletOrder, getEligibleRefundTransactions, getRefundHistory, requestWalletRefund, verifyUserWalletPayment } from '../Controller/PaymentControllerWal.js';
import upload from "../middleware/multer.js";
import { updateFCMToken } from '../utils/pushNotifier.js';
import FCMMiddleware from '../middleware/FCMMiddleware.js';
const UserRouter=express.Router()

UserRouter.post("/send-otp", ipOtpRateLimiter, phoneOtpRateLimiter, sendOtp);
UserRouter.post("/login", loginUser);
UserRouter.get("/me", Usermiddleware, (req, res) => { res.json({ status: "success", data: req.user, });});
UserRouter.post("/check-user", checkUser);
UserRouter.get("/get-profile", Usermiddleware, getProfile);
UserRouter.put("/profile-update", Usermiddleware, updateProfile);
UserRouter.get("/dashboard-stats", Usermiddleware, getUserDashboardStats)
UserRouter.post('/saved-location', Usermiddleware, addSavedLocation);
UserRouter.get('/saved-locations', Usermiddleware, getSavedLocations);
UserRouter.delete('/saved-location/:locationId', Usermiddleware, deleteSavedLocation);
UserRouter.post("/create-online-order", driverAuth, createOnlineOrder)
UserRouter.post("/finalize-cash", driverAuth, finalizeCashPayment)
UserRouter.post("/webhook/razorpay", handleRazorpayWebhook)
UserRouter.post('/webhook/razorpays', express.raw({type: 'application/json'}), handleRazorpayWebhook);
UserRouter.get('/info',Usermiddleware, getAppDetails);
UserRouter.get('/search-routes', Usermiddleware, searchLiveRoutes);
UserRouter.post('/book-fixed-ride', Usermiddleware, bookFixedRouteRide);
UserRouter.post('/book-parcel', Usermiddleware, bookParcel);

UserRouter.post("/request-otp", Usermiddleware, ipOtpRateLimiter, phoneOtpRateLimiter, sendDeletionOtp);
UserRouter.post("/confirm-deletion", Usermiddleware, verifyAndDeactivate);

UserRouter.get("/offers/available", Usermiddleware, getAvailableOffers);
UserRouter.post("/offers/validate", Usermiddleware, validateCoupon);

UserRouter.get("/login-ad", getLoginAd); 
UserRouter.post("/wallet/create-order",Usermiddleware,createUserWalletOrder)
UserRouter.post("/wallet/verify",Usermiddleware,verifyUserWalletPayment)

UserRouter.post("/wallet/refund-request", Usermiddleware, upload.single('qrCode'), requestWalletRefund);
UserRouter.get("/wallet/eligible-transactions", Usermiddleware, getEligibleRefundTransactions);

UserRouter.get("/wallet/refund-history", Usermiddleware, getRefundHistory);

UserRouter.post("/update",FCMMiddleware,  updateFCMToken);
UserRouter.get('/updatelo', Usermiddleware, updateLocationAddress)
 export default UserRouter;
