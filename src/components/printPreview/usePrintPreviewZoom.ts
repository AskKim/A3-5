/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The print-preview zoom hook: fit zoom, pinch and wheel zoom, and document sizing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Wires the preview refs and gesture listeners and returns zoom state and controls.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ZOOM_WHEEL_SYNC_MS } from '@utils/timingConstants';
import { clampPreviewZoom } from '@features/document-export';
import { computeZoomAnchor, computeZoomScrollTargets } from '@features/viewport/zoomFocalPoint';
import { computePrintFitScale } from '../../domain/printPageBox';
import { attachPreviewPinchAndWheelListeners } from '../printPreviewGestures';

export function usePrintPreviewZoom(htmlContent: string) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const sizerRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const zoomLabelRef = useRef<HTMLButtonElement | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [fitZoom, setFitZoom] = useState<number>(1);

  const [printFitScale, setPrintFitScale] = useState<number | null>(null);
  // A document that is not a pedigree brings its own sentence for a small fit (the task list does),
  // so the blank-template wording naming generations never reaches a keeper printing another sheet.
  const [printFitNote, setPrintFitNote] = useState('');
  const [printFitSheetWidth, setPrintFitSheetWidth] = useState<number | null>(null);
  const [printFitDepth, setPrintFitDepth] = useState<number | null>(null);

  const [docSize, setDocSize] = useState<{ width: number; height: number }>({
    width: 980,
    height: 760,
  });

  const zoomRef = useRef<number>(zoom);
  const docSizeRef = useRef(docSize);
  docSizeRef.current = docSize;
  const userAdjustedZoomRef = useRef(false);

  const initializedContentRef = useRef<string | null>(null);
  const wheelSyncTimerRef = useRef<number | null>(null);

  const cleanupDocListenersRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    zoomRef.current = zoom;
    if (sizerRef.current) {
      sizerRef.current.style.width = `${docSize.width * zoom}px`;
      sizerRef.current.style.height = `${docSize.height * zoom}px`;
    }
    if (iframeRef.current) {
      iframeRef.current.style.transform = `scale(${zoom})`;
    }
    if (zoomLabelRef.current) {
      zoomLabelRef.current.textContent = `${Math.round(zoom * 100)}%`;
    }
  }, [zoom, docSize]);

  const applyVisualZoomFrame = useCallback(
    (nextZoomRaw: number, scrollLeft: number, scrollTop: number) => {
      const nextZoom = clampPreviewZoom(nextZoomRaw);
      zoomRef.current = nextZoom;

      const dims = docSizeRef.current;
      if (sizerRef.current) {
        sizerRef.current.style.width = `${dims.width * nextZoom}px`;
        sizerRef.current.style.height = `${dims.height * nextZoom}px`;
      }
      if (iframeRef.current) {
        iframeRef.current.style.transform = `scale(${nextZoom})`;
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
    userAdjustedZoomRef.current = true;
    setZoom(Math.round(zoomRef.current * 1000) / 1000);
  }, []);

  const applyZoomCentered = useCallback(
    (nextZoomRaw: number, clientX?: number, clientY?: number, deferReactSync = false) => {
      const viewport = viewportRef.current;
      const prevZoom = zoomRef.current;
      const nextZoom = clampPreviewZoom(nextZoomRaw);
      userAdjustedZoomRef.current = true;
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

  const attachPinchAndWheelListeners = useCallback(
    (target: HTMLElement | Document, isInsideIframe: boolean) =>
      attachPreviewPinchAndWheelListeners(
        {
          iframeRef,
          viewportRef,
          sizerRef,
          zoomRef,
          applyVisualZoomFrame,
          applyZoomCentered,
          commitZoomToReact,
        },
        target,
        isInsideIframe
      ),
    [applyVisualZoomFrame, applyZoomCentered, commitZoomToReact]
  );

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    return attachPinchAndWheelListeners(viewport, false);
  }, [attachPinchAndWheelListeners]);

  const measurePreviewWidth = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return 960;
    const styles =
      typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
        ? window.getComputedStyle(viewport)
        : null;
    const horizontalPadding = styles
      ? (parseFloat(styles.paddingLeft) || 0) + (parseFloat(styles.paddingRight) || 0)
      : 0;
    return Math.max(240, Math.floor(viewport.clientWidth - horizontalPadding));
  }, []);

  // The preview opens at fit-to-width and keeps fitting when the panel or window changes width,
  // until the keeper chooses a zoom of their own.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (initializedContentRef.current === null) return;
      const availableWidth = measurePreviewWidth();
      const nextFitZoom = clampPreviewZoom(
        Math.min(1, availableWidth / Math.max(240, docSizeRef.current.width))
      );
      setFitZoom((previous) =>
        Math.abs(previous - nextFitZoom) < 0.0005 ? previous : nextFitZoom
      );
      if (userAdjustedZoomRef.current) return;
      zoomRef.current = nextFitZoom;
      setZoom((previous) =>
        Math.abs(previous - nextFitZoom) < 0.0005 ? previous : nextFitZoom
      );
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [measurePreviewWidth]);

  const handleIframeLoad = () => {
    cleanupDocListenersRef.current?.();
    cleanupDocListenersRef.current = null;

    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument;
    if (!doc) return;

    const availableWidth = measurePreviewWidth();
    const measuredWidth = Math.max(
      availableWidth,
      doc.documentElement?.scrollWidth || 0,
      doc.body?.scrollWidth || 0
    );
    const measuredHeight = Math.max(
      640,
      (doc.documentElement?.scrollHeight || doc.body?.scrollHeight || 720) + 24
    );
    setDocSize({ width: measuredWidth, height: measuredHeight });

    // A blank template marks itself as one page. Measure its sheet at the width the print
    // stylesheet locks, then compare it with the printable box in the same px units.
    let nextPrintFit: number | null = null;
    let nextPrintSheetWidth: number | null = null;
    let nextPrintDepth: number | null = null;
    const fitMeta = doc.querySelector('meta[name="workspace-print-fit"]');
    const boxMeta = doc.querySelector('meta[name="workspace-print-box"]');
    const sheetMeta = doc.querySelector('meta[name="workspace-print-sheet"]');
    const sheetEl = doc.querySelector<HTMLElement>('.pedigree-frame');
    if (
      fitMeta?.getAttribute('content')?.startsWith('one-page') &&
      boxMeta &&
      sheetMeta &&
      sheetEl
    ) {
      const fitDepth = Number(fitMeta.getAttribute('content')?.split(':')[1]);
      const [boxWidth, boxHeight] = (boxMeta.getAttribute('content') || '')
        .split('x')
        .map(Number);
      const sheetWidth = Number(sheetMeta.getAttribute('content')) || sheetEl.scrollWidth;
      const previousWidth = sheetEl.style.width;
      const previousMaxWidth = sheetEl.style.maxWidth;
      sheetEl.style.width = `${sheetWidth}px`;
      sheetEl.style.maxWidth = 'none';
      const sheetHeight = Math.ceil(sheetEl.getBoundingClientRect().height);
      sheetEl.style.width = previousWidth;
      sheetEl.style.maxWidth = previousMaxWidth;
      if (boxWidth > 0 && boxHeight > 0 && sheetWidth > 0 && sheetHeight > 0) {
        nextPrintFit = computePrintFitScale(sheetWidth, sheetHeight, {
          widthPx: boxWidth,
          heightPx: boxHeight,
        });
        nextPrintSheetWidth = sheetWidth;
        nextPrintDepth = Number.isFinite(fitDepth) && fitDepth > 0 ? fitDepth : null;
      }
    }
    setPrintFitScale(nextPrintFit);
    setPrintFitNote(
      doc.querySelector('meta[name="workspace-print-fit-note"]')?.getAttribute('content') ?? ''
    );
    setPrintFitSheetWidth(nextPrintSheetWidth);
    setPrintFitDepth(nextPrintDepth);

    const computedFitZoom = clampPreviewZoom(Math.min(1, availableWidth / measuredWidth));
    setFitZoom(computedFitZoom);

    if (initializedContentRef.current !== htmlContent) {
      initializedContentRef.current = htmlContent;
      userAdjustedZoomRef.current = false;
      zoomRef.current = computedFitZoom;
      setZoom(computedFitZoom);
      if (viewportRef.current) {
        viewportRef.current.scrollLeft = 0;
        viewportRef.current.scrollTop = 0;
      }
    } else if (!userAdjustedZoomRef.current) {
      zoomRef.current = computedFitZoom;
      setZoom(computedFitZoom);
    }

    if (doc.documentElement) {
      doc.documentElement.style.touchAction = 'pan-x pan-y';
    }
    cleanupDocListenersRef.current = attachPinchAndWheelListeners(doc, true);
  };

  return {
    iframeRef, sizerRef, viewportRef, zoomLabelRef, zoom, fitZoom, docSize, printFitScale,
    printFitNote, printFitDepth, printFitSheetWidth, applyZoomCentered, handleIframeLoad,
    wheelSyncTimerRef, cleanupDocListenersRef,
  };
}
