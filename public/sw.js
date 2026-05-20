// Service Worker for Push Notifications and Offline Support
const CACHE_NAME = 'the-staff-v3';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/staff-favicon.png',
  '/app-icon-1024.png'
];

// Check if running in native Capacitor app
const isNativeApp = () => {
  return self.location.hostname.includes('localhost') || 
         self.location.protocol === 'capacitor:';
};

// Install event - cache static assets (web only)
self.addEventListener('install', (event) => {
  if (isNativeApp()) {
    self.skipWaiting();
    return;
  }
  
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('Failed to cache some assets:', err);
      });
    })
  );
  self.skipWaiting();
});

// Activate event - clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch event - network first, fallback to cache (web only)
self.addEventListener('fetch', (event) => {
  // Skip for native apps and non-GET requests
  if (isNativeApp() || event.request.method !== 'GET') {
    return;
  }
  
  // Skip caching for API requests
  if (event.request.url.includes('/rest/') || 
      event.request.url.includes('/auth/') ||
      event.request.url.includes('supabase')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Cache successful responses
        if (response.status === 200) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // Fallback to cache
        return caches.match(event.request).then((cachedResponse) => {
          return cachedResponse || caches.match('/');
        });
      })
  );
});

// Listen for push events
self.addEventListener('push', (event) => {
  const options = {
    body: event.data?.text() || 'Time to record your gratitude!',
    icon: '/staff-favicon.png',
    badge: '/staff-favicon.png',
    tag: 'gratitude-reminder',
    requireInteraction: false,
    actions: [
      { action: 'open', title: 'Open App' },
      { action: 'dismiss', title: 'Dismiss' }
    ]
  };

  event.waitUntil(
    self.registration.showNotification('THE STAFF', options)
  );
});

// Notification click handler
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'dismiss') {
    return;
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clientList) => {
      for (const client of clientList) {
        if (client.url && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
    })
  );
});
