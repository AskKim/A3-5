/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The stand-in Vite serves as `/@vite/client` during development. It keeps the
 * preview quiet — no HMR socket, no token in the URL — while still injecting the app's styles, which
 * is the part a dev preview cannot do without.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Source text, not a runnable module: `vite.config.ts` answers `/@vite/client` with this exact
 * string, so the modules that import the real client keep working with no socket behind them —
 * `@vitejs/plugin-react` reaches it through `/@react-refresh`, and every Vite-transformed CSS import
 * declares `import { updateStyle } from '/@vite/client'` and injects its sheet through that call.
 *
 * `updateStyle`/`removeStyle` are load-bearing. Stubbing them to no-ops served the entire dev
 * preview unstyled while `dist/` stayed correct, and no gate noticed (IMP-566). The behaviour is now
 * pinned by `src/app/__tests__/devHmrClientStub.test.ts`, which evaluates this string and fails if a
 * sheet stops being injected, replaced or removed.
 *
 * Keep the exports real ES exports: the browser imports them by name, so the test strips the
 * `export ` keywords rather than the string being rewritten at serve time.
 */
export const VITE_HMR_CLIENT_STUB_SOURCE = `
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
