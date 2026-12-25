/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The scrolling viewport that frames the sandboxed preview document and sizes it to the chosen zoom.
 * PART 2 — FOR AI / DEVELOPERS: A `Pick` of `PrintPreviewBindings` over the modal's untouched viewport/sizer/iframe markup; the refs and load handler are the modal's.
 */
import type { PrintPreviewBindings } from './printPreviewTypes';
import { P_PAPER_LOWER } from '../../domain/themePalettePreview';

type PreviewStageProps = Pick<
  PrintPreviewBindings,
  | 'docSize'
  | 'handleIframeLoad'
  | 'htmlContent'
  | 'iframeRef'
  | 'sizerRef'
  | 'title'
  | 'viewportRef'
  | 'zoom'
>;

export function PreviewStage(props: PreviewStageProps) {
  const { docSize, handleIframeLoad, htmlContent, iframeRef, sizerRef, title, viewportRef, zoom } =
    props;

  return (
        <div
          ref={viewportRef}
          role="region"
          tabIndex={0}
          aria-label={`${title} preview page, scrolls to the rest of the sheet`}
          style={{
            touchAction: 'pan-x pan-y',
            overscrollBehavior: 'contain',
            overflowAnchor: 'none',
          }}
          className="print-preview-stage flex-1 min-h-0 bg-neutral-200 dark:bg-neutral-900 p-3 sm:p-4 overflow-auto"
        >
          <div
            ref={sizerRef}
            style={{
              width: `${docSize.width * zoom}px`,
              height: `${docSize.height * zoom}px`,
            }}
            className="relative"
          >
            <iframe
              ref={iframeRef}
              title={title}
              srcDoc={htmlContent}
              // Generated documents render here and the rails below read `contentDocument`, so the
              // frame keeps this origin but never gets `allow-scripts`: an escaping miss in any of the
              // 21 builders must not become script with the app's IndexedDB in reach.
              sandbox="allow-same-origin"
              referrerPolicy="no-referrer"
              onLoad={handleIframeLoad}
              style={{
                width: `${docSize.width}px`,
                height: `${docSize.height}px`,
                transform: `scale(${zoom})`,
                transformOrigin: 'top left',
                colorScheme: 'light',
                backgroundColor: P_PAPER_LOWER,
              }}
              className="bg-white rounded-lg border border-neutral-300 shadow-sm block"
            />
          </div>
        </div>

  );
}
