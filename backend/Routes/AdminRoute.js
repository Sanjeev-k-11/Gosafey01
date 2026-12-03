import express from 'express'
import { addLedgerEntry, adminLogin, adminManualBlock, adminUnblockDriver, deleteLedgerEntry, deleteRider, exportDataToExcel, getAdminMasterDashboard, getAdminProfile, getAllRiders, getDriversAdvanced, getInactiveBlockedDrivers, getInfrastructureStats, getLedgerEntries, getMasterAuditData, getMonthlyStats, getRiderDetails, toggleBlockRider, unblockDriver, updateAdminProfile, updateLedgerEntry } from '../Controller/AdminController.js';
import adminAuth from '../middleware/adminAuth.js';
import { createIncentiveRule, deleteIncentiveRule, getDriverStats, getIncentiveMenuData, toggleIncentiveStatus } from '../Controller/IncentiveController.js';
import driverAuth from '../middleware/driverAuth.js';
import { IncentiveModel } from '../Models/IncentiveModel.js';
import { adminGetActivePanicAlerts, resolvePanicAlert } from '../Controller/safetyController.js';
import { adminAdjustWallet, adminLinkDriverToRazorpay, getAdminFinancialStats, getAdminFinancialSummary, getAdminPendingRefunds, getAdminRefundHistory, getAllUserWalletTransactions, getLeaderboard, getPayoutHistoryadmin, getPendingPayouts, getRazorpayAdminStats, settleDriverPayout, settleRefundRequest } from '../Controller/PaymentControllerWal.js';
import { addExternalLink, deleteExternalLink, getAppDetails, updateExternalLink, upsertAppDetails, upsertPrivacy } from '../Controller/appDetailsController.js';
import upload from "../middleware/multer.js";
import { getAdminGlobalStats, getAdminMasterManifest, getAllLiveManifests, getAllRideHistory, updateAdminSettings } from '../Controller/rideControllers.js';
import { addBanner, createOffer, deleteBanner, deleteOffer, getAllOffersAdmin, getBanners, toggleBannerStatus, toggleOfferStatus, } from '../Controller/OfferController.js';
import { getFraudulentUsers, toggleAutoBlock, updateBlockStatus } from '../Controller/UserController.js';
   
const AdminRoute = express.Router();
 
 
AdminRoute.post('/admin-login', adminLogin);
AdminRoute.get('/profile', adminAuth, getAdminProfile);
AdminRoute.get('/export-excel', adminAuth, exportDataToExcel);

AdminRoute.post('/update-profile', adminAuth, updateAdminProfile);
AdminRoute.get('/riders', adminAuth, getAllRiders)
AdminRoute.get('/rider/:id', adminAuth, getRiderDetails);
AdminRoute.patch('/rider/toggle-block/:id', adminAuth, toggleBlockRider);
AdminRoute.delete('/rider/delete/:id', adminAuth, deleteRider);
AdminRoute.post("/incentives/create",adminAuth,createIncentiveRule);
AdminRoute.get("/incentives/all",adminAuth,async (req, res) => {
    try {
      const rules = await IncentiveModel.find().sort({ createdAt: -1 });
      res.json({ success: true, rules });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);
AdminRoute.get("/incentives",driverAuth,getIncentiveMenuData);

AdminRoute.patch("/incentives/toggle/:id", adminAuth, toggleIncentiveStatus);
AdminRoute.delete("/incentives/:id", adminAuth, deleteIncentiveRule);
AdminRoute.get("/stats",driverAuth,getDriverStats);
AdminRoute.get("/panic/active", adminAuth, adminGetActivePanicAlerts);
AdminRoute.patch("/panic/resolve/:id", adminAuth, resolvePanicAlert); // THIS WAS MISSING
AdminRoute.get("/financial-report", adminAuth, getAdminFinancialStats);
 
AdminRoute.get("/leaderboard", adminAuth, getLeaderboard);
AdminRoute.get("/pending-payouts", adminAuth, getPendingPayouts);
AdminRoute.post("/settle-payout", adminAuth, settleDriverPayout);
AdminRoute.get("/payout-history",adminAuth,getPayoutHistoryadmin)



AdminRoute.get('/info',adminAuth, getAppDetails);

AdminRoute.post('/update',adminAuth,upload.fields([
        { name: 'founder_0_img', maxCount: 1 }, 
        { name: 'founder_1_img', maxCount: 1 },
        { name: 'overview_img', maxCount: 1 }  
   
    ]), 
    upsertAppDetails
);

AdminRoute.post('/Privicyedit', adminAuth, upsertPrivacy); 
AdminRoute.get('/global-stats', adminAuth, getAdminGlobalStats);
AdminRoute.get('/live-manifests', adminAuth, getAllLiveManifests);
AdminRoute.get('/ride-history', adminAuth, getAllRideHistory);
AdminRoute.get('/master-manifest',adminAuth,getAdminMasterManifest)
AdminRoute.post("/update-settings", adminAuth, updateAdminSettings);
AdminRoute.post("/payout/link-driver", adminAuth, adminLinkDriverToRazorpay);
AdminRoute.get("/master-dashboard",adminAuth,getAdminMasterDashboard)
AdminRoute.post("/offers/create", adminAuth, createOffer);
AdminRoute.get("/offers/all", adminAuth, getAllOffersAdmin);
AdminRoute.patch("/offers/toggle/:id", adminAuth, toggleOfferStatus); 
AdminRoute.delete("/offers/:id", adminAuth, deleteOffer);

 
AdminRoute.get("/banners", adminAuth, getBanners);  
AdminRoute.post("/banners", adminAuth, upload.single("image"), addBanner);  
AdminRoute.put("/banners/:id/toggle", adminAuth, toggleBannerStatus); 
AdminRoute.delete("/banners/:id", adminAuth, deleteBanner);  


AdminRoute.get("/fraud-dashboard", adminAuth, getFraudulentUsers);
AdminRoute.post("/toggle-autoblock", adminAuth, toggleAutoBlock);
AdminRoute.post("/manual-block", adminAuth, updateBlockStatus);
AdminRoute.post("/unblock-driver", adminAuth, unblockDriver);
AdminRoute.post("/inactive-drivers", adminAuth, getInactiveBlockedDrivers);

 
AdminRoute.post('/add', adminAuth, upload.single("logo"), addExternalLink);
AdminRoute.put('/update/:linkId', adminAuth, upload.single("logo"), updateExternalLink);
AdminRoute.delete('/links/delete/:linkId', adminAuth, deleteExternalLink);
AdminRoute.get("/wallet-transactions", adminAuth, getAllUserWalletTransactions);
AdminRoute.get("/refunds/pending", adminAuth, getAdminPendingRefunds);
AdminRoute.post("/refunds/settle", adminAuth, settleRefundRequest);
AdminRoute.get("/refunds/history", adminAuth, getAdminRefundHistory);
AdminRoute.get("/financial-summaryss",adminAuth,getAdminFinancialSummary)
 
 
 AdminRoute.get("/search", adminAuth, getDriversAdvanced);
AdminRoute.post("/block-manualss", adminAuth, adminManualBlock);
AdminRoute.post("/unblockss", adminAuth, adminUnblockDriver);

AdminRoute.post('/ledger/add', adminAuth, addLedgerEntry);
AdminRoute.get('/ledger/all', adminAuth, getLedgerEntries);
AdminRoute.put('/ledger/update/:id', adminAuth, updateLedgerEntry);
AdminRoute.delete('/ledger/delete/:id', adminAuth, deleteLedgerEntry);
AdminRoute.get('/ledger/monthly-stats', adminAuth, getMonthlyStats);
AdminRoute.get('/razorpay-stats',adminAuth,getRazorpayAdminStats)
AdminRoute.get("/master-audit", adminAuth, getMasterAuditData)
AdminRoute.post("/adjust-wallet", adminAuth, adminAdjustWallet);
AdminRoute.get('/infra-health', adminAuth, getInfrastructureStats);
export default AdminRoute; 
  