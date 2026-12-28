// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The pedigree chart zoom hook: visual zoom frames, opening fit, wheel and keyboard zoom/pan,
 * touch pinch and pan, the click suppression after a pan, and the Fit button.
 */

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useRef, type MutableRefObject } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { usePedigreeZoom } from '../pedigree/usePedigreeZoom';
import { ZOOM_WHEEL_SYNC_MS } from '@utils/timingConstants';

type ZoomApi = ReturnType<typeof usePedigreeZoom>;

let api: ZoomApi | null = null;

function setBox(
  node: HTMLElement,
  width: number,
  height: number,
  left = 0,
  top = 0
): void {
  Object.defineProperty(node, 'clientWidth', { configurable: true, value: width });
  Object.defineProperty(node, 'clientHeight', { configurable: true, value: height });
  node.getBoundingClientRect = () =>
    ({
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
      toJSON: () => ({}),
    }) as DOMRect;
}

function Harness({
  subjectId = 'subject-1',
  viewportWidth = 1200,
  viewportHeight = 800,
  canvasWidth = 960,
  canvasHeight = 640,
  nodeCoords = new Map<string, { x: number; y: number }>(),
}: {
  subjectId?: string | null;
  viewportWidth?: number;
  viewportHeight?: number;
  canvasWidth?: number;
  canvasHeight?: number;
  nodeCoords?: Map<string, { x: number; y: number }>;
}) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const zoom = usePedigreeZoom(
    subjectId,
    viewportRef as MutableRefObject<HTMLDivElement | null>,
    canvasWidth,
    canvasHeight,
    170,
    70,
    3,
    nodeCoords
  );
  api = zoom;
  return (
    <>
      <div
        data-testid="viewport"
        tabIndex={0}
        ref={(node) => {
          viewportRef.current = node;
          if (node) setBox(node, viewportWidth, viewportHeight);
        }}
        onKeyDown={zoom.handleViewportKeyDown}
      />
      <div data-testid="sizer" ref={zoom.sizerRef} />
      <div data-testid="stage" ref={zoom.stageRef} />
      <button data-testid="zoom-label" ref={zoom.zoomLabelRef} onClick={zoom.handleFitTreeWidth} />
    </>
  );
}

function viewport(): HTMLDivElement {
  return screen.getByTestId('viewport') as HTMLDivElement;
}

function touchEvent(type: string, points: Array<[number, number]>): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const touches = points.map(([clientX, clientY]) => ({ clientX, clientY }));
  Object.defineProperty(event, 'touches', { value: touches });
  return event;
}

afterEach(() => {
  cleanup();
  api = null;
  vi.useRealTimers();
});

describe('usePedigreeZoom', () => {
  it('applies a clamped visual zoom frame to the sizer, stage, viewport and label', () => {
    render(<Harness subjectId={null} />);
    expect(api).not.toBeNull();

    act(() => {
      api!.applyVisualZoomFrame(5, -10, 30);
    });
    expect(api!.zoomRef.current).toBe(2);
    const sizer = screen.getByTestId('sizer');
    const stage = screen.getByTestId('stage');
    expect(sizer.style.width).toBe('1920px');
    expect(sizer.style.height).toBe('1280px');
    expect(stage.style.transform).toBe('scale(2)');
    const label = screen.getByTestId('zoom-label');
    expect(label.textContent).toBe('200%');
    expect(viewport().scrollLeft).toBe(0);
    expect(viewport().scrollTop).toBe(30);

    act(() => {
      api!.applyVisualZoomFrame(0.01, 0, 0);
    });
    expect(api!.zoomRef.current).toBe(0.2);
    expect(label.textContent).toBe('20%');
  });

  it('auto-fits the tree when a subject appears and resets when the subject changes', () => {
    const coords = new Map([['0:0', { x: 120, y: 90 }]]);
    const { rerender } = render(
      <Harness subjectId="kit" viewportWidth={1200} viewportHeight={800} canvasWidth={2000} canvasHeight={1400} nodeCoords={coords} />
    );
    // 1200 - 24 = 1176 available; 1176 / 2000 = 0.588.
    expect(api!.zoom).toBeCloseTo(0.588, 3);
    expect(screen.getByTestId('sizer').style.width).toBe('1176px');

    rerender(<Harness subjectId={null} viewportWidth={1200} viewportHeight={800} canvasWidth={2000} canvasHeight={1400} nodeCoords={coords} />);
    rerender(<Harness subjectId="pup" viewportWidth={1200} viewportHeight={800} canvasWidth={2000} canvasHeight={1400} nodeCoords={coords} />);
    expect(api!.zoom).toBeCloseTo(0.588, 3);
  });

  it('resets zoom when a subject opens with no measurable viewport', () => {
    render(<Harness subjectId="kit" viewportWidth={0} viewportHeight={0} />);
    expect(api!.zoom).toBe(1);
    expect(screen.getByTestId('stage').style.transform).toBe('scale(1)');
  });

  it('zooms on ctrl/meta wheel and commits the React zoom after the sync window', () => {
    vi.useFakeTimers();
    render(<Harness />);
    const vp = viewport();

    // Plain wheel is ignored.
    act(() => {
      vp.dispatchEvent(new WheelEvent('wheel', { deltaY: 30, bubbles: true, cancelable: true }));
    });
    expect(api!.zoomRef.current).toBe(1);

    act(() => {
      vp.dispatchEvent(
        new WheelEvent('wheel', { deltaY: -120, ctrlKey: true, bubbles: true, cancelable: true })
      );
    });
    expect(api!.zoomRef.current).toBeGreaterThan(1);
    expect(api!.zoomRef.current).toBeCloseTo(Math.exp(60 * 0.008), 3);
    // React zoom is deferred until the wheel sync timer fires.
    expect(api!.zoom).toBe(1);
    act(() => {
      vi.advanceTimersByTime(ZOOM_WHEEL_SYNC_MS + 1);
    });
    expect(api!.zoom).toBeCloseTo(api!.zoomRef.current, 3);

    act(() => {
      vp.dispatchEvent(
        new WheelEvent('wheel', { deltaY: 120, metaKey: true, bubbles: true, cancelable: true })
      );
    });
    expect(api!.zoomRef.current).toBeLessThan(Math.exp(60 * 0.008));
    act(() => {
      vi.advanceTimersByTime(ZOOM_WHEEL_SYNC_MS + 1);
    });
    expect(api!.zoom).toBeCloseTo(1, 3);
  });

  it('pans and zooms from the keyboard and ignores form fields and modifier keys', () => {
    render(<Harness />);
    const vp = viewport();
    vi.spyOn(vp, 'clientWidth', 'get').mockReturnValue(1200);
    expect(api).not.toBeNull();

    fireEvent.keyDown(vp, { key: 'ArrowRight' });
    expect(vp.scrollLeft).toBe(64);
    fireEvent.keyDown(vp, { key: 'ArrowLeft' });
    expect(vp.scrollLeft).toBe(0);
    fireEvent.keyDown(vp, { key: 'ArrowDown' });
    expect(vp.scrollTop).toBe(64);
    fireEvent.keyDown(vp, { key: 'ArrowUp' });
    expect(vp.scrollTop).toBe(0);

    fireEvent.keyDown(vp, { key: '+' });
    expect(api!.zoomRef.current).toBeCloseTo(1.15, 3);
    fireEvent.keyDown(vp, { key: '-' });
    expect(api!.zoomRef.current).toBeCloseTo(1, 3);
    fireEvent.keyDown(vp, { key: '=' });
    expect(api!.zoomRef.current).toBeCloseTo(1.15, 3);
    fireEvent.keyDown(vp, { key: '0' });
    expect(api!.zoomRef.current).toBeCloseTo(1, 3);

    const scrollBeforeModifiers = vp.scrollLeft;
    fireEvent.keyDown(vp, { key: 'ArrowRight', ctrlKey: true });
    fireEvent.keyDown(vp, { key: '+', altKey: true });
    expect(vp.scrollLeft).toBe(scrollBeforeModifiers);
    expect(api!.zoomRef.current).toBeCloseTo(1, 3);

    const input = document.createElement('input');
    vp.appendChild(input);
    fireEvent.keyDown(input, { key: '+' });
    expect(api!.zoomRef.current).toBeCloseTo(1, 3);
  });

  it('fits the tree width from the Fit button', () => {
    render(<Harness viewportWidth={600} />);
    fireEvent.click(screen.getByTestId('zoom-label'));
    // (600 - 24) / 960 = 0.6
    expect(api!.zoom).toBeCloseTo(0.6, 3);
    expect(screen.getByTestId('sizer').style.width).toBe('576px');
    expect(screen.getByTestId('zoom-label').textContent).toBe('60%');
    expect(viewport().scrollLeft).toBe(0);
  });

  it('pans with one finger, suppresses the trailing click, and pinches with two fingers', () => {
    let rafCallback: FrameRequestCallback | null = null;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallback = cb;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
    render(<Harness />);
    const vp = viewport();

    act(() => {
      api!.applyVisualZoomFrame(1, 200, 200);
    });

    // Single-finger pan moves the viewport in the opposite direction of the drag.
    vp.dispatchEvent(touchEvent('touchstart', [[100, 100]]));
    vp.dispatchEvent(touchEvent('touchmove', [[140, 110]]));
    expect(vp.scrollLeft).toBe(160);
    expect(vp.scrollTop).toBe(190);
    vp.dispatchEvent(touchEvent('touchmove', [[102, 101]]));
    expect(vp.scrollLeft).toBe(198);
    expect(vp.scrollTop).toBe(199);

    // A click right after the pan ends is suppressed.
    vp.dispatchEvent(touchEvent('touchend', []));
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    vp.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    const secondClick = new MouseEvent('click', { bubbles: true, cancelable: true });
    vp.dispatchEvent(secondClick);
    expect(secondClick.defaultPrevented).toBe(false);

    // Two-finger pinch: fingers move from 100 px apart to 200 px apart, doubling the zoom.
    act(() => {
      api!.applyVisualZoomFrame(1, 0, 0);
    });
    vp.dispatchEvent(touchEvent('touchstart', [[150, 150], [250, 150]]));
    expect(screen.getByTestId('stage').style.willChange).toBe('transform');
    vp.dispatchEvent(touchEvent('touchmove', [[100, 150], [300, 150]]));
    expect(rafCallback).not.toBeNull();
    act(() => {
      rafCallback?.(0);
    });
    expect(api!.zoomRef.current).toBeCloseTo(2, 3);
    act(() => {
      vp.dispatchEvent(touchEvent('touchend', []));
    });
    expect(screen.getByTestId('stage').style.willChange).toBe('auto');
    expect(api!.zoom).toBeCloseTo(2, 3);
  });

  it('ignores a near-zero pinch start and a three-finger touch', () => {
    let rafCallback: FrameRequestCallback | null = null;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallback = cb;
      return 1;
    });
    render(<Harness />);
    const vp = viewport();
    // Distance 2 px is below the 4 px threshold, so no pinch starts.
    vp.dispatchEvent(touchEvent('touchstart', [[100, 100], [102, 100]]));
    vp.dispatchEvent(touchEvent('touchmove', [[50, 100], [250, 100]]));
    act(() => {
      rafCallback?.(0);
    });
    expect(api!.zoomRef.current).toBe(1);

    // Three touches cancel pinch and pan.
    vp.dispatchEvent(touchEvent('touchstart', [[100, 100], [250, 100], [400, 100]]));
    vp.dispatchEvent(touchEvent('touchmove', [[140, 100], [290, 100], [440, 100]]));
    act(() => {
      rafCallback?.(0);
    });
    expect(api!.zoomRef.current).toBe(1);
  });
});
