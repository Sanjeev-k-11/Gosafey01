import express from 'express' 
import driverAuth from '../middleware/driverAuth.js';
import adminAuth from '../middleware/adminAuth.js';
import { createCommissionOrder, createRechargeOrder, exportPayoutsCSV, finalizePayment, getAdminFinancial, getAdminWalletTransactions, getPayoutHistory, getWalletHistory, markAsPaid, requestPayout, settlePayoutRazorpay, verifyCommissionPayment, verifyRecharge } from '../Controller/PaymentControllerWal.js';
import PayoutModel from '../Models/PayoutModel.js';
import { verifyOnlinePayment } from '../Controller/paymentController.js';

const PaymentRoute=express.Router()
  
PaymentRoute.get("/all", adminAuth, async (req, res) => {
    const payouts = await PayoutModel.find().populate('driverId', 'fullName phone').sort({ createdAt: -1 });
    res.json({ success: true, payouts });
});

PaymentRoute.post("/mark-paid", adminAuth, markAsPaid);  
PaymentRoute.get("/export", adminAuth, exportPayoutsCSV);
 
PaymentRoute.post("/finalize-payment", driverAuth, finalizePayment);
PaymentRoute.post("/verify-online-payment",driverAuth,verifyOnlinePayment)
 
PaymentRoute.get("/wallet/payout-history", driverAuth, getPayoutHistory);
PaymentRoute.post("/wallet/request-payout", driverAuth, requestPayout);
PaymentRoute.post("/settle-payout-razorpay", driverAuth, settlePayoutRazorpay);
PaymentRoute.get("/wallet/history", driverAuth, getWalletHistory);
PaymentRoute.post("/wallet/recharge/create", driverAuth, createRechargeOrder);
PaymentRoute.post("/wallet/recharge/verify", driverAuth, verifyRecharge);


PaymentRoute.get("/financials/wallet-history", adminAuth, getAdminWalletTransactions);
PaymentRoute.get("/financials/summary", adminAuth, getAdminFinancial);
PaymentRoute.post("/commission/create-order", driverAuth, createCommissionOrder);
PaymentRoute.post("/commission/verify-payment", driverAuth, verifyCommissionPayment);
 export default PaymentRoute;