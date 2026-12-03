import Razorpay from "razorpay";
import crypto from "crypto";
import RideModel from "../Models/RideModel.js";
import DriverModel from "../Models/DriverModel.js";
import TransactionModel from "../Models/TransactionModel.js";
import SettingsModel from "../Models/SettingsModel.js";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

/**
 * 1. CREATE SECURE ORDER
 */
export const createOnlineOrder = async (req, res) => {
  try {
    const { rideId, amount } = req.body;
    const options = {
      amount: Math.round(Number(amount) * 100), // Paise
      currency: "INR",
      receipt: `ride_${rideId}`,
      notes: { rideId } // Critical: Used by Webhook to identify the ride
    };

    const order = await razorpay.orders.create(options);
    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

 export const verifyOnlinePayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, rideId } = req.body;

    // Verify Signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: "Payment Verification Failed" });
    }

    const ride = await RideModel.findById(rideId);
    const driver = await DriverModel.findById(req.driver._id);

    if (!ride || !driver) {
      return res.status(404).json({ success: false, message: "Ride or Driver not found" });
    }
    if (ride.driver && ride.driver.toString() !== driver._id.toString()) {
      return res.status(403).json({ success: false, message: "Unauthorized: Not assigned to this ride" });
    }
    if (ride.paymentStatus === "paid") return res.json({ success: true, walletBalance: driver.walletBalance });

    const settings = await SettingsModel.findOne({ key: "global_config" });
    const rate = ride.commissionRateApplied > 0
      ? ride.commissionRateApplied
      : (settings?.vehicleCommissions?.[ride.vehicleType] ?? settings?.commissionRate ?? 25);
    const commission = Math.round(ride.fare * (rate / 100));
    const driverEarning = ride.fare - commission;

    // Credit Driver Wallet (Online means platform received 100%)
    driver.walletBalance += driverEarning;
    ride.status = "completed";
    ride.paymentStatus = "paid";
    ride.paymentMethod = "qr";
    ride.commissionRateApplied = rate;
    ride.adminCommissionEarned = commission;

    await ride.save();
    await driver.save();

    await TransactionModel.create({
      rideId,
      driverId: driver._id,
      userId: ride.user,
      amount: ride.fare,
      platformCommission: commission,
      paymentMethod: "qr",
      type: "credit",
      status: "completed"
    });

    res.json({ success: true, walletBalance: driver.walletBalance });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// paymentController.js

export const handleRazorpayWebhook = async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.headers["x-razorpay-signature"];
  const rawBody = req.rawBody || (Buffer.isBuffer(req.body) ? req.body : JSON.stringify(req.body));

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  if (signature !== expectedSignature) return res.status(400).send("Invalid Signature");

  const payload = Buffer.isBuffer(req.body) ? JSON.parse(req.body.toString()) : req.body;
  
  if (payload.event === "payment.captured") {
    const paymentEntity = payload.payload.payment.entity;
    const rideId = paymentEntity.notes?.rideId;

    const ride = rideId ? await RideModel.findById(rideId) : null;
    if (ride && ride.paymentStatus !== "paid") {
      ride.status = "completed";
      ride.paymentStatus = "paid"; // <--- THIS UNLOCKS THE DRIVER
      await ride.save();
      
      // Also update Driver wallet earnings here...
      const driver = await DriverModel.findById(ride.driver);
      if (driver) {
        const settings = await SettingsModel.findOne({ key: "global_config" });
        const rate = ride.commissionRateApplied > 0
          ? ride.commissionRateApplied
          : (settings?.vehicleCommissions?.[ride.vehicleType] ?? settings?.commissionRate ?? 25);
        const commission = Math.round(ride.fare * (rate / 100));
        driver.walletBalance += (ride.fare - commission);
        await driver.save();
      }
    }
  }
  res.status(200).json({ status: "ok" });
};
/**
 * 3. FINALIZE CASH (Manual)
 */
export const finalizeCashPayment = async (req, res) => {
    try {
        const { rideId, amount } = req.body;
        const driverId = req.driver._id;
        
        const driver = await DriverModel.findById(driverId);
        const commission = Math.round(amount * 0.25);

        if (driver.walletBalance < 500) {
            return res.status(400).json({ success: false, message: "Balance too low for cash collection." });
        }

        await finalizeDBPayment(rideId, "cash", amount);
        res.json({ success: true, message: "Cash Settle Success", walletBalance: driver.walletBalance - commission });
    } catch (e) { res.status(500).json({ success: false, message: e.message }); }
};

/**
 * HELPER: Unified DB Update
 */
async function finalizeDBPayment(rideId, method, amount) {
    const ride = await RideModel.findById(rideId);
    if (!ride || ride.paymentStatus === "paid") return;

    const driver = await DriverModel.findById(ride.driver);
    const commission = Math.round(amount * 0.25);
    const driverEarning = amount - commission;

    if (method === "cash") {
        driver.walletBalance -= commission;
    } else {
        driver.walletBalance += driverEarning;
    }

    // UNLOCK LOGIC: Marking paymentStatus as 'paid' unlocks the Driver dashboard
    ride.status = "completed";
    ride.paymentStatus = "paid";
    ride.paymentMethod = method;
    
    await ride.save();
    await driver.save();

    await TransactionModel.create({
        rideId, driverId: driver._id, userId: ride.user,
        amount, platformCommission: commission,
        paymentMethod: method, type: method === "cash" ? "debit" : "credit",
        status: "completed"
    });
}
 


 
// Helper function used by both Cash (Direct) and Online (Webhook)
async function finalizeAutomatedPayment(rideId, method, amount) {
  const ride = await RideModel.findById(rideId);
  if (!ride || ride.status === "completed") return;

  const driver = await DriverModel.findById(ride.driver);
  const commission = Math.round(amount * 0.25); // 25% Platform Fee
  const driverEarning = amount - commission;

  if (method === "cash") {
    // If Cash: Platform deducts commission from Driver's existing wallet
    driver.walletBalance -= commission;
  } else {
    // If Online: Platform received 100%, credits 75% to Driver wallet
    driver.walletBalance += driverEarning;
  }

  ride.status = "completed";
  ride.paymentMethod = method;
  ride.fare = amount;
  
  await ride.save();
  await driver.save();

  await TransactionModel.create({
    rideId,
    driverId: driver._id,
    userId: ride.user,
    amount: amount,
    platformCommission: commission,
    paymentMethod: method,
    type: method === "cash" ? "debit" : "credit",
    status: "completed"
  });
}
// Manual trigger for Cash only
 
 export const getRideStatus = async (req, res) => {
  try {
    const ride = await RideModel.findById(req.params.id);
    res.json({ success: true, status: ride.status });
  } catch (error) {
    res.status(500).json({ success: false });
  }
};

export const finalizePayment = async (req, res) => {
  try {
    const { rideId, paymentMethod, amount } = req.body;
    const driverId = req.driver?._id || req.user?._id;

    if (!driverId) return res.status(401).json({ success: false, message: "Unauthorized" });

    const ride = await RideModel.findById(rideId);
    const driver = await DriverModel.findById(driverId);

    if (!ride || !driver) return res.status(404).json({ success: false, message: "Data not found" });

    // 1. Fetch Dynamic Vehicle/Global Commission Rate
    const settings = await SettingsModel.findOne({ key: "global_config" });
    const currentRate = ride.commissionRateApplied > 0
      ? ride.commissionRateApplied
      : (settings?.vehicleCommissions?.[ride.vehicleType] ?? settings?.commissionRate ?? 25);

    const fareAmount = Number(amount);
    
    // 2. Calculate using the dynamic rate from Dashboard
    const commission = Math.round(fareAmount * (currentRate / 100)); 

    if (paymentMethod === "cash") {
      // Logic for cash: ensure driver has enough in wallet to cover the platform's cut
      if (driver.walletBalance < commission) {
        return res.status(400).json({ success: false, message: `Insufficient Balance. You need ₹${commission} in wallet to collect this cash ride.` });
      }
      driver.walletBalance -= commission;
    } else {
      // Logic for Online: Platform took 100%, we give driver (100 - commission)%
      const driverShare = fareAmount - commission;
      driver.walletBalance += driverShare;
    }

    ride.status = "completed";
    ride.paymentStatus = "paid"; 
    ride.paymentMethod = paymentMethod;
    ride.completedAt = new Date();
    
    // 3. LOCK the data: save the actual rate and amount used at this moment
    ride.commissionRateApplied = currentRate;
    ride.adminCommissionEarned = commission;

    await TransactionModel.create({
      rideId,
      driverId,
      userId: ride.user,
      amount: fareAmount,
      platformCommission: commission, 
      paymentMethod,
      type: paymentMethod === "cash" ? "debit" : "credit",
      status: "completed"
    });

    await ride.save();
    await driver.save();

    res.status(200).json({
      success: true,
      message: "Payment processed successfully",
      walletBalance: driver.walletBalance,
      appliedRate: currentRate,
      ride 
    });

  } catch (error) {
    res.status(500).json({ success: false, message: "Payment Error: " + error.message });
  }
};
 