// firebase.js
import { initializeApp } from "firebase/app";
import { getMessaging, getToken, isSupported } from "firebase/messaging";

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const hasValidConfig = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

let app = null;
let messaging = null;

if (hasValidConfig) {
    try {
        app = initializeApp(firebaseConfig);
        isSupported().then((supported) => {
            if (supported && app) {
                messaging = getMessaging(app);
            }
        }).catch(() => {});
    } catch (error) {
        console.warn("Firebase initialization skipped:", error);
    }
} else {
    console.warn("Firebase config missing (VITE_FIREBASE_* env vars not set). Push notifications disabled.");
}

export { messaging };

export const generateToken = async () => {
    try {
        if (!hasValidConfig || !app || typeof window === "undefined" || !("Notification" in window)) {
            return null;
        }
        const supported = await isSupported();
        if (!supported) return null;
        if (!messaging) messaging = getMessaging(app);

        const permission = await Notification.requestPermission();
        if (permission === "granted") {
            const token = await getToken(messaging, {
                vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
            });
            return token;
        }
        return null;
    } catch (error) {
        console.error("FCM Token Error:", error);
        return null;
    }
};