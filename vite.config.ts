/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds and serves the web app, including the offline install and the site's address tokens.
 * PART 2 — FOR AI / DEVELOPERS: Vite + PWA + Tailwind build config; injects the SITE tokens from scripts/siteIdentity.ts and emits the prompts catalog manifest.
 */

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs/promises';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { emitPrerenderedPages } from './scripts/prerender.ts';
import { readCliBase, resolveSiteIdentity, siteIdentityPlugin } from './scripts/siteIdentity.ts';
import { cspMetaPlugin } from './scripts/vite-plugin-csp.ts';
import { omitHiddenScreensPlugin } from './scripts/vite-plugin-omit-hidden-screens.ts';
import { omitHiddenPayloadsPlugin } from './scripts/vite-plugin-omit-hidden-payloads.ts';
import { buildPromptsCatalogManifest } from './src/domain/promptsCatalog.ts';

async function collectPromptFiles(
  dir: string,
  relativePrefix: string,
  filesByPath: Record<string, string>
): Promise<void> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  await Promise.all(
    entries.map(async (entry) => {
      if (entry.name.startsWith('.')) return;
      const fullPath = path.join(dir, entry.name);
      const relativePath = `${relativePrefix}/${entry.name}`;
      if (entry.isDirectory()) {
        await collectPromptFiles(fullPath, relativePath, filesByPath);
        return;
      }
      if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.md')) return;
      filesByPath[relativePath] = await fs.readFile(fullPath, 'utf8');
    })
  );
}

async function scanPromptsFolderOnDisk(rootDir: string) {
  const promptsDir = path.resolve(rootDir, 'prompts');
  const filesByPath: Record<string, string> = {};
  try {
    // The catalog itself drops the readme/template companions; the scan only
    // decides what to read, and markdown is the only prompt format.
    await collectPromptFiles(promptsDir, 'prompts', filesByPath);
  } catch {
    // Return empty manifest if /prompts/ directory is temporarily missing
  }
  return buildPromptsCatalogManifest(filesByPath, new Date().toISOString(), true);
}

function promptsDirectoryPlugin(): Plugin {
  const rootDir = import.meta.dirname;
  return {
    name: 'prompts-directory-manifest',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0] || '';
        if (!url.endsWith('/prompts-manifest.json')) {
          next();
          return;
        }
        void scanPromptsFolderOnDisk(rootDir)
          .then((manifest) => {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store, max-age=0');
            res.end(JSON.stringify(manifest));
          })
          .catch((err) => {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(
              JSON.stringify({
                error: err instanceof Error ? err.message : 'Failed to scan /prompts/ directory.',
              })
            );
          });
      });
    },
    async generateBundle() {
      const manifest = await scanPromptsFolderOnDisk(rootDir);
      this.emitFile({
        type: 'asset',
        // Out of the crawlable static root: the corpus is fetched on demand by the Prompts
        // directory, not linked from any page. `assets/` plus the `robots.txt` block keeps it out
        // of a crawler's page budget, and the fetch carries a `?ts=` cache-buster.
        fileName: 'assets/prompts-manifest.json',
        source: JSON.stringify(manifest, null, 2),
      });
    },
  };
}

export function stripDevSourceMapTrailer(text: string): string {
  let out = text;
  const inlineJsIdx = out.lastIndexOf('//# sourceMappingURL=data:');
  if (inlineJsIdx !== -1) {
    const nextNl = out.indexOf('\n', inlineJsIdx);
    if (nextNl === -1 || !/\S/.test(out.slice(nextNl))) {
      out = out.slice(0, inlineJsIdx).trimEnd();
    }
  }
  const inlineCssIdx = out.lastIndexOf('/*# sourceMappingURL=data:');
  if (inlineCssIdx !== -1) {
    const closeIdx = out.indexOf('*/', inlineCssIdx + 2);
    const tail = closeIdx === -1 ? '' : out.slice(closeIdx + 2);
    if (!/\S/.test(tail)) {
      out = out.slice(0, inlineCssIdx).trimEnd();
    }
  }
  const extMapIdx = out.lastIndexOf('//# sourceMappingURL=');
  if (
    extMapIdx !== -1 &&
    (out.indexOf('\n', extMapIdx) === -1 || !/\S/.test(out.slice(out.indexOf('\n', extMapIdx))))
  ) {
    out = out.slice(0, extMapIdx).trimEnd();
  }
  return out;
}

/**
 * Dev-only: remove Vite's HMR client from the served page.
 *
 * This config sets `server.hmr: false` and `server.ws: false` on purpose (no flicker loops in the
 * preview iframes), but Vite still injects `/@vite/client`, and that client opens
 * `new WebSocket(…?token=…, 'vite-hmr')` twice: once against the page host and once against the
 * *configured* `server.port`. When the server had to pick another port because 3000 was taken, that
 * second socket can never connect, so every load logs two errors for a feature that is switched off.
 *
 * Dropping the tag is the only place that decision can actually be enforced. Nothing in `src/` uses
 * `import.meta.hot`, and file watching is disabled too, so the client has no job here.
 */
function stripViteHmrClientPlugin(): Plugin {
  return {
    name: 'strip-vite-hmr-client',
    apply: 'serve',
    enforce: 'post',
    transformIndexHtml(html) {
      return html.replace(/\s*<script\b[^>]*src="[^"]*\/@vite\/client"[^>]*>\s*<\/script>/g, '');
    },
  };
}

/**
 * Dev-only: answer `/@vite/client` with a stub that cannot open a socket.
 *
 * Dropping the tag is not enough. `@vitejs/plugin-react` has every JSX module import
 * `/@react-refresh`, and the refresh runtime imports `injectQuery` from `/@vite/client`, so the
 * HMR client was still being loaded — and it dials `wss://<host>/?token=…` and
 * `wss://<configured host>:<port>/` on start-up. That is where the two per-load console errors came
 * from: the tag was gone, the client was not, and `server.hmr`/`server.ws` are off because this
 * preview must not flicker.
 *
 * The middleware runs before Vite's transform middleware, so nothing else can serve the real
 * module. The exports mirror the five the real client offers. `updateStyle`/`removeStyle` must keep
 * their real behaviour even though HMR is off: every CSS import in dev is transformed into
 * `import { updateStyle } from '/@vite/client'` and injects its sheet through that call, so stubbing
 * them to no-ops served the whole dev preview unstyled while production was fine. `ErrorOverlay`
 * logs instead of rendering a dialog the app's own CrashErrorBoundary would already have caught.
 */
function stubViteHmrClientPlugin(): Plugin {
  const stub = `
const noop = () => {};
const hot = {
  accept: noop, acceptExports: noop, dispose: noop, prune: noop, decline: noop,
  invalidate: noop, on: noop, off: noop, send: noop, data: {},
};
export const createHotContext = () => hot;
const styleElements = new Map();
export const updateStyle = (id, content) => {
  let el = styleElements.get(id);
  if (!el) {
    el = document.createElement('style');
    el.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(el);
    styleElements.set(id, el);
  }
  if (el.textContent !== content) el.textContent = content;
};
export const removeStyle = (id) => {
  const el = styleElements.get(id);
  if (!el) return;
  el.remove();
  styleElements.delete(id);
};
export const injectQuery = (url, query) => {
  if (!query) return url;
  const [path, hash] = String(url).split('#');
  const next = path + (path.includes('?') ? '&' : '?') + query;
  return hash ? next + '#' + hash : next;
};
export class ErrorOverlay extends HTMLElement {
  constructor(message) {
    super();
    console.error(message);
  }
}
`;
  return {
    name: 'stub-vite-hmr-client',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if ((req.url || '').split('?')[0] !== '/@vite/client') return next();
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(stub);
      });
    },
  };
}

function devInlineSourcemapStripPlugin(): Plugin {
  return {
    name: 'dev-inline-sourcemap-strip',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((_req, res, next) => {
        const origEnd = res.end.bind(res);
        // Strip 9+ MB of base64 inline sourcemaps in dev preview so mobile Chrome iframes stay well under renderer RAM limits.
        res.end = function patchedEnd(
          this: typeof res,
          chunk?: unknown,
          encoding?: unknown,
          cb?: unknown
        ) {
          const contentType = String(res.getHeader('content-type') || '');
          const hasEncoding = Boolean(
            res.getHeader('content-encoding') || res.getHeader('transfer-encoding')
          );
          const isJsOrCss =
            contentType.includes('javascript') || contentType.includes('text/css');
          if (!hasEncoding && isJsOrCss && (typeof chunk === 'string' || Buffer.isBuffer(chunk))) {
            const rawText = typeof chunk === 'string' ? chunk : chunk.toString('utf8');
            if (rawText.includes('sourceMappingURL=')) {
              const stripped = stripDevSourceMapTrailer(rawText);
              if (stripped !== rawText) {
                const byteLen = Buffer.byteLength(stripped, 'utf8');
                if (!res.headersSent) {
                  res.setHeader('Content-Length', String(byteLen));
                }
                if (typeof encoding === 'function') {
                  return origEnd(stripped, encoding as () => void);
                }
                if (typeof cb === 'function') {
                  return origEnd(stripped, (encoding as BufferEncoding) || 'utf8', cb as () => void);
                }
                return origEnd(stripped, 'utf8');
              }
            }
          }
          if (typeof encoding === 'function') {
            return origEnd(chunk as string | Buffer, encoding as () => void);
          }
          if (typeof cb === 'function') {
            return origEnd(
              chunk as string | Buffer,
              encoding as BufferEncoding,
              cb as () => void
            );
          }
          if (encoding !== undefined) {
            return origEnd(chunk as string | Buffer, encoding as BufferEncoding);
          }
          return origEnd(chunk as string | Buffer);
        } as typeof res.end;
        next();
      });
    },
  };
}

function devLucideDirectImportPlugin(): Plugin {
  const rootDir = import.meta.dirname;
  let iconMapPromise: Promise<Map<string, string>> | null = null;

  async function loadLucideIconMap(): Promise<Map<string, string>> {
    const map = new Map<string, string>();
    try {
      const candidatePaths = [
        path.resolve(rootDir, 'node_modules/lucide-react/dist/esm/lucide-react.mjs'),
        path.resolve(rootDir, 'node_modules/lucide-react/dist/esm/lucide-react.js'),
      ];
      let barrel = '';
      for (const barrelPath of candidatePaths) {
        try {
          barrel = await fs.readFile(barrelPath, 'utf8');
          if (barrel) break;
        } catch {
          // Try next lucide-react ESM entry extension
        }
      }
      if (!barrel) return map;
      const lineRe = /export\s*\{([^}]+)\}\s*from\s*['"]\.\/icons\/([^'"]+)['"]/g;
      let match: RegExpExecArray | null;
      while ((match = lineRe.exec(barrel)) !== null) {
        const specBlock = match[1];
        const iconFile = match[2];
        const parts = specBlock.split(',');
        for (const part of parts) {
          const aliasMatch = part.trim().match(/^default\s+as\s+([A-Za-z0-9_$]+)$/);
          if (aliasMatch) {
            map.set(aliasMatch[1], `lucide-react/dist/esm/icons/${iconFile}`);
          }
        }
      }
    } catch {
      // Fallback gracefully to barrel import if lucide-react ESM layout changes
    }
    return map;
  }

  return {
    name: 'dev-lucide-direct-import',
    apply: 'serve',
    enforce: 'pre',
    async transform(code, id) {
      if (id.includes('node_modules') || !code.includes('lucide-react')) {
        return null;
      }
      if (!/\.(?:[cm]?tsx?|[cm]?jsx?)(?:\?.*)?$/.test(id)) {
        return null;
      }
      if (!iconMapPromise) {
        iconMapPromise = loadLucideIconMap();
      }
      const iconMap = await iconMapPromise;
      if (iconMap.size === 0) return null;

      let changed = false;
      const rewritten = code.replace(
        /import\s*(type\s+)?\{([^}]+)\}\s*from\s*['"]lucide-react['"]\s*;?/g,
        (fullMatch, isTypeOnly: string | undefined, specifiersBlock: string) => {
          if (isTypeOnly) return fullMatch;
          const directLines: string[] = [];
          const fallbackSpecifiers: string[] = [];

          for (const rawSpec of specifiersBlock.split(',')) {
            const spec = rawSpec.trim();
            if (!spec) continue;
            if (/^type\s+/.test(spec)) {
              fallbackSpecifiers.push(spec);
              continue;
            }
            const asMatch = spec.match(/^([A-Za-z0-9_$]+)(?:\s+as\s+([A-Za-z0-9_$]+))?$/);
            if (!asMatch) {
              fallbackSpecifiers.push(spec);
              continue;
            }
            const importedName = asMatch[1];
            const localName = asMatch[2] || importedName;
            const directPath = iconMap.get(importedName);
            if (directPath) {
              directLines.push(`import ${localName} from '${directPath}';`);
            } else {
              fallbackSpecifiers.push(spec);
            }
          }

          if (directLines.length === 0) return fullMatch;
          changed = true;
          if (fallbackSpecifiers.length > 0) {
            directLines.push(`import { ${fallbackSpecifiers.join(', ')} } from 'lucide-react';`);
          }
          return directLines.join('\n');
        }
      );

      return changed ? { code: rewritten, map: null } : null;
    },
  };
}

function devServiceWorkerCleanupPlugin(): Plugin {
  const selfDestructSw = `
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    await self.registration.unregister();
    const clientsList = await self.clients.matchAll({ type: 'window' });
    for (const client of clientsList) {
      client.postMessage({ type: 'DEV_SW_UNREGISTERED' });
    }
  })());
});
`;
  return {
    name: 'dev-sw-cleanup',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0] || '';
        if (url.endsWith('/dev-sw.js') || url.endsWith('/sw.js')) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(selfDestructSw);
          return;
        }
        if (url.endsWith('/version.json') || url.endsWith('/status.json')) {
          res.setHeader('Cache-Control', 'no-store, max-age=0');
        }
        next();
      });
    },
  };
}

function importFolderGuardPlugin(): Plugin {
  const importRoot = path.resolve(import.meta.dirname, 'import') + path.sep;
  return {
    name: 'import-folder-isolation-guard',
    resolveId(source, importer) {
      if (
        source.startsWith('/import/') ||
        source === '/import' ||
        source.startsWith('@/import/')
      ) {
        throw new Error(
          `Blocked import from protected /import/ folder ("${source}"). Reading is allowed, but executing or bundling /import/ requires explicit confirmation.`
        );
      }
      if (importer && source.startsWith('.')) {
        const resolved = path.resolve(path.dirname(importer), source);
        if (resolved.startsWith(importRoot)) {
          throw new Error(
            `Blocked import from protected /import/ folder ("${source}"). Reading is allowed, but executing or bundling /import/ requires explicit confirmation.`
          );
        }
      }
      return null;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0] || '';
        if (url === '/import' || url.startsWith('/import/')) {
          res.statusCode = 403;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Forbidden: /import/ is read-only and cannot be served or executed without confirmation.');
          return;
        }
        next();
      });
    },
  };
}

/**
 * Writes `dist/build.json` with the entry chunk this build actually emitted.
 *
 * The Settings page compares its own `import.meta.url` against this file to say whether the copy
 * the browser is running is still the one the server serves (IMP-310). The file is left out of the
 * Workbox precache glob on purpose: a cached answer would let a stale copy claim to be current.
 * Build only (`apply: 'build'`), so `npm run dev` keeps serving a single in-memory graph.
 */
function buildManifestPlugin(): Plugin {
  return {
    name: 'emit-build-manifest',
    apply: 'build',
    async generateBundle(_options, bundle) {
      const entry = Object.values(bundle).find(
        (output) => output.type === 'chunk' && output.isEntry
      );
      if (!entry || entry.type !== 'chunk') return;

      let appVersion: string | null = null;
      try {
        const raw = await fs.readFile(path.resolve(process.cwd(), 'public/version.json'), 'utf8');
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && 'appVersion' in parsed) {
          const candidate = (parsed as { appVersion?: unknown }).appVersion;
          appVersion = typeof candidate === 'string' ? candidate : null;
        }
      } catch {
        // version.json is optional here; the stamp falls back to the compiled version.
      }

      this.emitFile({
        type: 'asset',
        fileName: 'build.json',
        source: JSON.stringify(
          { entry: entry.fileName, appVersion, builtAt: new Date().toISOString() },
          null,
          2
        ),
      });
    },
  };
}

function oldFolderGuardPlugin(): Plugin {
  const oldRoot = path.resolve(import.meta.dirname, 'old') + path.sep;
  return {
    name: 'old-folder-isolation-guard',
    resolveId(source, importer) {
      if (
        source.startsWith('/old/') ||
        source === '/old' ||
        source.startsWith('@/old/')
      ) {
        throw new Error(
          `Blocked import from inactive /old/ folder ("${source}"). /old/ contains inactive code and old versions excluded from runtime.`
        );
      }
      if (importer && source.startsWith('.')) {
        const resolved = path.resolve(path.dirname(importer), source);
        if (resolved.startsWith(oldRoot)) {
          throw new Error(
            `Blocked import from inactive /old/ folder ("${source}"). /old/ contains inactive code and old versions excluded from runtime.`
          );
        }
      }
      return null;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0] || '';
        if (url === '/old' || url.startsWith('/old/')) {
          res.statusCode = 403;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Forbidden: /old/ contains inactive code and old versions excluded from runtime.');
          return;
        }
        next();
      });
    },
  };
}

/**
 * Emits the per-screen pages into `dist/` once the shell is written.
 *
 * `writeBundle` runs before every `closeBundle`, which is where vite-plugin-pwa globs `dist/`
 * for the precache list, so the twelve pages are in the offline cache on the first install
 * instead of being appended after it.
 */
function prerenderPlugin(): Plugin {
  let distDir = path.resolve('dist');
  let identity = resolveSiteIdentity();
  return {
    name: 'prerender-crawl-surface',
    apply: 'build',
    configResolved(config) {
      distDir = path.resolve(config.root, config.build.outDir);
      // Mirror `siteIdentityPlugin` exactly: a CLI `--base` is a deployment target; Vite's own `/`
      // default is not, so the homepage in `package.json` decides the public address.
      const explicitBase = readCliBase() ?? (config.base === '/' ? undefined : config.base);
      identity = resolveSiteIdentity({ rootDir: config.root, base: explicitBase });
    },
    async writeBundle() {
      await emitPrerenderedPages({ distDir, identity });
    },
  };
}

export default defineConfig(() => {
  // Hardcoded '/' keeps AI Studio from prompting for VITE_BASE_PATH (IMP-008).
  // GitHub Pages subpath builds run via Bun in .github/workflows/deploy-pages.yml passing `--base=...` on CLI.
  const basePath = '/';

  return {
    base: basePath,
    plugins: [
      devLucideDirectImportPlugin(),
      devInlineSourcemapStripPlugin(),
      stripViteHmrClientPlugin(),
      stubViteHmrClientPlugin(),
      react(),
      tailwindcss(),
      importFolderGuardPlugin(),
      oldFolderGuardPlugin(),
      omitHiddenScreensPlugin(),
      omitHiddenPayloadsPlugin(),
      buildManifestPlugin(),
      devServiceWorkerCleanupPlugin(),
      promptsDirectoryPlugin(),
      siteIdentityPlugin(),
      prerenderPlugin(),
      cspMetaPlugin(),
      VitePWA({
        registerType: 'prompt',
        // A `share_target` with `method: POST` cannot be answered by a generated Workbox worker, so
        // the offline worker is hand-written in `src/sw.ts` and Workbox only injects the precache
        // manifest into it. `rollupFormat: 'iife'` keeps it a classic script, so registration stays
        // the same call the app already makes.
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        injectManifest: {
          rollupFormat: 'iife',
          globPatterns: ['**/*.{js,css,html,ico,png,svg,wasm,woff,woff2}'],
          // Install-UI screenshots are shipped but never fetched by the app, so they are not precached.
          // The diagnostics ledger is excluded on purpose: it is ~700 KiB of prose that only the
          // developer panel reads, and it is fetched and cached on first online open instead
          // (`src/sw.ts` routes it CacheFirst). Owner decision 2026-11-29, reversing IMP-088.
          globIgnores: [
            'screenshots/**',
            'social-card.png',
            // iOS launch plates: the system fetches one of them while the installed app starts, the
            // app itself never does, so precaching nine plate-sized PNGs would cost the install
            // budget for a picture the service worker can never serve anything from.
            'splash/**',
            // The OCR engine (worker + WASM core + English data, ~6.8 MiB) is fetched on first scan
            // and kept by the `ocr-engine` CacheFirst route in `src/sw.ts`; precaching it would make
            // every visitor download a feature most never open.
            'ocr/**',
            '**/improvement-registry-*.js',
            '**/rationales-*.js',
            '**/ledger-prose-*.js',
          ],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        },
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pedigree-192x192.png',
          'pedigree-512x512.png',
          'pedigree-maskable-512x512.png',
        ],
        manifest: {
          id: './',
          name: 'Pedigree',
          short_name: 'Pedigree',
          lang: 'en-US',
          // One sentence for every description surface (meta, OG, Twitter, JSON-LD, manifest): five
          // different phrasings split the entity across names nothing matches on.
          description:
            'Free, open-source, offline-first multi-species livestock registry, pedigree generator, chore manager, and Wright COI genetics lab. Works 100% offline with local SQLite.',
          theme_color: '#141814',
          background_color: '#141814',
          display: 'standalone',
          // Installed Android/desktop launches reuse the running window instead of stacking duplicates.
          // Long-press targets on an installed app. Each url uses the same `?route=` deep link the
          // QR codes already emit, so a shortcut lands on a workspace instead of the landing screen.
          shortcuts: [
            {
              name: 'Open dashboard',
              short_name: 'Dashboard',
              url: './?route=dashboard',
              icons: [{ src: 'pedigree-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Open herd',
              short_name: 'Herd',
              url: './?route=herd',
              icons: [{ src: 'pedigree-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Import or export',
              short_name: 'Files',
              url: './?route=importExport',
              icons: [{ src: 'pedigree-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
          ],
          // "Open with" for a backup file. The action is the same `?route=` deep link the shortcuts
          // use, so a launch lands on the import hub, which subscribes to the incoming-file port.
          file_handlers: [
            {
              action: './?route=importExport',
              accept: {
                'application/json': ['.json'],
                'application/zip': ['.zip'],
                'application/vnd.sqlite3': ['.sqlite', '.sqlite3', '.db'],
              },
            },
          ],
          // The system share sheet can post a backup file straight to the app; the service worker
          // parks it in the shared inbox (`src/domain/shareTargetInbox.ts`) and redirects to the hub.
          share_target: {
            action: './?route=importExport',
            method: 'POST',
            enctype: 'multipart/form-data',
            params: {
              files: [
                {
                  name: 'files',
                  accept: [
                    'application/json',
                    'application/zip',
                    'application/vnd.sqlite3',
                    'application/octet-stream',
                  ],
                },
              ],
            },
          },
          // Captures of the running app (not artwork): the install UI shows what the user is installing.
          screenshots: [
            {
              src: 'screenshots/app-narrow.png',
              sizes: '750x1334',
              type: 'image/png',
              form_factor: 'narrow',
              label: 'Workspace hub with the species switcher',
            },
            {
              src: 'screenshots/app-wide.png',
              sizes: '1280x720',
              type: 'image/png',
              form_factor: 'wide',
              label: 'The same workspace on a desktop window',
            },
          ],
          display_override: ['standalone'],
          launch_handler: { client_mode: 'navigate-existing' },
          // Installed-app links (QR codes, shortcut urls) stay inside the app instead of a browser tab.
          handle_links: 'preferred',
          orientation: 'any',
          scope: './',
          start_url: './',
          icons: [
            {
              src: 'pedigree-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'pedigree-512x512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: 'pedigree-maskable-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: 'pedigree-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },

        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
        '@engine': path.resolve(import.meta.dirname, 'src/engine'),
        '@features': path.resolve(import.meta.dirname, 'src/features'),
        '@app': path.resolve(import.meta.dirname, 'src/app'),
        '@domain': path.resolve(import.meta.dirname, 'src/domain'),
      },
    },
    optimizeDeps: {
      entries: ['index.html'],
      exclude: ['lucide-react'],
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-dev-runtime',
        'react/jsx-runtime',
        'fflate',
        'sql.js',
      ],
    },
    build: {
      reportCompressedSize: false,
      target: ['es2018', 'chrome68', 'safari12', 'firefox63', 'edge79'],
      cssTarget: ['chrome68', 'safari12', 'firefox63', 'edge79'],
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 30,
              },
              {
                name: 'vendor-icons',
                test: /[\\/]node_modules[\\/]lucide-react[\\/]/,
                priority: 25,
              },
              {
                name: 'vendor-sql',
                test: /[\\/]node_modules[\\/]sql\.js[\\/]/,
                priority: 20,
              },
              {
                name: 'vendor-zip',
                test: /[\\/]node_modules[\\/]fflate[\\/]/,
                priority: 15,
              },
              {
                // The `sqlite*` helper modules live in the chunk of the adapter that calls them.
                // Left on their own they landed in `pedigreeAppWiring`, while `webSqliteAdapter`
                // (grouped here) imported six of them and `opfsStorage` imported
                // `sqliteIdbPersistence` — a `storage-sqlite -> pedigreeAppWiring` edge whose return
                // leg is `pedigreeAppWiring -> webSqliteAdapter`, i.e. a two-chunk cycle nothing in
                // the modules justifies. Same bytes, one chunk, no behaviour change: the IMP-274
                // `htmlDocument` precedent (structural-debt handoff, sqlite grouping row).
                name: 'storage-sqlite',
                test: /[\\/]src[\\/]storage[\\/](webSqliteAdapter|webSqliteEntityWrites|webSqlitePhotoReads|webSqliteRuntime|webSqliteSchema|opfsStorage|opfsTempStream|sqliteIdbPersistence|sqliteMutationHelpers|sqliteRowMappers|sqliteRowWriters|sqliteSchema|sqliteSnapshotReaders)\.ts$|[\\/]src[\\/]engine[\\/]storage[\\/]storageAdapter\.interface\.ts$/,
                includeDependenciesRecursively: false,
                priority: 14,
              },
              {
                // The engine cross-tab lock belongs with the sync channels: removing the IndexedDB
                // migration hop (IMP-257) left `@engine/storage/crossTabSync` in its own chunk and
                // rebuilt a crossTabSync <-> offThreadWorkerClient <-> storage-sqlite <-> storage-sync
                // cycle that the frozen ratchet refuses as new.
                name: 'storage-sync',
                test: /[\\/]src[\\/](?:storage[\\/](?:localSyncChannels|cloudAppFolderSync|passphraseCrypto)|engine[\\/]storage[\\/]crossTabSync)\.ts$/,
                includeDependenciesRecursively: false,
                priority: 13,
              },
              {
                name: 'domain-backups',
                test: /[\\/]src[\\/]domain[\\/](syncAndExports|backupVault)\.ts$/,
                includeDependenciesRecursively: false,
                priority: 12,
              },
              {
                // `engine/render/htmlDocument` is the shared page shell for the 21 export builders.
                // It is grouped here on purpose: two boot-resident exporters import it, so a
                // standalone shared module would become a 32nd boot chunk (+1 KiB) for ~700 bytes
                // of string building. Grouping keeps boot at 31 chunks / 1,190 KiB.
                //
                // `app/ModuleHider` (and the `appConfig.interface` it re-exports) is here for the
                // same reason (IMP-285/IMP-286): the shell reads
                // `isAppRouteEnabled` and the lazy Admin chart reads `APP_MODULES` from it, so two
                // importers in different chunks made rolldown hoist the registry into its own chunk
                // and count it as a 32nd boot chunk for bytes boot already loads. Grouping puts the
                // registry in a chunk boot pays for anyway; hiding a module still costs nothing.
                name: 'domain-foundations',
                //
                // `domain/animalConflicts` is here too (IMP-307): `dataHealthCheck` (in this group)
                // imports it and it imports `domain/models`, so leaving its placement to the
                // automatic chunker produced a `animalConflicts <-> domain-foundations` cycle the
                // ratchet rejected. Grouping the members is the fix the ratchet asks for.
                // `app/moduleHiderIds` joins the same group: the boot shell imports `ModuleHider`
                // and the lazy Admin chart imports `adminModuleReference`, which reads the leaf, so
                // left alone rolldown gave the leaf its own chunk — a 31st boot chunk (+2 KiB) for
                // ids boot already loads (IMP-320, build-time hidden omission).
                // `domain/taskMaster` is grouped here rather than left where the components use it:
                // `sampleData` (in this group) imports it for the seeded chores, so a standalone
                // chunk made `domain-foundations -> index` — 13 allowlisted cycles on one import,
                // with the return leg 26 imports into `models`. Same bytes, one chunk; the seeding
                // action stays where it is (structural-debt handoff, sampleData row).
                //
                // `journal`, `judgeNotebook` and `mileageTaxLog` join for the repair path: their
                // record normalizers are what `dataHealthCheck` (in this group) calls, so leaving
                // them out built `domain-foundations <-> judgeNotebook` and `<-> mileageTaxLog`.
                // All three are boot chunks already — the same bytes, three fewer chunk requests,
                // and no normalizer definition is split or duplicated.
                //
                // `domain/backupStatus` joins because `storage/opfsStorage` (storage-sqlite) imports
                // `hasNonTestingWorkspaceData`, and the module otherwise landed in
                // `pedigreeAppWiring` — one import that made the two chunks import each other.
                //
                // `domain/cloudAppFolderSync` is the pure half of the cloud-sync transport. It is a
                // domain module, so it belongs here rather than being moved up into `app/`; grouping
                // it stops `storage/cloudAppFolderSync` (storage-sync) reaching into the entry chunk.
                test: /(?:^|[\\/])src[\\/]domain[\\/](models|sampleData|geneticsEngine|pedigreeCalculator|dataHealthCheck|animalConflicts|taskMaster|journal|judgeNotebook|mileageTaxLog|backupStatus|cloudAppFolderSync)\.ts$|(?:^|[\\/])src[\\/]engine[\\/]render[\\/]htmlDocument\.ts$|(?:^|[\\/])src[\\/]engine[\\/]primitives[\\/]appConfig\.ts$|(?:^|[\\/])src[\\/]app[\\/](?:ModuleHider|moduleHiderIds|appConfig\.interface)\.ts$/,
                includeDependenciesRecursively: false,
                priority: 11,
              },
              {
                // The prompt corpus is prose data, not code: `PromptsDirectoryScreen` inlines
                // every `/prompts/**/*.md` raw through one eager `import.meta.glob`. Left in that
                // screen's chunk it counted as code, so each preflight prompt addition pushed the
                // largest-chunk budget up (586 KiB after the 2026-12-02 preflight additions).
                // Named `prompts-prose` so the `dataChunks` prefix match in
                // `scripts/verify-chunk-graph.ts` takes it out of `largestChunkKiB` and `precacheKiB`
                // and caps it by a ceiling derived from the markdown source it renders.
                name: 'prompts-prose',
                test: /(?:^|[\\/])prompts[\\/].*\.md(?:\?|$)/,
                includeDependenciesRecursively: false,
                priority: 14,
              },
              {
                // Every entry part is its own lazily-loaded chunk: the ledger's prose grows with
                // each registry entry, and one shared chunk put all of that growth on the largest
                // chunk, forcing a budget raise per entry. Parts import only `types`, which is
                // erased, so a part chunk cannot form a runtime cycle.
                name: 'improvement-registry-part-01',
                test: /[\\/]src[\\/]domain[\\/]improvements[\\/]registry-part-01\.ts$/,
                includeDependenciesRecursively: false,
                priority: 14,
              },
              {
                name: 'improvement-registry-part-02',
                test: /[\\/]src[\\/]domain[\\/]improvements[\\/]registry-part-02\.ts$/,
                includeDependenciesRecursively: false,
                priority: 14,
              },
              {
                name: 'improvement-registry-part-03',
                test: /[\\/]src[\\/]domain[\\/]improvements[\\/]registry-part-03\.ts$/,
                includeDependenciesRecursively: false,
                priority: 14,
              },
              {
                name: 'improvement-registry-part-04',
                test: /[\\/]src[\\/]domain[\\/]improvements[\\/]registry-part-04\.ts$/,
                includeDependenciesRecursively: false,
                priority: 14,
              },
              {
                name: 'improvement-registry-part-05',
                test: /[\\/]src[\\/]domain[\\/]improvements[\\/]registry-part-05\.ts$/,
                includeDependenciesRecursively: false,
                priority: 14,
              },
              {
                // `summary`, `userIntent` and `restorePlaybook` for the per-file entries, in one
                // lazily-imported chunk (IMP-373). Named `ledger-prose` on purpose: the
                // `dataChunks` budget matches by name prefix, so a name starting with
                // `improvement-registry` would count this prose against the registry ceiling that
                // the split exists to keep flat. The chunk is precache-ignored like `rationales`.
                name: 'ledger-prose',
                test: /[\\/]src[\\/]domain[\\/]improvements[\\/]prose[\\/]/,
                includeDependenciesRecursively: false,
                priority: 14,
              },
              {
                // The facade, its types, `ledgerContract` and the per-entry modules in
                // `improvements/entries/` stay together: splitting the facade itself produced a
                // chunk pair that threw "not iterable" at init, and letting the entries fall out
                // as an unmatched dependency cost a new chunk plus a precache entry for three
                // small files (IMP-300). The five part chunks hang off this one as ordinary static
                // imports. Rationale prose stays in its own lazily-imported chunk on purpose.
                name: 'improvement-registry',
                test: /[\\/]src[\\/]domain[\\/](improvementRegistry\.ts$|improvements[\\/](?:types|topics)\.ts$|improvements[\\/]entries[\\/]|ledgerContract\.ts$)/,
                includeDependenciesRecursively: false,
                priority: 10,
              },
            ],
          },
        },
      },
    },
    worker: {
      format: 'es' as const,
    },
    server: {
      host: '0.0.0.0',
      // Configurable so the same checkout can run beside another dev server (or in a sandbox that
      // already holds 3000) without any code change: `PORT=4321 npm run dev`.
      port: Number.parseInt(process.env.PORT ?? '', 10) || 3000,
      // No blanket host allow: localhost is permitted by default and extra preview hosts are
      // admitted per process through `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS`.
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', 'import', 'import/**', 'old', 'old/**'],
      },
      // HMR, WebSocket server, and file watching are hardcoded disabled to prevent preview flickering,
      // mobile iframe reload loops, and AI Studio env-var prompts (production/Pages builds are unaffected).
      hmr: false,
      ws: false as const,
      watch: null,
    },
  };
});
