/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Adds the Content-Security-Policy to the built page, and only to the built
 * page. GitHub Pages cannot send response headers, so a `<meta http-equiv>` tag is the only CSP this
 * origin can carry — but the policy has to be computed from the final HTML, because the inline boot
 * guard's hash changes whenever that guard changes, and it must not apply to `npm run dev`, whose HMR
 * client is inline and would be blocked.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `apply: 'build'` + `transformIndexHtml` with `order: 'post'`, so the string hashed here is the one
 * Chrome parses. Every inline `<script>` (boot guard, the two JSON-LD blocks) gets a `sha256-`
 * source, which is why `script-src` needs no `'unsafe-inline'`. `style-src` keeps `'unsafe-inline'`:
 * React writes `style` attributes, and attribute values cannot be hashed.
 *
 * Fonts are self-hosted under `public/fonts/` (see THIRD_PARTY_NOTICES.md), so no font origin appears
 * here. `connect-src` names only the hosts the opt-in features actually call — Open-Meteo for
 * weather, Drive/Graph for the user's own cloud folder, and the public `api.github.com` read for the
 * Admin Installer builds page; nothing else may be reached, which is what turns "no telemetry,
 * nothing leaves the device" from a claim into a policy. A host missing from `connect-src` makes the
 * browser block the request before it leaves, so the page's fetch rejects while the user is online.
 */
import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';

const CONNECT_SRC = [
  "'self'",
  'https://geocoding-api.open-meteo.com',
  'https://api.open-meteo.com',
  'https://www.googleapis.com',
  'https://oauth2.googleapis.com',
  'https://graph.microsoft.com',
  'https://login.microsoftonline.com',
  'https://api.github.com',
].join(' ');

const INLINE_SCRIPT = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;

/** `sha256-…` for every non-empty inline script in the page, in source order. */
function inlineScriptHashes(html: string): string[] {
  const hashes: string[] = [];
  for (const match of html.matchAll(INLINE_SCRIPT)) {
    const body = match[1];
    if (!body.trim()) continue;
    hashes.push(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
  }
  return hashes;
}

export function contentSecurityPolicy(html: string): string {
  const scriptSrc = ["'self'", ...inlineScriptHashes(html), "'wasm-unsafe-eval'"].join(' ');
  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src ${CONNECT_SRC}`,
    "worker-src 'self' blob:",
    "frame-src 'self' blob:",
    "media-src 'self' blob: data:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

export function cspMetaPlugin(): Plugin {
  return {
    name: 'pedigree:csp-meta',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const policy = contentSecurityPolicy(html);
        if (!policy.includes('sha256-')) {
          throw new Error(
            'pedigree:csp-meta: no inline script hash was found, so script-src would fall back to ' +
              "'self' and the page's boot guard would be blocked. Refusing to emit that policy."
          );
        }
        if (html.includes('http-equiv="Content-Security-Policy"')) return html;
        return html.replace(
          '</head>',
          `    <meta http-equiv="Content-Security-Policy" content="${policy}" />\n  </head>`
        );
      },
    },
  };
}
