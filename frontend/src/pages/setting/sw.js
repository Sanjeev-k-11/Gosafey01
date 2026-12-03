self.addEventListener('push', (event) => {
  const data = event.data.json();
  
  self.registration.showNotification(data.title, {
    body: data.message,
    icon: '/logo192.png', // Path to your logo
    badge: '/badge.png',
    data: { url: data.url || '/dashboard' }
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data.url));
});