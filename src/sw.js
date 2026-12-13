import { clientsClaim } from 'workbox-core';
import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';
import { RangeRequestsPlugin } from 'workbox-range-requests';
import { ExpirationPlugin } from 'workbox-expiration';

self.skipWaiting();
clientsClaim();
cleanupOutdatedCaches();

const VIDEO_CACHE = 'dm-story-videos-v1';
const STORY_VIDEOS = Array.from({ length: 10 }, (_, index) =>
  new URL(`videos/story-lesson-${index + 1}.mp4`, self.registration.scope).href
);

// Register this before the precache route so byte-range requests (needed by
// Android/Chrome video controls) are served as proper 206 responses offline.
registerRoute(
  ({ request, url }) => request.method === 'GET' && url.pathname.endsWith('.mp4') && url.pathname.includes('/videos/'),
  new CacheFirst({
    cacheName: VIDEO_CACHE,
    plugins: [new RangeRequestsPlugin(), new ExpirationPlugin({ maxEntries: 10, maxAgeSeconds: 31536000 })]
  })
);

precacheAndRoute(self.__WB_MANIFEST || []);
const appShell = createHandlerBoundToURL('/index.html');
registerRoute(new NavigationRoute(appShell, { denylist: [/^\/api(?:\/|$)/] }));

// Download all ten complete MP4 files during the first successful online SW
// installation. allSettled prevents one failed file from blocking the app shell.
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VIDEO_CACHE);
    await Promise.allSettled(STORY_VIDEOS.map(async url => {
      const existing = await cache.match(url);
      if (existing) return;
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) throw new Error(`Unable to cache ${url}: ${response.status}`);
      await cache.put(url, response);
    }));
  })());
});

// Expose a small readiness message for the app's offline status UI/debugging.
self.addEventListener('message', event => {
  if (event.data?.type === 'DM_OFFLINE_STATUS' && event.ports?.[0]) {
    event.waitUntil((async () => {
      const cache = await caches.open(VIDEO_CACHE);
      const cached = await Promise.all(STORY_VIDEOS.map(url => cache.match(url)));
      event.ports[0].postMessage({ cachedVideos: cached.filter(Boolean).length, totalVideos: 10 });
    })());
  }
});
