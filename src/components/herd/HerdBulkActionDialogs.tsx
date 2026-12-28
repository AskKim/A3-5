/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The three small dialogs behind the herd bulk bar — assign a cage, set a
 * status or For Sale flag, and log one care or weight entry — each with a count preview, inline
 * validation and a keyboard-safe close.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational dialogs for `HerdBulkActionBar`. Each dialog calls the pure builder in
 * `src/domain/bulkHerdUpdates.ts` and hands the validated result to the bar, which owns the store
 * writes and the status confirmation. `useAccessibleDialog` traps focus, closes on Escape and
 * restores focus to the opener. Every input and select carries an explicit `<label htmlFor>`.
 */
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';
import type { Animal, AnimalStatus, CareLogType, WeightUnit } from '../../domain/models';
import { ANIMAL_STATUSES, CARE_LOG_TYPES, todayDateIso } from '../../domain/models';
import { getWeightInputMeta } from '../../domain/models/weightInput';
import { WeightField } from '../WeightUnitSelect';
import {
  buildBulkHerdUpdate,
  parseBulkCareWeight,
  resolveBulkHerdTargets,
  type BulkHerdUpdateResult,
} from '../../domain/bulkHerdUpdates';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from '../DialogShell';

type AppliedAnimalResult = Extract<
  BulkHerdUpdateResult,
  { ok: true; action: 'assignCage' | 'setStatus' }
>;
type AppliedCareResult = Extract<
  BulkHerdUpdateResult,
  { ok: true; action: 'logGroupWeightOrCare' }
>;

interface BulkDialogBaseProps {
  animals: readonly Animal[];
  checkedIds: readonly string[];
  onClose: () => void;
}

interface BulkAnimalDialogProps extends BulkDialogBaseProps {
  onApply: (result: AppliedAnimalResult) => Promise<void>;
}

interface BulkCareDialogProps extends BulkDialogBaseProps {
  weightUnit: WeightUnit;
  speciesName: string;
  onApply: (result: AppliedCareResult) => Promise<void>;
}

const FIELD_CLASS =
  'block w-full min-h-11 px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm';
const LABEL_CLASS = 'block text-xs font-semibold text-[var(--workspace-ink)] mb-1';
const PRIMARY_BUTTON_CLASS =
  'min-h-11 px-3 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60 disabled:pointer-events-none';
const SECONDARY_BUTTON_CLASS =
  'min-h-11 px-3 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)]';

function updatePreview(count: number): string {
  return `Update ${count} selected ${count === 1 ? 'animal' : 'animals'}`;
}

function BulkDialogShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const headingId = useId();
  const dialogRef = useAccessibleDialog({ isOpen: true, onClose });
  return (
    <DialogShell
      dialogRef={dialogRef}
      ariaLabelledBy={headingId}
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/55 backdrop-blur-xs flex items-center justify-center p-3"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)]">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--workspace-border)] px-4 py-3">
          <h2 id={headingId} className="font-display text-base font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-[var(--workspace-subtle)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-3 px-4 py-3">{children}</div>
      </div>
    </DialogShell>
  );
}

function DialogError({ id, message }: { id: string; message: string | null }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-xs font-medium text-[var(--workspace-danger)]">
      {message}
    </p>
  );
}

export function BulkAssignCageDialog({
  animals,
  checkedIds,
  onClose,
  onApply,
}: BulkAnimalDialogProps) {
  const fieldId = useId();
  const errorId = useId();
  const [cageLocation, setCageLocation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { targets } = resolveBulkHerdTargets(animals, checkedIds);
  const count = targets.length;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const result = buildBulkHerdUpdate({
      action: 'assignCage',
      animals,
      animalIds: checkedIds,
      cageLocation,
    });
    if (!result.ok || result.action !== 'assignCage') {
      setError(result.ok ? 'Enter a cage location.' : result.error);
      return;
    }
    if (result.updatedCount === 0) {
      setError('Select at least one animal to update.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onApply(result);
    } finally {
      setBusy(false);
    }
  };

  return (
    <BulkDialogShell title="Assign Cage" onClose={onClose}>
      <form noValidate onSubmit={(event) => void handleSubmit(event)} className="space-y-3">
        <p className="text-xs text-[var(--workspace-muted)]">
          {updatePreview(count)}
          {cageLocation.trim() ? ` — set cage to “${cageLocation.trim()}”.` : '.'} Only the cage
          field changes; notes, status and every other field stay.
        </p>
        <div>
          <label htmlFor={fieldId} className={LABEL_CLASS}>
            Cage / Pen Location
          </label>
          <input
            id={fieldId}
            type="text"
            value={cageLocation}
            autoComplete="off"
            onChange={(event) => {
              setCageLocation(event.target.value);
              if (error) setError(null);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={FIELD_CLASS}
          />
        </div>
        <DialogError id={errorId} message={error} />
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className={SECONDARY_BUTTON_CLASS}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || count === 0}
            className={PRIMARY_BUTTON_CLASS}
          >
            {busy ? 'Saving…' : 'Save cage update'}
          </button>
        </div>
      </form>
    </BulkDialogShell>
  );
}

export function BulkSetStatusDialog({
  animals,
  checkedIds,
  onClose,
  onApply,
}: BulkAnimalDialogProps) {
  const statusId = useId();
  const saleId = useId();
  const errorId = useId();
  const [status, setStatus] = useState<AnimalStatus>('Active');
  const [forSaleChoice, setForSaleChoice] = useState<'keep' | 'on' | 'off'>('keep');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { targets } = resolveBulkHerdTargets(animals, checkedIds);
  const count = targets.length;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const result = buildBulkHerdUpdate({
      action: 'setStatus',
      animals,
      animalIds: checkedIds,
      status,
      forSale: forSaleChoice === 'keep' ? undefined : forSaleChoice === 'on',
    });
    if (!result.ok || result.action !== 'setStatus') {
      setError(result.ok ? 'Choose a status.' : result.error);
      return;
    }
    if (result.updatedCount === 0) {
      setError('Select at least one animal to update.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onApply(result);
    } finally {
      setBusy(false);
    }
  };

  return (
    <BulkDialogShell title="Set Status" onClose={onClose}>
      <form noValidate onSubmit={(event) => void handleSubmit(event)} className="space-y-3">
        <p className="text-xs text-[var(--workspace-muted)]">
          {updatePreview(count)} — status set to {status}
          {forSaleChoice === 'on'
            ? ', marked For Sale'
            : forSaleChoice === 'off'
              ? ', removed from For Sale'
              : ''}
          . Only the chosen fields change; cage, notes and every other field stay.
        </p>
        <div>
          <label htmlFor={statusId} className={LABEL_CLASS}>
            Herd Status
          </label>
          <select
            id={statusId}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as AnimalStatus);
              if (error) setError(null);
            }}
            className={FIELD_CLASS}
          >
            {ANIMAL_STATUSES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={saleId} className={LABEL_CLASS}>
            For Sale listing
          </label>
          <select
            id={saleId}
            value={forSaleChoice}
            onChange={(event) =>
              setForSaleChoice(event.target.value as 'keep' | 'on' | 'off')
            }
            className={FIELD_CLASS}
          >
            <option value="keep">Leave For Sale unchanged</option>
            <option value="on">Mark For Sale</option>
            <option value="off">Remove from For Sale</option>
          </select>
        </div>
        <DialogError id={errorId} message={error} />
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className={SECONDARY_BUTTON_CLASS}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || count === 0}
            className={PRIMARY_BUTTON_CLASS}
          >
            {busy ? 'Saving…' : 'Save status update'}
          </button>
        </div>
      </form>
    </BulkDialogShell>
  );
}

export function BulkLogGroupCareDialog({
  animals,
  checkedIds,
  weightUnit,
  speciesName,
  onClose,
  onApply,
}: BulkCareDialogProps) {
  const typeId = useId();
  const dateId = useId();
  const weightId = useId();
  const titleId = useId();
  const notesId = useId();
  const errorId = useId();
  const [type, setType] = useState<CareLogType>('Weight Check');
  const [dateIso, setDateIso] = useState(() => todayDateIso());
  const [weightInput, setWeightInput] = useState('');
  const [unit, setUnit] = useState<WeightUnit>(weightUnit);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { targets } = resolveBulkHerdTargets(animals, checkedIds);
  const count = targets.length;
  const weightMeta = getWeightInputMeta(unit);

  const weightCheck = parseBulkCareWeight(weightInput, unit, type);
  const liveWeightError =
    weightInput.trim() && !weightCheck.ok
      ? weightCheck.error
      : attempted && type === 'Weight Check' && !weightInput.trim()
        ? weightCheck.ok
          ? null
          : weightCheck.error
        : null;
  const shownError = liveWeightError ?? (attempted ? error : null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    const result = buildBulkHerdUpdate({
      action: 'logGroupWeightOrCare',
      animals,
      animalIds: checkedIds,
      species: speciesName,
      type,
      dateIso,
      title,
      weightInput,
      weightUnit: unit,
      notes,
    });
    if (!result.ok || result.action !== 'logGroupWeightOrCare') {
      setError(result.ok ? 'Check the care entry fields.' : result.error);
      return;
    }
    if (result.updatedCount === 0) {
      setError('Select at least one animal to update.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onApply(result);
    } finally {
      setBusy(false);
    }
  };

  return (
    <BulkDialogShell title="Log Group Care" onClose={onClose}>
      <form noValidate onSubmit={(event) => void handleSubmit(event)} className="space-y-3">
        <p className="text-xs text-[var(--workspace-muted)]">
          {updatePreview(count)} — one care entry each. The entry is added to each animal’s care
          journal.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={typeId} className={LABEL_CLASS}>
              Care entry type
            </label>
            <select
              id={typeId}
              value={type}
              onChange={(event) => {
                setType(event.target.value as CareLogType);
                if (error) setError(null);
              }}
              className={FIELD_CLASS}
            >
              {CARE_LOG_TYPES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={dateId} className={LABEL_CLASS}>
              Entry date
            </label>
            <input
              id={dateId}
              type="date"
              value={dateIso}
              onChange={(event) => {
                setDateIso(event.target.value);
                if (error) setError(null);
              }}
              className={FIELD_CLASS}
            />
          </div>
        </div>
        <div>
          <label htmlFor={weightId} className={LABEL_CLASS}>
            Weight
          </label>
          <WeightField
            id={weightId}
            value={weightInput}
            unit={unit}
            placeholder={weightMeta.placeholder}
            onValueChange={(value) => {
              setWeightInput(value);
              if (error) setError(null);
            }}
            onUnitChange={setUnit}
            ariaInvalid={Boolean(shownError)}
            ariaDescribedBy={shownError ? errorId : undefined}
            ariaLabel={`Weight (${weightMeta.unitLabel})`}
          />
          <p className="mt-1 text-[11px] text-[var(--workspace-muted)]">
            Decimals and # lb/oz are accepted (for example 9.5 or 9#5). Leave blank for care entries
            that are not a Weight Check.
          </p>
        </div>
        <div>
          <label htmlFor={titleId} className={LABEL_CLASS}>
            Short note (optional)
          </label>
          <input
            id={titleId}
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className={FIELD_CLASS}
          />
        </div>
        <div>
          <label htmlFor={notesId} className={LABEL_CLASS}>
            Care notes (optional)
          </label>
          <textarea
            id={notesId}
            rows={2}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className={FIELD_CLASS}
          />
        </div>
        <DialogError id={errorId} message={shownError} />
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className={SECONDARY_BUTTON_CLASS}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || count === 0}
            className={PRIMARY_BUTTON_CLASS}
          >
            {busy ? 'Saving…' : 'Log group care'}
          </button>
        </div>
      </form>
    </BulkDialogShell>
  );
}
