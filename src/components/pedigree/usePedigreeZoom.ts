/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pedigree chart's zoom, pinch, pan, fit and keyboard controls.
 * PART 2 — FOR AI / DEVELOPERS: Zoom and viewport concern split out of `usePedigreeScreenBindings`.
 */

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MutableRefObject } from 'react';
import { ZOOM_WHEEL_SYNC_MS } from '@utils/timingConstants';
import { computeZoomAnchor, computeZoomScrollTargets } from '@features/viewport/zoomFocalPoint';
import {
  clampTreeZoom,
  MIN_FIT_TREE_ZOOM,
  resolveOpeningTreeScroll,
  resolveOpeningTreeZoom,
} from './pedigreeScreenHelpers';
import type { PedigreeGenerationDepth } from '../../domain/models';

export function usePedigreeZoom(
  subjectId: string | null,
  viewportRef: MutableRefObject<HTMLDivElement | null>,
  canvasWidth: number,
  canvasHeight: number,
  cardWidth: number,
  cardHeight: number,
  drawnGenerations: PedigreeGenerationDepth,
  nodeCoords: Map<string, { x: number; y: number }>
) {

  const [zoom, setZoom] = useState<number>(1);
  const sizerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const zoomLabelRef = useRef<HTMLButtonElement | null>(null);
  const zoomRef = useRef<number>(zoom);
  const canvasDimsRef = useRef<{ width: number; height: number }>({ width: 960, height: 640 });
  const wheelSyncTimerRef = useRef<number | null>(null);

  canvasDimsRef.current = { width: canvasWidth, height: canvasHeight };

  // The narrow 320 px CSS scroll snap can pull the chart to a parent column while it mounts.
  // Hold snap off for the programmatic open/Fit frame, then release it after the keeper's first pan.
  const holdOpeningScrollSnap = useCallback((viewport: HTMLDivElement) => {
    if (window.getComputedStyle(viewport).scrollSnapType !== 'none') {
      viewport.style.scrollSnapType = 'none';
    }
  }, []);

  const releaseOpeningScrollSnap = useCallback(() => {
    const viewport = viewportRef.current;
    if (viewport && viewport.style.scrollSnapType === 'none') {
      viewport.style.scrollSnapType = '';
    }
  }, [viewportRef]);

  useEffect(() => {
    return () => {
      if (wheelSyncTimerRef.current !== null) {
        window.clearTimeout(wheelSyncTimerRef.current);
      }
    };
  }, []);

  const applyVisualZoomFrame = useCallback(
    (nextZoomRaw: number, scrollLeft: number, scrollTop: number) => {
      const nextZoom = clampTreeZoom(nextZoomRaw);
      zoomRef.current = nextZoom;

      const dims = canvasDimsRef.current;
      if (sizerRef.current) {
        sizerRef.current.style.width = `${dims.width * nextZoom}px`;
        sizerRef.current.style.height = `${dims.height * nextZoom}px`;
      }
      if (stageRef.current) {
        stageRef.current.style.transform = `scale(${nextZoom})`;
      }
      if (viewportRef.current) {
        viewportRef.current.scrollLeft = Math.max(0, scrollLeft);
        viewportRef.current.scrollTop = Math.max(0, scrollTop);
      }
      if (zoomLabelRef.current) {
        zoomLabelRef.current.textContent = `${Math.round(nextZoom * 100)}%`;
      }
      return nextZoom;
    },
    []
  );

  const commitZoomToReact = useCallback(() => {
    setZoom(Math.round(zoomRef.current * 1000) / 1000);
  }, []);

  const applyZoomCentered = useCallback(
    (nextZoomRaw: number, clientX?: number, clientY?: number, deferReactSync = false) => {
      const viewport = viewportRef.current;
      const prevZoom = zoomRef.current;
      const nextZoom = clampTreeZoom(nextZoomRaw);
      if (Math.abs(nextZoom - prevZoom) < 0.0005) return;

      if (!viewport) {
        zoomRef.current = nextZoom;
        setZoom(nextZoom);
        return;
      }

      const vpRect = viewport.getBoundingClientRect();
      const sizerRect = sizerRef.current?.getBoundingClientRect();

      const focalVpX = clientX !== undefined ? clientX - vpRect.left : viewport.clientWidth / 2;
      const focalVpY = clientY !== undefined ? clientY - vpRect.top : viewport.clientHeight / 2;

      const anchor = computeZoomAnchor({
        viewportRect: vpRect,
        sizerRect: sizerRect ?? null,
        scrollLeft: viewport.scrollLeft,
        scrollTop: viewport.scrollTop,
        focalVpX,
        focalVpY,
        prevZoom,
      });
      const { scrollLeft, scrollTop } = computeZoomScrollTargets(
        anchor,
        nextZoom,
        focalVpX,
        focalVpY
      );

      applyVisualZoomFrame(nextZoom, scrollLeft, scrollTop);

      if (deferReactSync) {
        if (wheelSyncTimerRef.current !== null) {
          window.clearTimeout(wheelSyncTimerRef.current);
        }
        wheelSyncTimerRef.current = window.setTimeout(() => {
          wheelSyncTimerRef.current = null;
          commitZoomToReact();
        }, ZOOM_WHEEL_SYNC_MS);
      } else {
        commitZoomToReact();
      }
    },
    [applyVisualZoomFrame, commitZoomToReact]
  );

  const hasSubject = Boolean(subjectId);
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !hasSubject) return;

    let pinchStartDist = 0;
    let pinchStartZoom = 1;
    let pinchOriginLeft = 12;
    let pinchOriginTop = 12;
    let pinchContentX = 0;
    let pinchContentY = 0;
    let isPinching = false;
    let pendingPinchFrame: number | null = null;
    let latestTouchMetrics: { dist: number; midClientX: number; midClientY: number } | null = null;

    let isPanning = false;
    let panMoved = false;
    let restoreSnapOnGestureEnd = false;
    let panStartX = 0;
    let panStartY = 0;
    let panStartScrollLeft = 0;
    let panStartScrollTop = 0;
    let suppressClickUntil = 0;

    const getTouchMetrics = (touches: TouchList) => {
      const t0 = touches[0];
      const t1 = touches[1];
      return {
        dist: Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY),
        midClientX: (t0.clientX + t1.clientX) / 2,
        midClientY: (t0.clientY + t1.clientY) / 2,
      };
    };

    const flushPedigreePinchFrame = () => {
      pendingPinchFrame = null;
      if (!isPinching || !latestTouchMetrics || pinchStartDist <= 0) return;

      const { dist, midClientX, midClientY } = latestTouchMetrics;
      const vpRect = viewport.getBoundingClientRect();
      const midVpX = midClientX - vpRect.left;
      const midVpY = midClientY - vpRect.top;

      const nextZoom = clampTreeZoom(pinchStartZoom * (dist / pinchStartDist));
      const { scrollLeft, scrollTop } = computeZoomScrollTargets(
        { originLeft: pinchOriginLeft, originTop: pinchOriginTop, contentX: pinchContentX, contentY: pinchContentY },
        nextZoom,
        midVpX,
        midVpY
      );

      applyVisualZoomFrame(nextZoom, scrollLeft, scrollTop);
    };

    const onPedigreeTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        isPanning = false;
        panMoved = false;
        if (e.cancelable) e.preventDefault();
        const metrics = getTouchMetrics(e.touches);
        if (metrics.dist <= 4) return;

        const vpRect = viewport.getBoundingClientRect();
        const sizerRect = sizerRef.current?.getBoundingClientRect();
        pinchOriginLeft = sizerRect ? sizerRect.left - vpRect.left + viewport.scrollLeft : 12;
        pinchOriginTop = sizerRect ? sizerRect.top - vpRect.top + viewport.scrollTop : 12;

        isPinching = true;
        restoreSnapOnGestureEnd = true;
        pinchStartDist = metrics.dist;
        pinchStartZoom = zoomRef.current;

        const midVpX = metrics.midClientX - vpRect.left;
        const midVpY = metrics.midClientY - vpRect.top;
        pinchContentX = (viewport.scrollLeft + midVpX - pinchOriginLeft) / pinchStartZoom;
        pinchContentY = (viewport.scrollTop + midVpY - pinchOriginTop) / pinchStartZoom;
        latestTouchMetrics = metrics;

        if (stageRef.current) {
          stageRef.current.style.willChange = 'transform';
        }
      } else if (e.touches.length === 1) {
        isPinching = false;
        isPanning = true;
        panMoved = false;
        restoreSnapOnGestureEnd = false;
        panStartX = e.touches[0].clientX;
        panStartY = e.touches[0].clientY;
        panStartScrollLeft = viewport.scrollLeft;
        panStartScrollTop = viewport.scrollTop;
      } else {
        isPinching = false;
        isPanning = false;
        panMoved = false;
      }
    };

    const onPedigreeTouchMove = (e: TouchEvent) => {
      if (isPinching && e.touches.length === 2) {
        if (e.cancelable) e.preventDefault();
        latestTouchMetrics = getTouchMetrics(e.touches);
        if (pendingPinchFrame === null) {
          pendingPinchFrame = window.requestAnimationFrame(flushPedigreePinchFrame);
        }
        return;
      }
      if (isPanning && e.touches.length === 1) {
        const dx = e.touches[0].clientX - panStartX;
        const dy = e.touches[0].clientY - panStartY;
        if (!panMoved && Math.hypot(dx, dy) > 6) {
          panMoved = true;
          restoreSnapOnGestureEnd = true;
        }
        if (panMoved) {
          if (e.cancelable) e.preventDefault();
          viewport.scrollLeft = Math.max(0, panStartScrollLeft - dx);
          viewport.scrollTop = Math.max(0, panStartScrollTop - dy);
        }
      }
    };

    const finishPedigreePinch = (e: TouchEvent) => {
      if (e.touches.length < 2 && isPinching) {
        if (pendingPinchFrame !== null) {
          window.cancelAnimationFrame(pendingPinchFrame);
          flushPedigreePinchFrame();
        }
        isPinching = false;
        latestTouchMetrics = null;
        if (stageRef.current) {
          stageRef.current.style.willChange = 'auto';
        }
        commitZoomToReact();
      }
      if (e.touches.length === 0 && isPanning) {
        if (panMoved) {
          suppressClickUntil = performance.now() + 350;
        }
        isPanning = false;
        panMoved = false;
      }
      if (e.touches.length === 0 && restoreSnapOnGestureEnd) {
        releaseOpeningScrollSnap();
        restoreSnapOnGestureEnd = false;
      }
    };

    const onClickCapture = (e: MouseEvent) => {
      if (performance.now() < suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
        suppressClickUntil = 0;
      }
    };

    const onPedigreeWheel = (e: WheelEvent) => {
      releaseOpeningScrollSnap();
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const clampedDelta = Math.max(-60, Math.min(60, e.deltaY));
      const scaleFactor = Math.exp(-clampedDelta * 0.008);
      applyZoomCentered(zoomRef.current * scaleFactor, e.clientX, e.clientY, true);
    };

    viewport.addEventListener('touchstart', onPedigreeTouchStart, { passive: false });
    viewport.addEventListener('touchmove', onPedigreeTouchMove, { passive: false });
    viewport.addEventListener('touchend', finishPedigreePinch, { passive: true });
    viewport.addEventListener('touchcancel', finishPedigreePinch, { passive: true });
    viewport.addEventListener('click', onClickCapture, true);
    viewport.addEventListener('wheel', onPedigreeWheel, { passive: false });

    return () => {
      if (pendingPinchFrame !== null) {
        window.cancelAnimationFrame(pendingPinchFrame);
      }
      viewport.removeEventListener('touchstart', onPedigreeTouchStart);
      viewport.removeEventListener('touchmove', onPedigreeTouchMove);
      viewport.removeEventListener('touchend', finishPedigreePinch);
      viewport.removeEventListener('touchcancel', finishPedigreePinch);
      viewport.removeEventListener('click', onClickCapture, true);
      viewport.removeEventListener('wheel', onPedigreeWheel);
    };
  }, [hasSubject, applyVisualZoomFrame, applyZoomCentered, commitZoomToReact, releaseOpeningScrollSnap, viewportRef]);

  const prevSubjectIdRef = useRef<string | null>(subjectId);
  const hasAutoFittedRef = useRef(false);

  const handleFitTreeWidth = () => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    holdOpeningScrollSnap(viewport);
    const availableWidth = Math.max(240, viewport.clientWidth - 24);
    const fit = clampTreeZoom(
      Math.max(MIN_FIT_TREE_ZOOM, Math.min(1, availableWidth / canvasDimsRef.current.width))
    );
    applyVisualZoomFrame(fit, 0, 0);
    setZoom(Math.round(fit * 1000) / 1000);
  };

  useEffect(() => {
    const nextId = subjectId;
    const subjectChanged = prevSubjectIdRef.current !== nextId;
    if (!nextId) {
      prevSubjectIdRef.current = null;
      hasAutoFittedRef.current = false;
      return;
    }
    if (!subjectChanged && hasAutoFittedRef.current) return;
    prevSubjectIdRef.current = nextId;

    const viewport = viewportRef.current;
    if (viewport && viewport.clientWidth > 0 && canvasDimsRef.current.width > 0) {
      hasAutoFittedRef.current = true;
      holdOpeningScrollSnap(viewport);
      const openingZoom = resolveOpeningTreeZoom(viewport.clientWidth, canvasDimsRef.current.width);
      const subjectNode = nodeCoords.get('0:0');
      const openingScroll = resolveOpeningTreeScroll({
        viewportWidth: viewport.clientWidth,
        viewportHeight: viewport.clientHeight,
        canvasWidth,
        canvasHeight,
        zoom: openingZoom,
        subjectX: subjectNode?.x ?? 0,
        subjectY: subjectNode?.y ?? 0,
        cardWidth,
        cardHeight,
      });
      applyVisualZoomFrame(openingZoom, openingScroll.scrollLeft, openingScroll.scrollTop);
      setZoom(Math.round(openingZoom * 1000) / 1000);
    } else if (subjectChanged) {
      applyVisualZoomFrame(1, 0, 0);
      setZoom(1);
    }
  }, [
    subjectId,
    applyVisualZoomFrame,
    nodeCoords,
    canvasWidth,
    canvasHeight,
    cardWidth,
    cardHeight,
    holdOpeningScrollSnap,
    viewportRef,
  ]);

  useEffect(() => {
    zoomRef.current = zoom;
    if (sizerRef.current) {
      sizerRef.current.style.width = `${canvasWidth * zoom}px`;
      sizerRef.current.style.height = `${canvasHeight * zoom}px`;
    }
    if (stageRef.current) {
      stageRef.current.style.transform = `scale(${zoom})`;
    }
    if (zoomLabelRef.current) {
      zoomLabelRef.current.textContent = `${Math.round(zoom * 100)}%`;
    }
  }, [zoom, drawnGenerations, canvasWidth, canvasHeight]);

  const handleViewportKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const vp = viewportRef.current;
    if (!vp) return;
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      e.target instanceof HTMLSelectElement
    ) {
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', '+', '=', '-', '_', '0'].includes(e.key)) return;
    releaseOpeningScrollSnap();

    const panStep = 64;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      vp.scrollLeft += panStep;
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      vp.scrollLeft = Math.max(0, vp.scrollLeft - panStep);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      vp.scrollTop += panStep;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      vp.scrollTop = Math.max(0, vp.scrollTop - panStep);
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      applyZoomCentered(zoomRef.current + 0.15);
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      applyZoomCentered(zoomRef.current - 0.15);
    } else if (e.key === '0') {
      e.preventDefault();
      applyZoomCentered(1);
    }
  };

  return {
    applyVisualZoomFrame,
    applyZoomCentered,
    canvasDimsRef,
    commitZoomToReact,
    handleFitTreeWidth,
    handleViewportKeyDown,
    hasSubject,
    prevSubjectIdRef,
    setZoom,
    sizerRef,
    stageRef,
    wheelSyncTimerRef,
    zoom,
    zoomLabelRef,
    zoomRef,
  };
}
