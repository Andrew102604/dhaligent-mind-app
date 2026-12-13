import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';
import { RangeRequestsPlugin } from 'workbox-range-requests';

self.skipWaiting();
clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST || []);

const STORY_VIDEO_CACHE = 'dhaligent-story-videos-v1';
const STORY_VIDEO_PATHS = Array.from(
  { length: 10 },
  (_, index) => new URL(`videos/story-lesson-${index + 1}.mp4`, self.registration.scope).toString()
);

// Download every Story video during service-worker installation, not only
// when a learner opens each lesson. The app is considered installed only
// after all ten files have been saved successfully for offline use.
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(STORY_VIDEO_CACHE);
    for (const url of STORY_VIDEO_PATHS) {
      if (await cache.match(url)) continue;
      const response = await fetch(url, { cache: 'reload' });
      if (!response.ok || response.status !== 200) {
        throw new Error(`Could not download offline Story video: ${url} (${response.status})`);
      }
      const contentType = response.headers.get('content-type') || '';
      if (contentType && !contentType.toLowerCase().includes('video/mp4') && !contentType.toLowerCase().includes('application/octet-stream')) {
        throw new Error(`Unexpected content type for Story video: ${url} (${contentType})`);
      }
      await cache.put(url, response);
    }
  })());
});

// Android video players request byte ranges when starting/seeking. This
// plugin serves the requested byte range from the complete cached MP4.
registerRoute(
  ({ url, request }) => request.method === 'GET' && /\/videos\/story-lesson-(?:[1-9]|10)\.mp4$/i.test(url.pathname),
  new CacheFirst({
    cacheName: STORY_VIDEO_CACHE,
    plugins: [new RangeRequestsPlugin()]
  })
);
