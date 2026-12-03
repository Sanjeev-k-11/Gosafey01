import webpush from "../config/webPush.js";
import admin from "../config/firebaseAdmin.js";
import PushSubscription from "../Models/PushSubscriptionModel.js";
import UserModel from "../Models/UserModel.js";
import DriverModel from "../Models/DriverModel.js";
import AdminModel from "../Models/AdminModel.js";

export const sendHybridPush = async ({
  receiverId,
  role = "user",
  title,
  body,
  data = {},
  url = "/"
}) => {
  try {
    let Model = UserModel;
    if (role === "driver") Model = DriverModel;
    else if (role === "admin") Model = AdminModel;
    const receiver = await Model.findById(receiverId).select("deviceToken");

    // Coerce all data values to string (FCM rejects non-string data values)
    const stringData = {
      title: String(title || ""),
      body: String(body || ""),
      role: String(role),
      url: String(url),
      click_action: "FLUTTER_NOTIFICATION_CLICK",
    };
    if (data && typeof data === "object") {
      for (const [k, v] of Object.entries(data)) {
        if (v !== undefined && v !== null) {
          stringData[k] = typeof v === "string" ? v : JSON.stringify(v);
        }
      }
    }

    // 1. Send via Firebase Cloud Messaging (Android / Web FCM)
    if (receiver?.deviceToken && admin.apps.length > 0) {
      const message = {
        token: receiver.deviceToken,
        notification: {
          title: String(title || ""),
          body: String(body || ""),
        },
        android: {
          priority: "high",
          notification: {
            sound: "default",
            channelId: "gosafe_channel",
            icon: "ic_launcher",
            clickAction: "FLUTTER_NOTIFICATION_CLICK",
            tag: "gosafe_app"
          }
        },
        data: stringData
      };

      try {
        await admin.messaging().send(message);
      } catch (fcmError) {
        console.error("❌ FCM Failed:", fcmError.code || fcmError.message);
        if (
          fcmError.code === 'messaging/registration-token-not-registered' ||
          fcmError.code === 'messaging/invalid-argument'
        ) {
          await Model.findByIdAndUpdate(receiverId, { $unset: { deviceToken: 1 } });
        }
      }
    }

    // 2. Fallback / Hybrid Web Push for browser & PWA subscriptions
    if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
      const subs = await PushSubscription.find({ userId: receiverId });
      if (subs && subs.length > 0) {
        const webPayload = JSON.stringify({
          title: String(title || "GoSafe Alert"),
          body: String(body || ""),
          url: String(url || "/"),
          data: stringData
        });
        await Promise.allSettled(
          subs.map(async (sub) => {
            try {
              await webpush.sendNotification(sub.subscription || sub, webPayload);
            } catch (wpErr) {
              if (wpErr.statusCode === 410 || wpErr.statusCode === 404) {
                await PushSubscription.findByIdAndDelete(sub._id);
              }
            }
          })
        );
      }
    }

  } catch (err) {
    console.error("❌ Global Push Error:", err.message);
  }
};
 
export const updateFCMToken = async (req, res) => {
  try {
    const { deviceToken } = req.body;
    const { id, role } = req.auth;  

    if (!deviceToken) {
      return res.status(400).json({ success: false, message: "deviceToken required" });
    }

    let Model = UserModel;
    if (role === "driver") Model = DriverModel;
    if (role === "admin") Model = AdminModel;

     await Model.findByIdAndUpdate(id, {
      deviceToken,
      lastActiveAt: new Date()
    });

    console.log(`📲 Token Updated for ${role}: ${id}`);

    res.json({ success: true, message: "FCM Token Linked" });

  } catch (err) {
    console.error("❌ FCM Update Error", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};