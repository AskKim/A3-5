/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Breeding Tick Sheet" button and its 35 / 60 day choice on the Tasks
 * screen. It opens the print preview of the breedings made in that window, one line each, ready to
 * carry to the barn.
 * PART 2 — FOR AI / DEVELOPERS: Owns the window choice and builds the sheet with
 * `domain/breedingTickSheetPrint.ts`; `PrintPreviewButton` owns the preview's open state and the
 * static-imported modal. The Tasks screen is itself a lazy route, so boot pays none of it. The
 * paper does not come back into the app: there is no import, scan or tick-back path here.
 */

import { useMemo, useState } from 'react';
import type { Animal, BreedingRecord, WorkspaceSettings } from '../../domain/models';
import {
  BREEDING_TICK_WINDOW_DAYS_DEFAULT,
  BREEDING_TICK_WINDOW_DAYS_OPTIONS,
  buildBreedingTickSheetPrintHtml,
  normalizeBreedingTickWindowDays,
  type BreedingTickWindowDays,
} from '../../domain/breedingTickSheetPrint';
import { PrintPreviewButton } from '../PrintPreviewButton';

interface BreedingTickSheetPrintButtonProps {
  /** The species breedings; the builder keeps the ones inside the chosen window. */
  breedings: BreedingRecord[];
  speciesName: string;
  settings: WorkspaceSettings;
  /** The herd, so a row with a blank typed parent name still prints that animal's name. */
  herdById?: ReadonlyMap<string, Animal>;
}

export function BreedingTickSheetPrintButton({
  breedings,
  speciesName,
  settings,
  herdById,
}: BreedingTickSheetPrintButtonProps) {
  const [windowDays, setWindowDays] = useState<BreedingTickWindowDays>(
    BREEDING_TICK_WINDOW_DAYS_DEFAULT
  );
  const workspaceName = settings.workspaceName;

  const document = useMemo(
    () =>
      buildBreedingTickSheetPrintHtml({
        breedings,
        speciesName,
        workspaceName,
        windowDays,
        herdById,
      }),
    [breedings, speciesName, workspaceName, windowDays, herdById]
  );

  return (
    <>
      <label
        htmlFor="breeding-tick-sheet-window"
        className="tick-window min-h-11 inline-flex items-center gap-1.5 px-2.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-semibold text-[var(--workspace-muted)]"
      >
        <span>Last</span>
        <select
          id="breeding-tick-sheet-window"
          value={windowDays}
          onChange={(event) =>
            setWindowDays(normalizeBreedingTickWindowDays(Number(event.target.value)))
          }
          className="min-h-11 bg-transparent text-[var(--workspace-ink)] text-[11px] font-semibold"
        >
          {BREEDING_TICK_WINDOW_DAYS_OPTIONS.map((days) => (
            <option key={days} value={days}>
              {days} days
            </option>
          ))}
        </select>
      </label>
      <PrintPreviewButton
        label="Breeding Tick Sheet"
        title="Print the breedings from the last 35 or 60 days: one portrait page, a tick box and one line for each"
        document={document}
      />
    </>
  );
}
