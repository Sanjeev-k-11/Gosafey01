importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js");

 
firebase.initializeApp({
apiKey: "AIzaSyB2eOrxfoS7zKHHboKr47omyto2h3u44h8",
  authDomain: "gosafe-c98ce.firebaseapp.com",
  projectId: "gosafe-c98ce",
  storageBucket: "gosafe-c98ce.firebasestorage.app",
  messagingSenderId: "454107169863",
  appId: "1:454107169863:web:3e120b5bcc8cf375269d62",
  measurementId: "G-D02KSFQ3Y7"
});

const messaging = firebase.messaging();

/**
 * Background notification handler
 */
messaging.onBackgroundMessage((payload) => {
  const notificationTitle =
    payload.notification?.title || "New Notification";

  const notificationOptions = {
    body: payload.notification?.body || "",
    icon: "/logo.png",
    badge: "/badge.png",
    data: payload.data || {},
  };

  self.registration.showNotification(
    notificationTitle,
    notificationOptions
  );
});
