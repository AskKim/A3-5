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
 * injects the precache list into the Workbox manifest placeholder on `self` below; everything `generateSW` used to own is
 * reproduced here, in the same order of precedence:
 *
 * 1. the share-target POST handler (registered first, so nothing else can swallow the form body),
 * 2. precache + cleanup of outdated revisions (offline-first; IMP-088 depends on the full chunk set).
 *    Every emitted file is precached except the twelve prerendered screen pages: they are served for
 *    crawlers, which are online, and an offline open of a screen uses the landing shell instead.
 * 3. the navigation fallback with the same denylist as before,
 * 4. nothing cross-origin: the brand faces are self-hosted in `public/fonts/` and are not precached, so a
 *    keeper who is online gets them and offline the browser falls back to system fonts. No font CDN is
 *    contacted and no runtime font cache is registered.
 *
 * A shared file is parked in the Cache API rather than IndexedDB: a service worker cannot reach the
 * page's database, but both sides can open the same cache. The port reads and deletes those entries,
 * so the inbox is empty again after one import.
 *
 * Wiring: docs/WIRING_GUIDE.md § 6 — injectManifest mode, the precache order and the share target.
 *
 * Worker-only members are reached through `workerSelf()` rather than a local `const self`, because
 * `injectManifest` searches the *built* file for the literal manifest property on `self` — a local binding
 * named `self` gets renamed by the minifier and the injection then fails.
 */

import { cleanupOutdatedCaches, PrecacheController, PrecacheRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import {
  SHARE_INBOX_MAX_FILE_BYTES,
  SHARE_INBOX_MAX_TOTAL_BYTES,
  shareInboxKey,
} from './domain/shareTargetInbox';
import {
  SHARE_INTAKE_MESSAGE_TYPE,
  describeShareIntake,
  intakeSharedFiles,
  type ShareIntakeResult,
} from './domain/shareTargetIntake';
import { HIDDEN_MODULE_IDS, isRouteVisibleWithHidden } from './app/moduleHiderIds';
import { DEEP_LINKABLE_ROUTE_NAMES } from './domain/deepLinkRoutes';
import { planOfflineNavigation } from './domain/swNavigationPlan';
import {
  RUNTIME_CACHE_MANIFEST_FILE,
  RUNTIME_CACHE_NAMES,
  parseRuntimeCacheManifest,
  planRuntimeCachePrune,
  runtimeCacheEntryName,
  type RuntimeCacheManifest,
} from './domain/runtimeCachePrune';
import {
  FRESH_PRECACHE_DONE,
  FRESH_PRECACHE_REQUEST,
  MANUAL_OFFLINE_CACHE_NAME,
} from './domain/freshShellReloadKeys';
import { isFreshReloadSearch } from './utils/freshShellReload';

interface ServiceWorkerFetchEventLike extends Event {
  request: Request;
  respondWith(response: Promise<Response> | Response): void;
}

interface ServiceWorkerMessageEventLike extends Event {
  data?: { type?: string; on?: boolean };
}

interface ServiceWorkerInstallEventLike extends Event {
  waitUntil(promise: Promise<unknown>): void;
}

type PrecacheInstallEvent = Parameters<PrecacheController['install']>[0];

declare global {
  interface Window {
    /** Injected by `injectManifest`; only ever present inside the built service worker. */
    __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
  }
}

/** The worker-only members `self` gains inside a service worker (absent from the DOM `Window`). */
function workerSelf(): {
  skipWaiting(): Promise<void>;
  registration: ServiceWorkerRegistration;
  clients: {
    claim(): Promise<void>;
    matchAll(options?: { includeUncontrolled?: boolean }): Promise<
      Array<{ postMessage(message: unknown): void }>
    >;
  };
} {
  return self as unknown as {
    skipWaiting(): Promise<void>;
    registration: ServiceWorkerRegistration;
    clients: {
    claim(): Promise<void>;
    matchAll(options?: { includeUncontrolled?: boolean }): Promise<
      Array<{ postMessage(message: unknown): void }>
    >;
  };
  };
}

const STORAGE_WRITE_MESSAGE = 'PEDIGREE_STORAGE_WRITE';

function isQuotaCacheError(err: unknown): boolean {
  const candidate = err as { name?: unknown; message?: unknown } | null;
  return (
    Boolean(candidate) &&
    (candidate?.name === 'QuotaExceededError' ||
      (typeof candidate?.message === 'string' && /quota/i.test(candidate.message)))
  );
}

async function notifyStorageWriteFailure(actionLabel: string, err: unknown): Promise<void> {
  if (!isQuotaCacheError(err)) return;
  try {
    const clients = await workerSelf().clients.matchAll({ includeUncontrolled: true });
    for (const client of clients) {
      client.postMessage({
        type: STORAGE_WRITE_MESSAGE,
        actionLabel,
        message: String((err as { message?: unknown } | null)?.message ?? err),
      });
    }
  } catch {
    // No clients list to notify: the failure stays in the worker's own cache path.
  }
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

/**
 * Posts the outcome to every open client, so a tab that is already running can react without a
 * reload. Delivery is best-effort by design: the console line is the durable record, and one dead
 * client must not stop the others from hearing about the share.
 */
async function notifyShareIntake(result: ShareIntakeResult): Promise<void> {
  const clients = (
    self as unknown as {
      clients?: {
        matchAll(options?: { includeUncontrolled?: boolean }): Promise<
          Array<{ postMessage(message: unknown): void }>
        >;
      };
    }
  ).clients;
  if (!clients) return;
  try {
    const openClients = await clients.matchAll({ includeUncontrolled: true });
    for (const client of openClients) {
      try {
        client.postMessage({ type: SHARE_INTAKE_MESSAGE_TYPE, result });
      } catch {
        // A client that went away mid-post is not a reason to lose the share.
      }
    }
  } catch {
    // No clients list to read: nothing to notify, nothing to fail.
  }
}

/**
 * Takes the shared body, parks what it accepts, and reports the outcome to the console and to every
 * open page. Never throws: the caller still has to answer with the redirect, and a share that
 * cannot be stored must land on the import hub saying so rather than on an error page.
 */
async function handleSharedFiles(request: Request): Promise<void> {
  let result: ShareIntakeResult;
  try {
    result = await intakeSharedFiles(request, {
      openCache: (name) => caches.open(name),
      keyForSlot: (slot) => inboxKey(slot),
      maxFileBytes: SHARE_INBOX_MAX_FILE_BYTES,
      maxTotalBytes: SHARE_INBOX_MAX_TOTAL_BYTES,
      // The share target is a POST to the app root, which any site can also send: the intake needs
      // this worker's own origin to tell the browser's share sheet and this app's pages apart from
      // a cross-site caller. A refused body is never parsed, so nothing a foreign page sends can be
      // parked in the inbox the import hub reads.
      selfOrigin: self.location.origin,
    });
  } catch {
    // The intake reports its own failures; this is the seam if it ever stops doing that.
    result = { status: 'rejected', reason: 'storage-failure' };
  }
  const line = describeShareIntake(result);
  const rendered = `[sw] ${line.message}`;
  if (line.level === 'error') console.error(rendered);
  else if (line.level === 'warn') console.warn(rendered);
  else console.info(rendered);
  await notifyShareIntake(result);
}

self.addEventListener('fetch', (event) => {
  const fetchEvent = event as ServiceWorkerFetchEventLike;
  const { request } = fetchEvent;
  // UPDATE-CHECK-STALE-1: the deployed build manifest is always answered by the origin, never by
  // a copy this worker or the cache already holds. A stale copy would let an old page call itself
  // up to date.
  const url = new URL(request.url);
  if (
    request.method === 'GET' &&
    url.origin === self.location.origin &&
    /\/build\.json$/.test(url.pathname)
  ) {
    // Pause App Updates means no network at all, update checks included (Helium 7-1).
    fetchEvent.respondWith(
      (async () =>
        (await isManualOffline())
          ? new Response('', { status: 503, statusText: 'Service Unavailable' })
          : fetch(request, { cache: 'no-store', signal: AbortSignal.timeout?.(5000) }))()
    );
    return;
  }
  // A non-POST is not a share: the manifest declares `method: POST`, so anything else is somebody
  // else's request and is left to the network untouched. Silent by decision, not by default.
  if (request.method !== 'POST') return;
  // Only the manifest's share target posts to the app root; other POSTs are none of our business.
  if (new URL(request.url).pathname !== new URL('./', workerSelf().registration.scope).pathname)
    return;
  fetchEvent.respondWith(
    (async () => {
      await handleSharedFiles(request);
      // Keep the 303 whatever happened above: a refused share must still land on the import hub,
      // where the notice from `handleSharedFiles` explains why the inbox is empty.
      return Response.redirect(new URL('./?route=importExport&shared=1', request.url).toString(), 303);
    })()
  );
});

// OFFLINE-SW-PRECACHE-1: the manifest is listed here but installed from the listener below, which
// reads Pause App Updates first. An ungated precacheAndRoute would fetch every new-build file in
// the background while the switch is on.
const precacheController = new PrecacheController();
precacheController.addToCacheList(self.__WB_MANIFEST);
registerRoute(new PrecacheRoute(precacheController));
cleanupOutdatedCaches();

//
// Navigation is answered per path, not by one catch-all: the build emits twelve shells
// (`dist/<name>/index.html`) and a crawler must see a real page at each of them, while an unknown
// path must keep a real 404 instead of the app shell. A warm worker that answered every path with
// `index.html` is exactly the soft-404 the crawl audit recorded; this handler restricts the shell
// to the landing path and the prerendered screens, and answers everything else with
// `404.html` and a 404 status.
const NAVIGATION_DENYLIST = [
  /^\/api\//,
  /\/version\.json$/,
  /\/status\.json$/,
  /\/build\.json$/,
];

/**
 * The screens this build emits a page for, baked in at build time.
 *
 * Before this, the worker asked only whether a path named a *deep-linkable* route, so a switched-off
 * screen (`/Pedigree/economics/`) was handed the cached landing shell offline and the app landed on
 * the hub with no words — the 404 sentence was lost exactly where the network was missing. Reading
 * the module switch here keeps the worker and `prerender.ts` on one set: a screen that ships gets
 * its shell, one that does not gets the 404 document, online and offline alike.
 */
const SHELL_ROUTES: readonly string[] = DEEP_LINKABLE_ROUTE_NAMES.filter((routeName) =>
  isRouteVisibleWithHidden(HIDDEN_MODULE_IDS, routeName)
);

// Which component answers a switched-off screen, and why: the boot guard (`public/boot/guard.js`)
// answers the `?route=` alias — it rewrites the address to the canonical path before the app boots —
// and this handler answers that path with the 404 document. The guard never answers a path itself
// and this handler never answers an alias, so one component decides each address form and no
// request is answered twice.

function scopeUrl(): URL {
  return new URL('./', workerSelf().registration.scope);
}

/**
 * True for a same-origin document request the app owns. A path whose last segment has an
 * extension is a file (a font, the sitemap, `llms.txt`), not a screen, so it is left to the
 * precache and the network.
 */
function isAppNavigation({ request, url }: { request: Request; url: URL }): boolean {
  if (request.mode !== 'navigate' || url.origin !== self.location.origin) return false;
  if (NAVIGATION_DENYLIST.some((pattern) => pattern.test(url.pathname))) return false;
  const lastSegment = url.pathname.split('/').pop() ?? '';
  return !lastSegment.includes('.');
}

/**
 * Pause App Updates (OFFLINE-NET-1). A worker cannot read the page's `localStorage`, so the page
 * posts `{ type: 'OFFLINE', on }` at boot and on every toggle. The flag stays in memory and
 * is mirrored in its own small cache so a restarted worker still knows the switch; the cache name
 * is outside the workbox/precache purge pattern.
 */
const MANUAL_OFFLINE_CACHE = MANUAL_OFFLINE_CACHE_NAME;
const OFFLINE_HELPER_MARKER = '__offline-helper-downloaded';
let manualOffline = false;
let manualOfflineKnown = false;

function manualOfflineKey(): string {
  return new URL('__manual-offline', scopeUrl()).toString();
}

async function persistManualOffline(on: boolean): Promise<void> {
  try {
    const cache = await caches.open(MANUAL_OFFLINE_CACHE);
    await cache.put(manualOfflineKey(), new Response(on ? '1' : '0'));
  } catch (err) {
    await notifyStorageWriteFailure('save offline setting', err);
    // Cache Storage unavailable: the in-memory flag still answers this worker session.
  }
}

/** OFFLINE-SW-BROWSER-UPDATE-1: the page cannot see a deferred install after the fact, so the
 * new helper leaves a marker in its own small cache before it throws. The page reads it and tells the
 * keeper a newer offline helper was downloaded. */
async function cacheOfflineHelperMarker(): Promise<void> {
  try {
    const cache = await caches.open(MANUAL_OFFLINE_CACHE);
    await cache.put(
      new URL(OFFLINE_HELPER_MARKER, scopeUrl()).toString(),
      new Response('1')
    );
  } catch (err) {
    await notifyStorageWriteFailure('save offline helper marker', err);
    // Cache Storage unavailable: nothing to record for the page.
  }
}

async function clearOfflineHelperDownloaded(): Promise<void> {
  try {
    const cache = await caches.open(MANUAL_OFFLINE_CACHE);
    await cache.delete(new URL(OFFLINE_HELPER_MARKER, scopeUrl()).toString());
  } catch {
    // Cache Storage unavailable: nothing to clear.
  }
}

async function isManualOffline(): Promise<boolean> {
  if (manualOfflineKnown) return manualOffline;
  try {
    const stored = await caches.match(manualOfflineKey(), { cacheName: MANUAL_OFFLINE_CACHE });
    if (stored) manualOffline = (await stored.text()) === '1';
    manualOfflineKnown = true;
  } catch {
    // A transient Cache Storage failure must not latch the switch off for the worker's
    // whole life; the next request reads it again (Helium 7-7).
  }
  return manualOffline;
}

// OFFLINE-SW-PRECACHE-1: the switch can only be read asynchronously, so the install waits for it
// before touching the precache. While the switch is on, the install fails before any file is fetched:
// the old worker keeps serving build A, and the browser retries the same new script on the next
// update check once the switch is off. Installing without a precache would leave an empty waiting
// worker that breaks the offline open if the page activates it.
self.addEventListener('install', (event) => {
  const installEvent = event as ServiceWorkerInstallEventLike;
  installEvent.waitUntil(
    (async () => {
      if (await isManualOffline()) {
        await cacheOfflineHelperMarker();
        throw new Error('Pause App Updates: precache install deferred');
      }
      await clearOfflineHelperDownloaded();
      // Workbox calls waitUntil on the event it receives; this event is already held by the outer
      // waitUntil above, so the inner call is a no-op while the returned promise is still awaited.
      const precacheEvent = {
        type: 'install',
        waitUntil: () => undefined,
      } as unknown as PrecacheInstallEvent;
      try {
        await precacheController.install(precacheEvent);
      } catch (err) {
        await notifyStorageWriteFailure('save offline files', err);
        throw err;
      }
    })()
  );
});

/**
 * CAPTIVE-PORTAL-DEEP-LINK-1: true for a 200 HTML answer that is not this app's shell — the
 * sign-in page a captive portal returns for an uncached navigation. The app shell always carries
 * the React root (`<div id="root">`); a portal page does not, so it must not replace the app.
 */
async function isPortalHtml(response: Response): Promise<boolean> {
  if (!/text\/html/i.test(response.headers.get('content-type') ?? '')) return false;
  // Non-200 portal/proxy splash pages (403/407/503/511) must not replace the shell (Helium 7-3);
  // a cross-origin redirect landing is likewise not this app.
  if (response.status !== 200) return /^(403|407|503|511)$/.test(String(response.status));
  if (response.redirected && response.url && !response.url.startsWith(self.location.origin)) return true;
  try {
    const body = (await response.clone().text()).slice(0, 262_144);
    // App-specific marker, not a generic React root any portal page can carry.
    return !body.includes('pedigree-preflight-guard');
  } catch {
    // Body unreadable: treat it as an ordinary response and leave it to the origin.
    return false;
  }
}

/** The precached shell for a navigation, or a real 404 document with a 404 status. */
async function respondToNavigation({ request, url }: { request: Request; url: URL }): Promise<Response> {
  const base = scopeUrl().pathname;
  const { plan, routeName } = planOfflineNavigation(url.pathname, base, SHELL_ROUTES);
  // IMP-618 A: a recovery reload carries `?fresh=`. It is never answered from the precache this
  // page just called stale — that copy names the chunk the deploy removed — only from the origin.
  const freshReload = isFreshReloadSearch(url.search);

  if (plan !== 'not-found') {
    const shell = new URL(routeName ? `${routeName}/index.html` : 'index.html', scopeUrl()).toString();
    // `?route=` is the permanent alias: it is served the landing shell and the app rewrites the
    // address to its canonical path after boot, so one screen never has two indexable bodies.
    const offline = await isManualOffline();
    const useCache = offline || !freshReload;
    let cached = useCache ? await caches.match(shell, { ignoreSearch: true }) : undefined;
    // IMP-618: ask the origin FIRST, and keep the precache for a dead network. While Pause App
    // Mode is on the origin is not asked at all: the cached shell answers the navigation.
    if (!offline) {
      try {
        const live = await fetch(request, { signal: AbortSignal.timeout?.(10000) });
        // Any real answer (including the deploy's own 404 page) is the origin's word, not a failure.
        // A 200 HTML captive-portal page is the exception: fall through to the cached shell (or the
        // cached 404 page's own sentence when no shell is cached) instead of replacing the app.
        if (live && !(await isPortalHtml(live))) return live;
      } catch {
        // Offline or the request failed: fall through to the copies this device already holds.
      }
      // NETWORK-GAIN-LOSS-1-H: a `?fresh=` reload after an update can arrive while the network is
      // dead. Once the origin fetch fails, keep the already-installed shell instead of the 404 page.
      if (freshReload && !cached) {
        cached = await caches.match(shell, { ignoreSearch: true });
      }
    }
    if (cached) return cached;
    // Served but not precached: the twelve prerendered screen pages are for crawlers, and a
    // crawler is online, so they are left out of the install set to save ~229 KiB (vite.config.ts).
    // An offline cold open of a screen therefore answers with the precached landing shell, and the
    // app resolves the route from the path; an unknown path still gets the 404 document below.
    const landingShell = useCache || freshReload
      ? await caches.match(new URL('index.html', scopeUrl()).toString(), { ignoreSearch: true })
      : undefined;
    if (landingShell) return landingShell;
  }

  const notFound = await caches.match(new URL('404.html', scopeUrl()).toString(), {
    ignoreSearch: true,
  });
  const body = notFound
    ? await notFound.text()
    : '<!doctype html><html lang="en-US"><head><meta name="robots" content="noindex" /><title>Page not found — The Free Pedigree Project</title></head><body><h1>Page not found</h1></body></html>';
  return new Response(body, {
    status: 404,
    statusText: 'Not Found',
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

registerRoute(isAppNavigation, respondToNavigation);

/** A `registerRoute` handler, named through `registerRoute` so no package is imported for the type. */
type RouteHandlerCallback = NonNullable<Parameters<typeof registerRoute>[1]>;

/**
 * Cache-first, as `new CacheFirst({ cacheName })` would do it, written out because the worker uses
 * one strategy twice: `workbox-strategies` was code the service worker carried for these two routes
 * and nothing else. A cached hit answers without the network; a miss fetches, stores a successful
 * copy under the same cache name, and answers with it. The package still installs (workbox-precaching
 * depends on it) — it is simply no longer imported or bundled here.
 */
function cacheFirst(cacheName: string): RouteHandlerCallback {
  return async ({ request }) => {
    let cached: Response | undefined;
    try {
      cached = await caches.match(request, { cacheName });
    } catch {
      // Cache read failure (unavailable Cache Storage): fall through to the network.
      cached = undefined;
    }
    if (cached) return cached;
    // Pause App Updates holds the fetch for the OCR engine: a cache miss must not reach
    // the network, so a scan started offline stops instead of downloading the engine.
    if (await isManualOffline()) {
      return new Response('', { status: 503, statusText: 'Service Unavailable' });
    }
    const response = await fetch(request, { signal: AbortSignal.timeout?.(10000) });
    // Only a real answer is worth keeping: a 404 must not become the cached copy of an OCR engine
    // file or a diagnostics chunk.
    // Never cache portal HTML under a JS/WASM/data URL.
    if (response.ok && !/text\/html/i.test(response.headers.get('content-type') ?? '')) {
      try {
        const cache = await caches.open(cacheName);
        await cache.put(request, response.clone());
      } catch (err) {
        await notifyStorageWriteFailure('save offline file', err);
        // NETWORK-GAIN-LOSS-1-K: a full cache (QuotaExceededError) or unavailable Cache Storage
        // must not turn a successful fetch into a failed request; answer with the fetch anyway.
      }
    }
    return response;
  };
}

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
  cacheFirst('diagnostics-chunks')
);

// The developer console is precached now (ADMIN-DEV-BULLETPROOF-1, Kim's 2026-12-17 ruling), so a
// cold offline open works from the installed copy. This runtime route stays as a fallback for an
// older copy or a build whose precache was cleared, and it is harmless beside the precache entry.
registerRoute(
  ({ url }) =>
    url.origin === self.location.origin &&
    /\/(?:DevelopmentRouteView|StorageStressPage)-[\w-]+\.js$/.test(url.pathname),
  cacheFirst('on-demand-chunks')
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
  cacheFirst('ocr-engine')
);

// A new worker waits after install until the page sends SKIP_WAITING. The page sends it only once
// no database write is pending and no dialog is open, so an automatic update cannot reload the page
// mid-save; a manual Apply Update & Reload sends the same request.
// (Kept below for the page's SKIP_WAITING message.)
self.addEventListener('message', (event) => {
  const data = (event as ServiceWorkerMessageEventLike).data;
  if (data?.type === 'SKIP_WAITING') {
    void workerSelf().skipWaiting();
    return;
  }
  if (data?.type === 'OFFLINE') {
    manualOffline = Boolean(data.on);
    manualOfflineKnown = true;
    void persistManualOffline(manualOffline);
    return;
  }
  // IMP-618 A / ADMIN-DEV-BULLETPROOF-1 option 4: the page proved its shell is stale and asks for a
  // fresh precache. Keep the old precache until a fresh worker has actually installed: it is the
  // only offline copy when the device reports online but the network is unreachable, and the new
  // worker fills its own precache on install (UPDATE-PRECACHE-EMPTY-1 showed deleting the same
  // Workbox cache after install leaves zero entries). This worker never deletes the precache here.
  if (data?.type !== FRESH_PRECACHE_REQUEST) return;
  const reply = (
    event as unknown as { ports?: Array<{ postMessage(message: unknown): void }> }
  ).ports?.[0];
  // Offline, the precache is the only app copy the device can open: keep it and tell the page.
  void (async () => {
    if ((typeof navigator !== 'undefined' && navigator.onLine === false) || (await isManualOffline())) {
      reply?.postMessage({ type: FRESH_PRECACHE_DONE, cleared: 0, offline: true });
      return;
    }
    let refreshed = false;
    let cleared = 0;
    const registration = workerSelf().registration as ServiceWorkerRegistration & {
      installing?: ServiceWorker | null;
      waiting?: ServiceWorker | null;
    };
    try {
      const hadWaiting = Boolean(registration.waiting);
      await registration.update();
      // A successful update that found a new worker (installing, or waiting after install) is the
      // proof that a fresh build exists. A rejected update (online-but-unreachable) leaves the
      // old precache untouched and reports refreshed: false.
      const installing = registration.installing;
      if (!hadWaiting && registration.waiting) {
        refreshed = true;
      } else if (installing) {
        // `installing` alone proves nothing: a 404/portal install failure must not report
        // refreshed. Wait (bounded) for installed vs redundant (Helium 7-6).
        refreshed = await new Promise<boolean>((resolve) => {
          let settled = false;
          let timer: ReturnType<typeof setTimeout> | null = null;
          const onStateChange = () => {
            if (installing.state === 'installed' || installing.state === 'activated') {
              settle(true);
            } else if (installing.state === 'redundant') {
              settle(false);
            }
          };
          const settle = (value: boolean) => {
            if (settled) return;
            settled = true;
            if (timer !== null) clearTimeout(timer);
            installing.removeEventListener?.('statechange', onStateChange);
            resolve(value);
          };
          timer = setTimeout(() => settle(installing.state === 'installed'), 8_000);
          installing.addEventListener?.('statechange', onStateChange);
          onStateChange();
        });
      }
    } catch {
      // Network unreachable or a worker that cannot update: keep the old precache and report false.
      refreshed = false;
    }
    reply?.postMessage({ type: FRESH_PRECACHE_DONE, cleared, refreshed });
  })();
});

async function readRuntimeCacheManifest(): Promise<RuntimeCacheManifest | null> {
  try {
    const url = new URL(RUNTIME_CACHE_MANIFEST_FILE, scopeUrl()).toString();
    const cached = await caches.match(url, { ignoreSearch: true });
    if (!cached || !cached.ok) return null;
    return parseRuntimeCacheManifest(await cached.text());
  } catch {
    // Cache Storage unavailable or body unreadable: treat the list as missing (full fallback).
    return null;
  }
}

async function responseSha256(response: Response): Promise<string | null> {
  try {
    const buffer = await response.clone().arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  } catch {
    // No WebCrypto or unreadable body: no hash, so the entry is not proven current and is dropped.
    return null;
  }
}

/**
 * Prunes each runtime cache entry by entry against the build's list. An entry the new build still
 * ships stays cached; an unknown or changed one is dropped. Without a readable list it falls back
 * to deleting the runtime caches whole, the same safe cleanup as before.
 */
async function pruneRuntimeCaches(): Promise<void> {
  if (typeof caches === 'undefined' || typeof caches.delete !== 'function') return;
  const manifest = await readRuntimeCacheManifest();
  const scope = scopeUrl().toString();
  await Promise.all(
    RUNTIME_CACHE_NAMES.map(async (cacheName) => {
      try {
        if (!manifest || typeof caches.open !== 'function') {
          await caches.delete(cacheName).catch(() => false);
          return;
        }
        // Do not create an empty cache that did not exist before this activation.
        if (typeof caches.has === 'function' && !(await caches.has(cacheName))) return;
        const cache = await caches.open(cacheName);
        const requests = await cache.keys();
        const held: Array<{ request: Request; name: string; contentHash: string | null }> = [];
        for (const request of requests) {
          const name = runtimeCacheEntryName(request.url, scope);
          let contentHash: string | null = null;
          if (name !== null && cacheName === 'ocr-engine') {
            try {
              const cached = await cache.match(request);
              contentHash = cached ? await responseSha256(cached) : null;
            } catch {
              // Cache read failed for this entry: no hash, so it is dropped, not kept.
              contentHash = null;
            }
          }
          held.push({ request, name: name ?? '', contentHash });
        }
        const plan = planRuntimeCachePrune(
          cacheName,
          held.map((entry) => ({ name: entry.name, contentHash: entry.contentHash })),
          manifest
        );
        if (plan.deleteAll) {
          await caches.delete(cacheName).catch(() => false);
          return;
        }
        const remove = new Set(plan.remove);
        await Promise.all(
          held.filter((entry) => remove.has(entry.name)).map((entry) =>
            cache.delete(entry.request).catch(() => false)
          )
        );
      } catch {
        // A cache that cannot be read or pruned is deleted whole: never leave an unknown entry.
        await caches.delete(cacheName).catch(() => false);
      }
    })
  );
}

// `clientsClaim()` from `workbox-core` is this one listener; written out so the worker does not
// import a package for it. A new build asks the shipped list before dropping runtime-cache entries,
// so a page the update did not touch keeps its cached copy.
self.addEventListener('activate', (event) => {
  const activateEvent = event as Partial<ServiceWorkerInstallEventLike>;
  const cleanup = (async () => {
    try {
      await precacheController.activate(activateEvent as unknown as PrecacheInstallEvent);
    } catch {
      // Precache cleanup failed: the old manifest revision may still be present, so drop the
      // runtime caches whole instead of pruning against an unknown list.
      if (typeof caches !== 'undefined' && typeof caches.delete === 'function') {
        await Promise.all(RUNTIME_CACHE_NAMES.map((name) => caches.delete(name).catch(() => false)));
      }
      return;
    }
    await pruneRuntimeCaches();
  })();
  if (typeof activateEvent.waitUntil === 'function') activateEvent.waitUntil(cleanup);
  void workerSelf().clients.claim();
});
