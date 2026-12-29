/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The print-preview print-stage hook: builds the scoped print document and triggers printing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Rewrites stage CSS, injects the print HTML and manages print fallback timers.
 */

import { useRef, useState } from 'react';
import { usePlatformBridge } from '@app/PlatformBridgeContext';
import {
  detectDocumentPrintOrientation,
  extractScopedPrintCssFromRawCss,
  extractScopedPrintCssFromRules,
  isUnsafePrintStageUrlAttribute,
  sanitizePrintStageHtml,
} from '@features/document-export';
import { ink } from '../print-preview/BinderOptionsPanel';
import { PRINT_STAGE_SELECTOR } from './attempts';

export function usePrintPreviewPrintStage(
  htmlContent: string,
  title: string,
  iframeRef: { current: HTMLIFrameElement | null },
  printFitScale: number | null,
  printFitSheetWidth: number | null
) {
  const [printBlockedMessage, setPrintBlockedMessage] = useState<string | null>(null);

  const printFallbackTimerRef = useRef<number | null>(null);
  const printSafetyTimerRef = useRef<number | null>(null);

  const cleanupPrintStageRef = useRef<(() => void) | null>(null);

  const platformBridge = usePlatformBridge();
  const handlePrint = () => {
    setPrintBlockedMessage(null);
    cleanupPrintStageRef.current?.();
    cleanupPrintStageRef.current = null;
    if (printFallbackTimerRef.current !== null) {
      window.clearTimeout(printFallbackTimerRef.current);
      printFallbackTimerRef.current = null;
    }
    if (printSafetyTimerRef.current !== null) {
      window.clearTimeout(printSafetyTimerRef.current);
      printSafetyTimerRef.current = null;
    }

    const parsedFallback = new DOMParser().parseFromString(htmlContent, 'text/html');
    const sourceDoc = iframeRef.current?.contentDocument ?? parsedFallback;
    const nativeHtml = ink(htmlContent, sourceDoc) || htmlContent;
    const bodyHtml = sourceDoc.body?.innerHTML || parsedFallback.body?.innerHTML || '';
    const docTitle = sourceDoc.title || parsedFallback.title || title;

    const pageRules: string[] = [];
    const scopedRules: string[] = [];

    try {
      const sheets = Array.from(sourceDoc.styleSheets || []);
      for (const sheet of sheets) {
        const rules = sheet.cssRules;
        if (rules) {
          extractScopedPrintCssFromRules(rules, pageRules, scopedRules, PRINT_STAGE_SELECTOR);
        }
      }
    } catch {
      // Fallback to raw <style> text below
    }

    if (scopedRules.length === 0) {
      const rawCss = Array.from(parsedFallback.querySelectorAll('style'))
        .map((el) => el.textContent || '')
        .join('\n');
      const extracted = extractScopedPrintCssFromRawCss(rawCss, PRINT_STAGE_SELECTOR);
      pageRules.push(...extracted.pageRules);
      scopedRules.push(...extracted.scopedRules);
    }

    const orientation = detectDocumentPrintOrientation(pageRules, htmlContent);

    if (platformBridge.shellType === 'android-webview') {
      void platformBridge
        .printDocument({
          title: docTitle,
          orientation,
          htmlContent: nativeHtml,
        })
        .then((dispatched) => {
          if (!dispatched) {
            setPrintBlockedMessage(
              'Native print could not be started on this device. Use Save HTML File (or Share HTML File) below to save the page, or Save PDF to save a PDF file.'
            );
          }
        });
      return;
    }

    const stageEl = document.createElement('div');
    stageEl.id = 'workspace-print-stage';
    stageEl.setAttribute('aria-hidden', 'true');
    stageEl.innerHTML = sanitizePrintStageHtml(bodyHtml);
    stageEl
      .querySelectorAll('script, iframe, object, embed, applet, base, meta')
      .forEach((node) => node.remove());
    // The string stripper cannot see entity-encoded schemes, so the parsed DOM is scrubbed too and
    // both halves use one predicate: `data:` is refused wherever it navigates, kept for raster images.
    stageEl.querySelectorAll('*').forEach((el) => {
      for (const attr of Array.from(el.attributes)) {
        if (
          attr.name.toLowerCase().startsWith('on') ||
          isUnsafePrintStageUrlAttribute(attr.name, attr.value)
        ) {
          el.removeAttribute(attr.name);
        }
      }
    });

    const preserveAccentInk = Boolean(
      sourceDoc.querySelector('meta[name="workspace-preserve-accent-ink"][content="true"]') ??
        parsedFallback.querySelector('meta[name="workspace-preserve-accent-ink"][content="true"]')
    );
    if (preserveAccentInk) {
      stageEl.setAttribute('data-preserve-accent-ink', 'true');
    }

    const styleEl = document.createElement('style');
    styleEl.id = 'workspace-print-stage-style';
    styleEl.textContent = `
      ${pageRules.join('\n')}
      @media screen {
        #workspace-print-stage { display: none !important; }
      }
      @media print {
        :root, .dark, html, body, #root, #workspace-print-stage {
          color-scheme: light only !important;
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          background-color: #ffffff !important;
          ${preserveAccentInk ? '' : 'color: #000000 !important;'}
          -webkit-print-color-adjust: ${preserveAccentInk ? 'exact' : 'economy'} !important;
          print-color-adjust: ${preserveAccentInk ? 'exact' : 'economy'} !important;
        }
        body > *:not(#workspace-print-stage) {
          display: none !important;
        }
        #workspace-print-stage {
          display: block !important;
          width: auto !important;
          box-sizing: border-box !important;
        }
        ${scopedRules.join('\n')}
        ${
          preserveAccentInk
            ? `#workspace-print-stage * { box-shadow: none !important; }`
            : `#workspace-print-stage,
        #workspace-print-stage div,
        #workspace-print-stage section,
        #workspace-print-stage article,
        #workspace-print-stage figure,
        #workspace-print-stage table,
        #workspace-print-stage thead,
        #workspace-print-stage tbody,
        #workspace-print-stage tr,
        #workspace-print-stage th,
        #workspace-print-stage td {
          background: #ffffff !important;
          background-color: #ffffff !important;
          color: #000000 !important;
          box-shadow: none !important;
        }`
        }
      }
    `;

    const prevTitle = document.title;
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      if (printSafetyTimerRef.current !== null) {
        window.clearTimeout(printSafetyTimerRef.current);
        printSafetyTimerRef.current = null;
      }
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', cleanup);
      styleEl.remove();
      stageEl.remove();
      if (docTitle && document.title === docTitle) {
        document.title = prevTitle;
      }
      if (cleanupPrintStageRef.current === cleanup) {
        cleanupPrintStageRef.current = null;
      }
    };

    let printEventFired = false;
    const onBeforePrint = () => {
      printEventFired = true;
      if (printFallbackTimerRef.current !== null) {
        window.clearTimeout(printFallbackTimerRef.current);
        printFallbackTimerRef.current = null;
      }
    };

    cleanupPrintStageRef.current = cleanup;
    window.addEventListener('beforeprint', onBeforePrint, { once: true });
    window.addEventListener('afterprint', cleanup, { once: true });

    document.head.appendChild(styleEl);
    document.body.appendChild(stageEl);
    if (printFitScale !== null && printFitScale < 1) {
      // `zoom` changes layout, not just paint, so the sheet's page box becomes the scaled box:
      // the browser paginates one page instead of spilling the tree onto a second. The width is
      // inline because only this measured path may lock the sheet to its design width.
      const sheetEl = stageEl.querySelector<HTMLElement>('.pedigree-frame');
      if (sheetEl) {
        if (printFitSheetWidth !== null) {
          sheetEl.style.width = `${printFitSheetWidth}px`;
          sheetEl.style.maxWidth = 'none';
        }
        sheetEl.style.zoom = String(printFitScale);
      }
    }
    if (docTitle) {
      document.title = docTitle;
    }

    if (platformBridge.getCapabilities().hasNativeBridge) {
      const printRequest = platformBridge.printDocument({
        title: docTitle,
        orientation,
        htmlContent: nativeHtml,
      });
      if (platformBridge.shellType === 'desktop-tauri') {
        // The Tauri bridge prints from its own hidden window and its own copy of the HTML, so the
        // main-window stage and style are done as soon as the print window call returns. Leaving
        // them mounted hides the app's content and stacks a second page style in the main window.
        const finishTauriPrint = (dispatched: boolean) => {
          cleanup();
          if (!dispatched) {
            setPrintBlockedMessage(
              'Native print could not be started on this device. Use Save HTML File (or Share HTML File) below to save the page, or Save PDF to save a PDF file.'
            );
          }
        };
        void printRequest.then(finishTauriPrint, () => finishTauriPrint(false));
        return;
      }
      void printRequest.then((dispatched) => {
        if (!dispatched) {
          cleanup();
          setPrintBlockedMessage(
            'Native print could not be started on this device. Use Save HTML File (or Share HTML File) below to save the page, or Save PDF to save a PDF file.'
          );
        }
      });
      // Keep #workspace-print-stage mounted while non-Android native PrintManager snapshots the WebView DOM.
      printSafetyTimerRef.current = window.setTimeout(cleanup, 120000);
      return;
    }

    const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let printThrew = false;
    try {
      window.focus();
      window.print();
    } catch {
      // Capability probe: window.print() failure sets printThrew for fallback UI.
      printThrew = true;
    }
    const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt;

    if (printThrew) {
      cleanup();
      setPrintBlockedMessage(
        'This browser or embedded preview blocked the print dialog. Use Save HTML File or Save PDF below instead.'
      );
      return;
    }

    if (!printEventFired && elapsed < 120) {
      printFallbackTimerRef.current = window.setTimeout(() => {
        printFallbackTimerRef.current = null;
        if (!printEventFired) {
          cleanup();
          setPrintBlockedMessage(
            'This embedded preview frame blocked the system print dialog. Use Save HTML File (or Share HTML File) to open the file in Chrome/Safari and print it there.'
          );
        }
      }, 450);
    } else {
      // Safety net in case afterprint does not fire in some WebViews
      printSafetyTimerRef.current = window.setTimeout(cleanup, 120000);
    }
  };

  return {
    printBlockedMessage, setPrintBlockedMessage, handlePrint, printFallbackTimerRef,
    printSafetyTimerRef, cleanupPrintStageRef,
  };
}
