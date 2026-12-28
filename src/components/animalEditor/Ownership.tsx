/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The optional Co-Ownership / Lease fold in the animal editor. It records a
 * co-owner, stud service or lease partner, an optional return date and an optional pedigree line.
 * PART 2 — FOR AI / DEVELOPERS: Owned by the hidden-by-default `ownership` module.
 * The keeper build stubs this file out; the runtime gate keeps it off until the module is active.
 * `readOwnershipSaveFields` reads the rendered controls when the modal saves, so the modal itself
 * carries no ownership state.
 */

import { useState } from 'react';
import { isModulePanelOn } from '../../app/moduleHiderIds';
import type { OwnershipArrangement } from '../../domain/ownershipAttribution';
import {
  isValidOwnershipReturnDate,
  normalizeOwnershipArrangement,
} from '../../domain/ownershipAttribution';

export type OwnershipInitialAnimal = {
  ownershipArrangement?: OwnershipArrangement;
  ownershipPartnerName?: string;
  ownershipReturnDateIso?: string;
  ownershipAttributionLine?: string;
};

export type OwnershipProps = {
  p: readonly [baseId: string, initialAnimal?: OwnershipInitialAnimal | null];
};

const LABEL_CLASS = 'block text-xs font-medium text-[var(--workspace-muted)] mb-1';
const CONTROL_CLASS =
  'w-full min-h-11 px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm';

/** Reads the ownership controls at save time; returns null when no arrangement values are set. */
export function save(
  baseId: string,
  initialAnimal?: OwnershipInitialAnimal | null
): Record<string, string> | null {
  const arrangementEl = document.getElementById(`${baseId}-ownership-arrangement`);
  if (!arrangementEl) {
    const arrangement = normalizeOwnershipArrangement(initialAnimal?.ownershipArrangement, 'sole');
    const partner = (initialAnimal?.ownershipPartnerName || '').trim();
    const returnDate = (initialAnimal?.ownershipReturnDateIso || '').trim();
    const custom = (initialAnimal?.ownershipAttributionLine || '').trim();
    if (!initialAnimal?.ownershipArrangement && !partner && !returnDate && !custom) return null;
    return {
      ownershipArrangement: arrangement,
      ownershipPartnerName: partner,
      ownershipReturnDateIso: returnDate,
      ownershipAttributionLine: custom,
    };
  }
  const readValue = (suffix: string) => {
    const el = document.getElementById(`${baseId}-ownership-${suffix}`) as
      | HTMLInputElement
      | HTMLSelectElement
      | null;
    return el ? el.value : '';
  };
  const arrangement = normalizeOwnershipArrangement(readValue('arrangement'), 'sole');
  const partner = readValue('partner').trim();
  const returnDate = readValue('return-date').trim();
  const custom = readValue('line').trim();
  if (arrangement === 'sole' && !partner && !returnDate && !custom) return null;
  return {
    ownershipArrangement: arrangement,
    ownershipPartnerName: partner,
    ownershipReturnDateIso: returnDate,
    ownershipAttributionLine: custom,
  };
}

export function Ownership(props: OwnershipProps) {
  if (!isModulePanelOn('ownership')) return null;
  const [baseId, initialAnimal] = props.p;
  const [arrangement, setArrangement] = useState<OwnershipArrangement>(
    initialAnimal?.ownershipArrangement ?? 'sole'
  );
  const [partnerName, setPartnerName] = useState(initialAnimal?.ownershipPartnerName || '');
  const [returnDateIso, setReturnDateIso] = useState(initialAnimal?.ownershipReturnDateIso || '');
  const [customLine, setCustomLine] = useState(initialAnimal?.ownershipAttributionLine || '');
  const [open, setOpen] = useState(
    arrangement !== 'sole' || Boolean(partnerName || returnDateIso || customLine)
  );
  const dateErrorId = `${baseId}-ownership-return-date-error`;
  const dateInvalid = Boolean(returnDateIso.trim()) && !isValidOwnershipReturnDate(returnDateIso);
  const partnerInputId = `${baseId}-ownership-partner`;

  return (
    <details
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/40"
    >
      <summary className="cursor-pointer select-none px-4 py-3 min-h-11 text-xs font-semibold text-[var(--workspace-ink)]">
        Co-Ownership / Lease (optional)
      </summary>
      <div className="px-4 pb-4 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${baseId}-ownership-arrangement`} className={LABEL_CLASS}>
            Arrangement
          </label>
          <select
            id={`${baseId}-ownership-arrangement`}
            value={arrangement}
            onChange={(event) => setArrangement(event.target.value as OwnershipArrangement)}
            className={CONTROL_CLASS}
          >
            <option value="sole">Sole owner</option>
            <option value="co-owned">Co-owned</option>
            <option value="leased">On lease</option>
            <option value="stud-service">Stud service</option>
          </select>
        </div>

        <div>
          <label htmlFor={partnerInputId} className={LABEL_CLASS}>
            Partner farm or person (optional)
          </label>
          <input
            id={partnerInputId}
            type="text"
            value={partnerName}
            onChange={(event) => setPartnerName(event.target.value)}
            placeholder="Partner farm or person"
            className={CONTROL_CLASS}
          />
        </div>

        <div>
          <label htmlFor={`${baseId}-ownership-return-date`} className={LABEL_CLASS}>
            Lease return date (optional)
          </label>
          <input
            id={`${baseId}-ownership-return-date`}
            type="date"
            value={returnDateIso}
            onChange={(event) => setReturnDateIso(event.target.value)}
            aria-invalid={dateInvalid ? true : undefined}
            aria-describedby={dateInvalid ? dateErrorId : undefined}
            className={CONTROL_CLASS}
          />
          {dateInvalid && (
            <p id={dateErrorId} role="alert" className="mt-1 text-[11px] font-medium text-[var(--workspace-terracotta)]">
              Enter a real date in YYYY-MM-DD format.
            </p>
          )}
        </div>

        <div>
          <label htmlFor={`${baseId}-ownership-line`} className={LABEL_CLASS}>
            Custom pedigree line (optional)
          </label>
          <input
            id={`${baseId}-ownership-line`}
            type="text"
            value={customLine}
            onChange={(event) => setCustomLine(event.target.value)}
            placeholder="Owned by Farm A / Leased to Farm B"
            className={CONTROL_CLASS}
          />
        </div>
      </div>
    </details>
  );
}
