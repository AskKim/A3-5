import { CLASSES } from './hubClasses';
import type { ImportSummaryLine } from '../../domain/importedAnimalCompleteness';
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The card that says what a restore did. It keeps only the lines themselves, so
 * the screen behind it does not have to stay drawn to keep the words on screen.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The restore summary used to be a string held by `HubImportsPanel` while that panel was mounted.
 * This card takes the lines as plain strings and nothing else: no snapshot, no inspector, no pending
 * restore. A caller renders it once the write is done and may unmount the import panel freely, which
 * is the point — the words outlive the machinery that made them.
 *
 * The words are exactly the lines the restore returned, in the same order, in the same `role="status"`
 * block a keeper already reads; the card adds no heading and no sentence of its own.
 */

interface RestoreResultCardProps {
  /** The restore's summary lines, already written for a keeper. `null` renders nothing. */
  lines: ImportSummaryLine[] | null;
  /** Opens the animal a changed-animal line names, when the host can navigate there. */
  onOpen?: ((animalId: string) => void) | undefined;
}

export function RestoreResultCard({ lines, onOpen }: RestoreResultCardProps) {
  if (lines === null || lines.length === 0) return null;
  return (
    <div
      role="status"
      aria-label="Restore result"
      className={`p-3 rounded-xl ${CLASSES.k} text-base break-words whitespace-pre-line`}
    >
      {lines.map((line, index) =>
        typeof line === 'string' ? (
          <p key={index}>{line}</p>
        ) : (
          <button
            key={index}
            onClick={() => onOpen && onOpen(line.i)}
            className={`${CLASSES.J} block w-full text-left`}
          >
            {`${line.t} Open`}
          </button>
        )
      )}
    </div>
  );
}
