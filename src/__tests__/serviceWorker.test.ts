// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Boots the offline worker outside a browser and drives a shared file, a
 * navigation and an offline chunk through it — so the code that answers a share before the app
 * exists is proven by assertions instead of by a manual install.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behavioural suite for `src/sw.ts`. The worker has no exports and runs its whole body at import:
 * it precaches, registers four routes and adds its fetch, message and activate listeners. The harness therefore mocks the two
 * workbox modules, builds the worker-only members of `self` (`__WB_MANIFEST`, `registration.scope`,
 * `skipWaiting`, `clients`), installs a `caches` double, and imports the module once per test with
 * `vi.resetModules()` after capturing every registered listener and route.
 *
 * Every expectation is an observable outcome: the Response the worker answers with, the cache
 * writes it makes, the message it posts to open pages and the console sentence it logs. No test
 * reaches a private helper and none touches the worker's own source.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SHARE_INBOX_CACHE } from '../domain/shareTargetInbox';
import { SHARE_INTAKE_MESSAGE_TYPE } from '../domain/shareTargetIntake';

const workbox = vi.hoisted(() => ({
  precacheAndRoute: vi.fn(),
  cleanupOutdatedCaches: vi.fn(),
  registerRoute: vi.fn(),
  addToCacheList: vi.fn(),
  precacheInstall: vi.fn(async () => undefined),
  precacheActivate: vi.fn(),
}));

vi.mock('workbox-precaching', () => ({
  precacheAndRoute: workbox.precacheAndRoute,
  cleanupOutdatedCaches: workbox.cleanupOutdatedCaches,
  PrecacheController: class {
    addToCacheList = (...args: any[]) => workbox.addToCacheList(...args);
    install = () => workbox.precacheInstall();
    activate = workbox.precacheActivate;
  },
  PrecacheRoute: class {
    controller: unknown;
    constructor(controller: unknown) {
      this.controller = controller;
    }
  },
}));

vi.mock('workbox-routing', () => ({
  registerRoute: workbox.registerRoute,
}));

const APP_ORIGIN = self.location.origin;
const SCOPE = `${APP_ORIGIN}/`;
const MANIFEST = [
  { url: '/index.html', revision: 'rev-index' },
  { url: '/assets/main-abc.js', revision: 'rev-main' },
];

type Listener = (event: Event) => void;
interface RouteContext {
  request: Request;
  url: URL;
}
type RoutePredicate = (context: RouteContext) => boolean;
type RouteHandler = (context: RouteContext) => Promise<Response>;

interface CacheDouble {
  put: (key: RequestInfo | URL, response: Response) => Promise<void>;
  match: (key: RequestInfo | URL, query?: CacheQueryOptions) => Promise<Response | undefined>;
}

interface FakeClient {
  postMessage: (message: unknown) => void;
}

interface WorkerBoot {
  listenerFor(type: string): Listener;
  routes: Array<[RoutePredicate, RouteHandler]>;
  skipWaiting: ReturnType<typeof vi.fn>;
  claim: ReturnType<typeof vi.fn>;
  matchAll: ReturnType<typeof vi.fn>;
  keepRuntimeCacheEntries: typeof import('../sw')['keepRuntimeCacheEntries'];
}

/** Installs the worker-only members jsdom's `window` does not have. */
function installWorkerSelf(options: {
  clients?: FakeClient[] | 'missing';
  matchAll?: () => Promise<FakeClient[]>;
} = {}): Pick<WorkerBoot, 'skipWaiting' | 'claim' | 'matchAll'> {
  const skipWaiting = vi.fn(async () => undefined);
  const claim = vi.fn(async () => undefined);
  const matchAll = vi.fn(
    options.matchAll ??
      (async () => (options.clients === 'missing' || !options.clients ? [] : options.clients))
  );

  Object.defineProperty(self, '__WB_MANIFEST', { configurable: true, value: MANIFEST });
  Object.defineProperty(self, 'registration', {
    configurable: true,
    value: { scope: SCOPE, installing: null, waiting: null, active: null },
  });
  Object.defineProperty(self, 'skipWaiting', { configurable: true, value: skipWaiting });
  Object.defineProperty(self, 'clients', {
    configurable: true,
    value: options.clients === 'missing' ? undefined : { claim, matchAll },
  });

  return { skipWaiting, claim, matchAll };
}

/** Imports the worker with the listeners it registers captured, then restores `addEventListener`. */
async function bootWorker(): Promise<WorkerBoot> {
  vi.resetModules();
  workbox.precacheAndRoute.mockClear();
  workbox.cleanupOutdatedCaches.mockClear();
  workbox.registerRoute.mockClear();
  workbox.addToCacheList.mockClear();
  workbox.precacheInstall.mockClear();
  workbox.precacheActivate.mockClear();

  const listeners = new Map<string, Listener[]>();
  const originalAddEventListener = self.addEventListener;
  Object.defineProperty(self, 'addEventListener', {
    configurable: true,
    value: (type: string, listener: Listener) => {
      const bucket = listeners.get(type) ?? [];
      bucket.push(listener);
      listeners.set(type, bucket);
    },
  });

  const workerModule = await import('../sw');

  Object.defineProperty(self, 'addEventListener', {
    configurable: true,
    value: originalAddEventListener,
  });

  return {
    listenerFor(type: string) {
      const found = listeners.get(type);
      if (!found || found.length === 0) throw new Error(`no "${type}" listener was registered`);
      // The precache gate registers its own activate listener first; tests that exercise
      // worker activation want the later claim listener.
      if (type === 'activate') return found[found.length - 1];
      return found[0];
    },
    routes: workbox.registerRoute.mock.calls
      .filter((call) => typeof call[0] === 'function')
      .map((call) => call as [RoutePredicate, RouteHandler]),
    skipWaiting: bootHandles.skipWaiting,
    claim: bootHandles.claim,
    matchAll: bootHandles.matchAll,
    keepRuntimeCacheEntries: workerModule.keepRuntimeCacheEntries,
  };
}

/** The boot-time `self` members a test needs to assert on are installed before import. */
let bootHandles: Pick<WorkerBoot, 'skipWaiting' | 'claim' | 'matchAll'> = {
  skipWaiting: vi.fn(),
  claim: vi.fn(),
  matchAll: vi.fn(),
};

/** A fetch event whose `respondWith` answer the test can await. */
function dispatchFetch(
  listener: Listener,
  request: Request
): { respondWith: ReturnType<typeof vi.fn>; answered: Promise<Response> | undefined } {
  const respondWith = vi.fn();
  listener({ request, respondWith } as unknown as Event);
  const answered = respondWith.mock.calls[0]?.[0] as Promise<Response> | undefined;
  return { respondWith, answered };
}

/**
 * A share POST whose parsed body is the given form.
 *
 * The multipart encoding itself is covered by `shareTargetIntake.test.ts`; here the subject is the
 * worker's wiring, so the parsed `FormData` is handed to the request directly. The `File` instances
 * are the environment's own, which is what the intake's `instanceof File` check reads.
 */
function makeShareRequest(options: {
  files?: File[];
  title?: string;
  text?: string;
  url?: string;
  declaredLength?: string;
  headers?: Record<string, string>;
}): Request {
  const form = new FormData();
  for (const file of options.files ?? []) form.append('files', file);
  if (options.title) form.append('title', options.title);
  if (options.text) form.append('text', options.text);
  if (options.url) form.append('url', options.url);
  return shareRequestWithForm(form, options.declaredLength, options.headers);
}

function shareRequestWithForm(
  form: FormData,
  declaredLength?: string,
  extraHeaders?: Record<string, string>
): Request {
  const headers: Record<string, string> = { ...(extraHeaders ?? {}) };
  if (declaredLength) headers['content-length'] = declaredLength;
  const request = new Request(SCOPE, {
    method: 'POST',
    headers: Object.keys(headers).length > 0 ? headers : undefined,
  });
  Object.defineProperty(request, 'formData', { configurable: true, value: async () => form });
  return request;
}

function navigateRequest(target: string, mode: string = 'navigate'): Request {
  const request = new Request(target.startsWith('http') ? target : `${APP_ORIGIN}${target}`);
  Object.defineProperty(request, 'mode', { configurable: true, value: mode });
  return request;
}

function stubCaches(options: {
  match?: (key: RequestInfo | URL, query?: CacheQueryOptions) => Promise<Response | undefined>;
  open?: (name: string) => Promise<CacheDouble>;
}): { match: ReturnType<typeof vi.fn>; open: ReturnType<typeof vi.fn> } {
  const match = vi.fn(options.match ?? (async () => undefined));
  const open = vi.fn(options.open ?? (async () => ({ put: async () => undefined })));
  vi.stubGlobal('caches', { match, open });
  return { match, open };
}

function quietConsole(): {
  info: ReturnType<typeof vi.spyOn>;
  warn: ReturnType<typeof vi.spyOn>;
  error: ReturnType<typeof vi.spyOn>;
} {
  return {
    info: vi.spyOn(console, 'info').mockImplementation(() => undefined),
    warn: vi.spyOn(console, 'warn').mockImplementation(() => undefined),
    error: vi.spyOn(console, 'error').mockImplementation(() => undefined),
  };
}

beforeEach(() => {
  bootHandles = installWorkerSelf();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe('worker boot — what a first load must do before any request arrives', () => {
  it('precaches the injected manifest, cleans old revisions and registers four routes', async () => {
    const worker = await bootWorker();

    expect(workbox.addToCacheList).toHaveBeenCalledTimes(1);
    expect(workbox.addToCacheList).toHaveBeenCalledWith(MANIFEST);
    expect(workbox.cleanupOutdatedCaches).toHaveBeenCalledTimes(1);
    expect(worker.routes).toHaveLength(4);
    for (const [predicate, handler] of worker.routes) {
      expect(typeof predicate).toBe('function');
      expect(typeof handler).toBe('function');
    }
  });

  it('adds the fetch, message and activate listeners the page relies on', async () => {
    const worker = await bootWorker();

    expect(typeof worker.listenerFor('fetch')).toBe('function');
    expect(typeof worker.listenerFor('message')).toBe('function');
    expect(typeof worker.listenerFor('activate')).toBe('function');
  });
});

describe('share target — a POST arrives before any page code', () => {
  it('parks an accepted file in the inbox, answers 303 and tells every open page', async () => {
    const put = vi.fn(async () => undefined);
    const { open } = stubCaches({ open: async () => ({ put, match: async () => undefined }) });
    const client = { postMessage: vi.fn() };
    bootHandles = installWorkerSelf({ clients: [client] });
    const consoleLines = quietConsole();
    const worker = await bootWorker();

    const request = makeShareRequest({
      files: [new File(['{"animals":[]}'], 'backup.json', { type: 'application/json' })],
    });
    const { answered } = dispatchFetch(worker.listenerFor('fetch'), request);

    const response = await answered;
    expect(response?.status).toBe(303);
    expect(response?.headers.get('location')).toBe(
      `${APP_ORIGIN}/?route=importExport&shared=1`
    );

    expect(open).toHaveBeenCalledWith(SHARE_INBOX_CACHE);
    expect(put).toHaveBeenCalledTimes(1);
    const [key, parked] = put.mock.calls[0] as unknown as [string, Response];
    expect(key).toBe(`${SCOPE}__shared-file-0`);
    expect(parked.headers.get('content-type')).toBe('application/json');
    expect(parked.headers.get('x-shared-file-name')).toBe('backup.json');

    expect(consoleLines.info).toHaveBeenCalledWith('[sw] 1 shared file parked for import');
    expect(bootHandles.matchAll).toHaveBeenCalledWith({ includeUncontrolled: true });
    expect(client.postMessage).toHaveBeenCalledWith({
      type: SHARE_INTAKE_MESSAGE_TYPE,
      result: { status: 'accepted', fileCount: 1, totalBytes: 14, skippedCount: 0 },
    });
  });

  it('refuses a text-only share with a warning and still lands on the import hub', async () => {
    const put = vi.fn(async () => undefined);
    stubCaches({ open: async () => ({ put, match: async () => undefined }) });
    const consoleLines = quietConsole();
    const worker = await bootWorker();

    const { answered } = dispatchFetch(
      worker.listenerFor('fetch'),
      makeShareRequest({ title: 'A pedigree page' })
    );

    await expect(answered).resolves.toHaveProperty('status', 303);
    expect(put).not.toHaveBeenCalled();
    expect(consoleLines.warn).toHaveBeenCalledWith(
      '[sw] A shared link or text arrived; only files can be imported'
    );
  });

  it('refuses an empty share without writing to the inbox', async () => {
    const put = vi.fn(async () => undefined);
    stubCaches({ open: async () => ({ put, match: async () => undefined }) });
    const consoleLines = quietConsole();
    const worker = await bootWorker();

    const { answered } = dispatchFetch(worker.listenerFor('fetch'), makeShareRequest({}));

    await expect(answered).resolves.toHaveProperty('status', 303);
    expect(put).not.toHaveBeenCalled();
    expect(consoleLines.warn).toHaveBeenCalledWith(
      '[sw] A share arrived with no file, link or text'
    );
  });

  it('reports an unreadable body as an error line instead of throwing', async () => {
    stubCaches({});
    const consoleLines = quietConsole();
    const worker = await bootWorker();

    const brokenBody = new Request(SCOPE, {
      method: 'POST',
      headers: { 'content-type': 'multipart/form-data' },
      body: 'this is not a multipart body',
    });
    const { answered } = dispatchFetch(worker.listenerFor('fetch'), brokenBody);

    await expect(answered).resolves.toHaveProperty('status', 303);
    expect(consoleLines.error).toHaveBeenCalledWith('[sw] A shared payload could not be read');
  });

  it('refuses a cross-site share without parking anything in the inbox', async () => {
    const put = vi.fn(async () => undefined);
    stubCaches({ open: async () => ({ put, match: async () => undefined }) });
    const client = { postMessage: vi.fn() };
    bootHandles = installWorkerSelf({ clients: [client] });
    const consoleLines = quietConsole();
    const worker = await bootWorker();

    const request = makeShareRequest({
      files: [new File(['{"animals":[]}'], 'drive-by.json', { type: 'application/json' })],
      headers: { 'sec-fetch-site': 'cross-site' },
    });
    const { answered } = dispatchFetch(worker.listenerFor('fetch'), request);

    await expect(answered).resolves.toHaveProperty('status', 303);
    expect(put).not.toHaveBeenCalled();
    expect(consoleLines.warn).toHaveBeenCalledWith(
      '[sw] A share from another site was refused; only this device and app can share files'
    );
    // The page hears the refusal, so it never collects the inbox on a foreign share.
    expect(client.postMessage).toHaveBeenCalledWith({
      type: SHARE_INTAKE_MESSAGE_TYPE,
      result: { status: 'rejected', reason: 'foreign-origin' },
    });
  });

  it('still parks a share from this app or the browser share sheet', async () => {
    const put = vi.fn(async () => undefined);
    stubCaches({ open: async () => ({ put, match: async () => undefined }) });
    quietConsole();
    const worker = await bootWorker();

    const sameOrigin = makeShareRequest({
      files: [new File(['{}'], 'own.json', { type: 'application/json' })],
      headers: { 'sec-fetch-site': 'same-origin' },
    });
    const shareSheet = makeShareRequest({
      files: [new File(['{}'], 'sheet.json', { type: 'application/json' })],
      headers: { 'sec-fetch-site': 'none' },
    });

    for (const request of [sameOrigin, shareSheet]) {
      const { answered } = dispatchFetch(worker.listenerFor('fetch'), request);
      await expect(answered).resolves.toHaveProperty('status', 303);
    }
    expect(put).toHaveBeenCalledTimes(2);
  });

  it('refuses a declared body over the cap before it is parsed', async () => {
    const put = vi.fn(async () => undefined);
    stubCaches({ open: async () => ({ put, match: async () => undefined }) });
    const consoleLines = quietConsole();
    const worker = await bootWorker();

    const { answered } = dispatchFetch(
      worker.listenerFor('fetch'),
      makeShareRequest({
        files: [new File(['small'], 'small.json')],
        declaredLength: String(400 * 1024 * 1024),
      })
    );

    await expect(answered).resolves.toHaveProperty('status', 303);
    expect(put).not.toHaveBeenCalled();
    expect(consoleLines.warn).toHaveBeenCalledWith(
      '[sw] A shared file was refused: it exceeds the import size limit'
    );
  });

  it('reports a cache that will not open, and still answers the redirect', async () => {
    stubCaches({
      open: async () => {
        throw new Error('cache storage is unavailable');
      },
    });
    const consoleLines = quietConsole();
    const worker = await bootWorker();

    const { answered } = dispatchFetch(
      worker.listenerFor('fetch'),
      makeShareRequest({ files: [new File(['x'], 'x.json')] })
    );

    await expect(answered).resolves.toHaveProperty('status', 303);
    expect(consoleLines.error).toHaveBeenCalledWith(
      '[sw] A shared file could not be stored for import'
    );
  });

  it('leaves a GET untouched — only the manifest POST is a share', async () => {
    stubCaches({});
    const worker = await bootWorker();

    const { respondWith } = dispatchFetch(
      worker.listenerFor('fetch'),
      new Request(SCOPE, { method: 'GET' })
    );

    expect(respondWith).not.toHaveBeenCalled();
  });

  it('leaves a POST to another path untouched — the share target posts to the root', async () => {
    stubCaches({});
    const worker = await bootWorker();

    const { respondWith } = dispatchFetch(
      worker.listenerFor('fetch'),
      new Request(`${SCOPE}api/upload`, { method: 'POST', body: 'x' })
    );

    expect(respondWith).not.toHaveBeenCalled();
  });

  it('keeps notifying the other tabs when one client has already gone away', async () => {
    stubCaches({});
    const consoleLines = quietConsole();
    const gone: FakeClient = {
      postMessage: () => {
        throw new Error('client is closed');
      },
    };
    const alive: FakeClient = { postMessage: vi.fn() };
    bootHandles = installWorkerSelf({ clients: [gone, alive] });
    const worker = await bootWorker();

    const { answered } = dispatchFetch(
      worker.listenerFor('fetch'),
      makeShareRequest({ files: [new File(['x'], 'x.json')] })
    );

    await expect(answered).resolves.toHaveProperty('status', 303);
    expect(consoleLines.info).toHaveBeenCalledTimes(1);
    expect(alive.postMessage).toHaveBeenCalledTimes(1);
  });

  it('answers the share even when the client list itself cannot be read', async () => {
    stubCaches({});
    quietConsole();
    bootHandles = installWorkerSelf({
      matchAll: async () => {
        throw new Error('clients is unavailable');
      },
    });
    const worker = await bootWorker();

    const { answered } = dispatchFetch(
      worker.listenerFor('fetch'),
      makeShareRequest({ files: [new File(['x'], 'x.json')] })
    );

    await expect(answered).resolves.toHaveProperty('status', 303);
  });

  it('answers the share when the worker has no clients list at all', async () => {
    stubCaches({});
    quietConsole();
    bootHandles = installWorkerSelf({ clients: 'missing' });
    const worker = await bootWorker();

    const { answered } = dispatchFetch(
      worker.listenerFor('fetch'),
      makeShareRequest({ files: [new File(['x'], 'x.json')] })
    );

    await expect(answered).resolves.toHaveProperty('status', 303);
  });
});

describe('navigation — a shell for the app, a real 404 for everything else', () => {
  it('accepts a same-origin navigate request for a screen without an extension', async () => {
    const worker = await bootWorker();
    const [isAppNavigation] = worker.routes[0];

    expect(
      isAppNavigation({ request: navigateRequest('/herd/'), url: new URL(`${APP_ORIGIN}/herd/`) })
    ).toBe(true);
  });

  it('rejects a non-navigation request, a denylisted path, a file and another origin', async () => {
    const worker = await bootWorker();
    const [isAppNavigation] = worker.routes[0];

    expect(
      isAppNavigation({
        request: navigateRequest('/herd/', 'cors'),
        url: new URL(`${APP_ORIGIN}/herd/`),
      })
    ).toBe(false);
    expect(
      isAppNavigation({
        request: navigateRequest('/api/status'),
        url: new URL(`${APP_ORIGIN}/api/status`),
      })
    ).toBe(false);
    expect(
      isAppNavigation({
        request: navigateRequest('/version.json'),
        url: new URL(`${APP_ORIGIN}/version.json`),
      })
    ).toBe(false);
    expect(
      isAppNavigation({
        request: navigateRequest('/llms.txt'),
        url: new URL(`${APP_ORIGIN}/llms.txt`),
      })
    ).toBe(false);
    expect(
      isAppNavigation({
        request: navigateRequest('https://elsewhere.example/herd/'),
        url: new URL('https://elsewhere.example/herd/'),
      })
    ).toBe(false);
  });

  it('serves the deployed shell instead of the precached one when the network answers', async () => {
    // IMP-618: the open copy ran an old shell whose route chunks the deploy had removed. The
    // precache-first answer handed that shell back on every reload; a navigation asks the origin
    // first now, so a reload lands on the build whose chunk names exist.
    const { match } = stubCaches({ match: async () => new Response('old precached shell') });
    const fetchMock = vi.fn(async () => new Response('deployed shell'));
    vi.stubGlobal('fetch', fetchMock);
    const worker = await bootWorker();
    const [, respondToNavigation] = worker.routes[0];

    const request = navigateRequest('/');
    const response = await respondToNavigation({ request, url: new URL(SCOPE) });

    await expect(response.text()).resolves.toBe('deployed shell');
    expect(fetchMock).toHaveBeenCalledWith(request, expect.objectContaining({ signal: expect.anything() }));
    expect(match).toHaveBeenCalledWith(`${SCOPE}index.html`, { ignoreSearch: true });
  });

// Renumbered from NETWORK-GAIN-LOSS-1-H: main's open edge-case rows use H-N.
  it('prefers the origin answer on a recovery reload instead of the precache it called stale', async () => {
    // IMP-618 A: `?fresh=` marks the one reload after a failed route chunk. When the origin answers,
    // its answer wins (including its 404); the old precache does not mask it.
    const { match } = stubCaches({
      match: async (key) => {
        const name = String(key);
        if (name.endsWith('settings/index.html') || name.endsWith('/index.html')) {
          return new Response('old precached shell');
        }
        if (name.endsWith('404.html')) return new Response('cached not-found page');
        return undefined;
      },
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('origin not found', { status: 404 }))
    );
    const worker = await bootWorker();
    const [, respondToNavigation] = worker.routes[0];
    const url = new URL(`${SCOPE}settings/?fresh=1700000000000`);

    const response = await respondToNavigation({
      request: navigateRequest(`${url.pathname}${url.search}`),
      url,
    });

    expect(response.status).toBe(404);
    await expect(response.text()).resolves.toBe('origin not found');
    const shells = match.mock.calls.map((call) => String(call[0]));
    expect(shells.some((key) => /index\.html$/.test(key))).toBe(false);
  });

  it('keeps the cached shell when a recovery reload finds no network (NETWORK-GAIN-LOSS-1-O)', async () => {
    // Kim's Chrome on Android chain: an update is grabbed, the network is lost, and the refresh
    // carries `?fresh=`. With the fetch dead the worker must fall back to the shell it already
    // holds instead of answering the app with its cached 404 Page not found document.
    const { match } = stubCaches({
      match: async (key) => {
        const name = String(key);
        if (name.endsWith('settings/index.html')) return new Response('cached settings shell');
        if (name.endsWith('404.html')) return new Response('cached not-found page');
        return undefined;
      },
    });
    const fetchMock = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    vi.stubGlobal('fetch', fetchMock);
    const worker = await bootWorker();
    const [, respondToNavigation] = worker.routes[0];
    const url = new URL(`${SCOPE}settings/?fresh=1700000000000`);

    const response = await respondToNavigation({
      request: navigateRequest(`${url.pathname}${url.search}`),
      url,
    });

    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toBe('cached settings shell');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(match).toHaveBeenCalledWith(`${SCOPE}settings/index.html`, { ignoreSearch: true });
  });

  it('keeps the precache when the page asks for a fresh one, and reports nothing deleted', async () => {
    // ADMIN-DEV-BULLETPROOF-1 option 4: the old precache is the only offline copy until a fresh
    // worker installs its own, so this handler never deletes caches.
    const deleted: string[] = [];
    const keys = vi.fn(async () => ['workbox-precache-v2', 'workbox-runtime-x', 'pedigree-workspace-rows']);
    vi.stubGlobal('caches', {
      keys,
      delete: vi.fn(async (key: string) => {
        deleted.push(key);
        return true;
      }),
      match: vi.fn(async () => undefined),
      open: vi.fn(),
    });
    const update = vi.fn(async () => undefined);
    Object.defineProperty(self, 'registration', {
      configurable: true,
      value: { scope: SCOPE, update, waiting: null, installing: null, active: null },
    });
    const port = { postMessage: vi.fn() };
    const worker = await bootWorker();

    worker.listenerFor('message')(
      { data: { type: 'PEDIGREE_REFRESH_PRECACHE' }, ports: [port] } as unknown as Event
    );

    await vi.waitFor(() =>
      expect(port.postMessage).toHaveBeenCalledWith({
        type: 'PEDIGREE_REFRESH_PRECACHE_DONE',
        cleared: 0,
        refreshed: false,
      })
    );
    expect(update).toHaveBeenCalledTimes(1);
    expect(keys).not.toHaveBeenCalled();
    expect(deleted).toEqual([]);
  });

  it('keeps the only offline copy when the fresh-worker update fails (online but unreachable)', async () => {
    const deleted: string[] = [];
    const keys = vi.fn(async () => ['workbox-precache-v2']);
    vi.stubGlobal('caches', {
      keys,
      delete: vi.fn(async (key: string) => {
        deleted.push(key);
        return true;
      }),
      match: vi.fn(async () => undefined),
      open: vi.fn(),
    });
    const order: string[] = [];
    const update = vi.fn(async () => {
      order.push('update');
      throw new TypeError('Failed to fetch');
    });
    Object.defineProperty(self, 'registration', {
      configurable: true,
      value: { scope: SCOPE, update, waiting: null, installing: null, active: null },
    });
    const port = {
      postMessage: vi.fn(() => {
        order.push('reply');
      }),
    };
    const worker = await bootWorker();

    worker.listenerFor('message')(
      { data: { type: 'PEDIGREE_REFRESH_PRECACHE' }, ports: [port] } as unknown as Event
    );

    await vi.waitFor(() =>
      expect(port.postMessage).toHaveBeenCalledWith({
        type: 'PEDIGREE_REFRESH_PRECACHE_DONE',
        cleared: 0,
        refreshed: false,
      })
    );
    expect(order).toEqual(['update', 'reply']);
    expect(keys).not.toHaveBeenCalled();
    expect(deleted).toEqual([]);
  });

  it('reports a fresh worker only after update finds one, and keeps the old precache too', async () => {
    const deleteMock = vi.fn(async () => true);
    vi.stubGlobal('caches', {
      keys: vi.fn(async () => ['workbox-precache-v2']),
      delete: deleteMock,
      match: vi.fn(async () => undefined),
      open: vi.fn(),
    });
    const registration: {
      scope: string;
      waiting: { state: string } | null;
      installing: { state: string } | null;
      active: null;
      update: () => Promise<void>;
    } = {
      scope: SCOPE,
      waiting: null,
      installing: null,
      active: null,
      update: vi.fn(async () => {
        registration.waiting = { state: 'installed' };
      }),
    };
    Object.defineProperty(self, 'registration', { configurable: true, value: registration });
    const port = { postMessage: vi.fn() };
    const worker = await bootWorker();

    worker.listenerFor('message')(
      { data: { type: 'PEDIGREE_REFRESH_PRECACHE' }, ports: [port] } as unknown as Event
    );

    await vi.waitFor(() =>
      expect(port.postMessage).toHaveBeenCalledWith({
        type: 'PEDIGREE_REFRESH_PRECACHE_DONE',
        cleared: 0,
        refreshed: true,
      })
    );
    expect(registration.update).toHaveBeenCalledTimes(1);
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it('batch6 7-6: an installing worker that goes redundant does not report refreshed', async () => {
    vi.stubGlobal('caches', {
      keys: vi.fn(async () => []),
      delete: vi.fn(async () => true),
      match: vi.fn(async () => undefined),
      open: vi.fn(),
    });
    const stateListeners: Array<() => void> = [];
    const installing = {
      state: 'installing',
      addEventListener: (_event: string, fn: () => void) => stateListeners.push(fn),
    };
    const registration: Record<string, unknown> = {
      scope: SCOPE,
      waiting: null,
      installing: null,
      active: null,
      update: vi.fn(async () => {
        registration.installing = installing;
        setTimeout(() => {
          installing.state = 'redundant';
          stateListeners.forEach((fn) => fn());
        }, 0);
      }),
    };
    Object.defineProperty(self, 'registration', { configurable: true, value: registration });
    const port = { postMessage: vi.fn() };
    const worker = await bootWorker();
    worker.listenerFor('message')(
      { data: { type: 'PEDIGREE_REFRESH_PRECACHE' }, ports: [port] } as unknown as Event
    );
    await vi.waitFor(() =>
      expect(port.postMessage).toHaveBeenCalledWith({
        type: 'PEDIGREE_REFRESH_PRECACHE_DONE',
        cleared: 0,
        refreshed: false,
      })
    );
  });

  it('batch6 7-7: a transient manual-offline cache read error does not latch the switch off', async () => {
    let reads = 0;
    vi.stubGlobal('caches', {
      keys: vi.fn(async () => []),
      delete: vi.fn(async () => true),
      match: vi.fn(async (_key: unknown, options?: { cacheName?: string }) => {
        if (options?.cacheName !== 'pedigree-manual-offline') return undefined;
        reads += 1;
        if (reads === 1) throw new Error('transient');
        return new Response('1');
      }),
      open: vi.fn(),
    });
    const fetchMock = vi.fn(async () => new Response('network'));
    vi.stubGlobal('fetch', fetchMock);
    const worker = await bootWorker();
    const [, cacheFirstHandler] = worker.routes[1];
    const request = new Request(`${SCOPE}assets/improvement-registry-abc.js`);
    const first = await cacheFirstHandler({ request, url: new URL(request.url) });
    expect(first.status).toBe(200);
    const second = await cacheFirstHandler({ request, url: new URL(request.url) });
    expect(second.status).toBe(503);
  });

  it('keeps the precache when a fresh-precache request arrives while offline', async () => {
    const deleteMock = vi.fn(async () => true);
    vi.stubGlobal('caches', {
      keys: vi.fn(async () => ['workbox-precache-v2', 'pedigree-workspace-rows']),
      delete: deleteMock,
      match: vi.fn(async () => undefined),
      open: vi.fn(),
    });
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const port = { postMessage: vi.fn() };
    const worker = await bootWorker();

    worker.listenerFor('message')(
      { data: { type: 'PEDIGREE_REFRESH_PRECACHE' }, ports: [port] } as unknown as Event
    );

    expect(port.postMessage).toHaveBeenCalledWith({
      type: 'PEDIGREE_REFRESH_PRECACHE_DONE',
      cleared: 0,
      offline: true,
    });
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it('serves the landing shell from the precache when the network is down', async () => {
    const { match } = stubCaches({ match: async () => new Response('landing shell') });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline');
      })
    );
    const worker = await bootWorker();
    const [, respondToNavigation] = worker.routes[0];

    const response = await respondToNavigation({
      request: navigateRequest('/'),
      url: new URL(SCOPE),
    });

    await expect(response.text()).resolves.toBe('landing shell');
    expect(match).toHaveBeenCalledWith(`${SCOPE}index.html`, { ignoreSearch: true });
  });

  it('serves a known screen shell from the precache when the network is down', async () => {
    const { match } = stubCaches({ match: async () => new Response('herd shell') });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline');
      })
    );
    const worker = await bootWorker();
    const [, respondToNavigation] = worker.routes[0];

    const response = await respondToNavigation({
      request: navigateRequest('/herd/'),
      url: new URL(`${APP_ORIGIN}/herd/`),
    });

    await expect(response.text()).resolves.toBe('herd shell');
    expect(match).toHaveBeenCalledWith(`${SCOPE}herd/index.html`, { ignoreSearch: true });
  });

  it('falls back to the precached shell when the network request itself fails', async () => {
    stubCaches({ match: async () => new Response('precached shell') });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('network request failed');
      })
    );
    const worker = await bootWorker();
    const [, respondToNavigation] = worker.routes[0];

    const response = await respondToNavigation({
      request: navigateRequest('/'),
      url: new URL(SCOPE),
    });

    await expect(response.text()).resolves.toBe('precached shell');
  });

  it('falls through to the network when a known screen is not precached yet', async () => {
    stubCaches({ match: async () => undefined });
    const fetchMock = vi.fn(async () => new Response('network shell'));
    vi.stubGlobal('fetch', fetchMock);
    const worker = await bootWorker();
    const [, respondToNavigation] = worker.routes[0];

    const request = navigateRequest('/settings/');
    const response = await respondToNavigation({
      request,
      url: new URL(`${APP_ORIGIN}/settings/`),
    });

    await expect(response.text()).resolves.toBe('network shell');
    expect(fetchMock).toHaveBeenCalledWith(request, expect.objectContaining({ signal: expect.anything() }));
  });

  it('answers a screen with the precached landing shell when its page is not precached', async () => {
    // The prerendered screen pages are served but not precached (vite.config.ts), so an
    // offline cold open of a visible screen must still boot the app instead of ending at the 404
    // document. Herd is active in the keeper build; Growth is hidden since HIDE-GROWTH-1.
    const { match } = stubCaches({
      match: async (key) =>
        String(key).endsWith('/index.html') && !String(key).includes('/herd/')
          ? new Response('landing shell')
          : undefined,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline');
      })
    );
    const worker = await bootWorker();
    const [, respondToNavigation] = worker.routes[0];

    const response = await respondToNavigation({
      request: navigateRequest('/herd/'),
      url: new URL(`${APP_ORIGIN}/herd/`),
    });

    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toBe('landing shell');
    expect(match).toHaveBeenCalledWith(`${SCOPE}herd/index.html`, { ignoreSearch: true });
    expect(match).toHaveBeenCalledWith(`${SCOPE}index.html`, { ignoreSearch: true });
  });

  it('answers with the cached 404 document when an uncached shell meets a dead network', async () => {
    const { match } = stubCaches({
      match: async (key) =>
        String(key).endsWith('404.html') ? new Response('cached not-found page') : undefined,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline');
      })
    );
    const worker = await bootWorker();
    const [, respondToNavigation] = worker.routes[0];

    const response = await respondToNavigation({
      request: navigateRequest('/pedigree/'),
      url: new URL(`${APP_ORIGIN}/pedigree/`),
    });

    expect(response.status).toBe(404);
    expect(response.statusText).toBe('Not Found');
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
    await expect(response.text()).resolves.toBe('cached not-found page');
    expect(match).toHaveBeenCalledWith(`${SCOPE}404.html`, { ignoreSearch: true });
  });

  it('keeps the shell away from a switched-off screen even when the landing shell is cached', async () => {
    // `/economics/` is a deep-linkable name whose module is hidden, so this build emits no page for
    // it. The worker used to answer it with the cached landing shell offline and the app landed on
    // the hub with no words, while online the same path answered with the 404 document.
    const { match } = stubCaches({
      match: async (key) =>
        String(key).endsWith('index.html') ? new Response('landing shell') : undefined,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline');
      })
    );
    const worker = await bootWorker();
    const [, respondToNavigation] = worker.routes[0];

    const response = await respondToNavigation({
      request: navigateRequest('/economics/'),
      url: new URL(`${APP_ORIGIN}/economics/`),
    });

    expect(response.status).toBe(404);
    await expect(response.text()).resolves.toContain('noindex');
    expect(match).not.toHaveBeenCalledWith(`${SCOPE}index.html`, { ignoreSearch: true });
  });

  it('generates a no-index 404 document for an unknown path', async () => {
    stubCaches({ match: async () => undefined });
    const worker = await bootWorker();
    const [, respondToNavigation] = worker.routes[0];

    const response = await respondToNavigation({
      request: navigateRequest('/no-such-screen/'),
      url: new URL(`${APP_ORIGIN}/no-such-screen/`),
    });

    expect(response.status).toBe(404);
    const body = await response.text();
    expect(body).toContain('noindex');
    expect(body).toContain('Page not found');
  });
});

describe('Manual Offline Mode navigation (OFFLINE-NET-1)', () => {
  function tellWorker(worker: WorkerBoot, on: boolean): void {
    worker.listenerFor('message')({ data: { type: 'OFFLINE', on } } as unknown as Event);
  }

  it('serves the cached shell without the network while the switch is on', async () => {
    const { match } = stubCaches({
      match: async (key) =>
        String(key).endsWith('settings/index.html')
          ? new Response('cached settings shell')
          : undefined,
    });
    const fetchMock = vi.fn(async () => new Response('network shell'));
    vi.stubGlobal('fetch', fetchMock);
    const worker = await bootWorker();
    tellWorker(worker, true);
    const [, respondToNavigation] = worker.routes[0];

    const request = navigateRequest('/settings/');
    const response = await respondToNavigation({
      request,
      url: new URL(`${APP_ORIGIN}/settings/`),
    });

    await expect(response.text()).resolves.toBe('cached settings shell');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(match).toHaveBeenCalledWith(`${SCOPE}settings/index.html`, { ignoreSearch: true });
  });

  it('stays network-first when the switch is off', async () => {
    stubCaches({ match: async () => new Response('cached settings shell') });
    const fetchMock = vi.fn(async () => new Response('network shell'));
    vi.stubGlobal('fetch', fetchMock);
    const worker = await bootWorker();
    tellWorker(worker, true);
    tellWorker(worker, false);
    const [, respondToNavigation] = worker.routes[0];

    const request = navigateRequest('/settings/');
    const response = await respondToNavigation({
      request,
      url: new URL(`${APP_ORIGIN}/settings/`),
    });

    await expect(response.text()).resolves.toBe('network shell');
    expect(fetchMock).toHaveBeenCalledWith(request, expect.objectContaining({ signal: expect.anything() }));
  });

  it('remembers the switch after the worker restarts', async () => {
    const stored = new Map<string, Response>();
    const match = vi.fn(async (key: RequestInfo | URL, query?: { cacheName?: string }) => {
      if (query?.cacheName) return stored.get(String(key))?.clone();
      return String(key).endsWith('settings/index.html')
        ? new Response('cached settings shell')
        : undefined;
    });
    const open = vi.fn(async () => ({
      put: async (key: RequestInfo | URL, response: Response) => {
        stored.set(String(key), response.clone());
      },
      match: async (key: RequestInfo | URL) => stored.get(String(key))?.clone(),
    }));
    vi.stubGlobal('caches', { match, open });
    const fetchMock = vi.fn(async () => new Response('network shell'));
    vi.stubGlobal('fetch', fetchMock);

    const first = await bootWorker();
    tellWorker(first, true);
    await vi.waitFor(() => expect(stored.size).toBe(1));

    const restarted = await bootWorker();
    const [, respondToNavigation] = restarted.routes[0];
    const response = await respondToNavigation({
      request: navigateRequest('/settings/'),
      url: new URL(`${APP_ORIGIN}/settings/`),
    });

    await expect(response.text()).resolves.toBe('cached settings shell');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not fetch the OCR engine while Manual Offline Mode is on', async () => {
    const { match } = stubCaches({ match: async () => undefined });
    const fetchMock = vi.fn(async () => new Response('fresh engine', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const worker = await bootWorker();
    worker.listenerFor('message')({ data: { type: 'OFFLINE', on: true } } as unknown as Event);

    const request = new Request(`${APP_ORIGIN}/ocr/worker.min.js`);
    const [, cacheFirst] = worker.routes[3];
    const response = await cacheFirst({ request, url: new URL(request.url) });

    expect(response.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(match).toHaveBeenCalledWith(request, { cacheName: 'ocr-engine' });
  });
});

describe('runtime caches — the files kept out of the precache stay usable offline', () => {
  it('matches only same-origin diagnostics chunks for the first route', async () => {
    const worker = await bootWorker();
    const [matchesDiagnostics] = worker.routes[1];

    expect(
      matchesDiagnostics({
        request: new Request(`${APP_ORIGIN}/assets/improvement-registry-a1b2.js`),
        url: new URL(`${APP_ORIGIN}/assets/improvement-registry-a1b2.js`),
      })
    ).toBe(true);
    expect(
      matchesDiagnostics({
        request: new Request(`${APP_ORIGIN}/assets/rationales-a1b2.js`),
        url: new URL(`${APP_ORIGIN}/assets/rationales-a1b2.js`),
      })
    ).toBe(true);
    expect(
      matchesDiagnostics({
        request: new Request(`${APP_ORIGIN}/assets/main-a1b2.js`),
        url: new URL(`${APP_ORIGIN}/assets/main-a1b2.js`),
      })
    ).toBe(false);
    expect(
      matchesDiagnostics({
        request: new Request('https://cdn.example/improvement-registry-a1b2.js'),
        url: new URL('https://cdn.example/improvement-registry-a1b2.js'),
      })
    ).toBe(false);
  });

  it('matches only the developer console chunk for the second route', async () => {
    const worker = await bootWorker();
    const [matchesOnDemand] = worker.routes[2];

    for (const path of ['/A3-5/assets/DevelopmentRouteView-a1b2c3.js']) {
      expect(
        matchesOnDemand({
          request: new Request(`${APP_ORIGIN}${path}`),
          url: new URL(`${APP_ORIGIN}${path}`),
        })
      ).toBe(true);
    }
    for (const path of [
      '/A3-5/assets/index-a1b2c3.js',
      '/A3-5/assets/HerdScreen-a1b2c3.js',
      '/A3-5/assets/DevelopmentRouteViewHelper-a1b2c3.js',
      // Admin is precached now (ADMIN-DEV-BULLETPROOF-1), so it needs no runtime route here.
      '/A3-5/assets/AdminScreen-a1b2c3.js',
      '/A3-5/assets/AdminWorkflowsScreen-a1b2c3.js',
      '/A3-5/assets/HideModuleHelperPage-a1b2c3.js',
    ]) {
      expect(
        matchesOnDemand({
          request: new Request(`${APP_ORIGIN}${path}`),
          url: new URL(`${APP_ORIGIN}${path}`),
        })
      ).toBe(false);
    }
    expect(
      matchesOnDemand({
        request: new Request('https://cdn.example/DevelopmentRouteView-a1b2c3.js'),
        url: new URL('https://cdn.example/DevelopmentRouteView-a1b2c3.js'),
      })
    ).toBe(false);
  });

  it('serves a cached owner chunk from the on-demand cache without touching the network', async () => {
    const cached = new Response('cached owner chunk');
    const { match } = stubCaches({ match: async () => cached });
    const fetchMock = vi.fn(async () => new Response('network chunk'));
    vi.stubGlobal('fetch', fetchMock);
    const worker = await bootWorker();
    const [, cacheFirst] = worker.routes[2];

    const request = new Request(`${APP_ORIGIN}/A3-5/assets/DevelopmentRouteView-a1b2c3.js`);
    const response = await cacheFirst({ request, url: new URL(request.url) });

    await expect(response.text()).resolves.toBe('cached owner chunk');
    expect(match).toHaveBeenCalledWith(request, { cacheName: 'on-demand-chunks' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('matches only the OCR engine files for the last route', async () => {
    const worker = await bootWorker();
    const [matchesOcr] = worker.routes[3];

    for (const path of [
      '/ocr/worker.min.js',
      '/ocr/tesseract-core-simd.wasm.js',
      '/ocr/eng.traineddata.gz',
    ]) {
      expect(
        matchesOcr({ request: new Request(`${APP_ORIGIN}${path}`), url: new URL(`${APP_ORIGIN}${path}`) })
      ).toBe(true);
    }
    expect(
      matchesOcr({
        request: new Request(`${APP_ORIGIN}/ocr/some-other-file.js`),
        url: new URL(`${APP_ORIGIN}/ocr/some-other-file.js`),
      })
    ).toBe(false);
  });

  it('serves a cached diagnostics chunk without touching the network', async () => {
    const cached = new Response('cached chunk');
    const { match } = stubCaches({ match: async () => cached });
    const fetchMock = vi.fn(async () => new Response('network chunk'));
    vi.stubGlobal('fetch', fetchMock);
    const worker = await bootWorker();
    const [, cacheFirst] = worker.routes[1];

    const request = new Request(`${APP_ORIGIN}/assets/improvement-registry-a1b2.js`);
    const response = await cacheFirst({ request, url: new URL(request.url) });

    await expect(response.text()).resolves.toBe('cached chunk');
    expect(match).toHaveBeenCalledWith(request, { cacheName: 'diagnostics-chunks' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('stores a successful first fetch under the route cache and answers with it', async () => {
    const put = vi.fn(async () => undefined);
    const { open } = stubCaches({ open: async () => ({ put, match: async () => undefined }) });
    const fetchMock = vi.fn(async () => new Response('fresh wasm', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const worker = await bootWorker();
    const [, cacheFirst] = worker.routes[3];

    const request = new Request(`${APP_ORIGIN}/ocr/worker.min.js`);
    const response = await cacheFirst({ request, url: new URL(request.url) });

    await expect(response.text()).resolves.toBe('fresh wasm');
    expect(open).toHaveBeenCalledWith('ocr-engine');
    expect(put).toHaveBeenCalledTimes(1);
    const [storedKey, storedResponse] = put.mock.calls[0] as unknown as [Request, Response];
    expect(storedKey).toBe(request);
    await expect(storedResponse.text()).resolves.toBe('fresh wasm');
  });

  it('answers with the fetched response when a cache write hits QuotaExceededError (NETWORK-GAIN-LOSS-1-K)', async () => {
    const put = vi.fn(async () => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    });
    stubCaches({ open: async () => ({ put, match: async () => undefined }) });
    const client = { postMessage: vi.fn() };
    bootHandles = installWorkerSelf({ clients: [client] });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('fresh diagnostics chunk', { status: 200 }))
    );
    const worker = await bootWorker();
    const [, cacheFirst] = worker.routes[1];

    const request = new Request(`${APP_ORIGIN}/assets/improvement-registry-a1b2.js`);
    const response = await cacheFirst({ request, url: new URL(request.url) });

    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toBe('fresh diagnostics chunk');
    expect(put).toHaveBeenCalledTimes(1);
    expect(bootHandles.matchAll).toHaveBeenCalledWith({ includeUncontrolled: true });
    expect(client.postMessage).toHaveBeenCalledWith({
      type: 'PEDIGREE_STORAGE_WRITE',
      actionLabel: 'save offline file',
      message: 'The quota has been exceeded.',
    });
  });

  it('falls back to the network when reading the cache fails (NETWORK-GAIN-LOSS-1-K)', async () => {
    stubCaches({
      match: async () => {
        throw new DOMException('Cache Storage is unavailable.', 'InvalidStateError');
      },
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('fresh ocr worker', { status: 200 }))
    );
    const worker = await bootWorker();
    const [, cacheFirst] = worker.routes[3];

    const request = new Request(`${APP_ORIGIN}/ocr/worker.min.js`);
    const response = await cacheFirst({ request, url: new URL(request.url) });

    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toBe('fresh ocr worker');
  });

  it('never stores a failed answer as the cached copy', async () => {
    const put = vi.fn(async () => undefined);
    const { open } = stubCaches({ open: async () => ({ put, match: async () => undefined }) });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('missing engine', { status: 404 }))
    );
    const worker = await bootWorker();
    const [, cacheFirst] = worker.routes[3];

    const request = new Request(`${APP_ORIGIN}/ocr/eng.traineddata.gz`);
    const response = await cacheFirst({ request, url: new URL(request.url) });

    expect(response.status).toBe(404);
    expect(open).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
  });
});

describe('worker lifecycle messages', () => {
  it('leaves a new worker waiting on install until the page asks it to take over', async () => {
    const worker = await bootWorker();

    // A new build must wait while the page finishes any open dialog or save; taking control on
    // install would reload the page mid-write before the update guard can run.
    expect(bootHandles.skipWaiting).not.toHaveBeenCalled();
  });

  it('activates a waiting worker when the page asks it to', async () => {
    const worker = await bootWorker();

    worker.listenerFor('message')({ data: { type: 'SKIP_WAITING' } } as unknown as Event);

    expect(bootHandles.skipWaiting).toHaveBeenCalledTimes(1);
  });

  it('ignores a message that is not the skip-waiting request', async () => {
    const worker = await bootWorker();

    worker.listenerFor('message')({ data: { type: 'SOMETHING_ELSE' } } as unknown as Event);
    worker.listenerFor('message')({ data: undefined } as unknown as Event);

    expect(bootHandles.skipWaiting).not.toHaveBeenCalled();
  });

  it('claims the open pages when the worker activates', async () => {
    const worker = await bootWorker();

    worker.listenerFor('activate')({} as unknown as Event);

    expect(bootHandles.claim).toHaveBeenCalledTimes(1);
  });
});

describe('runtime cache prune — keep only files the new build still ships', () => {
  const shipped = {
    'diagnostics-chunks': ['improvement-registry-new123.js', 'rationales-new123.js'],
    'on-demand-chunks': ['DevelopmentRouteView-new123.js'],
    'ocr-engine': ['eng.traineddata.gz', 'tesseract-core-simd-lstm.wasm.js', 'worker.min.js'],
  };

  it('drops an entry whose hashed name changed and keeps the unchanged entry', async () => {
    const worker = await bootWorker();
    const kept = { url: `${APP_ORIGIN}/assets/DevelopmentRouteView-new123.js` };
    const changed = { url: `${APP_ORIGIN}/assets/DevelopmentRouteView-old999.js` };

    const result = worker.keepRuntimeCacheEntries('on-demand-chunks', [kept, changed], shipped);

    expect(result).toEqual([kept]);
  });

  it('keeps stable OCR names and drops an OCR entry the list does not name', async () => {
    const worker = await bootWorker();
    const workerEntry = { url: `${APP_ORIGIN}/ocr/worker.min.js` };
    const unknown = { url: `${APP_ORIGIN}/ocr/other-file.js` };

    expect(worker.keepRuntimeCacheEntries('ocr-engine', [workerEntry, unknown], shipped)).toEqual([
      workerEntry,
    ]);
  });

  it('clears an ocr-engine entry when the build ships no OCR files', async () => {
    const worker = await bootWorker();
    const stale = [{ url: `${APP_ORIGIN}/ocr/worker.min.js` }];

    expect(
      worker.keepRuntimeCacheEntries('ocr-engine', stale, { ...shipped, 'ocr-engine': [] })
    ).toEqual([]);
  });

  it('returns an empty keep list when the lazy-name list is missing or unreadable', async () => {
    const worker = await bootWorker();
    const entries = [{ url: `${APP_ORIGIN}/assets/DevelopmentRouteView-new123.js` }];

    for (const list of [
      null,
      undefined,
      'not json',
      {},
      { 'on-demand-chunks': 'not a list' },
    ]) {
      expect(worker.keepRuntimeCacheEntries('on-demand-chunks', entries, list)).toEqual([]);
    }
  });
});

describe('batch 3: Manual Offline leaks and portal detection (7-1/7-3)', () => {
  const offline = (worker: WorkerBoot) =>
    worker.listenerFor('message')({ data: { type: 'OFFLINE', on: true } } as unknown as Event);

  it('diagnostics/on-demand cache misses refuse the network while Manual Offline is on', async () => {
    stubCaches({ match: async () => undefined });
    const fetchMock = vi.fn(async () => new Response('chunk'));
    vi.stubGlobal('fetch', fetchMock);
    const worker = await bootWorker();
    offline(worker);
    for (const route of [1, 2]) {
      const request = new Request(`${APP_ORIGIN}/assets/x.js`);
      const response = await worker.routes[route][1]({ request, url: new URL(request.url) });
      expect(response.status).toBe(503);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('never stores portal HTML in a runtime chunk cache', async () => {
    const put = vi.fn(async () => undefined);
    stubCaches({ match: async () => undefined, open: async () => ({ put, match: async () => undefined }) });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>portal</html>', { status: 200, headers: { 'content-type': 'text/html' } })));
    const worker = await bootWorker();
    const request = new Request(`${APP_ORIGIN}/assets/improvement-registry-a.js`);
    await worker.routes[1][1]({ request, url: new URL(request.url) });
    expect(put).not.toHaveBeenCalled();
  });

  it('build.json and FRESH_PRECACHE do not reach the network while Manual Offline is on', async () => {
    stubCaches({});
    const fetchMock = vi.fn(async () => new Response('{}'));
    vi.stubGlobal('fetch', fetchMock);
    const worker = await bootWorker();
    offline(worker);
    let answered: Promise<Response> | undefined;
    worker.listenerFor('fetch')({
      request: new Request(`${APP_ORIGIN}/build.json`),
      respondWith: (p: Promise<Response>) => { answered = p; },
    } as unknown as Event);
    expect((await answered!).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
    const postMessage = vi.fn();
    worker.listenerFor('message')({ data: { type: 'PEDIGREE_REFRESH_PRECACHE' }, ports: [{ postMessage }] } as unknown as Event);
    await vi.waitFor(() => expect(postMessage).toHaveBeenCalled());
    expect(postMessage.mock.calls[0][0]).toMatchObject({ offline: true });
  });

  it('non-200 portal HTML and root-only React portals fall back to the cached shell', async () => {
    stubCaches({ match: async (key) => String(key).endsWith('index.html') ? new Response('cached shell') : undefined });
    const worker = await bootWorker();
    for (const live of [
      new Response('<html>sign in</html>', { status: 511, headers: { 'content-type': 'text/html' } }),
      new Response('<div id="root"></div>', { status: 200, headers: { 'content-type': 'text/html' } }),
    ]) {
      vi.stubGlobal('fetch', vi.fn(async () => live.clone()));
      const request = navigateRequest('/');
      const response = await worker.routes[0][1]({ request, url: new URL(`${APP_ORIGIN}/`) });
      await expect(response.text()).resolves.toBe('cached shell');
    }
  });
});
