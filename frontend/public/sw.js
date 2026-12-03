 
self.addEventListener("install", (event) => {
  console.log("Service Worker: Installing...");
  event.waitUntil(self.skipWaiting());
});

 self.addEventListener("activate", (event) => {
  console.log("Service Worker: Activated");
  event.waitUntil(self.clients.claim());
});


self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data = {};
  try {
    data = event.data.json();
  } catch (e) {
    console.error("Invalid push payload", e);
    return;
  }

  const title = data.title || "GoSafe Alert";

  const options = {
    body: data.body || "New update from GoSafe",
    icon: data.icon || "/logo.png",
    badge: data.badge || "/badge.png",
    vibrate: [200, 100, 200],

    
    tag: data.tag || "ride-notification",
    renotify: true,

    
    requireInteraction: true, 

    data: {
      url: data.data?.url || "/dashboard"
    },

    actions: [
      { action: "open", title: "View Details" },
      { action: "close", title: "Dismiss" }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});



self.addEventListener("notificationclick", (event) => {
  const notification = event.notification;
  notification.close();

  if (event.action === "close") return;

  

  const targetUrl = new URL(notification.data.url, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then((clientList) => { 
      for (const client of clientList) {
        if (client.url === targetUrl && "focus" in client) {
          return client.focus();
        }
      }
 
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});