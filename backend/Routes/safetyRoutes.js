import express from "express";
import { Usermiddleware } from "../middleware/authMiddleware.js";
import { addContact, deleteContact, getContacts, getSafetySettings, resolvePanicAlert, triggerPanicAlert, triggerPanicAlerts, updateSafetySettings } from "../Controller/safetyController.js";
import { adminGetPanicAlerts, getNotification, getNotificationSettings, subscribeUserDevice, testPushNotification, updateNotification, updateNotificationSettings } from "../Controller/notificationController.js";
import adminAuth from "../middleware/adminAuth.js";
 
const safetyRouter = express.Router(); 
safetyRouter.post("/contacts", Usermiddleware, addContact); 
safetyRouter.get("/contacts", Usermiddleware, getContacts); 
safetyRouter.delete("/contacts/:id", Usermiddleware, deleteContact); 
safetyRouter.get("/settings", Usermiddleware, getSafetySettings); 
safetyRouter.patch("/settings", Usermiddleware, updateSafetySettings);
   
safetyRouter.post("/panic/trigger", Usermiddleware, triggerPanicAlert);
safetyRouter.get("/notification-settings", Usermiddleware, getNotificationSettings); 
safetyRouter.patch("/notification-settings", Usermiddleware, updateNotificationSettings); 
safetyRouter.post("/subscribe", Usermiddleware, subscribeUserDevice);
safetyRouter.post("/test-push", Usermiddleware, testPushNotification);
safetyRouter.post("/panic",adminAuth, triggerPanicAlerts);
safetyRouter.get("/alerts", adminAuth, adminGetPanicAlerts);
safetyRouter.patch("/alerts/:id/resolve", adminAuth, resolvePanicAlert);
safetyRouter.get('/settingval', Usermiddleware, getNotification);
safetyRouter.patch('/settingval', Usermiddleware, updateNotification);







export default safetyRouter;