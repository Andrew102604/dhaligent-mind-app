import { clientsClaim } from 'workbox-core';
import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { createPartialResponse } from 'workbox-range-requests';

self.skipWaiting();
clientsClaim();
cleanupOutdatedCaches();

// Story videos are saved into this cache by the page (see src/offline.js), NOT during install,
// so a slow connection can never make the service-worker install fail.
const VIDEO_CACHE = 'dm-story-videos-v1';

// Register before the precache route. Serves a saved video (with byte ranges, which phones need
// for the seek bar) and falls back to the network when it has not been downloaded yet.
registerRoute(
  ({ request, url }) =>
    request.method === 'GET' && url.origin === self.location.origin && /\/videos\/story-lesson-\d+\.mp4$/.test(url.pathname),
  async ({ request, url }) => {
    try {
      const cache = await caches.open(VIDEO_CACHE);
      const cached = await cache.match(url.href); // match by URL so the Range header is ignored
      if (cached) return request.headers.has('range') ? await createPartialResponse(request, cached) : cached;
    } catch (e) { /* fall through to the network */ }
    return fetch(request);
  }
);

// App shell (JS, CSS, fonts, images, slides). Small compared with the videos.
precacheAndRoute(self.__WB_MANIFEST || []);
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), { denylist: [/^\/api(?:\/|$)/] }));
