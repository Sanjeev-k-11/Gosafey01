import cron from "node-cron";
import UserModel from "../Models/UserModel.js";

export const startPurgeJob = () => {
  cron.schedule("0 0 * * *", async () => {
    try {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const result = await UserModel.deleteMany({
        isDeleted: true,
        deleteRequestedAt: { $lt: thirtyDaysAgo }
      });

      if (result.deletedCount > 0) {
       }
    } catch (err) {
      console.error("CRON_PURGE_ERROR:", err.message);
    }
  });
};