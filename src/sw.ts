/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The app's offline worker, now written by hand instead of generated.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Why this file exists: the manifest declares a `share_target` with `method: POST`, and a generated
 * Workbox worker cannot answer a POST. `vite-plugin-pwa` therefore runs in `injectManifest` mode and
 * injects the precache list into `self.__WB_MANIFEST` below; everything `generateSW` used to own is
 * reproduced here, in the same order of precedence:
 *
 * 1. the share-target POST handler (registered first, so nothing else can swallow the form body),
 * 2. precache + cleanup of outdated revisions (offline-first; IMP-088 depends on the full chunk set),
 * 3. the navigation fallback with the same denylist as before,
 * 4. the Google Fonts runtime cache.
 *
 * A shared file is parked in the Cache API rather than IndexedDB: a service worker cannot reach the
 * page's database, but both sides can open the same cache. The port reads and deletes those entries,
 * so the inbox is empty again after one import.
 *
 * Worker-only members are reached through `workerSelf()` rather than a local `const self`, because
 * `injectManifest` searches the *built* file for the literal `self.__WB_MANIFEST` — a local binding
 * named `self` gets renamed by the minifier and the injection then fails.
 */

import { clientsClaim } from 'workbox-core';
import { ExpirationPlugin } from 'workbox-expiration';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';
import {
  SHARE_INBOX_CACHE,
  SHARE_INBOX_NAME_HEADER,
  SHARE_INBOX_SLOTS,
  shareInboxKey,
} from './domain/shareTargetInbox';

interface ServiceWorkerFetchEventLike extends Event {
  request: Request;
  respondWith(response: Promise<Response> | Response): void;
}

interface ServiceWorkerMessageEventLike extends Event {
  data?: unknown;
}

declare global {
  interface Window {
    /** Injected by `injectManifest`; only ever present inside the built service worker. */
    __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
  }
}

/** The worker-only members `self` gains inside a service worker (absent from the DOM `Window`). */
function workerSelf(): { skipWaiting(): Promise<void>; registration: ServiceWorkerRegistration } {
  return self as unknown as { skipWaiting(): Promise<void>; registration: ServiceWorkerRegistration };
}

let inboxBaseUrl = '';

function inboxKey(slot: number): string {
  inboxBaseUrl ||= new URL('./', workerSelf().registration.scope).toString();
  return shareInboxKey(slot, inboxBaseUrl);
}

/**
 * Caps for the share inbox. A `share_target` body arrives before any page code runs, so the worker
 * is the only place that can refuse it; these mirror the import path's own limits
 * (`MAX_JSON_BACKUP_BYTES` 150 MB, `MAX_EXTERNAL_IMPORT_TOTAL_BYTES` 300 MB) rather than buffering
 * whatever the OS hands over into Cache storage.
 */
const SHARE_INBOX_MAX_FILE_BYTES = 150 * 1024 * 1024;
const SHARE_INBOX_MAX_TOTAL_BYTES = 300 * 1024 * 1024;

/** Parks the shared files the browser posted to the manifest's share target action. */
async function parkSharedFiles(request: Request): Promise<void> {
  const form = await request.formData();
  let acceptedBytes = 0;
  const files = form.getAll('files').filter((entry): entry is File => {
    if (!(entry instanceof File)) return false;
    if (entry.size > SHARE_INBOX_MAX_FILE_BYTES) return false;
    if (acceptedBytes + entry.size > SHARE_INBOX_MAX_TOTAL_BYTES) return false;
    acceptedBytes += entry.size;
    return true;
  });
  if (files.length === 0) return;
  const cache = await caches.open(SHARE_INBOX_CACHE);
  await Promise.all(
    files.slice(0, SHARE_INBOX_SLOTS).map((file, slot) =>
      cache.put(
        inboxKey(slot),
        new Response(file, {
          headers: {
            'content-type': file.type || 'application/octet-stream',
            [SHARE_INBOX_NAME_HEADER]: encodeURIComponent(file.name),
          },
        })
      )
    )
  );
}

self.addEventListener('fetch', (event) => {
  const fetchEvent = event as ServiceWorkerFetchEventLike;
  const { request } = fetchEvent;
  if (request.method !== 'POST') return;
  // Only the manifest's share target posts to the app root; other POSTs are none of our business.
  if (new URL(request.url).pathname !== new URL('./', workerSelf().registration.scope).pathname)
    return;
  fetchEvent.respondWith(
    (async () => {
      try {
        await parkSharedFiles(request);
      } catch {
        // A malformed or oversized body must not strand the user on an error page: the redirect
        // below still lands on the import hub, which simply finds an empty inbox.
      }
      return Response.redirect(new URL('./?route=importExport&shared=1', request.url).toString(), 303);
    })()
  );
});

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

registerRoute(
  new NavigationRoute(createHandlerBoundToURL('index.html'), {
    denylist: [/^\/api\//, /\/version\.json$/, /\/status\.json$/],
  })
);

// The diagnostics ledger is deliberately left out of the precache (see `vite.config.ts`), so this
// route is what keeps it usable offline: the first online open stores it, and every later open -
// online or not - is served from this cache. It is not precached, so a device that has never opened
// the developer panel cannot open it for the first time without a network.
//
// Verified in a real browser on 2026-11-29 against the built app (141 precache entries / 6,117 KiB):
// opening the log online fills `diagnostics-chunks` with `improvement-registry-*.js`, and with
// `rationales-*.js` too once the markdown export asks for it — that export is the only consumer, so
// a plain open never fetches it. A reload with the network dead then renders the whole ledger, and
// the accepted cost is exact rather than assumed: a profile that never opened the panel throws
// `Failed to fetch dynamically imported module: …/improvement-registry-*.js` on its first offline
// open. No other screen was affected; every precached route rendered offline.
//
// Check D is not only a screenshot: Import / Export was driven offline with a real backup file. The
// app's own 2.9 MB `.json` export (1,988 animals across 11 species) went back in through "Restore /
// Replace" while `fetch` to an uncached URL was failing, the pre-restore inspector read every count
// from that file (1,988 animals / 62 active / 11 breedings / 65 chores), Confirm & Replace wrote it
// ("Restored 1988 animals & 0 photos from JSON backup.") with no failed requests, and the offline
// reload afterwards listed the restored herd.
registerRoute(
  ({ url }) =>
    url.origin === self.location.origin &&
    /\/(?:improvement-registry|rationales)-[\w-]+\.js$/.test(url.pathname),
  new CacheFirst({ cacheName: 'diagnostics-chunks' })
);

// The OCR engine is deliberately not precached (see `vite.config.ts`): the first scan fetches the
// worker, core and English data from this origin and this route keeps them, so every later scan works
// offline. Same-origin only — nothing here may ever match a CDN host.
registerRoute(
  ({ url }) =>
    url.origin === self.location.origin &&
    /\/ocr\/(?:worker\.min\.js|tesseract-core-[\w.-]+\.wasm\.js|eng\.traineddata\.gz)$/.test(
      url.pathname
    ),
  new CacheFirst({ cacheName: 'ocr-engine' })
);

registerRoute(
  /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
  new CacheFirst({
    cacheName: 'google-fonts-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 16,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }),
    ],
  })
);

// Registering with `registerType: 'prompt'` means the page decides when to activate a new worker.
self.addEventListener('message', (event) => {
  const data = (event as ServiceWorkerMessageEventLike).data as { type?: string } | undefined;
  if (data?.type === 'SKIP_WAITING') {
    void workerSelf().skipWaiting();
  }
});

clientsClaim();
