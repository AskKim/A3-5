// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The dev HMR stand-in served as `/@vite/client` is a string, so nothing typechecks or imports it.
 * This evaluates the exact string and pins the behaviour that was silently missing once: style
 * injection. See IMP-566 — with `updateStyle` as a no-op the dev preview served the whole app
 * unstyled while `dist/` was correct, and every gate stayed green.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { VITE_HMR_CLIENT_STUB_SOURCE } from '../devHmrClientStub';

interface StubModule {
  updateStyle(id: string, content: string): void;
  removeStyle(id: string): void;
  injectQuery(url: string, query: string): string;
  createHotContext(): { accept: () => void; data: Record<string, unknown> };
}

/** The browser gets ES exports; `new Function` needs the bodies without the keywords. */
function loadStub(): StubModule {
  const body = VITE_HMR_CLIENT_STUB_SOURCE.replace(/^export /gm, '');
  return new Function(`${body}\nreturn { updateStyle, removeStyle, injectQuery, createHotContext };`)() as StubModule;
}

function styleFor(id: string): HTMLStyleElement | null {
  return document.head.querySelector<HTMLStyleElement>(`style[data-vite-dev-id="${id}"]`);
}

describe('dev HMR client stub', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
  });

  it('injects a stylesheet and replaces its text on a second call', () => {
    const stub = loadStub();
    stub.updateStyle('/src/index.css', 'body { color: red; }');
    expect(styleFor('/src/index.css')?.textContent).toBe('body { color: red; }');

    stub.updateStyle('/src/index.css', 'body { color: blue; }');
    expect(document.head.querySelectorAll('style[data-vite-dev-id="/src/index.css"]')).toHaveLength(1);
    expect(styleFor('/src/index.css')?.textContent).toBe('body { color: blue; }');
  });

  it('removes a stylesheet, and ignores a removal for one that is not there', () => {
    const stub = loadStub();
    stub.updateStyle('a.css', 'a{}');
    stub.removeStyle('a.css');
    expect(styleFor('a.css')).toBeNull();
    expect(() => stub.removeStyle('a.css')).not.toThrow();
  });

  it('adds a query to a URL without losing an existing query or hash', () => {
    const stub = loadStub();
    expect(stub.injectQuery('/src/a.ts', 't=1')).toBe('/src/a.ts?t=1');
    expect(stub.injectQuery('/src/a.ts?x=1', 't=1')).toBe('/src/a.ts?x=1&t=1');
    expect(stub.injectQuery('/src/a.ts#frag', 't=1')).toBe('/src/a.ts?t=1#frag');
    expect(stub.injectQuery('/src/a.ts', '')).toBe('/src/a.ts');
  });

  it('exposes a hot context whose callbacks are inert', () => {
    const stub = loadStub();
    const hot = stub.createHotContext();
    expect(() => hot.accept()).not.toThrow();
    expect(hot.data).toEqual({});
  });

  it('never turns the style helpers back into no-ops', () => {
    expect(VITE_HMR_CLIENT_STUB_SOURCE).toMatch(/export const updateStyle = \(id, content\) => \{/);
    expect(VITE_HMR_CLIENT_STUB_SOURCE).toMatch(/export const removeStyle = \(id\) => \{/);
    expect(VITE_HMR_CLIENT_STUB_SOURCE).not.toMatch(/export const updateStyle = noop/);
  });
});
