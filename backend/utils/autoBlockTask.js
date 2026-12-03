import cron from 'node-cron';
import DriverModel from '../Models/DriverModel.js';
  
cron.schedule('0 0 * * *', async () => {
    try {
        console.log("Running Inactivity Check for Drivers...");
        
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
 
        const result = await DriverModel.updateMany(
            {
                isBlocked: false,
                accountStatus: 'approved',
                lastActiveAt: { $lt: thirtyDaysAgo }
            },
            {
                $set: {
                    isBlocked: true,
                    blockReason: "Automatic block due to 30 days of inactivity. Please contact admin to unblock."
                }
            }
        );

        console.log(`${result.modifiedCount} drivers were auto-blocked due to inactivity.`);
    } catch (error) {
        console.error("CRON_ERROR:", error.message);
    }
});