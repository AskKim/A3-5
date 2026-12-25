/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The print preview's pinch, wheel and pan listener wiring, moved out of the modal so the modal keeps the markup and this keeps the gestures.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lifted verbatim from `PrintPreviewModal` (IMP-553): the same touch metrics, iframe coordinate
 * mapping, requestAnimationFrame pinch flush, Ctrl/Cmd wheel zoom and listener options. The modal
 * supplies its refs and two zoom callbacks, so behavior and cleanup are unchanged.
 */
import { clampPreviewZoom } from '@features/document-export/printStagePresenters';
import { computeZoomScrollTargets } from '@features/viewport/zoomFocalPoint';

/** The refs and zoom callbacks the preview's gestures drive. */
interface PreviewGestureDeps {
  iframeRef: React.MutableRefObject<HTMLIFrameElement | null>;
  viewportRef: React.MutableRefObject<HTMLDivElement | null>;
  sizerRef: React.MutableRefObject<HTMLDivElement | null>;
  zoomRef: React.MutableRefObject<number>;
  applyVisualZoomFrame: (nextZoom: number, scrollLeft: number, scrollTop: number) => void;
  applyZoomCentered: (
    nextZoomRaw: number,
    clientX?: number,
    clientY?: number,
    deferReactSync?: boolean
  ) => void;
  commitZoomToReact: () => void;
}

export function attachPreviewPinchAndWheelListeners(
  deps: PreviewGestureDeps,
  target: HTMLElement | Document,
  isInsideIframe: boolean
): () => void {
      let pinchStartDist = 0;
      let pinchStartZoom = 1;
      let pinchOriginLeft = 12;
      let pinchOriginTop = 12;
      let pinchContentX = 0;
      let pinchContentY = 0;
      let isPinching = false;
      let pendingPinchFrame: number | null = null;
      let latestTouchMetrics: { dist: number; midClientX: number; midClientY: number } | null =
        null;

      const toViewportCoords = (clientX: number, clientY: number) => {
        if (!isInsideIframe || !deps.iframeRef.current) {
          return { x: clientX, y: clientY };
        }
        const iframeRect = deps.iframeRef.current.getBoundingClientRect();
        return {
          x: iframeRect.left + clientX * deps.zoomRef.current,
          y: iframeRect.top + clientY * deps.zoomRef.current,
        };
      };

      const getViewportTouchMetrics = (touches: TouchList) => {
        const t0 = touches[0];
        const t1 = touches[1];
        const p0 = toViewportCoords(t0.clientX, t0.clientY);
        const p1 = toViewportCoords(t1.clientX, t1.clientY);
        return {
          dist: Math.hypot(p1.x - p0.x, p1.y - p0.y),
          midClientX: (p0.x + p1.x) / 2,
          midClientY: (p0.y + p1.y) / 2,
        };
      };

      const flushPreviewPinchFrame = () => {
        pendingPinchFrame = null;
        const viewport = deps.viewportRef.current;
        if (!viewport || !isPinching || !latestTouchMetrics || pinchStartDist <= 0) return;

        const { dist, midClientX, midClientY } = latestTouchMetrics;
        const vpRect = viewport.getBoundingClientRect();
        const midVpX = midClientX - vpRect.left;
        const midVpY = midClientY - vpRect.top;

        const nextZoom = clampPreviewZoom(pinchStartZoom * (dist / pinchStartDist));
        const { scrollLeft, scrollTop } = computeZoomScrollTargets(
          {
            originLeft: pinchOriginLeft,
            originTop: pinchOriginTop,
            contentX: pinchContentX,
            contentY: pinchContentY,
          },
          nextZoom,
          midVpX,
          midVpY
        );

        deps.applyVisualZoomFrame(nextZoom, scrollLeft, scrollTop);
      };

      const onPreviewTouchStart = (e: TouchEvent) => {
        const viewport = deps.viewportRef.current;
        if (!viewport) return;
        if (e.touches.length === 2) {
          if (e.cancelable) e.preventDefault();
          const metrics = getViewportTouchMetrics(e.touches);
          if (metrics.dist <= 4) return;

          const vpRect = viewport.getBoundingClientRect();
          const sizerRect = deps.sizerRef.current?.getBoundingClientRect();
          pinchOriginLeft = sizerRect ? sizerRect.left - vpRect.left + viewport.scrollLeft : 12;
          pinchOriginTop = sizerRect ? sizerRect.top - vpRect.top + viewport.scrollTop : 12;

          isPinching = true;
          pinchStartDist = metrics.dist;
          pinchStartZoom = deps.zoomRef.current;

          const midVpX = metrics.midClientX - vpRect.left;
          const midVpY = metrics.midClientY - vpRect.top;
          pinchContentX = (viewport.scrollLeft + midVpX - pinchOriginLeft) / pinchStartZoom;
          pinchContentY = (viewport.scrollTop + midVpY - pinchOriginTop) / pinchStartZoom;
          latestTouchMetrics = metrics;

          if (deps.iframeRef.current) {
            deps.iframeRef.current.style.willChange = 'transform';
          }
        } else {
          isPinching = false;
        }
      };

      const onPreviewTouchMove = (e: TouchEvent) => {
        if (!isPinching || e.touches.length !== 2) return;
        if (e.cancelable) e.preventDefault();
        latestTouchMetrics = getViewportTouchMetrics(e.touches);
        if (pendingPinchFrame === null) {
          pendingPinchFrame = window.requestAnimationFrame(flushPreviewPinchFrame);
        }
      };

      const finishPreviewPinch = (e: TouchEvent) => {
        if (e.touches.length < 2 && isPinching) {
          if (pendingPinchFrame !== null) {
            window.cancelAnimationFrame(pendingPinchFrame);
            flushPreviewPinchFrame();
          }
          isPinching = false;
          latestTouchMetrics = null;
          if (deps.iframeRef.current) {
            deps.iframeRef.current.style.willChange = 'auto';
          }
          deps.commitZoomToReact();
        }
      };

      const onPreviewWheel = (e: WheelEvent) => {
        if (!e.ctrlKey && !e.metaKey) {
          if (isInsideIframe) {
            const viewport = deps.viewportRef.current;
            if (!viewport) return;
            const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? viewport.clientHeight : 1;
            e.preventDefault();
            viewport.scrollLeft += e.deltaX * unit;
            viewport.scrollTop += e.deltaY * unit;
          }
          return;
        }
        e.preventDefault();
        const pt = toViewportCoords(e.clientX, e.clientY);
        const clampedDelta = Math.max(-60, Math.min(60, e.deltaY));
        const scaleFactor = Math.exp(-clampedDelta * 0.008);
        deps.applyZoomCentered(deps.zoomRef.current * scaleFactor, pt.x, pt.y, true);
      };

      target.addEventListener('touchstart', onPreviewTouchStart as EventListener, { passive: false });
      target.addEventListener('touchmove', onPreviewTouchMove as EventListener, { passive: false });
      target.addEventListener('touchend', finishPreviewPinch as EventListener, { passive: true });
      target.addEventListener('touchcancel', finishPreviewPinch as EventListener, { passive: true });
      target.addEventListener('wheel', onPreviewWheel as EventListener, { passive: false });

      return () => {
        if (pendingPinchFrame !== null) {
          window.cancelAnimationFrame(pendingPinchFrame);
        }
        target.removeEventListener('touchstart', onPreviewTouchStart as EventListener);
        target.removeEventListener('touchmove', onPreviewTouchMove as EventListener);
        target.removeEventListener('touchend', finishPreviewPinch as EventListener);
        target.removeEventListener('touchcancel', finishPreviewPinch as EventListener);
        target.removeEventListener('wheel', onPreviewWheel as EventListener);
      };
}
