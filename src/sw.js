import { clientsClaim } from 'workbox-core';
import {
  precacheAndRoute,
  cleanupOutdatedCaches,
  createHandlerBoundToURL
} from 'workbox-precaching';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';
import { RangeRequestsPlugin } from 'workbox-range-requests';

self.skipWaiting();
clientsClaim();
cleanupOutdatedCaches();
self.addEventListener('activate', event => {
  event.waitUntil(caches.delete('dm-story-videos-v1'));
});

const VIDEO_CACHE = 'dm-story-videos-v2';
const STORY_VIDEOS = Array.from({ length: 10 }, (_, index) =>
  new URL(`videos/story-lesson-${index + 1}.mp4`, self.registration.scope).href
);

// Serve full cached MP4 files and synthesize HTTP 206 responses for seeking.
registerRoute(
  ({ request, url }) =>
    request.method === 'GET' &&
    url.pathname.endsWith('.mp4') &&
    url.pathname.includes('/videos/'),
  new CacheFirst({
    cacheName: VIDEO_CACHE,
    plugins: [new RangeRequestsPlugin()]
  })
);

// App shell, scripts, styles, images and fonts are precached by VitePWA.
precacheAndRoute(self.__WB_MANIFEST || []);
const appShell = createHandlerBoundToURL('/index.html');
registerRoute(new NavigationRoute(appShell, { denylist: [/^\/api(?:\/|$)/] }));

async function cacheStoryVideos(sendProgress) {
  const cache = await caches.open(VIDEO_CACHE);
  let cached = 0;
  const failed = [];

  // Download sequentially to avoid overwhelming mobile devices/network buffers.
  for (const url of STORY_VIDEOS) {
    try {
      const existing = await cache.match(url);
      if (existing) {
        cached += 1;
      } else {
        const response = await fetch(url, { cache: 'reload', credentials: 'same-origin' });
        if (!response.ok || response.status !== 200) {
          throw new Error(`HTTP ${response.status}`);
        }
        const type = response.headers.get('content-type') || '';
        if (!type.includes('video') && !type.includes('octet-stream')) {
          throw new Error(`Unexpected content type: ${type || 'unknown'}`);
        }
        await cache.put(url, response.clone());
        cached += 1;
      }
    } catch (error) {
      failed.push({ url, error: String(error?.message || error) });
    }
    sendProgress({ type: 'DM_VIDEO_CACHE_PROGRESS', cached, total: STORY_VIDEOS.length, failed: failed.length });
  }

  return { type: 'DM_VIDEO_CACHE_RESULT', cached, total: STORY_VIDEOS.length, failed };
}

// The page starts this after the service worker is active and whenever the
// device comes online. Do not make SW installation fail because a large video
// download is interrupted; failures remain visible and are retried next time.
self.addEventListener('message', event => {
  if (event.data?.type !== 'DM_CACHE_STORY_VIDEOS') return;
  const port = event.ports?.[0];
  event.waitUntil((async () => {
    const result = await cacheStoryVideos(data => {
      if (port) port.postMessage(data);
      else event.source?.postMessage(data);
    });
    if (port) port.postMessage(result);
    else event.source?.postMessage(result);
  })());
});
