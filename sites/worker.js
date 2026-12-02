/**
 * PART 1 — FOR HUMANS: The thin server in front of the built app. It hands every request to the
 * static files; nothing about the app runs here.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Freebuff Sites entrypoint for The Free Pedigree Project.
 *
 * The whole application is a client-side React + Vite PWA (`src/`), so this Worker has exactly one
 * job: serve the build output. Every screen is a client route, so a navigation that matches no file
 * is answered with `index.html` — that is the SPA fallback, done here rather than left implicit so
 * the behaviour is the same in `wrangler dev` and on the platform.
 *
 * The one deliberate exception is an asset-shaped miss (`/ocr/eng.traineddata.gz`, `/assets/x.js`).
 * Those are `fetch()` calls from the app, never navigations, and answering them with `index.html`
 * would hand a caller 30 KB of HTML disguised as a 200 payload — a decoder then fails on garbage.
 * They get an honest 404 instead. The hosted copy has no OCR engine at all: its two payloads are
 * larger than the host's per-file upload limit (see `scripts/sites-stage.mjs`), so `/ocr/*` is
 * expected to 404 here and the app reports OCR as unavailable rather than silently corrupting it.
 */
const ASSET_SHAPED = /\.[a-z0-9]{1,8}$/i;

/**
 * `index.html` is the one file whose contents change while its URL does not, so it is never cached.
 * A cached shell boots an entry chunk (`index-<hash>.js`) that the next deploy has already deleted,
 * which is the "Could not open … · Importing a module script failed" screen; the cache is what kept
 * handing the old shell back after a reload. Hashed assets below are untouched and stay cacheable.
 */
const HTML_CACHE_CONTROL = 'no-store, must-revalidate';

function withoutHtmlCaching(response) {
  const headers = new Headers(response.headers);
  headers.set('cache-control', HTML_CACHE_CONTROL);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function notFound(pathname) {
  return new Response(`Not found: ${pathname}\n`, {
    status: 404,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    if (response.status !== 404) {
      const contentType = response.headers.get('content-type') || '';
      return contentType.startsWith('text/html') ? withoutHtmlCaching(response) : response;
    }

    const url = new URL(request.url);
    if (url.pathname.startsWith('/ocr/') || ASSET_SHAPED.test(url.pathname)) {
      return notFound(url.pathname);
    }

    const index = await env.ASSETS.fetch(new URL('/', url).toString());
    if (index.status !== 200) return notFound(url.pathname);
    return new Response(index.body, {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': HTML_CACHE_CONTROL },
    });
  },
};
