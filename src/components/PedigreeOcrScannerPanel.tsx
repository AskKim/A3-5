/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Host for the Pedigree OCR scanner panel: composes its four part components and the scanner state hook.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */

import { PedigreeOcrScannerPanelPart1 } from './pedigreeOcr/PedigreeOcrScannerPanelPart1';
import { PedigreeOcrScannerPanelPart2 } from './pedigreeOcr/PedigreeOcrScannerPanelPart2';
import { PedigreeOcrScannerPanelPart3 } from './pedigreeOcr/PedigreeOcrScannerPanelPart3';

import { usePedigreeOcrScanner } from './pedigreeOcr/usePedigreeOcrScanner';
import type { PedigreeOcrScannerPanelProps } from './pedigreeOcr/shared';

export type { PedigreeOcrScannerPanelProps };

export function PedigreeOcrScannerPanel(props: PedigreeOcrScannerPanelProps) {
  const hook = usePedigreeOcrScanner(props);
  const merged = { ...props, ...hook };

  return (
    <div
      id="pedigree-ocr-scanner"
      className="relative bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 sm:p-6 space-y-4"
    >
      <PedigreeOcrScannerPanelPart1 {...merged} />
      {merged.session && merged.activePage && (
        <div className="border-t border-[var(--workspace-border)] pt-4 space-y-4">
          <PedigreeOcrScannerPanelPart2 {...merged} />
          <PedigreeOcrScannerPanelPart3 {...merged} />
        </div>
      )}
    </div>
  );
}
