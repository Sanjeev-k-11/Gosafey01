 
// /jobs/accountPurge.js
import cron from 'node-cron';
import UserModel from "../Models/UserModel.js";

const initAccountPurgeJob = () => {
  // Run every midnight at 00:00
  cron.schedule('0 0 * * *', async () => {
     
    
    // Calculate the threshold (Current time - 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    try {
      const result = await UserModel.deleteMany({
        $or: [
          { accountStatus: "pending_deletion", deletionRequestedAt: { $lte: thirtyDaysAgo } },
          { isDeleted: true, deleteRequestedAt: { $lte: thirtyDaysAgo } }
        ]
      });
      
      if(result.deletedCount > 0) {
       } else {
       }
    } catch (err) {
     }
   });
};

export default initAccountPurgeJob;
