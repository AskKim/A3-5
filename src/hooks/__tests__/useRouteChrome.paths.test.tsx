// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceRoute } from '../workspaceStore/workspaceRoutes';
import { useRouteChrome } from '../useRouteChrome';

const nativeRequestFrame = window.requestAnimationFrame;
const nativeCancelFrame = window.cancelAnimationFrame;

let frames: FrameRequestCallback[] = [];
let nextFrameId = 1;

function flushFrames(): void {
  const pending = [...frames];
  frames = [];
  for (const frame of pending) frame(0);
}

beforeEach(() => {
  frames = [];
  nextFrameId = 1;
  document.head.innerHTML = '';
  document.body.innerHTML = '';
  window.requestAnimationFrame = (callback: FrameRequestCallback): number => {
    frames.push(callback);
    return nextFrameId++;
  };
  window.cancelAnimationFrame = vi.fn();
});

afterEach(() => {
  cleanup();
  window.requestAnimationFrame = nativeRequestFrame;
  window.cancelAnimationFrame = nativeCancelFrame;
  document.head.innerHTML = '';
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('useRouteChrome head metadata and focus edges', () => {
  it('rewrites the existing canonical, description and social tags for the route', () => {
    document.head.innerHTML = `
      <link rel="canonical" href="https://example.test/herd/">
      <meta name="description" content="old">
      <meta property="og:url" content="old">
      <meta property="og:title" content="old">
      <meta property="og:description" content="old">
      <meta name="twitter:url" content="old">
      <meta name="twitter:title" content="old">
      <meta name="twitter:description" content="old">
    `;

    renderHook(() => useRouteChrome('herd'));

    const canonical = document.querySelector('link[rel="canonical"]');
    expect(canonical?.getAttribute('href')).toContain('https://example.test/');
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).not.toBe(
      'old'
    );
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toContain(
      'Herd'
    );
  });

  it('leaves the head alone when the live canonical is not a URL', () => {
    const link = document.createElement('link');
    link.rel = 'canonical';
    Object.defineProperty(link, 'href', { configurable: true, value: 'not a url' });
    const description = document.createElement('meta');
    description.name = 'description';
    description.content = 'keep';
    document.head.append(link, description);

    renderHook(() => useRouteChrome('herd'));

    expect(link.getAttribute('href')).toBeNull();
    expect(link.href).toBe('not a url');
    expect(description.getAttribute('content')).not.toBe('keep');
  });

  it('handles a page with no canonical tag', () => {
    renderHook(() => useRouteChrome('home'));
    expect(document.title).toContain('The Free Pedigree Project');
  });

  it('focuses a heading that already has a tabindex on route change', () => {
    document.body.innerHTML = `
      <main><h1 id="heading" tabindex="-1">Herd</h1></main>
      <div id="main-content" tabindex="-1">fallback</div>
    `;
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { rerender, unmount } = renderHook(
      ({ route }: { route: WorkspaceRoute }) => useRouteChrome(route),
      { initialProps: { route: 'herd' } }
    );

    act(() => {
      rerender({ route: 'breeding' });
    });
    flushFrames();

    const heading = document.getElementById('heading');
    expect(document.activeElement).toBe(heading);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });
    unmount();
  });

  it('cancels a pending focus frame when the route effect tears down', () => {
    document.body.innerHTML = '<div id="main-content" tabindex="-1">fallback</div>';
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { rerender, unmount } = renderHook(
      ({ route }: { route: WorkspaceRoute }) => useRouteChrome(route),
      { initialProps: { route: 'herd' } }
    );

    act(() => {
      rerender({ route: 'breeding' });
    });
    const pending = frames.length;
    unmount();

    expect(pending).toBeGreaterThan(0);
    expect(window.cancelAnimationFrame).toHaveBeenCalled();
  });
});
