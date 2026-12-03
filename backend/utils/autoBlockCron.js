import cron from "node-cron";
import DriverModel from "../Models/DriverModel.js";
import RideModel from "../Models/RideModel.js";
import { sendHybridPush } from "./pushNotifier.js";
 
cron.schedule("0 0 * * *", async () => {
  try {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
 
    const inactiveDrivers = await DriverModel.find({
      isOnline: true,
      isBlocked: false,
      lastRideDate: { $lte: threeDaysAgo },
      accountStatus: "approved"
    });

    for (let driver of inactiveDrivers) {
      let newBlockType = "temporary";
      let reason = "Auto-Block: Online for 3+ days without completing any rides.";
 
      if (driver.tempBlockCount >= 3) {
        newBlockType = "permanent";
        reason = "Permanent Block: Repeated inactivity (Exceeded 3 temporary blocks).";
      }

      driver.isBlocked = true;
      driver.isOnline = false;  
      driver.blockReason = reason;
      driver.blockType = newBlockType;
      
      if (newBlockType === "temporary") {
        driver.tempBlockCount += 1;
      }

      await driver.save(); 
      await sendHybridPush({
        receiverId: driver._id,
        role: "driver",
        title: newBlockType === "permanent" ? "Account Permanently Blocked 🛑" : "Account Suspended ⚠️",
        body: reason,
        url: "/support"
      });
    }
    console.log(`Cron: Processed ${inactiveDrivers.length} inactive drivers.`);
  } catch (error) {
    console.error("Auto-Block Cron Error:", error);
  }
});