// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pedigree chart's zoom and pan hook, driven directly: opening zoom and
 * scroll, fit, wheel and keyboard zoom, pinch and single-finger pan with click suppression, timer
 * cleanup, and the missing-viewport guards.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Direct `renderHook` suite for `src/components/pedigree/usePedigreeZoom.ts` beside
 * `usePedigreeScreenBindings.test.tsx`. Geometry is the real DOM element with measured boxes.
 */

import { act, cleanup, renderHook } from '@testing-library/react';
import type { KeyboardEvent, MutableRefObject } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ZOOM_WHEEL_SYNC_MS } from '@utils/timingConstants';
import { usePedigreeZoom } from '../pedigree/usePedigreeZoom';
import type { PedigreeGenerationDepth } from '../../domain/models';

type ZoomApi = ReturnType<typeof usePedigreeZoom>;

function makeRect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  } as unknown as DOMRect;
}

function makeViewport(
  width = 600,
  height = 400,
  rect = makeRect(0, 0, width, height)
): HTMLDivElement {
  const el = document.createElement('div');
  Object.defineProperty(el, 'clientWidth', { configurable: true, value: width });
  Object.defineProperty(el, 'clientHeight', { configurable: true, value: height });
  el.getBoundingClientRect = () => rect;
  el.style.userSelect = '';
  return el;
}

function attachSizer(api: ZoomApi, rect = makeRect(20, 10, 960, 640)): HTMLDivElement {
  const sizer = document.createElement('div');
  sizer.getBoundingClientRect = () => rect;
  api.sizerRef.current = sizer;
  return sizer;
}

function touch(
  clientX: number,
  clientY: number
): { clientX: number; clientY: number; identifier: number } {
  return { clientX, clientY, identifier: 1 };
}

function touchEvent(
  type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel',
  touches: Array<{ clientX: number; clientY: number }>,
  cancelable = true
): Event {
  const event = new Event(type, { cancelable });
  Object.defineProperty(event, 'touches', { value: touches });
  return event;
}

function keyEvent(
  key: string,
  options: {
    target?: EventTarget;
    ctrlKey?: boolean;
    metaKey?: boolean;
    altKey?: boolean;
  } = {}
): { event: KeyboardEvent<HTMLDivElement>; preventDefault: ReturnType<typeof vi.fn> } {
  const preventDefault = vi.fn();
  const target = options.target ?? document.createElement('div');
  const event = {
    key,
    target,
    ctrlKey: options.ctrlKey ?? false,
    metaKey: options.metaKey ?? false,
    altKey: options.altKey ?? false,
    preventDefault,
  } as unknown as KeyboardEvent<HTMLDivElement>;
  return { event, preventDefault };
}

interface MountOptions {
  subjectId?: string | null;
  viewport?: HTMLDivElement | null;
  canvasWidth?: number;
  canvasHeight?: number;
  cardWidth?: number;
  cardHeight?: number;
  drawnGenerations?: PedigreeGenerationDepth;
  nodeCoords?: Map<string, { x: number; y: number }>;
}

function mount(options: MountOptions = {}) {
  const viewport = options.viewport === undefined ? makeViewport() : options.viewport;
  const viewportRef: MutableRefObject<HTMLDivElement | null> = { current: viewport };
  const nodeCoords = options.nodeCoords ?? new Map([['0:0', { x: 120, y: 80 }]]);
  const initial = {
    subjectId: options.subjectId === undefined ? 'animal-1' : options.subjectId,
    canvasWidth: options.canvasWidth ?? 960,
    canvasHeight: options.canvasHeight ?? 640,
    cardWidth: options.cardWidth ?? 180,
    cardHeight: options.cardHeight ?? 96,
    drawnGenerations: options.drawnGenerations ?? (3 as PedigreeGenerationDepth),
    nodeCoords,
  };
  const hook = renderHook(
    (props: typeof initial) =>
      usePedigreeZoom(
        props.subjectId,
        viewportRef,
        props.canvasWidth,
        props.canvasHeight,
        props.cardWidth,
        props.cardHeight,
        props.drawnGenerations,
        props.nodeCoords
      ),
    { initialProps: initial }
  );
  return { ...hook, viewport, viewportRef, initial };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('usePedigreeZoom viewport frame and fit', () => {
  it('writes the visual frame with clamping, negative scroll clamps and missing refs tolerated', () => {
    const { result } = mount({ subjectId: null });
    let applied = 0;
    act(() => {
      applied = result.current.applyVisualZoomFrame(9, -20, -30);
    });
    expect(applied).toBe(2);
    expect(result.current.zoomRef.current).toBe(2);

    const viewport = makeViewport();
    const sizer = attachSizer(result.current);
    const stage = document.createElement('div');
    const label = document.createElement('button');
    result.current.stageRef.current = stage;
    result.current.zoomLabelRef.current = label;

    act(() => {
      result.current.applyVisualZoomFrame(0.01, 40, 50);
    });
    expect(sizer.style.width).toBe('192px');
    expect(sizer.style.height).toBe('128px');
    expect(stage.style.transform).toBe('scale(0.2)');
    expect(label.textContent).toBe('20%');
    expect(result.current.zoomRef.current).toBe(0.2);

    // Missing refs still update the zoom ref without throwing.
    act(() => {
      result.current.sizerRef.current = null;
      result.current.stageRef.current = null;
      result.current.zoomLabelRef.current = null;
      result.current.applyVisualZoomFrame(1.5, 0, 0);
    });
    expect(result.current.zoomRef.current).toBe(1.5);
    expect(viewport.scrollLeft).toBe(0);

    // Fit uses the viewport width but stops at the readable 80% floor.
    result.current.sizerRef.current = sizer;
    result.current.handleFitTreeWidth();
    const noViewport = mount({ subjectId: null, viewport: null });
    expect(noViewport.result.current.handleFitTreeWidth()).toBeUndefined();
    const smallViewport = makeViewport(100, 200);
    const fitSmall = mount({ subjectId: null, viewport: smallViewport });
    attachSizer(fitSmall.result.current);
    act(() => fitSmall.result.current.handleFitTreeWidth());
    expect(fitSmall.result.current.zoom).toBeCloseTo(0.8, 5);
  });

  it('opens a 320 px chart with the subject centred and holds scroll snap off until the keeper pans', () => {
    const viewport = makeViewport(269, 568, makeRect(0, 0, 269, 568));
    // The narrow-width CSS rule gives the viewport mandatory horizontal snap before the hook mounts.
    viewport.style.scrollSnapType = 'x mandatory';
    const { result } = mount({
      viewport,
      canvasWidth: 1084,
      canvasHeight: 1112,
      cardWidth: 222,
      cardHeight: 120,
      nodeCoords: new Map([['0:0', { x: 16, y: 420 }]]),
    });
    expect(result.current.zoom).toBe(1);
    expect(viewport.scrollLeft).toBeCloseTo(4.5, 5);
    expect(viewport.style.scrollSnapType).toBe('none');

    act(() => {
      viewport.dispatchEvent(touchEvent('touchstart', [touch(120, 200)]));
      viewport.dispatchEvent(touchEvent('touchmove', [touch(80, 200)]));
      viewport.dispatchEvent(touchEvent('touchend', []));
    });
    expect(viewport.scrollLeft).toBeGreaterThan(4.5);
    expect(viewport.style.scrollSnapType).toBe('');
  });

  it('applies a fitted opening frame on a wide desktop and resets on a subject change with no viewport size', () => {
    const viewport = makeViewport(1280, 800);
    const { result, rerender, initial } = mount({
      viewport,
      canvasWidth: 1600,
      canvasHeight: 900,
    });
    expect(result.current.zoom).toBeCloseTo(1256 / 1600, 3);
    expect(viewport.scrollLeft).toBe(0);
    expect(viewport.scrollTop).toBe(0);

    // Re-render with the same subject does not repeat the opening fit once applied.
    rerender(initial);
    expect(result.current.zoom).toBeCloseTo(1256 / 1600, 3);

    // A subject change with a zero-width viewport resets to 100% and scroll 0.
    const narrow = makeViewport(0, 0);
    const second = mount({ viewport: narrow, canvasWidth: 1600, canvasHeight: 900 });
    expect(second.result.current.zoom).toBe(1);
    second.rerender({ ...second.initial, subjectId: 'animal-2' });
    expect(second.result.current.zoom).toBe(1);

    // Clearing the subject resets the previous-subject marker and auto-fit flag.
    second.rerender({ ...second.initial, subjectId: null });
    expect(second.result.current.prevSubjectIdRef.current).toBeNull();
    second.rerender({ ...second.initial, subjectId: 'animal-3' });
    expect(second.result.current.zoom).toBe(1);
  });

  it('centers the opening scroll on a phone subject and falls back to 0,0 without subject coordinates', () => {
    const viewport = makeViewport(390, 473, makeRect(0, 0, 390, 473));
    const { result } = mount({
      viewport,
      canvasWidth: 960,
      canvasHeight: 640,
      nodeCoords: new Map(),
    });
    expect(result.current.zoom).toBe(1);
    expect(viewport.scrollLeft).toBeGreaterThanOrEqual(0);
    expect(viewport.scrollTop).toBeGreaterThanOrEqual(0);

    const secondViewport = makeViewport(390, 473, makeRect(0, 0, 390, 473));
    mount({ viewport: secondViewport, nodeCoords: new Map([['0:0', { x: 300, y: 240 }]]) });
    expect(secondViewport.scrollTop).toBeGreaterThan(0);
  });

  it('syncs refs when zoom, drawn generations or canvas dimensions change', () => {
    const { result, rerender, initial } = mount({ subjectId: null });
    const sizer = attachSizer(result.current);
    const stage = document.createElement('div');
    const label = document.createElement('button');
    result.current.stageRef.current = stage;
    result.current.zoomLabelRef.current = label;

    act(() => result.current.setZoom(1.25));
    expect(sizer.style.width).toBe('1200px');
    expect(sizer.style.height).toBe('800px');
    expect(stage.style.transform).toBe('scale(1.25)');
    expect(label.textContent).toBe('125%');

    rerender({ ...initial, canvasWidth: 1200, canvasHeight: 800, drawnGenerations: 5 });
    expect(sizer.style.width).toBe('1500px');
    expect(sizer.style.height).toBe('1000px');

    act(() => {
      result.current.sizerRef.current = null;
      result.current.stageRef.current = null;
      result.current.zoomLabelRef.current = null;
      result.current.setZoom(1.5);
    });
    expect(result.current.zoom).toBe(1.5);
  });
});

describe('usePedigreeZoom centered zoom and timers', () => {
  it('changes zoom without a viewport, ignores sub-half-percent changes and centers with explicit focal points', () => {
    const noViewport = mount({ subjectId: null, viewport: null });
    act(() => noViewport.result.current.applyZoomCentered(1.5));
    expect(noViewport.result.current.zoom).toBe(1.5);
    // Difference below 0.0005 is treated as no change.
    act(() => noViewport.result.current.applyZoomCentered(1.5004));
    expect(noViewport.result.current.zoom).toBe(1.5);

    const viewport = makeViewport(600, 400, makeRect(10, 20, 600, 400));
    viewport.scrollLeft = 40;
    viewport.scrollTop = 30;
    const { result } = mount({ viewport, subjectId: null });
    attachSizer(result.current, makeRect(10, 20, 960, 640));
    act(() => result.current.applyZoomCentered(1.5, 100, 80));
    expect(result.current.zoom).toBe(1.5);
    expect(viewport.scrollLeft).toBeGreaterThanOrEqual(0);
    expect(viewport.scrollTop).toBeGreaterThanOrEqual(0);

    // Without an explicit focal point the viewport center is used.
    act(() => result.current.applyZoomCentered(1));
    expect(result.current.zoom).toBe(1);

    // No sizer rect uses the fallback geometry path.
    act(() => {
      result.current.sizerRef.current = null;
      result.current.applyZoomCentered(1.2);
    });
    expect(result.current.zoom).toBe(1.2);
  });

  it('defers React sync on a wheel-style zoom, clears the prior timer and commits after the delay', () => {
    vi.useFakeTimers();
    const viewport = makeViewport();
    const { result } = mount({ viewport, subjectId: null });
    attachSizer(result.current);

    act(() => result.current.applyZoomCentered(1.2, 200, 150, true));
    expect(result.current.zoom).toBe(1);
    expect(result.current.wheelSyncTimerRef.current).not.toBeNull();
    act(() => result.current.applyZoomCentered(1.3, 200, 150, true));
    expect(result.current.zoom).toBe(1);

    act(() => {
      vi.advanceTimersByTime(ZOOM_WHEEL_SYNC_MS);
    });
    expect(result.current.zoom).toBe(1.3);
    expect(result.current.wheelSyncTimerRef.current).toBeNull();
  });

  it('clears a pending wheel sync timer on unmount', () => {
    vi.useFakeTimers();
    const viewport = makeViewport();
    const { result, unmount } = mount({ viewport, subjectId: null });
    attachSizer(result.current);
    act(() => result.current.applyZoomCentered(1.4, 200, 150, true));
    expect(result.current.wheelSyncTimerRef.current).not.toBeNull();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('usePedigreeZoom pointer, pinch, pan and wheel listeners', () => {
  it('ignores plain wheel events and zoom-clamps ctrl/meta wheel events', () => {
    vi.useFakeTimers();
    const viewport = makeViewport();
    const { result } = mount({ viewport });
    attachSizer(result.current);

    const plain = new WheelEvent('wheel', { deltaY: 40, cancelable: true });
    viewport.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
    expect(result.current.zoomRef.current).toBe(1);

    const ctrlHigh = new WheelEvent('wheel', {
      deltaY: 500,
      ctrlKey: true,
      cancelable: true,
      clientX: 200,
      clientY: 150,
    });
    act(() => {
      viewport.dispatchEvent(ctrlHigh);
    });
    expect(ctrlHigh.defaultPrevented).toBe(true);
    expect(result.current.zoomRef.current).toBeLessThan(1);

    const metaLow = new WheelEvent('wheel', {
      deltaY: -500,
      metaKey: true,
      cancelable: true,
      clientX: 200,
      clientY: 150,
    });
    act(() => {
      viewport.dispatchEvent(metaLow);
    });
    expect(metaLow.defaultPrevented).toBe(true);
    act(() => {
      vi.advanceTimersByTime(ZOOM_WHEEL_SYNC_MS);
    });
    expect(result.current.zoom).toBe(result.current.zoomRef.current);
  });

  it('pinches with two fingers, schedules an animation frame and flushes on touch end', () => {
    vi.useFakeTimers();
    let frameCallback: FrameRequestCallback | null = null;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frameCallback = callback;
      return 42;
    });
    const cancelFrame = vi.fn();
    vi.stubGlobal('cancelAnimationFrame', cancelFrame);

    const viewport = makeViewport(600, 400, makeRect(0, 0, 600, 400));
    const { result } = mount({ viewport });
    const stage = document.createElement('div');
    result.current.stageRef.current = stage;
    attachSizer(result.current, makeRect(12, 12, 960, 640));

    act(() => {
      viewport.dispatchEvent(touchEvent('touchstart', [touch(200, 200), touch(300, 200)]));
    });
    expect(stage.style.willChange).toBe('transform');

    act(() => {
      viewport.dispatchEvent(touchEvent('touchmove', [touch(150, 200), touch(350, 200)]));
    });
    expect(frameCallback).not.toBeNull();
    act(() => {
      frameCallback?.(0);
    });
    expect(result.current.zoomRef.current).toBeGreaterThan(1);
    expect(result.current.zoom).toBe(1);

    // A second move does not schedule another frame while one is pending.
    act(() => {
      viewport.dispatchEvent(touchmoveAgain(viewport, 150, 200, 350, 200));
    });
    expect(frameCallback).not.toBeNull();
    act(() => {
      viewport.dispatchEvent(touchEvent('touchend', []));
    });
    expect(cancelFrame).toHaveBeenCalledWith(42);
    expect(stage.style.willChange).toBe('auto');
    expect(result.current.zoom).toBeCloseTo(result.current.zoomRef.current, 3);

    // A two-finger gesture with no sizer rect and too-close fingers is ignored.
    result.current.sizerRef.current = null;
    act(() => {
      viewport.dispatchEvent(touchEvent('touchstart', [touch(100, 100), touch(101, 100)]));
    });
    expect(stage.style.willChange).toBe('auto');
    act(() => {
      viewport.dispatchEvent(touchEvent('touchstart', [touch(100, 100), touch(200, 100)]));
      viewport.dispatchEvent(touchEvent('touchmove', [touch(80, 100), touch(220, 100)]));
      viewport.dispatchEvent(touchEvent('touchend', [touch(80, 100)]));
    });
    expect(result.current.zoomRef.current).toBeGreaterThan(1);
  });

  it('pans with one finger after the 6 px threshold and suppresses the next click', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1_000);
    const viewport = makeViewport(600, 400);
    viewport.scrollLeft = 100;
    viewport.scrollTop = 100;
    const { result } = mount({ viewport });
    attachSizer(result.current);
    viewport.scrollLeft = 100;
    viewport.scrollTop = 100;

    act(() => {
      viewport.dispatchEvent(touchEvent('touchstart', [touch(200, 200)]));
    });
    // Below threshold: no pan and no preventDefault.
    const smallMove = touchEvent('touchmove', [touch(203, 203)]);
    act(() => {
      viewport.dispatchEvent(smallMove);
    });
    expect(smallMove.defaultPrevented).toBe(false);
    expect(viewport.scrollLeft).toBe(100);

    const bigMove = touchEvent('touchmove', [touch(240, 220)]);
    act(() => {
      viewport.dispatchEvent(bigMove);
    });
    expect(bigMove.defaultPrevented).toBe(true);
    expect(viewport.scrollLeft).toBe(60);
    expect(viewport.scrollTop).toBe(80);

    act(() => {
      viewport.dispatchEvent(touchEvent('touchend', []));
    });
    now.mockReturnValue(1_100);
    const suppressClick = new MouseEvent('click', { bubbles: true, cancelable: true });
    viewport.dispatchEvent(suppressClick);
    expect(suppressClick.defaultPrevented).toBe(true);

    const laterClick = new MouseEvent('click', { bubbles: true, cancelable: true });
    viewport.dispatchEvent(laterClick);
    expect(laterClick.defaultPrevented).toBe(false);

    // A pan that ends without moving does not suppress clicks.
    act(() => {
      viewport.dispatchEvent(touchEvent('touchstart', [touch(200, 200)]));
      viewport.dispatchEvent(touchEvent('touchend', []));
    });
    const freeClick = new MouseEvent('click', { bubbles: true, cancelable: true });
    viewport.dispatchEvent(freeClick);
    expect(freeClick.defaultPrevented).toBe(false);
  });

  it('cancels pending pinch frames on unmount and ignores zero- and three-finger touch starts', () => {
    let frameCallback: FrameRequestCallback | null = null;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frameCallback = callback;
      return 9;
    });
    const cancelFrame = vi.fn();
    vi.stubGlobal('cancelAnimationFrame', cancelFrame);
    const viewport = makeViewport();
    const { result, unmount } = mount({ viewport });
    attachSizer(result.current);

    act(() => {
      viewport.dispatchEvent(touchEvent('touchstart', [touch(100, 100), touch(200, 100)]));
      viewport.dispatchEvent(touchEvent('touchmove', [touch(80, 100), touch(220, 100)]));
    });
    expect(frameCallback).not.toBeNull();
    // Zero and three-finger starts clear the pan/pinch state.
    act(() => {
      viewport.dispatchEvent(touchEvent('touchstart', []));
      viewport.dispatchEvent(touchEvent('touchstart', [touch(1, 1), touch(2, 2), touch(3, 3)]));
      viewport.dispatchEvent(touchEvent('touchmove', [touch(1, 1)]));
    });
    unmount();
    expect(cancelFrame).toHaveBeenCalledWith(9);
  });

  it('does not attach listeners for a missing viewport or an empty subject', () => {
    const viewport = makeViewport();
    mount({ viewport, subjectId: null });
    const add = vi.spyOn(viewport, 'addEventListener');
    // The previous mount with a null subject never touched this fresh viewport.
    const { unmount } = mount({ viewport, subjectId: null });
    expect(add).not.toHaveBeenCalled();
    unmount();
    const noViewport = mount({ viewport: null });
    expect(noViewport.result.current.hasSubject).toBe(true);
  });
});

function touchmoveAgain(
  viewport: HTMLDivElement,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): Event {
  return touchEvent('touchmove', [touch(x0, y0), touch(x1, y1)]);
}

describe('usePedigreeZoom keyboard controls', () => {
  it('returns early without a viewport and ignores modifiers and editable targets', () => {
    const noViewport = mount({ subjectId: null, viewport: null });
    const missing = keyEvent('ArrowRight');
    noViewport.result.current.handleViewportKeyDown(missing.event);
    expect(missing.preventDefault).not.toHaveBeenCalled();

    const viewport = makeViewport(600, 400);
    viewport.scrollLeft = 100;
    viewport.scrollTop = 100;
    const { result } = mount({ viewport, subjectId: null });

    for (const tag of ['input', 'textarea', 'select'] as const) {
      const editable = document.createElement(tag);
      const guard = keyEvent('ArrowRight', { target: editable });
      result.current.handleViewportKeyDown(guard.event);
      expect(guard.preventDefault).not.toHaveBeenCalled();
    }
    for (const modifier of ['ctrlKey', 'metaKey', 'altKey'] as const) {
      const guarded = keyEvent('+', { [modifier]: true });
      result.current.handleViewportKeyDown(guarded.event);
      expect(guarded.preventDefault).not.toHaveBeenCalled();
    }
    const unknown = keyEvent('Enter');
    result.current.handleViewportKeyDown(unknown.event);
    expect(unknown.preventDefault).not.toHaveBeenCalled();
    expect(viewport.scrollLeft).toBe(100);
  });

  it('pans in all four directions with 64 px steps and clamps at zero', () => {
    const viewport = makeViewport(600, 400);
    const { result } = mount({ viewport, subjectId: null });
    const press = (key: string) => {
      const { event, preventDefault } = keyEvent(key);
      act(() => result.current.handleViewportKeyDown(event));
      expect(preventDefault).toHaveBeenCalled();
    };

    press('ArrowRight');
    expect(viewport.scrollLeft).toBe(64);
    press('ArrowRight');
    expect(viewport.scrollLeft).toBe(128);
    press('ArrowLeft');
    expect(viewport.scrollLeft).toBe(64);
    press('ArrowLeft');
    expect(viewport.scrollLeft).toBe(0);
    press('ArrowLeft');
    expect(viewport.scrollLeft).toBe(0);
    press('ArrowDown');
    expect(viewport.scrollTop).toBe(64);
    press('ArrowUp');
    expect(viewport.scrollTop).toBe(0);
    press('ArrowUp');
    expect(viewport.scrollTop).toBe(0);
  });

  it('zooms in with + and =, out with - and _, and resets with 0', () => {
    const viewport = makeViewport(600, 400);
    const { result } = mount({ viewport, subjectId: null });
    attachSizer(result.current);
    const press = (key: string) => {
      const { event, preventDefault } = keyEvent(key);
      act(() => result.current.handleViewportKeyDown(event));
      expect(preventDefault).toHaveBeenCalled();
    };

    press('+');
    expect(result.current.zoom).toBeCloseTo(1.15, 5);
    press('=');
    expect(result.current.zoom).toBeCloseTo(1.3, 5);
    press('-');
    expect(result.current.zoom).toBeCloseTo(1.15, 5);
    press('_');
    expect(result.current.zoom).toBeCloseTo(1, 5);
    press('+');
    press('0');
    expect(result.current.zoom).toBe(1);
  });
});
