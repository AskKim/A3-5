/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The optional Foster Pair picker shown in the litter outcome dialog while a
 * non-zero foster count is typed, plus the pure helper it needs.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Loaded on demand from `LitterOutcomeModal.tsx` through dynamic `import()`, so the foster-pairing
 * helper and picker stay out of the install precache and load only when the keeper opens the
 * outcome dialog. The component also strips/reads the stored foster line on open and publishes the
 * line to save, so the outcome hook carries no foster-pairing helper code.
 */
import { useEffect, useMemo, useState } from 'react';
import {
  findEligibleFosterDams,
  formatFosterSummary,
  fosterPairNoteLine,
  parseFosterPairNote,
  stripFosterPairNote,
} from '../../../domain/fosterPairing';
import type { Animal, BreedingRecord } from '../../../domain/models';

export interface FosterPairSectionProps {
  baseId: string;
  breedingRecords: readonly BreedingRecord[];
  animals: readonly Animal[];
  editingRecord: BreedingRecord;
  outBirthIso: string;
  outFostered: string;
  setOutNotes: (value: string | ((prev: string) => string)) => void;
  setOutFosterLine: (value: string) => void;
  outFosterCandidates?: Animal[];
  geneticDamName: string;
}

export function FosterPairSection({
  baseId,
  breedingRecords,
  animals,
  editingRecord,
  outBirthIso,
  outFostered,
  setOutNotes,
  setOutFosterLine,
  outFosterCandidates,
  geneticDamName,
}: FosterPairSectionProps) {
  const fosteredDelta = Number(outFostered) || 0;
  const [nurseDamId, setNurseDamId] = useState('');
  const fosterPairId = `${baseId}-out-foster-nurse`;
  const fosterNoteId = `${baseId}-out-foster-note`;

  // On open, hide the stored foster line from the notes box and restore the linked nurse dam.
  useEffect(() => {
    const raw = editingRecord.notes || '';
    setOutNotes(stripFosterPairNote(raw));
    setNurseDamId(parseFosterPairNote(raw)?.nurseDamId || '');
    // Only a newly opened record re-seeds the notes and nurse dam.
  }, [editingRecord.id]);

  // Keep the line that will be appended to the saved notes in step with the picker.
  useEffect(() => {
    const nurse =
      fosteredDelta !== 0 && nurseDamId
        ? animals.find((animal) => animal.id === nurseDamId)
        : undefined;
    setOutFosterLine(
      nurse
        ? fosterPairNoteLine({
            nurseDamName: nurse.name.trim() || nurse.tattoo || 'Unnamed',
            nurseDamId: nurse.id,
            geneticDamName,
          })
        : ''
    );
  }, [fosteredDelta, nurseDamId, animals, geneticDamName]);

  const candidates = useMemo(() => {
    if (outFosterCandidates) return outFosterCandidates;
    const currentForWindow: BreedingRecord = {
      ...editingRecord,
      actualBirthDateIso: outBirthIso || editingRecord.actualBirthDateIso,
    };
    return findEligibleFosterDams(breedingRecords, animals, currentForWindow);
  }, [outFosterCandidates, breedingRecords, animals, editingRecord, outBirthIso]);
  const fosterOptions = useMemo(() => {
    const options = candidates.map((animal) => ({
      id: animal.id,
      label: animal.name.trim() || animal.tattoo || 'Unnamed',
    }));
    if (nurseDamId && !options.some((opt) => opt.id === nurseDamId)) {
      const saved = animals.find((animal) => animal.id === nurseDamId);
      if (saved) options.unshift({ id: saved.id, label: saved.name.trim() || saved.tattoo || 'Unnamed' });
    }
    return options;
  }, [candidates, nurseDamId, animals]);
  const linkedNurseName = fosterOptions.find((opt) => opt.id === nurseDamId)?.label || '';
  const fosterSummary = formatFosterSummary({
    fosteredCount: fosteredDelta,
    nurseDamName: linkedNurseName,
    geneticDamName,
  });

  if (fosteredDelta === 0) return null;

  return (
    <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-xs">
      <label htmlFor={fosterPairId} className="block text-[var(--workspace-muted)] mb-1">
        Foster Pair (optional)
      </label>
      <select
        id={fosterPairId}
        value={nurseDamId}
        onChange={(e) => setNurseDamId(e.target.value)}
        aria-describedby={fosterNoteId}
        className="w-full min-w-0 min-h-11 px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]"
      >
        <option value="">No linked nurse dam</option>
        {fosterOptions.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.label}
          </option>
        ))}
      </select>
      <p id={fosterNoteId} role="status" className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
        {fosterSummary}
      </p>
      {candidates.length === 0 && (
        <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
          No other same-species mothers gave birth within 10 days of this litter date.
        </p>
      )}
    </div>
  );
}
