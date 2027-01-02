/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds and serves the web app, including the offline install and the site's address tokens.
 * PART 2 — FOR AI / DEVELOPERS: Vite + PWA + Tailwind build config; injects the SITE tokens from scripts/siteIdentity.ts and emits the prompts catalog manifest.
 */

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { existsSync, readFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { buildIdentityLabel, readBuildIdentity, type BuildIdentity } from './scripts/buildIdentity.ts';
import { BUILD_CSS_TARGETS, BUILD_SYNTAX_TARGETS } from './scripts/buildTargets.ts';
import { emitPrerenderedPages } from './scripts/prerender.ts';
import {
  isDevPreviewRepo,
  resolveSiteIdentity,
  siteIdentityPlugin,
} from './scripts/siteIdentity.ts';
import { cspMetaPlugin } from './scripts/vite-plugin-csp.ts';
import { llmsAlternateLinkPlugin } from './scripts/vite-plugin-llms-alternate.ts';
import { omitHiddenScreensPlugin } from './scripts/vite-plugin-omit-hidden-screens.ts';
import { keeperCssSourcesPlugin } from './scripts/vite-plugin-keeper-css-sources.ts';
import { omitHiddenPayloadsPlugin } from './scripts/vite-plugin-omit-hidden-payloads.ts';
import { minifyBootAssetsPlugin } from './scripts/vite-plugin-minify-boot-assets.ts';
import { bootMapPlugin } from './scripts/vite-plugin-boot-map.ts';
import { promptsProsePlugin } from './scripts/vite-plugin-prompts-prose.ts';
import { sharedArchiveWorkerPlugin } from './scripts/vite-plugin-shared-archive-worker.ts';
import { sharedMapDepsPlugin } from './scripts/vite-plugin-shared-map-deps.ts';
import { runtimeCacheManifestPlugin } from './scripts/vite-plugin-runtime-cache-manifest.ts';
import { teamworkDocsPlugin } from './scripts/vite-plugin-teamwork-docs.ts';
import { leanInternalsPlugin } from './scripts/vite-plugin-lean-internals.ts';
import { VITE_HMR_CLIENT_STUB_SOURCE } from './src/app/devHmrClientStub.ts';
import { buildPromptsCatalogManifest } from './src/domain/promptsCatalog.ts';
import { DEEP_LINKABLE_ROUTE_NAMES } from './src/domain/deepLinkRoutes.ts';
import { routeSlugFor } from './src/domain/routePaths.ts';

/**
 * The hosts the built-app preview server (`npm run preview`) may answer for.
 *
 * Preview hostnames change per sandbox, so none is hardcoded: `PREVIEW_ALLOWED_HOSTS` (comma or
 * space separated) wins, then the gitignored `.preview-hosts` file. Only named hosts are admitted —
 * never a blanket allowlist. Without either source the server stays reachable from localhost only,
 * which is what Vite already does.
 */
function previewAllowedHosts(): string[] {
  const fromEnv = process.env.PREVIEW_ALLOWED_HOSTS?.trim();
  const text =
    fromEnv ?? (existsSync('.preview-hosts') ? readFileSync('.preview-hosts', 'utf8') : '');
  const hosts = text
    .split(/[\s,]+/)
    .map((host) => host.trim())
    .filter(Boolean);
  // Lean AI Studio dev repos carry `.ai-studio-slim-meta.json`; admitting `.run.app` here lets
  // first boot serve the preview iframe without a manual `.preview-hosts` file, while keeping the
  // home repo unchanged and preserving the array shape for `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS`.
  if (existsSync('.ai-studio-slim-meta.json') && !hosts.includes('.run.app')) {
    hosts.push('.run.app');
  }
  return hosts;
}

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
        // The preflight step library (and its gitignored sweep reports) is tooling for a sweep,
        // not published keeper prompts: it stays out of the Prompts Directory manifest.
        if (relativePath === 'prompts/preflight/uni') return;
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

/**
 * Minifies the built index.html before the CSP hashes are added: comments and layout whitespace
 * cost about 4 KiB of the precached install bundle. Script, style, pre and textarea blocks stay
 * byte-for-byte, so the inline boot guard and its CSP hash do not change.
 */
function minifyBuiltHtmlPlugin(): Plugin {
  return {
    name: 'pedigree:minify-built-html',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        return html
          .split(/(<(?:script|style|pre|textarea)\b[^>]*>[\s\S]*?<\/(?:script|style|pre|textarea)>)/i)
          .map((part, index) =>
            index % 2 === 1
              ? part
              : part
                  // Keep the prerender markers: `prerenderPlugin` reads them from the emitted shell.
                  .replace(/<!--(?!\s*PRERENDER_)[\s\S]*?-->/g, '')
                  .replace(/\s+/g, ' ')
          )
          .join('')
          .trim();
      },
    },
  };
}

function stripDevSourceMapTrailer(text: string): string {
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
  const stub = VITE_HMR_CLIENT_STUB_SOURCE;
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
/**
 * Drops the sqlite-wasm OPFS async proxy asset when no emitted chunk references it. Vite emits the
 * proxy as a side effect of transforming the lazy pool driver even when the driver chunk itself is
 * tree-shaken out (S2 wires the driver into the adapter ladder, which is dormant in this build); an
 * unreferenced proxy would add a chunk and miss the unchanged chunk-count ceiling. When a later build
 * keeps the driver chunk, its reference keeps the proxy asset.
 */
function dropUnreferencedSqliteProxyAssetPlugin(): Plugin {
  return {
    name: 'drop-unreferenced-sqlite-proxy-asset',
    apply: 'build',
    generateBundle(_options, bundle) {
      const chunks = Object.values(bundle).filter((item) => item.type === 'chunk');
      for (const [fileName, output] of Object.entries(bundle)) {
        if (output.type !== 'asset') continue;
        const unreferencedProxy = /^assets\/sqlite3-opfs-async-proxy-.*\.js$/.test(fileName);
        // PREFLIGHT-WARTS R5: the unreferenced hashed @sqlite.org/sqlite-wasm binary is emitted as a
        // side effect too; the same-origin copy under `sqlite-wasm/` is the only one served, so an
        // unreferenced hashed copy is dead weight in the gzip total.
        const unreferencedWasm = /^assets\/sqlite3-.*\.wasm$/.test(fileName);
        if (!unreferencedProxy && !unreferencedWasm) continue;
        if (!chunks.some((chunk) => chunk.code.includes(fileName))) delete bundle[fileName];
      }
    },
  };
}

function buildManifestPlugin(): Plugin {
  return {
    name: 'emit-build-manifest',
    apply: 'build',
    async generateBundle(_options, bundle) {
      // PRECACHE-DEDUP-1 adds the archive worker as a second entry chunk; the build manifest still
      // names the app shell entry, never whichever entry chunk the bundle lists first.
      const entry = Object.values(bundle).find(
        (output) => output.type === 'chunk' && output.isEntry && output.name === 'index'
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
          {
            entry: entry.fileName,
            appVersion,
            builtAt: new Date().toISOString(),
            commit: buildIdentityLabel(readBuildIdentity()),
            dev: false,
          },
          null,
          2
        ),
      });
    },
  };
}

/**
 * Answers `/build.json` on the dev server with the commit that server is actually serving.
 *
 * A dev server emits no build, so without this the stamp can only say "dev" and reads as an
 * unresolved mismatch next to a deployed copy. This names the same identity a deployment does and
 * flags `dev: true`, so the stamp can label the surface instead of guessing.
 */
function devBuildManifestPlugin(identity: BuildIdentity): Plugin {
  return {
    name: 'serve-dev-build-manifest',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0] ?? '';
        if (!url.endsWith('/build.json')) {
          next();
          return;
        }
        void (async () => {
          let appVersion: string | null = null;
          try {
            const raw = await fs.readFile(
              path.resolve(process.cwd(), 'public/version.json'),
              'utf8'
            );
            const parsed: unknown = JSON.parse(raw);
            if (parsed && typeof parsed === 'object' && 'appVersion' in parsed) {
              const candidate = (parsed as { appVersion?: unknown }).appVersion;
              appVersion = typeof candidate === 'string' ? candidate : null;
            }
          } catch {
            // version.json is optional here; the stamp falls back to the compiled version.
          }
          const current = readBuildIdentity();
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(
            JSON.stringify(
              {
                entry: 'dev',
                dev: true,
                appVersion,
                builtAt: new Date().toISOString(),
                commit: buildIdentityLabel(identity),
                // The repo as it stands right now, read by the same helper as the page stamp so both
                // sides use the same 8-character identity. The banner in the shell compares this
                // with the commit compiled into the page, so a working tree that moved on since the
                // page was built shows "+dirty" instead of looking current.
                repoHead: current.commit,
                repoDirty: current.dirty,
              },
              null,
              2
            )
          );
        })();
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
      // Mirror `siteIdentityPlugin` exactly: the identity follows Vite's resolved base, the address
      // the build is served from, so a prerendered page's canonical cannot name another address.
      identity = resolveSiteIdentity({ rootDir: config.root, base: config.base });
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
  const identity = readBuildIdentity();
  // The owner's dev preview build, proved by `DEV_PAGES_REPO` naming this repository (the same proof
  // the robots policy and the Pages guard use). One value decides both halves of the module switch,
  // so the bundle and the omission plugin cannot disagree: the compiled `admin` word below, and
  // `devPreview` on the plugin. The keeper build is everything else — the live site, CI, a local
  // build — and it compiles and ships `MODULE_STATUS`' keeper word, `hidden`.
  const devPreview = isDevPreviewRepo();

  return {
    base: basePath,
    // The commit this surface runs, compiled into the bundle so the stamp can name it even when
    // `/build.json` cannot be fetched (offline, or a dev server before this existed).
    define: {
      'import.meta.env.VITE_BUILD_COMMIT': JSON.stringify(buildIdentityLabel(identity)),
      // The `admin` row of `MODULE_STATUS` in `src/app/moduleHiderIds.ts` reads this name; `typeof`
      // keeps a plain Node import safe, where it stays undefined and the build keeps `hidden`.
      __PEDIGREE_ADMIN_STATUS__: JSON.stringify(devPreview ? 'active' : 'hidden'),
    },
    plugins: [
      leanInternalsPlugin(),
      devBuildManifestPlugin(identity),
      devLucideDirectImportPlugin(),
      devInlineSourcemapStripPlugin(),
      stripViteHmrClientPlugin(),
      stubViteHmrClientPlugin(),
      react(),
      keeperCssSourcesPlugin({ devPreview }),
      tailwindcss(),
      importFolderGuardPlugin(),
      oldFolderGuardPlugin(),
      omitHiddenScreensPlugin({ devPreview }),
      omitHiddenPayloadsPlugin(),
      buildManifestPlugin(),
      runtimeCacheManifestPlugin(),
      dropUnreferencedSqliteProxyAssetPlugin(),
      // Records which source files each chunk holds, outside `dist/`, for `verify:hidden-boot`.
      bootMapPlugin(),
      devServiceWorkerCleanupPlugin(),
      promptsDirectoryPlugin(),
      siteIdentityPlugin(),
      llmsAlternateLinkPlugin(),
      prerenderPlugin(),
      minifyBuiltHtmlPlugin(),
      cspMetaPlugin(),
      minifyBootAssetsPlugin(),
      // The prompt corpus ships as one gzip payload instead of 712 KiB of inlined markdown: the
      // Prompts Directory inflates it when it opens. Data, not code — see `dataChunks` below.
      promptsProsePlugin(),
      sharedArchiveWorkerPlugin(),
      sharedMapDepsPlugin(),
      teamworkDocsPlugin({ devPreview }),
      VitePWA({
        registerType: 'prompt',
        // `src/main.tsx` imports `virtual:pwa-register`, so the plugin builds the registration
        // module itself and the page controls when an update takes over. Pin the script injection
        // off: `auto` can decide to inject `registerSW.js` when its module-load check races the
        // build's HTML pass, and the built-worker test forbids that injected registration script.
        injectRegister: false,
        // A `share_target` with `method: POST` cannot be answered by a generated Workbox worker, so
        // the offline worker is hand-written in `src/sw.ts` and Workbox only injects the precache
        // manifest into it. `rollupFormat: 'iife'` keeps it a classic script, so registration stays
        // the same call the app already makes.
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        injectManifest: {
          rollupFormat: 'iife',
          buildPlugins: {
            vite: [leanInternalsPlugin()],
          },
          // The worker reads `runtime-cache-names.json` from the precache at activate so the prune
          // works offline; one tiny entry buys per-entry retention of the visit caches.
          globPatterns: ['**/*.{js,css,html,ico,png,svg,wasm,woff,woff2}', 'runtime-cache-names.json'],
          // Install-UI screenshots are shipped but never fetched by the app, so they are not precached.
          globIgnores: [
            // Kim ruled on 2027-01-02 that the offline precache does not need the brand faces: they stay
            // self-hosted in public/fonts/, the page loads them while online, and offline the browser
            // falls back to its system fonts.
            'fonts/**',
            'screenshots/**',
            'social-card.png',
            // The static privacy page is opened online from Settings and About; it is not a screen
            // the offline app boots, so keeping it out of the precache leaves the install budget unchanged.
            'privacy.html',
            // The Windows shell's static print page and its script: only the Tauri print window
            // loads them, never the browser app, so they stay out of the precache and install budget.
            'desktop-print.html',
            'desktop-print.js',
            'desktop-sandbox-chooser.html',
            'desktop-sandbox-chooser.js',
            // iOS launch plates: the system fetches one of them while the installed app starts, the
            // app itself never does, so precaching nine plate-sized PNGs would cost the install
            // budget for a picture the service worker can never serve anything from.
            'splash/**',
            // PREFLIGHT-WARTS R5 budget trim: the Safari mask icon and the PNG favicons are
            // browser-chrome art fetched when online, never needed for an offline open, so they stay
            // out. `favicon.ico` stays in the precache: the browser asks for it on reload, and
            // OFFLINE-FAVICON-1 holds that request at the worker while Manual Offline Mode is on.
            'mask-icon.svg',
            'favicon-16x16.png',
            'favicon-32x32.png',
            // Install art the app never fetches at runtime: the home-screen and maskable icons are
            // read by the browser from the manifest when the user installs (online), and the iOS
            // touch icon only when a home-screen shortcut is added. The installed copy keeps the
            // OS icon after that, so they are not needed for an offline open. `pedigree-192x192.png`
            // stays: reminder notifications use it as their icon, and `notification-badge-72x72.png`
            // is their badge.
            'pedigree-512x512.png',
            'pedigree-maskable-192x192.png',
            'pedigree-maskable-512x512.png',
            'apple-touch-icon.png',
            // ADMIN-DEV-BULLETPROOF-1: Kim ruled on 2026-12-17 that Admin and Developer have to be
            // reachable even offline and after an update, because a rescue is impossible without
            // them. Her ruling overrides the earlier online-only rule for the Admin cluster
            // (AdminScreen, AdminWorkflowsScreen, HideModuleHelperPage, SuggestionsBacklogScreen,
            // PromptsDirectoryScreen and the child pages bundled into AdminScreen) and for the
            // Developer screen (DevelopmentRouteView and its tabs). They stay in the precache so a
            // stale or offline installed copy can open them; the unrelated hidden modules below
            // stay excluded.
            // The OCR engine (worker + WASM core + English data, ~6.8 MiB) is fetched on first scan
            // and kept by the `ocr-engine` CacheFirst route in `src/sw.ts`. Audit 17 checked
            // precaching it: the keeper build measures 4644 KiB against the 4655 KiB ceiling, so
            // even the 109 KiB worker alone breaks the budget. It stays out and works offline from
            // the first scan onward through the runtime cache.
            'ocr/**',
            // S1: the OPFS SAH-pool SQLite wasm binary is served same-origin from `public/sqlite-wasm/`
            // for the lazy pool driver. The driver is still unreachable at runtime, and the SQLite
            // binary the app does load (`assets/sql-wasm-*.wasm`, sql.js) is matched by the precache
            // glob already. The ~888 KiB binary stays out of the precache.
            'sqlite-wasm/**',
            // S5: the OPFS SAH-pool driver chunk and its @sqlite.org/sqlite-wasm payload load only
            // through `await import()` after the capability probe succeeds, so they stay out of the
            // service-worker precache (the syntax floor gate excludes this same chunk by name).
            'assets/sqliteOpfsVfsAdapter-*.js',
            // S2: the same lazy driver's sqlite-wasm payload assets are emitted under hashed
            // `assets/sqlite3-*` names, so they stay out of the precache too.
            'assets/sqlite3-*.wasm',
            'assets/sqlite3-opfs-async-proxy-*.js',
            // PRECACHE-DEDUP-1: the shared archive worker imports the backup archive chunk, so it
            // must be precached once for offline backup build, parse and import to work. It stays
            // a lazy chunk for the page but joins the worker's static offline dependency graph.
            // AI Studio sync lazy-only dialogs: reached only through dynamic import on demand,
            // so their code stays out of the install precache and is fetched on first use.
            'assets/HerdTidyWizardModal-*.js',
            'assets/QrCardScannerModal-*.js',
            'assets/QuickJumpDialog-*.js',
            // The breeding save (`logBreedingActionLazy-*.js`) stays IN the precache so a cold
            // start does not fetch app code and `Log Rabbit Breeding` saves offline; it remains
            // lazy-loaded. Cloud folder sync needs the network while it runs, so
            // `cloudAppFolderSync-*.js` stays out of the precache and is fetched on first use; this
            // frees the room the incoming-file panels need without moving any ceiling. Other
            // on-demand lazy-only helpers/tools never needed for an offline boot stay out:
            // fetched when used.
            'assets/cloudAppFolderSync-*.js',
            'assets/WipedStorageRecoveryModal-*.js',
            'assets/ShortcutsHelpDialog-*.js',
            'assets/CalendarIntegrationModals-*.js',
            'assets/photoMaintenance-*.js',
            'assets/vetDocsFolder-*.js',
            'assets/sampleSeedSnapshot-*.js',
            // The sample herd builder itself (`sample-tools`): only the sample-seed and sample-purge
            // actions load it through `await import()`, never an offline boot. Its sibling
            // `sampleSeedSnapshot` above is already out, so the whole sample path loads on first
            // use together.
            'assets/sample-tools-*.js',
            'assets/economicsLedger-*.js',
            'assets/closeKindlingCheckChoresLazy-*.js',
            // The Tasks Gantt chart (`SchedulerGantt-*.js`, two entries, about 44 KiB) stays IN the
            // precache: Tasks is a main-nav screen, and the Gantt toggle must open offline on a
            // fresh install without a prior online visit. It stays lazy-loaded; only its precache
            // came back.
            // WO-72 Before & After photo compare: the dialog is reached only through a dynamic
            // `import()` when Compare 2 Photos is pressed, so it stays out of the precache and is
            // fetched on first use; the gallery shows a plain message if that first load is offline.
            'assets/PhotoCompareDialog-*.js',
            // WO-80 foster-pairing picker and helper: loaded only through dynamic `import()` when the
            // litter outcome dialog opens or a foster count is typed, so this new chunk stays out of
            // the install precache and the foster feature finds its own room.
            'assets/FosterPairSection-*.js',
            // WO-81 saved medication/treatment presets: the preset strip and chips are lazy-loaded
            // (React.lazy + dynamic import) and only needed when a Health/Vet log or Bench entry is
            // open, so they stay off the precache and are fetched on first use.
            'assets/TreatmentPresetStrip-*.js',
            'assets/BenchTreatmentPresetChips-*.js',
            // WO-83 recurring chore templates, WO-85 printable Gantt sheet controls, T3-02d's
            // safe backup drill and T5-04a's Read Aloud control are lazy-loaded on first use
            // from one shared excluded chunk, so none reaches the precache.
            'assets/Px-*.js',
            // WO-75 owner fallback step 3: the deferred herd bulk/dialog chunk (Assign Cage, Set Status, Log Group Care, Sale Sheet, Compare two animals) was added on 2026-12-29 behind dynamic `import()` and React.lazy; it loads on first press of those dialogs, not on an offline boot, so it stays out of the precache and frees room for the memorial keepsake.
            'assets/HerdDeferredDialogs-*.js',
            // WO-86 health watch follow-up pin + OFFLINE-SURFACE-1 (2026-12-30): the Watch Closely
            // control and Health Watch card load through dynamic `import()` only when the keeper
            // presses `Show Health Watch` on the animal profile or Species Hub. Opening either
            // screen offline never imports this chunk; it stays out of the precache so the install
            // budget does not grow, and a press while offline leaves the screen in place.
            'assets/HealthWatchUi-*.js',
            // DEV-PRECACHE-ROOM-1 S1: StorageStressPage is a rarely opened admin stress tool loaded
            // lazily from AdminScreen. It is not needed for a cold offline rescue open, so it leaves
            // the precache and is cached on first online open via the on-demand-chunks route in sw.ts.
            'assets/StorageStressPage-*.js',
            // (re-land after merge-train false-positive skip)
            // WO-84 Today's Wrap-Up summary sheet: loaded only through dynamic `import()` from the
            // dashboard button, never on an offline boot, so this new chunk stays out of the
            // precache and adds no precache entry. WO-119's FeedRunListSheet rides in this same lazy
            // excluded chunk so it adds no chunk, no precache entry and no precache bytes.
            'assets/DailyBarnWrapUpSheet-*.js',
            // The PDF action loader is reached only through dynamic `import()` when a PDF export or Print Keepsake is pressed, so it stays out of the precache and is fetched on first use.
            'assets/pedigreePdfActions-*.js',
            // The Admin Simulate errors page is a dev-preview-only test tool, loaded lazily from
            // AdminScreen and never part of a keeper build. It is precached so the screen opens
            // cold offline in the dev preview; a keeper build omits the chunk whole.
            // The sync conflict harness is a dev-only tool behind `?devHarness=1`, not linked
            // from any screen. It is lazy-loaded on demand and never needed for an offline open,
            // so it stays out of the precache.
            'assets/SyncConflictHarnessPanel-*.js',
            // Service-worker registration glue is imported only when the app is online (offline
            // boot defers registration until the network returns), so the worker fetches it on
            // demand instead of every install carrying it in the precache.
            'assets/workbox-window.prod.es5-*.js',
            // The twelve prerendered screen pages (`<screen>/index.html`, written by
            // `scripts/prerender.ts`) exist so a crawler sees a real page at each address, and a
            // crawler is always online. They stay in the build and on the server; an installed copy
            // opens a screen through the precached landing shell instead (`respondToNavigation` in
            // `src/sw.ts` resolves the route from the path). Precaching them cost ~229 KiB of the
            // install budget on every device for text no offline open can read.
            // Both addresses the build writes: the route id (the legacy segment, kept as its own
            // page) and the published slug. Naming only the id let `import-export/index.html`
            // (18,885 B) reach the precache; naming only the slug would have let the legacy page in
            // instead. `importExport` is the one route where the two differ, so this list is exact.
            ...new Set(
              DEEP_LINKABLE_ROUTE_NAMES.flatMap((name) => [
                `${name}/index.html`,
                `${routeSlugFor(name)}/index.html`,
              ])
            ),
          ],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        },
        // No `includeAssets`: every icon it used to list is matched by `globPatterns` already, so
        // listing it again put the same six files in the precache twice — 43 KiB of the install
        // budget for a second copy of `icon.svg`, the two app icons and the maskable pair.
        // `includeManifestIcons` does the same for the manifest's four icons (the plugin's default
        // is `true`), so the glob keeps one copy of each and this keeps the second out.
        includeManifestIcons: false,

        manifest: {
          id: './',
          name: 'Free Pedigree Project',
          short_name: 'Free Pedigree Project',
          lang: 'en-US',
          // One sentence for every description surface (meta, OG, Twitter, JSON-LD, manifest): five
          // different phrasings split the entity across names nothing matches on.
          description:
            'Free, open-source, offline-first livestock registry and pedigree generator with Wright COI genetics. Works 100% offline.',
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
      alias: [
        { find: '@', replacement: path.resolve(import.meta.dirname, '.') },
        { find: /^@askkim\/pedigree-host\/domain\/(.+)$/, replacement: `${path.resolve(import.meta.dirname, 'src/domain')}/$1` },
      { find: /^@askkim\/offline-pwa-engine\/engine\/(.+)$/, replacement: `${path.resolve(import.meta.dirname, 'node_modules/@askkim/offline-pwa-engine/src/engine')}/$1` },
      { find: '@askkim/offline-pwa-engine/engine/primitives', replacement: path.resolve(import.meta.dirname, 'node_modules/@askkim/offline-pwa-engine/src/engine/primitives/index.ts') },
        { find: '@askkim/offline-pwa-engine/engine/render', replacement: path.resolve(import.meta.dirname, 'node_modules/@askkim/offline-pwa-engine/src/engine/render/htmlDocument.ts') },
        { find: '@engine/react', replacement: path.resolve(import.meta.dirname, 'node_modules/@askkim/offline-pwa-engine/src/utils') },
        { find: '@engine', replacement: path.resolve(import.meta.dirname, 'node_modules/@askkim/offline-pwa-engine/src/engine') },
        { find: '@features', replacement: path.resolve(import.meta.dirname, 'node_modules/@askkim/offline-pwa-engine/src/features') },
        {
          find: /^@utils\/(canvasUtils|comboboxListPlacement|comboboxNav|perfTiming|useAccessibleDialog|useActionNotice|useAsyncSubmitLock|useKeyboardInset|useVirtualWindow)$/,
          replacement: `${path.resolve(import.meta.dirname, 'node_modules/@askkim/offline-pwa-engine/src/utils')}/$1`,
        },
        { find: '@utils', replacement: path.resolve(import.meta.dirname, 'src/utils') },
        // Explicit file: on Windows `src/app` + `.tsx` resolves to `src/App.tsx` through the
        // case-insensitive filesystem, so the barrel alias must name `index.ts` directly.
        {
          find: /^@app$/,
          replacement: path.resolve(import.meta.dirname, 'src/app/index.ts'),
        },
        {
          find: /^@app\//,
          replacement: `${path.resolve(import.meta.dirname, 'src/app')}/`,
        },
        { find: '@domain', replacement: path.resolve(import.meta.dirname, 'src/domain') },
      ],
    },
    optimizeDeps: {
      entries: ['index.html'],
      exclude: [
        'lucide-react',
        '@askkim/offline-pwa-engine',
        '@askkim/pedigree-host',
        '@askkim/pedigree-admin',
        '@askkim/health-reference',
        '@askkim/binder',
        '@askkim/qr-codes',
        '@askkim/youth-4h-books',
        '@askkim/youth-ffa-books',
        '@askkim/wool',
        '@askkim/cages',
        '@askkim/care-log',
        '@askkim/pedigree-calendar',
        '@askkim/pedigree-charts',
        '@askkim/pedigree-crm',
        '@askkim/pedigree-economics',
        '@askkim/pedigree-elegs',
        '@askkim/pedigree-evans',
        '@askkim/pedigree-feed',
        '@askkim/pedigree-genetics',
        '@askkim/pedigree-growth',
        '@askkim/pedigree-herdboss',
        '@askkim/pedigree-journal',
        '@askkim/pedigree-judge',
        '@askkim/pedigree-reports',
        '@askkim/pedigree-shows',
        '@askkim/pwa-diagnostics',
        '@askkim/pwa-import-export',
        '@askkim/pedigree-bench',
        '@askkim/pedigree-cage-cards',
        '@askkim/pedigree-cards',
        '@askkim/pedigree-docs',
        '@askkim/pedigree-herdboss',
        '@askkim/pedigree-memo',
        '@askkim/pedigree-ownership',
        '@askkim/pedigree-sample-data',
        '@askkim/pedigree-tasks',
        '@askkim/pwa-cloud-sync',
        '@askkim/pwa-docs',
        '@askkim/pwa-p2p-sync',
      ],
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
      // The shared archive worker is emitted as a main-build chunk. Its dynamic imports must not
      // inject the page's module-preload <link> helper, because a worker has no document or window.
      modulePreload: {
        resolveDependencies(_filename, deps, context) {
          if (context.hostType === 'js' && /(?:^|[\\/])archiveAndImport\.worker-[^/]+\.js$/.test(context.hostId)) {
            return [];
          }
          return deps;
        },
      },
      reportCompressedSize: false,
      target: [...BUILD_SYNTAX_TARGETS],
      cssTarget: [...BUILD_CSS_TARGETS],
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                // T5-07a: the standalone 4-H/FFA project books screen is part of the economics plugin
                // and shares its editor and margins code with the Economics & Yields screen. Fold its
                // lazy wrapper, plugin screen, editor and margins into the existing EconomicsLedgerScreen
                // chunk so the audit build stays at its 156-chunk ceiling with no new chunk or entry.
                name: 'EconomicsLedgerScreen',
                test: /[\\/]src[\\/]components[\\/](?:EconomicsLedgerScreen|YouthProjectBooksScreen)\.tsx$|[\\/]node_modules[\\/]@askkim[\\/]pedigree-economics[\\/]src[\\/]/,
                includeDependenciesRecursively: false,
                priority: 42,
              },
              {
                name: 'ih',
                test: /[\\/]src[\\/](?:components[\\/]ColdStoreModal\.tsx|domain[\\/]coldStorePeek\.ts)$/,
                includeDependenciesRecursively: false,
                priority: 42,
              },
              {
                // The paper-pedigree OCR scanner and its PDF parser were the largest subtree inside
                // the lazy Import/Export hub chunk. They are reached only from that screen (never
                // the boot closure), so they load with it in their own chunk instead of inflating it.
                name: 'PedigreeOcrScannerPanel',
                test: /[\\/]src[\\/]components[\\/]PedigreeOcrScannerPanel\.tsx$|[\\/]src[\\/]domain[\\/]importers[\\/](?:pedigreeOcrLayoutAndPreview|pedigreeOcrParser|pdfScanExtractor)\.ts$|[\\/]src[\\/]storage[\\/]pedigreeOcrScanner\.ts$|[\\/]src[\\/]app[\\/]ports[\\/]pedigreeOcrScanner\.ts$|[\\/]node_modules[\\/]@askkim[\\/]offline-pwa-engine[\\/]src[\\/]engine[\\/]primitives[\\/]pdfDocumentExtractor\.ts$/,
                includeDependenciesRecursively: false,
                priority: 42,
              },
              {
                name: 'sv',
                test: /[\\/]src[\\/]app[\\/]pedigreeCalendarClient\.ts$|[\\/]src[\\/]node_modules[\\/]@askkim[\\/]offline-pwa-engine[\\/]src[\\/]features[\\/]google-calendar[\\/]googleCalendarTransport\.ts$/,
                includeDependenciesRecursively: false,
                priority: 42,
              },
              {
                name: 'br',
                test: /[\\/]src[\\/](?:domain[\\/](?:breedingCalendar|litterKitCount)\.ts|storage[\\/]weatherForecast\.ts)$/,
                includeDependenciesRecursively: false,
                priority: 42,
              },
              {
                // WO-119 feed-run checklist rides in the existing WO-84 lazy sheet chunk, which is
                // excluded from the service-worker precache; folding it here adds no chunk and no
                // precache entry in any build direction. WO-85's zero-import printable Gantt wall
                // sheet builder and controls ride here too, so they add no chunk, no static edge
                // and no precache byte either. T3-02d's safe backup drill rides here too: its only
                // imports (React and the already-loaded worker client) are already in this chunk.
                name: 'DailyBarnWrapUpSheet',
                test: /[\\/]src[\\/]components[\\/](?:DailyBarnWrapUpSheet|FeedRunListSheet|MorningBarnBriefingCard|hub[\\/]HubBackupSafeDrill)\.tsx$|[\\/]src[\\/]app[\\/]ports[\\/]voiceInput\.tsx$|[\\/]src[\\/]domain[\\/](?:feedShoppingList|dailyBarnWrapUp|morningBarnBriefing)\.ts$|[\\/]node_modules[\\/]@askkim[\\/]pedigree-feed[\\/]src[\\/](?:FeedRunListSheet|feedShoppingList)\.(?:tsx|ts)$|[\\/]node_modules[\\/]@askkim[\\/]care-log[\\/]src[\\/](?:plugin[\\/]src[\\/]domain[\\/])?withdrawalHoldPoster\.ts$/,
                includeDependenciesRecursively: false,
                priority: 42,
              },
              {
                // WO-85 printable Gantt wall sheet controls, T3-02d's safe backup drill and T5-04a's
                // Read Aloud control and port ride in the existing excluded lazy chunk for
                // RecurringChoreControls, so they add no chunk, no precache entry and a short
                // preload list.
                name: 'Px',
                test: /[\\/]src[\\/]components[\\/](?:tasksScreen[\\/]RecurringChoreControls|schedulerGantt[\\/]GanttPrintSheetButton|hub[\\/]HubBackupSafeDrill|ReadAloudControl)\.tsx$|[\\/]src[\\/](?:domain[\\/]ganttPrintSheet|storage[\\/]readAloud|app[\\/]ports[\\/]readAloud)\.ts$/,
                includeDependenciesRecursively: false,
                priority: 42,
              },
              {
                name: 'sg',
                test: /[\\/]src[\\/]domain[\\/](?:scheduler|p2pSyncProtocol)\.ts$/,
                includeDependenciesRecursively: false,
                priority: 42,
              },


              {
                name: 'BenchScreen',
                test: /[\\/]src[\\/]domain[\\/]bench\.ts$/,
                includeDependenciesRecursively: false,
                priority: 42,
              },
              {
                name: 'ai',
                test: /[\\/]src[\\/]domain[\\/]importedAnimalCompleteness\.ts$/,
                includeDependenciesRecursively: false,
                priority: 42,
              },
              {
                name: 'sc',
                test: /(?:[\\/]src[\\/]domain[\\/](?:shareablePedigreeCard|transferPacket|transferPacketCodec)\.ts|hidden-screen:ownershipLine)$/,
                includeDependenciesRecursively: false,
                priority: 43,
              },
              {
                name: 'cg',
                test: /[\\/]src[\\/]domain[\\/](?:carrierGenetics(?:\.ts|[\\/].*)|genetics[\\/](?:alleleInference|genotypeParsing|speciesSpecs)\.ts|geneticsEngine\.ts)$/,
                includeDependenciesRecursively: false,
                priority: 43,
              },
              {
                name: 'sd',
                test: /[\\/]src[\\/](?:components[\\/](?:SpeciesMemoScreen|SpeciesMigrationModal)\.tsx|components[\\/](?:speciesMigration|speciesMemo)[\\/][A-Za-z0-9]+(?:\.ts|\.tsx)|domain[\\/](?:memoTemplates|speciesMigration|facilityBoard|feedInventory)\.ts|domain[\\/](?:clientCrm)(?:\.ts|[\\/].*))|[\\/]node_modules[\\/]@askkim[\\/](?:cages[\\/]src[\\/]facilityBoard\.ts|pedigree-feed[\\/]src[\\/](?:feedInventory\.ts|feedManufacturerDirectory\.ts|FeedRunListSheet\.tsx)|pedigree-crm[\\/]src[\\/]clientCrm(?:\.ts|[\\/].*))$/,
                includeDependenciesRecursively: false,
                priority: 42,
              },
              {
                // Merge the small AI Studio sync helper chunks into one shared lazy chunk so the
                // bundle keeps the same chunk and static-edge ceilings as main. `useSpeciesReset`
                // and the `pwaUpdateManager` port ride here too: every importer already loads this
                // chunk, so folding both in drops two chunks and nine static edges. `webFileActions`
                // rides here for the same reason: its lazy importers already load this chunk, so it
                // leaves boot with no new edge and no new chunk. `ModuleOwned` rides here too: it
                // has no boot caller, only lazy screens (audit 310); every importer but
                // `ImportReviewSection` already loads this chunk, so it leaves boot for one dev
                // preview edge. The incoming-file port and its two share-target helpers ride here
                // too: they have no boot caller, only the lazy ImportExportHubScreen, so they trim
                // that chunk with no new chunk and no new static edge. The exporters section, its
                // label table and the shared hub class helper ride here too: they trim
                // ImportExportHubScreen again with no new chunk and no new static edge. The
                // tidy panel and its workspace tidy helper ride here too: their only static
                // dependencies are this chunk and `offThreadWorkerClient`, so they trim
                // ImportExportHubScreen with no new chunk, static edge or precache KiB.
                name: 'ui',
                test: /[\\/]src[\\/](?:utils[\\/]webFileActions\.ts|components[\\/]schedulerGantt[\\/]ganttPrintLazy\.ts|app[\\/]ports[\\/]incomingFile\.tsx|components[\\/](?:importExport[\\/]ExportersSection\.tsx|hub[\\/](?:hubClasses\.ts|TidyPanel\.tsx))|domain[\\/]exporters[\\/]exporterLabels\.ts|app[\\/](?:adminQuickAddPack|ports[\\/](?:storageStress|pwaUpdateManager))\.ts|components[\\/](?:ModuleOwned|DialogShell|InstallTapNotice|PwaInstallBanner|SampleParentWarning|TopMenu|ActionNotice|BackControl|SaveFailureNotice|QuickJumpHost|MobileBottomNavEnhanced|PrimaryNavEnhanced|BreedPicker|SearchableParentPicker|WeightUnitSelect)\.tsx|domain[\\/](?:workspaceTidy|arbaBreeds|mobileNavPrefs|displayPrefs|shareTargetInbox|shareTargetIntake|models[\\/]weightInput)\.ts|storage[\\/]displayPrefsStorage\.ts|hooks[\\/](?:useSpeciesReset\.ts|workspaceStore[\\/](?:benchEntryRevert|animalUndo|showAndFeedActionUnits|diagnosticsMaintenanceUnits)\.ts)|components[\\/]settings-sync[\\/]settingsClasses\.ts|components[\\/]saveFailureScope\.ts|domain[\\/]storageStress\.ts|components[\\/]common[\\/](?:DuplicateAnimalHint|NextTattooChip)\.tsx|domain[\\/](?:qrCardDeepLink|animalTimeline|breedingRestWindow|dataHealthFixers|cloneLittermateDraft|duplicateAnimalHint|sequentialTattooId|quietHours|subsetExport)\.ts|domain[\\/]importers[\\/]importBatchHistory\.ts|components[\\/]AnimalSubsetExportPanel\.tsx|components[\\/]navCatalogIcons\.ts)|(?:node_modules[\\/](?:@askkim[\\/](?:offline-pwa-engine[\\/]src[\\/](?:engine[\\/]codecs[\\/]icsStamp|utils[\\/](?:useActionNotice|comboboxListPlacement|comboboxNav|useVirtualWindow))|qr-codes[\\/]src[\\/]qrCardDeepLink)\.ts|lucide-react[\\/]dist[\\/]esm[\\/]icons[\\/](?:arrow-down-up|calendar-clock|columns-2|corner-down-left|file-json-2|file-plus-2|chart-column|file-braces-corner|file-plus-corner|hash|heart|keyboard|paw-print|qr-code|trophy|undo-2)\.mjs))$/,
                includeDependenciesRecursively: false,
                priority: 40,
              },
              // PRECACHE-DEDUP-1: the archive worker is now a second entry of this same build, so
              // its shared modules would otherwise regroup into new chunks and push `index` over
              // its ceiling. Keep the page's existing shared boot chunks by name, unchanged.
              {
                name: 'crypto',
                test: /[\\/](?:src[\\/]engine|node_modules[\\/]@askkim[\\/]offline-pwa-engine[\\/]src[\\/]engine)[\\/]primitives[\\/]crypto\.ts$/,
                includeDependenciesRecursively: false,
                priority: 18,
              },
              {
                name: 'es2018Shims',
                test: /[\\/]src[\\/]utils[\\/]es2018Shims\.ts$/,
                includeDependenciesRecursively: false,
                priority: 18,
              },
              {
                name: 'speciesMemo',
                test: /[\\/]src[\\/]domain[\\/]speciesMemo\.ts$/,
                includeDependenciesRecursively: false,
                priority: 18,
              },
              {
                name: 'showResults',
                // `syncOutbox/merge.ts` is not here: only an action applies a peer delta, so it
                // loads on demand with the lazy `domain-backups` chunk instead of riding boot.
                test: /[\\/]src[\\/]domain[\\/]showResults\.ts$|[\\/]node_modules[\\/]@askkim[\\/]pedigree-shows[\\/]src[\\/]showResults\.ts$|[\\/]src[\\/]domain[\\/]syncOutbox(?:\.ts|[\\/](?!merge\.ts$)[A-Za-z0-9]+\.ts)$/,
                includeDependenciesRecursively: false,
                priority: 18,
              },
              {
                name: 'pedigreeAppWiring',
                test: /[\\/]src[\\/]app[\\/](?:pedigreeAppWiring|localSaveNotice)\.ts$|[\\/]src[\\/]native[\\/]pedigreeBridge(?:\.ts|\/.+\.ts)$|[\\/]src[\\/]utils[\\/](?:webFileActionsConfig\.ts|keeperActionField\.tsx|freshShellReload\.ts|staleShell\.ts|lazyRoute\.tsx)$|[\\/]src[\\/]domain[\\/](?:freshShellReloadKeys|upgradeGate)\.ts$|[\\/]src[\\/]storage[\\/]pwaUpdateManager(?:State|Remote)?\.ts$|[\\/](?:node_modules[\\/]@askkim[\\/]offline-pwa-engine[\\/]src[\\/]engine|src[\\/]engine)[\\/](?:bridge[\\/](?:desktopBridgeAdapter|platformBridge|nativeOAuth)\.ts|storage[\\/](?:storageKeyFilter|nativeBridgeStorageAdapter)\.ts)|[\\/]src[\\/]components[\\/]DevelopmentErrorBoundary\.tsx$/,
                includeDependenciesRecursively: false,
                priority: 18,
              },
              {
                name: 'vendor-react',
                test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 30,
              },
              {
                // The `.ics` engine: it reads task, breeding and show rows and emits a whole file,
                // and only the export actions call it. It keeps a chunk of its own in every build,
                // with its two text helpers, because left to the default chunking it landed in the
                // entry chunk whenever the screens that import it were hidden — that pushed `index`
                // over its ceiling in `verify:hidden-builds` (the all-content scenario) while the
                // shipped build stayed under it. A hidden build must not be the one that decides
                // where shared code lives, and textFormats rides along so the split costs no chunk.
                name: 'ce',
                test: /[\\/]src[\\/]domain[\\/]calendarExport(?:[\\/][A-Za-z]+)?\.ts$|[\\/]node_modules[\\/]@askkim[\\/]pedigree-calendar[\\/]src[\\/]calendarExport(?:[\\/][A-Za-z]+)?\.ts$|[\\/]src[\\/]engine[\\/]codecs[\\/]textFormats\.ts$|[\\/]src[\\/]components[\\/]ImageCompressionNotice\.tsx$/,
                includeDependenciesRecursively: false,
                priority: 28,
              },
              {
                // The diagnostics port: a module-level injectable that the error boundaries and the
                // async-error toast host call straight from the entry chunk. Left to the default
                // chunking it stays inside `index` while content screens are live, but the moment
                // every content module is hidden it splits into a chunk of its own — and the entry
                // still imports it, so that chunk joins the boot closure and
                // `verify:hidden-builds` (all-content) fails on a boot chunk nothing allowed. It
                // rides in `offThreadWorkerClient`, which it already imports for the support
                // bundle, so the split costs no chunk and boot gains nothing. The app-layer
                // worker-client re-export rides here too, so a lazy drill that imports the port
                // adds no extra static edge to the shared hidden-stub chunk.
                name: 'offThreadWorkerClient',
                test: /[\\/]src[\\/]storage[\\/](offThreadWorkerClient|crashLogger|crashLogStore|backgroundFreezeCoordinator)\.ts$|[\\/]src[\\/]app[\\/]ports[\\/](?:diagnostics|offThreadWorkerClient)\.ts$|[\\/]src[\\/]engine[\\/]primitives[\\/]canvasAreaClamp\.ts$|[\\/]src[\\/]domain[\\/]customSpeciesFields\.ts$/,
                includeDependenciesRecursively: true,
                priority: 26,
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
                // S5: the OPFS SAH-pool driver and its @sqlite.org/sqlite-wasm payload get a named
                // chunk of their own. It is reached only by `await import()` inside the feature probe
                // and is ignored by the precache glob below, so a browser below the floor never
                // fetches it. `scripts/verify-syntax-floor.ts` excludes this chunk name from es-check.
                name: 'sqliteOpfsVfsAdapter',
                test: /[\\/]src[\\/]engine[\\/]storage[\\/]sqliteOpfsVfsAdapter\.ts$|[\\/]node_modules[\\/]@sqlite\.org[\\/]sqlite-wasm[\\/]/,
                includeDependenciesRecursively: false,
                priority: 22,
              },
              {
                name: 'vendor-zip',
                test: /[\\/]node_modules[\\/]fflate[\\/]/,
                priority: 15,
              },
              {
                // The cold-store migrator runs once at startup, before the adapter reads the cold
                // store, so its door is an `await import()` and boot pays nothing for it. Left to
                // the default chunker it became a chunk of its own: +1 chunk, +1 precache entry and
                // one new static edge (to the chunk that holds the engine OPFS helpers) for ~1.6 KiB
                // of one-time code. It rides with `speciesMigration` instead: the other one-time data
                // migration, already a lazy chunk the entry reaches by dynamic import, and one whose
                // static imports already include both the OPFS helpers and the bundle runtime. Same
                // bytes, no chunk, no edge, no precache entry. The migrator returns without touching
                // a file unless an older build left bundles behind. The half-write notice core rides
                // here too, so the notice adds no chunk, precache entry or edge. The three sentences
                // live in `domain-foundations` because the shell's Dismiss-only guard checks them.
                name: 'sm',
                // PRECACHE-DEDUP-1: the page-only SQLite backup transfer unit imports the workspace
                // store entry chunk, so it cannot ride in `domain-backups` once the shared archive
                // worker imports that chunk. It parks in this lazy chunk, which is loaded at startup
                // anyway and already imports every chunk it needs, so chunk count, precache entries,
                // static edges and boot bytes all stay unchanged and the worker never reaches index.
                test: /[\\/]src[\\/]domain[\\/]speciesMigration\.ts$|[\\/]src[\\/]storage[\\/]coldStoreMigration\.ts$|[\\/]src[\\/]hooks[\\/]workspaceStore[\\/](?:pendingKeeperAction|backupFileTransferUnits)\.ts$/,
                includeDependenciesRecursively: false,
                priority: 14,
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
                // `writeAccounting` joins for the same reason: `webSqliteAdapter` (grouped here) feeds
                // its counter on every persist, and on its own the module landed in
                // `pedigreeAppWiring`, rebuilding the `pedigreeAppWiring <-> storage-sqlite` cycle.
                //
                // `databaseStore` joins for the same reason twice over: the adapter (grouped here)
                // imports it, and it imports `sqliteIdbPersistence` (grouped here), so left alone it
                // built a `databaseStore <-> storage-sqlite` cycle and one more chunk. `databaseChange`
                // is its one-event half; grouping both keeps the event in the chunk the store already
                // lives in and keeps the boot chunk count unchanged.
                // The engine part matches both its physical path and `@engine/*` outside `src/engine/`,
                // so an extracted framework package stays in this chunk (V4 B7).
                test: /[\\/]src[\\/]storage[\\/](databaseStore|databaseChange|writeAccounting|webSqliteAdapter(?:\/[A-Za-z0-9]+)?|webSqliteEntityWrites|webSqliteEntityWritesBody|webSqlitePhotoReads|webSqliteRuntime|webSqliteSchema|opfsStorage|opfsNamespaceAndCanary(?:\/[A-Za-z0-9]+)?|opfs(?:\/(?!rawDump\.ts$|inspection\.ts$)[A-Za-z0-9]+)?|opfsTempStream|sqliteIdbPersistence|sqliteMutationHelpers|sqliteRowMappers(?:\/[A-Za-z0-9]+)?|sqliteRowWriters(?:\/[A-Za-z0-9]+)?|sqliteSchema|sqliteSnapshotReaders)\.ts$|(?:^|[\\/])@?engine[\\/]storage[\\/]storageAdapter\.interface\.ts$/,
                includeDependenciesRecursively: false,
                priority: 14,
              },
              {
                // The engine cross-tab lock belongs with the sync channels: removing the IndexedDB
                // migration hop (IMP-257) left `@engine/storage/crossTabSync` in its own chunk and
                // rebuilt a crossTabSync <-> offThreadWorkerClient <-> storage-sqlite <-> storage-sync
                // cycle that the frozen ratchet refuses as new.
                name: 'storage-sync',
                // The engine cross-tab lock matches its physical path and `@engine/*` outside `src/engine/`
                // (V4 B7), so extraction cannot rebuild the storage chunk cycle.
                test: /[\\/]src[\\/]storage[\\/](?:localSyncChannels|localSyncFolderHandles(?:[\\/][A-Za-z0-9]+)?|cloudAppFolderSyncClientState|browserCachePurge|passphraseCrypto)\.ts$|(?:^|[\\/])@?engine[\\/]storage[\\/]crossTabSync\.ts$/,
                includeDependenciesRecursively: false,
                priority: 13,
              },
              {
                name: 'woolFiber',
                // Keep these three modules in their existing boot chunk when the lazy restore
                // checksum reads calendar import settings.
                test: /[\\/]src[\\/]domain[\\/](?:calendarImportSettings|taskZoneFilter|woolFiber)\.ts$|[\\/]node_modules[\\/]@askkim[\\/]wool[\\/]src[\\/]woolFiber\.ts$/,
                includeDependenciesRecursively: false,
                priority: 17,
              },
              {
                // Peer-delta merge and destructive-restore checksum are action-only: keep them
                // together with the lazy archive chunk instead of every screen's backup/export
                // chunk, so their imports reuse the archive chunk's existing edges.
                name: 'ba',
                test: /[\\/]src[\\/](?:domain[\\/](?:backupArchive(?:\.ts|[\\/][A-Za-z0-9]+\.ts)|syncOutbox[\\/]merge\.ts|snapshotChecksum\.ts)|storage[\\/]opfs[\\/](?:rawDump|inspection)\.ts)$/,
                includeDependenciesRecursively: false,
                priority: 12,
              },
              {
                // The import review sections already form one lazy chunk reached on the first
                // staged import preview. The backup compare dialog and its snapshot diff ride
                // there too: a keeper opens them only after pressing Compare or Test, so they
                // leave the Import/Export hub chunk while reusing this chunk's existing edges to
                // the icons and shared foundations chunks.
                name: 'ir',
                test: /[\\/]src[\\/](?:components[\\/](?:external-importer[\\/](?:(?:ImportReviewSection|ImportReviewSectionBody|ImportMappingSection|ImportMappingColumns)\.tsx|importReview[\\/][A-Za-z0-9]+\.tsx?)|backup[\\/]BackupCompareModal\.tsx)|domain[\\/](?:importers[\\/]csvMappingRecipes\.ts|snapshotCompare\.ts))$/,
                includeDependenciesRecursively: false,
                priority: 12,
              },
              {
                name: 'bk',
                // The backup parser joins this chunk: the Shows transfer planner reads shows through
                // the same parser, and left alone that second importer split the parser into an
                // extra chunk.
                // `syncOutbox/merge` and `snapshotChecksum` are not here: the store already
                // dynamic-imports them only when a peer delta is applied or a destructive restore
                // verifies its checksum, so they stay on that later load instead of riding every
                // screen that imports the backup/export barrel.
                // `workspaceBackupHeader` is only called by the lazy backup parser and the wiped
                // storage recovery modal; keeping it here drops it from the boot closure.
                // `formatTags` and `vaultKindLabels` have the same callers (this chunk and the
                // recovery modal, which already imports this chunk); grouping them here removes
                // them from boot with no new chunk or static edge (audit 310).
                // `backupSafetyCheck` and its card ride here too: they trim the largest keeper
                // chunk (ImportExportHubScreen) into the existing backup chunk with no new chunk
                // and no new static edge.
                test: /[\\/]src[\\/](?:app[\\/]backupNowAction\.ts|domain[\\/](?:syncAndExports(?:[\\/](?!thermalCageCard\.ts$)[A-Za-z0-9]+)?|syncAndExports[\\/]thermalCageCard\.ts|syncExportBuilders|backupVault|backupVaultMerge(?:[\\/][A-Za-z0-9]+)?|binder|binderSections(?:[\\/][A-Za-z0-9]+)?|breedingPairingEdit|csvExport|themePaletteBinder|workspaceBackupParsing(?:[\\/][A-Za-z0-9]+)?|workspaceBackupHeader|formatTags|vaultKindLabels|backupSafetyCheck)\.ts|components[\\/](?:herd[\\/]ThermalLabelPresetChips|backup[\\/]BackupSafetyCheckCard)\.tsx)|[\\/]node_modules[\\/]@askkim[\\/](?:offline-pwa-engine[\\/]src[\\/]engine[\\/]primitives[\\/]jsonStream|qr-codes[\\/]src[\\/]thermalCageCard|binder[\\/]src[\\/]themePaletteBinder)\.ts$/,
                includeDependenciesRecursively: false,
                priority: 12,
              },
              {
                // Restore inspection calls only `analyzeWorkspaceDataHealth`; it rides with the lazy
                // `archiveInspector` chunk instead of the sample herd and purge modules.
                name: 'ai',
                test: /[\\/]src[\\/]domain[\\/](?:archiveInspector|dataHealthCheck)(?:\.ts|[\\/].*)$/,
                includeDependenciesRecursively: false,
                priority: 12,
              },
              {
                // The support bundle builder, its text half and the tiny timestamp slug ride in one
                // lazy chunk, so a bundle with no data loads neither backup chunk.
                name: 'sb',
                test: /[\\/]src[\\/]domain[\\/](?:supportBundle|supportBundleText|backupTimestampSlug)\.ts$/,
                includeDependenciesRecursively: false,
                priority: 12,
              },
              {
                // The shared typeable pickers, their placement helper and the species breed table
                // the Breed picker offers: one module graph shared by the herd animal editor, Bench
                // Quick Add and the parent picker. Left alone rolldown made each new shared module
                // its own chunk (`BreedPicker` and `arbaBreeds`), pushing the audit build two chunks
                // over its ceiling; grouping them with the combobox utility chunk the picker
                // already imports keeps one lazy chunk for the combobox behaviour, with no boot
                // chunk added and no new static edge for BenchScreen.
                // `domain/models/weightInput` rides here too (WEIGHT-UNITS-ENTRY-1): all four
                // screens that import it (AnimalEditor, Bench, Herd, Breeding) already import this
                // chunk, so it adds no chunk and no new importer edge. It stays out of boot-loaded
                // `helpers.ts`, so the boot ceiling is unchanged. Its one new edge to
                // `offThreadWorkerClient` is paid back by `utils/useVirtualWindow.ts` riding here:
                // Herd and Breeding already import this chunk, and Reports swaps its one edge to
                // this chunk, so the dev preview stays under its unchanged static-edge ceiling.
                // `components/WeightUnitSelect.tsx` rides here too: Bench, Quick Add, Care Journal
                // and AnimalEditor already load this chunk through `weightInput`, so the shared
                // unit drop-down adds no chunk, no precache entry and no new static edge.
                name: 'comboboxNav',
                test: /[\\/]src[\\/](?:utils[\\/](?:comboboxNav|comboboxListPlacement|useVirtualWindow)\.ts|components[\\/](?:BreedPicker|SearchableParentPicker|WeightUnitSelect)\.tsx|domain[\\/]arbaBreeds\.ts|domain[\\/]models[\\/]weightInput\.ts)$/,
                includeDependenciesRecursively: false,
                priority: 13,
              },
              {
                // `BackControl` (NAV-UNIFY-1) is one shared control imported by eight keeper screens.
                // Left on its own rolldown made it its own chunk and added ten static edges (eight
                // importers plus the icon and React chunks), pushing the dev preview over its edge
                // ceiling once the tree also carries main's later work. It rides with the two shared
                // notice components instead: `ActionNotice` and `SaveFailureNotice` are both lazy
                // shared notices, their importers overlap almost completely (every `ActionNotice`
                // importer already loads `SaveFailureNotice`), and `SaveFailureNotice` already
                // imports the React vendor chunk. `saveFailureScope` has `SaveFailureNotice` as its
                // only importer and rides along so it does not split into a chunk of its own. The
                // arrow is inlined so no icon edge is added for `BackControl`. Net effect: one fewer
                // chunk and fewer static edges than the tree had before the back control, no boot
                // byte (all four modules are lazy).
                name: 'ActionNotice',
                test: /[\\/]src[\\/]components[\\/](?:ActionNotice|BackControl|SaveFailureNotice)\.tsx$|[\\/]src[\\/]components[\\/]saveFailureScope\.ts$|[\\/]src[\\/]utils[\\/]useActionNotice\.ts$/,                includeDependenciesRecursively: false,
                priority: 13,
              },
              {
                // Admin Quick Add's pack cache and the Storage Stress adapter port are imported by
                // two lazy chunks: AdminScreen (through AdminInstallerBuildsPage and StorageStressPage)
                // and AnimalEditorModal (through the mounted AdminQuickAddPanel). Left alone rolldown
                // makes a standalone `storageStress` chunk (+1 chunk, +1 precache entry and net +3
                // static edges), which pushes the dev preview over its edge ceiling. Both chunks
                // already load `DialogShell`, so grouping these helpers into that existing lazy chunk
                // adds no chunk, no precache entry, no static edge from either importer and no boot
                // byte. A keeper build omits AdminScreen and stubs AdminQuickAddPanel to `() => null`,
                // so none of these modules are in its graph and its DialogShell chunk is unchanged.
                // `SampleParentWarning` rides here too: five lazy creation doors import it, and left
                // alone it is its own chunk and precache entry for under a KiB of warning. Every
                // door already loads this chunk, so grouping adds no chunk, entry or boot byte.
                // `settings-sync/settingsClasses.ts` is imported by `SettingsRouteView`,
                // `HealthReferencePanel` and the entry chunk, so left alone rolldown makes a
                // standalone `settingsClasses` chunk (+1 audit chunk over the 138 ceiling). All
                // three importers already load `DialogShell`, so grouping it here adds no chunk,
                // no precache entry and no static edge.
                name: 'DialogShell',
                test: /[\\/]src[\\/]components[\\/](?:DialogShell|SampleParentWarning|TopMenu|PwaInstallBanner|InstallTapNotice)\.tsx$|[\\/]src[\\/]components[\\/]settings-sync[\\/]settingsClasses\.ts$|[\\/]src[\\/]app[\\/]ports[\\/]storageStress\.ts$|[\\/]src[\\/]app[\\/]adminQuickAddPack\.ts$|[\\/]src[\\/]domain[\\/]storageStress\.ts$$/,
                includeDependenciesRecursively: false,
                priority: 13,
              },
              {
                // The sample herd and its purge tool: lazy-only code. Every door to them is an
                // `await import()` (Getting Started, Reload Sample Data), so this chunk loads only
                // when a keeper opens one of those screens. The sample herd lives in sampleData.ts
                // and its concern files under sampleData/; all of them join this chunk so the
                // split adds no second chunk, no cycle and no precache entry. The database health
                // analyzer is NOT here: restore inspection calls only `analyzeWorkspaceDataHealth`,
                // so it rides with the lazy `archiveInspector` chunk instead of the sample herd.
                name: 'sample-tools',
                test: /[\\/]src[\\/](?:domain[\\/](?:sampleData(?:[\\/].*)?|sampleDataPurge)\.ts|hooks[\\/]workspaceStore[\\/]speciesSampleActionUnits\.ts)$/, 
                includeDependenciesRecursively: false,
                priority: 12,
              },
              {
                // `domain/styleTokens` has no boot caller. Its three caller chunks (shareable
                // pedigree card, breeder showcase and print preview) all already load the lazy
                // `qrCode` chunk, so grouping it here removes it from boot with no new chunk or
                // static edge (audit 310). The other modules are the print/share primitives the
                // automatic chunker already put in `qrCode`; listing them keeps that one chunk.
                name: 'qr',
                test: /[\\/]src[\\/]domain[\\/](?:styleTokens|qrCode|pairingLabel|pedigreeAncestorCell|pedigreePrintStyles|printPageBox|themePalettePrint)\.ts$|(?:[\\/]node_modules[\\/]@askkim[\\/]offline-pwa-engine[\\/]src[\\/]engine|src[\\/]engine)[\\/]primitives[\\/]qrCodec\.ts$|[\\/]node_modules[\\/]@askkim[\\/]qr-codes[\\/]src[\\/]qrCode\.ts$/,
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
                // `sampleData`, `sampleDataPurge` and `dataHealthCheck` are deliberately NOT here.
                // They are the sample herd, the purge tool and the health analyzer: none of them is
                // needed to open the app, and every one of them is reached through an
                // `await import()` already. Grouping them into this boot chunk made a keeper who
                // never opens sample data or Developer pay for them, and the boot ceiling has no
                // room for new sample content. They build as their own `sample-tools` chunk below.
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
                //
                //
                // `domain/geneticsEngine` is NOT in this list any more. It is a re-export facade over
                // `domain/genetics/`, whose only importer in the graph is a dynamic `import()` in
                // `hooks/workspaceStore/useAnimalsCrud.ts`, so grouping it here put a hidden
                // module's 27 KiB engine — the locus and allele tables — into boot. Out of the group
                // it lands in the chunk of the click that asks for it, and `npm run verify:hidden-boot`
                // keeps it there.
                // `domain/grandChampionLabel` joins the same group: leaving it to the automatic
                // chunker made it a standalone 278 B chunk imported by 17 chunks, adding 12 static
                // edges and one boot chunk after SEAM-11-2 routed every GC display through it.
                // The engine modules match both their physical path and `@engine/*` outside `src/engine/`
                // (V4 B7), so extraction cannot hoist extra boot chunks.
                // `domain/routePaths` joins its dependency `domain/deepLinkRoutes` here: adding
                // `staticFileHrefFor` to the footer and `DeveloperRescueLink` made rolldown hoist
                // the 812 B helper into its own boot chunk (`routePaths`), even though boot already
                // loads `deepLinkRoutes` in this chunk. Grouping adds zero bytes and removes 1 chunk.
                // `domain/interruptedActionNotice` joins because the shell's Dismiss-only guard
                // checks the notice sentences; grouping here keeps the exact check chunk-free.
                // `domain/backupIntegrity` joins because the lazy backup-file-transfer unit and the
                // statically loaded syncAndExports both read its seal check; left alone it hoisted
                // into a 19th boot chunk for bytes boot already loads.
                // `domain/recurringChore` and `domain/recurringChoreBackup` join because the
                // settings reader and the startup hydrate both import them from boot, so left
                // alone they built standalone `recurringChore`/`recurringChoreBackup` chunks and
                // preflight refused them as unlisted boot chunks (T2-03b). Same bytes, one fewer
                // chunk and three fewer static edges.
                // `domain/vaultKindLabels` and `domain/formatTags` are NOT here: both are called
                // only by lazy chunks, so they ride in `domain-backups` and leave boot (audit
                // 310). `domain/workspaceBackupHeader` is not here either: nothing in boot calls
                // it, so it stays with the lazy backup parser in `domain-backups`.
                // `domain/styleTokens` is NOT here: its three caller chunks all already load the
                // lazy `qrCode` chunk, so it rides there and leaves boot at zero new edges.
                test: /(?:^|[\\/])src[\\/]domain[\\/](models|pedigreeCalculator(?:[\\/][A-Za-z0-9]+)?|animalConflicts(?:[\\/][A-Za-z]+)?|taskMaster|journal|judgeNotebook|mileageTaxLog|backupStatus|backupIntegrity|recurringChore|recurringChoreBackup|interruptedActionNotice|cloudAppFolderSync|grandChampionLabel|deepLinkRoutes|routePaths|alerts|pedigreeDepthRules|imageOptimizationSpec|themePalette|deviceCapability)\.ts$|(?:^|[\\/])src[\\/]utils[\\/]loopbackOAuthRedirect\.ts$|[\\/]src[\\/]hooks[\\/]workspaceStore[\\/](?:slicePorts|usePhotoCache|photoCacheBudget)\.ts$|[\\/]src[\\/]storage[\\/](?:deviceCapabilityDetector|photoHydration|storageProbes|storageNamespace)\.ts$|(?:^|[\\/])@?engine[\\/]storage[\\/]storageWatch\.ts$|(?:^|[\\/])@?engine[\\/]render[\\/]htmlDocument\.ts$|(?:^|[\\/])@?engine[\\/]primitives[\\/](?:appConfig|genericSync|boundedCache|deviceCapabilityProfile|browserRuntimeSurfaces|deviceCapabilityTiers)\.ts$|(?:^|[\\/])@?engine[\\/]binaryEncoding\.ts$|(?:^|[\\/])src[\\/]app[\\/](?:ModuleHider|moduleHiderIds|contentPluginManifest|appConfig\.interface|activeNavParent)\.ts$|(?:^|[\\/])src[\\/]components[\\/](?:ModuleBadgeInspectorHost|ModuleBadgeInspector)\.tsx$|[\\/]node_modules[\\/]@askkim[\\/](?:pedigree-journal[\\/]src[\\/]journal|pedigree-judge[\\/]src[\\/]judgeNotebook)\.ts$/,
                includeDependenciesRecursively: false,
                priority: 11,
              },
              {
                // The prompt corpus is prose data, not code: `PromptsDirectoryScreen` reads one
                // gzipped payload from `scripts/vite-plugin-prompts-prose.ts` (build-time gzip of
                // every `/prompts/**/*.md`, inflated in the screen). Left in that screen's chunk it
                // counted as code, so each preflight prompt addition pushed the largest-chunk budget
                // up (586 KiB after the 2026-12-02 preflight additions).
                // Named `prompts-prose` so the `dataChunks` prefix match in
                // `scripts/verify-chunk-graph.ts` takes it out of `largestChunkKiB` and `precacheKiB`
                // and caps it by a ceiling derived from the markdown source it renders.
                name: 'prompts-prose',
                test: /(?:^|[\\/])prompts[\\/].*\.md(?:\?|$)|virtual:prompts-prose$/,
                includeDependenciesRecursively: false,
                priority: 14,
              },
            ],
          },
        },
      },
    },
    worker: {
      format: 'es' as const,
      // The archive/import worker is a second build, and rolldown keeps legal and JSDoc comments in
      // its output by default (`comments` is `true`), where the app bundle strips them. That left
      // 47 KiB of `@license` / PART 1 + PART 2 headers inside every emitted worker — comments in a
      // file nobody reads, counted by `verify:audit-budget` and by the precache budget. The shipped
      // bytes are smaller; the readable source keeps every header for the next person to edit.
      rolldownOptions: {
        output: { comments: false },
      },
      // Vite gives a worker build only the plugins declared here, never the app's own list, so the
      // hidden-module redirects need a second instance: without it the archive/import worker keeps
      // a hidden format reader (HerdBoss) that the app bundle has already stubbed away.
      plugins: () => [
        leanInternalsPlugin(),
        omitHiddenScreensPlugin({ devPreview }),
      ],
    },
    server: {
      host: '0.0.0.0',
      // Configurable so the same checkout can run beside another dev server (or in a sandbox that
      // already holds 3000) without any code change: `PORT=4321 npm run dev`.
      port: Number.parseInt(process.env.PORT ?? '', 10) || 3000,
      // No blanket host allow: localhost is permitted by default and extra preview hosts are
      // admitted per process through `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS`, which Vite only
      // appends to an existing array — so the array must be here even when no host is listed yet.
      allowedHosts: previewAllowedHosts(),
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', 'import', 'import/**', 'old', 'old/**'],
      },
      // `hmr: false` and `ws: false` are what stop preview flickering, mobile iframe reload loops
      // and AI Studio env-var prompts: with no live channel there is nothing to push at the page,
      // so it only changes when it is reloaded (production/Pages builds are unaffected).
      // `watch` MUST stay enabled: watching is how Vite invalidates its in-memory transform cache
      // when a file changes on disk. Do NOT set it to `null` — the dev server then keeps serving
      // the code it transformed first, and edits only appear after a restart.
      hmr: false,
      ws: false as const,
      watch: { ignored: ['**/node_modules/**', '**/.git/**', '**/dist/**'] },
    },
    preview: {
      // The built-app preview serves `dist/` exactly as it ships, and it is reached from another
      // host than localhost in a sandbox or on a phone. It answered 403 for those hosts because it
      // had no allowlist and no wildcard bind, so it gets the same treatment as the dev server.
      host: '0.0.0.0',
      port: Number.parseInt(process.env.PREVIEW_PORT ?? '', 10) || 4173,
      allowedHosts: previewAllowedHosts(),
    },
  };
});
