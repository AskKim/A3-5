/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Moves animals and their herd records from one species to another, keeping the linked data together.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Reusable Cross-Species Migration Modal (`src/components/SpeciesMigrationModal.tsx`).
 *
 * Supports:
 * - Single animal migration (`Move Species`)
 * - Multi-select pedigree-family migration (moves selected animals + parents/ancestors +
 *   offspring/descendants + linked co-parents & their pedigree parents)
 * - Full-species bulk migration (`Migrate All` across ALL statuses and ALL species records)
 *
 * Always includes a dedicated Step 2 Confirmation screen clarifying exact counts and
 * workspace impact before modifying any records.
 */

import { AlertTriangle, ArrowLeft, ArrowRightLeft, CheckCircle2, Info, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ANIMAL_STATUSES,
  WorkspaceSnapshot,
  formatCountNoun,
  isSameSpecies,
  PREDEFINED_SPECIES_PRESETS,
} from '../domain/models';
import {
  expandPedigreeFamilyInSpecies,
  migrateAnimalsToSpecies,
  SpeciesMigrationOptions,
} from '../domain/speciesMigration';
import { isAppRouteEnabled } from '../app/ModuleHider';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';

const SHARED_CLASS_1 = 'min-h-[40px] px-5 py-2 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold hover:opacity-95 disabled:opacity-45 disabled:pointer-events-none inline-flex items-center gap-1.5';
const SHARED_CLASS_2 = 'min-h-[40px] px-4 py-2 rounded-lg border border-[var(--workspace-border)] font-medium hover:bg-[var(--workspace-subtle)]';
const SHARED_CLASS_3 = 'text-[var(--workspace-ink)]';
const SHARED_CLASS_4 = 'text-[11px] font-medium text-[var(--workspace-sage)] underline';
const SHARED_CLASS_5 = 'flex items-center justify-between gap-2';
const SHARED_CLASS_6 = 'truncate font-medium text-[var(--workspace-ink)]';
const SHARED_CLASS_7 = 'text-[var(--workspace-muted)] font-mono shrink-0';
const SHARED_TEXT_1 = 'migration-target-species-select';
const SHARED_CLASS_8 = 'w-4 h-4 text-[var(--workspace-sage)] shrink-0';
const SHARED_CLASS_9 = 'font-semibold text-[var(--workspace-ink)]';

interface SpeciesMigrationModalProps {
  snapshot: WorkspaceSnapshot;
  sourceSpecies: string;
  directAnimalIds: string[];
  mode: 'single' | 'multi-select' | 'bulk-all';
  onConfirmMigrate: (
    animalIds: string[],
    targetSpecies: string,
    options?: SpeciesMigrationOptions
  ) => Promise<void> | void;
  onClose: () => void;
}

export function SpeciesMigrationModal({
  snapshot,
  sourceSpecies,
  directAnimalIds,
  mode,
  onConfirmMigrate,
  onClose,
}: SpeciesMigrationModalProps) {
  const isBulkAll = mode === 'bulk-all';
  const isMultiSelect = mode === 'multi-select';

  const sourceAnimalsAll = useMemo(
    () =>
      snapshot.animals
        .filter((a) => isSameSpecies(a.species, sourceSpecies))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [snapshot.animals, sourceSpecies]
  );

  const familyExpansion = useMemo(
    () => expandPedigreeFamilyInSpecies(snapshot.animals, directAnimalIds, sourceSpecies),
    [snapshot.animals, directAnimalIds, sourceSpecies]
  );

  // Default ON for multi-select (moves selected + parents + offspring + linked co-parents)
  // Default OFF for single-animal `Move Species` (toggleable if user wants family too)
  const [includeConnectedPedigree, setIncludeConnectedPedigree] = useState<boolean>(isMultiSelect);
  const [showFullAnimalList, setShowFullAnimalList] = useState<boolean>(false);
  const [step, setStep] = useState<'configure' | 'confirm'>('configure');

  const animalsToMove = useMemo(() => {
    if (isBulkAll) return sourceAnimalsAll;
    if (includeConnectedPedigree) return familyExpansion.expandedAnimals;
    const directSet = new Set(familyExpansion.directIds);
    return sourceAnimalsAll.filter((a) => directSet.has(a.id));
  }, [isBulkAll, includeConnectedPedigree, sourceAnimalsAll, familyExpansion]);

  const effectiveAnimalIds = useMemo(() => animalsToMove.map((a) => a.id), [animalsToMove]);

  const statusBreakdown = useMemo(() => {
    const counts: Array<{ status: string; count: number }> = [];
    for (const st of ANIMAL_STATUSES) {
      const c = animalsToMove.filter((a) => a.status === st).length;
      if (c > 0) counts.push({ status: st, count: c });
    }
    return counts;
  }, [animalsToMove]);

  const targetOptions = useMemo(() => {
    const list: Array<{ name: string; subtitle: string; isConfigured: boolean }> = [];
    const seen = new Set<string>();

    for (const sp of snapshot.speciesProfiles) {
      if (isSameSpecies(sp.name, sourceSpecies)) continue;
      const key = sp.name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        name: sp.name,
        subtitle: `${sp.maleLabel} · ${sp.femaleLabel} · ${sp.gestationDays}d gestation`,
        isConfigured: true,
      });
    }

    for (const preset of PREDEFINED_SPECIES_PRESETS) {
      if (isSameSpecies(preset.name, sourceSpecies)) continue;
      const key = preset.name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        name: preset.name,
        subtitle: `${preset.maleLabel} · ${preset.femaleLabel} · ${preset.gestationDays}d gestation (auto-creates hub)`,
        isConfigured: false,
      });
    }

    return list;
  }, [snapshot.speciesProfiles, sourceSpecies]);

  const [selectedTarget, setSelectedTarget] = useState<string>(
    () => targetOptions[0]?.name || ''
  );
  const [customTarget, setCustomTarget] = useState<string>('');
  const [useCustomInput, setUseCustomInput] = useState<boolean>(false);
  const [isMigrating, setIsMigrating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const dialogRef = useAccessibleDialog({
    isOpen: true,
    onClose: () => {
      if (!isMigrating) onClose();
    },
    closeOnEscape: !isMigrating,
  });

  const effectiveTarget = (useCustomInput ? customTarget : selectedTarget).trim();
  const isSameAsSource = effectiveTarget ? isSameSpecies(effectiveTarget, sourceSpecies) : false;

  const migrationOptions: SpeciesMigrationOptions = useMemo(
    () => ({
      migrateEntireSpecies: isBulkAll,
      sourceSpeciesName: sourceSpecies,
    }),
    [isBulkAll, sourceSpecies]
  );

  // Pure dry-run preview so Confirmation Step shows exact counts of what will happen
  const previewResult = useMemo(() => {
    if (!effectiveTarget || isSameAsSource) return null;
    try {
      return migrateAnimalsToSpecies(
        snapshot,
        effectiveAnimalIds,
        effectiveTarget,
        migrationOptions
      );
    } catch {
      // Absence is the answer: unreadable species preview returns null.
      return null;
    }
  }, [snapshot, effectiveAnimalIds, effectiveTarget, isSameAsSource, migrationOptions]);

  const canProceed =
    Boolean(effectiveTarget) &&
    !isSameAsSource &&
    Boolean(previewResult) &&
    !isMigrating;

  const handleConfirmExecute = async () => {
    if (!canProceed) return;
    setErrorMsg(null);
    setIsMigrating(true);
    try {
      await onConfirmMigrate(effectiveAnimalIds, effectiveTarget, migrationOptions);
      onClose();
    } catch {
      // Surfaced to user via setErrorMsg.
      setErrorMsg('Could not migrate the selected records. Check your device storage, then try again.');
    } finally {
      setIsMigrating(false);
    }
  };

  const extraFamilyCount =
    familyExpansion.ancestorIds.length +
    familyExpansion.descendantIds.length +
    familyExpansion.linkedCoParentAndRelativeIds.length;

  const heading = isBulkAll
    ? `Migrate All ${sourceSpecies} (${sourceAnimalsAll.length} Animals + All Records)`
    : mode === 'single' && animalsToMove.length === 1
      ? `Move ${animalsToMove[0].name} to Another Species`
      : `Migrate ${animalsToMove.length} ${animalsToMove.length === 1 ? 'Animal' : 'Animals'}`;

  return (
    <DialogShell
      dialogRef={dialogRef}
      ariaLabel={heading}
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/55 backdrop-blur-xs flex items-center justify-center"
    >
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-xl kb-sheet-90vh overflow-y-auto scrollbar-themed">
        <div className="sticky top-0 bg-[var(--workspace-surface)] border-b border-[var(--workspace-border)] px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <ArrowRightLeft className={SHARED_CLASS_8} aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold truncate bsm-heading">
              {step === 'confirm' ? 'Confirm Cross-Species Migration' : heading}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close migration modal"
            className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'configure' ? (
          <div className="p-6 space-y-4 text-xs">
            {/* Scope & Breakdown Card */}
            <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className={SHARED_CLASS_9}>
                  {isBulkAll
                    ? `Moving ALL ${animalsToMove.length} ${sourceSpecies} animals & all ${sourceSpecies} species records`
                    : `Moving ${animalsToMove.length} ${animalsToMove.length === 1 ? 'animal' : 'animals'} out of ${sourceSpecies}`}
                </div>
                {animalsToMove.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowFullAnimalList((v) => !v)}
                    className={SHARED_CLASS_4}
                  >
                    {showFullAnimalList ? 'Hide list' : `View all (${animalsToMove.length})`}
                  </button>
                )}
              </div>

              {statusBreakdown.length > 0 && (
                <div className="text-[11px] text-[var(--workspace-muted)] font-mono">
                  Statuses included:{' '}
                  {statusBreakdown.map((s) => `${s.count} ${s.status}`).join(' · ')}
                </div>
              )}

              {showFullAnimalList ? (
                <div
                  role="region"
                  tabIndex={0}
                  aria-label="All animals included in this migration"
                  className="max-h-40 overflow-y-auto rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-2 space-y-1 text-[11px] scrollbar-themed"
                >
                  {animalsToMove.map((a) => (
                    <div key={a.id} className={SHARED_CLASS_5}>
                      <span className={SHARED_CLASS_6}>
                        {a.name}
                        {a.tattoo ? ` (${a.tattoo})` : ''}
                      </span>
                      <span className={SHARED_CLASS_7}>
                        {a.sex} · {a.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                animalsToMove.length > 0 && (
                  <div className="text-[var(--workspace-muted)] leading-relaxed">
                    {animalsToMove
                      .slice(0, 6)
                      .map((a) => `${a.name}${a.tattoo ? ` (${a.tattoo})` : ''}`)
                      .join(', ')}
                    {animalsToMove.length > 6 ? `, and ${animalsToMove.length - 6} more` : ''}
                  </div>
                )
              )}
            </div>

            {/* Connected Pedigree Family Option for Multi-Select & Single Animal */}
            {!isBulkAll && (
              <label className="p-3.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeConnectedPedigree}
                  onChange={(e) => setIncludeConnectedPedigree(e.target.checked)}
                  className="mt-0.5 shrink-0"
                />
                <div className="space-y-1 leading-relaxed">
                  <div className={SHARED_CLASS_9}>
                    Include connected pedigree family (parents, offspring &amp; linked co-parents)
                    {extraFamilyCount > 0 ? ` (+${extraFamilyCount} animals)` : ''}
                  </div>
                  <div className="text-[11px] text-[var(--workspace-muted)]">
                    {extraFamilyCount > 0 ? (
                      <>
                        Selected: {familyExpansion.directIds.length}
                        {familyExpansion.ancestorIds.length > 0
                          ? ` · Parents/ancestors: +${familyExpansion.ancestorIds.length}`
                          : ''}
                        {familyExpansion.descendantIds.length > 0
                          ? ` · Offspring/descendants: +${familyExpansion.descendantIds.length}`
                          : ''}
                        {familyExpansion.linkedCoParentAndRelativeIds.length > 0
                          ? ` · Linked co-parents & their ancestors: +${familyExpansion.linkedCoParentAndRelativeIds.length}`
                          : ''}
                      </>
                    ) : (
                      'No additional parents, offspring, or co-parents found for this selection in this species.'
                    )}
                  </div>
                </div>
              </label>
            )}

            {/* Target Species Selection */}
            <div className="space-y-2">
              <div className={SHARED_CLASS_5}>
                <label
                  htmlFor={SHARED_TEXT_1}
                  className="font-medium text-[var(--workspace-ink)]"
                >
                  Target Livestock Species
                </label>
                <button
                  type="button"
                  onClick={() => setUseCustomInput((v) => !v)}
                  className={SHARED_CLASS_4}
                >
                  {useCustomInput ? 'Pick from species list' : 'Or type a custom species'}
                </button>
              </div>

              {useCustomInput ? (
                <input
                  id={SHARED_TEXT_1}
                  type="text"
                  required
                  placeholder="e.g. Swine / Pig, Kunekune, Goat..."
                  value={customTarget}
                  onChange={(e) => setCustomTarget(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
                />
              ) : (
                <select
                  id={SHARED_TEXT_1}
                  value={selectedTarget}
                  onChange={(e) => setSelectedTarget(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-medium bsm-select"
                >
                  {targetOptions.map((opt) => (
                    <option key={opt.name} value={opt.name}>
                      {opt.name} — {opt.subtitle}
                    </option>
                  ))}
                </select>
              )}

              {isSameAsSource && (
                <p className="text-[var(--workspace-danger)] font-medium">
                  Target species must be different from {sourceSpecies}.
                </p>
              )}
            </div>

            {previewResult && (
              <div className="p-3.5 rounded-xl bg-[var(--workspace-sage-tint)]/45 border border-[var(--workspace-sage)]/40 flex items-start gap-2.5 text-[var(--workspace-muted)]">
                <Info className="w-4 h-4 text-[var(--workspace-sage)] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1 leading-relaxed">
                  <p>
                    Ready to review migration to{' '}
                    <strong className={SHARED_CLASS_3}>{previewResult.targetSpecies}</strong>:
                    {' '}
                    {formatCountNoun(previewResult.animalsMigrated, 'animal')}
                    {previewResult.photosMigrated > 0
                      ? `, ${formatCountNoun(previewResult.photosMigrated, 'photo')}`
                      : ''}
                    {previewResult.careLogsMigrated > 0
                      ? `, ${formatCountNoun(previewResult.careLogsMigrated, 'log')}`
                      : ''}
                    {previewResult.tasksMigrated > 0
                      ? `, ${formatCountNoun(previewResult.tasksMigrated, 'task')}`
                      : ''}
                    {previewResult.breedingsMigrated > 0
                      ? `, ${formatCountNoun(previewResult.breedingsMigrated, 'breeding')}`
                      : ''}
                    {isAppRouteEnabled('cages') && previewResult.cagesMigratedOrAdded > 0
                      ? `, ${formatCountNoun(previewResult.cagesMigratedOrAdded, 'cage')}`
                      : ''}
                    {previewResult.showsUpdated > 0
                      ? `, ${formatCountNoun(previewResult.showsUpdated, 'show')}`
                      : ''}
                    {previewResult.feedBatchesMigrated > 0
                      ? `, ${formatCountNoun(previewResult.feedBatchesMigrated, 'feed batch').replace('feed batchs', 'feed batches')}`
                      : ''}
                    {previewResult.feedAllocationsMigrated > 0
                      ? `, ${formatCountNoun(previewResult.feedAllocationsMigrated, 'feed log')}`
                      : ''}
                    .
                  </p>
                  <p className="text-[11px]">
                    Click <strong>Review &amp; Confirm</strong> next to verify everything that will
                    happen before any data changes.
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--workspace-border)]">
              <button
                type="button"
                onClick={onClose}
                className={SHARED_CLASS_2}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!canProceed}
                onClick={() => {
                  setErrorMsg(null);
                  setStep('confirm');
                }}
                className={SHARED_CLASS_1}
              >
                <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Review &amp; Confirm Migration
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-4 text-xs">
            {previewResult && (
              <>
                <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-sage)] space-y-2.5">
                  <div className="flex items-center gap-2 font-semibold text-sm text-[var(--workspace-ink)]">
                    <CheckCircle2 className={SHARED_CLASS_8} />
                    <span>
                      What will happen when migrating {sourceSpecies} → {previewResult.targetSpecies}
                    </span>
                  </div>

                  <ul className="space-y-1.5 text-[var(--workspace-muted)] list-disc pl-5 leading-relaxed">
                    <li>
                      <strong className={SHARED_CLASS_3}>
                        {previewResult.animalsMigrated} animal
                        {previewResult.animalsMigrated === 1 ? '' : 's'}
                      </strong>{' '}
                      {isBulkAll
                        ? `(100% of ${sourceSpecies} animals across ALL statuses: ${
                            statusBreakdown.map((s) => `${s.count} ${s.status}`).join(', ') || 'all'
                          })`
                        : includeConnectedPedigree && extraFamilyCount > 0
                          ? `(${familyExpansion.directIds.length} selected + ${extraFamilyCount} connected pedigree relatives: parents, offspring & linked co-parents)`
                          : ''}
                      {' '}will move from <strong className={SHARED_CLASS_3}>{sourceSpecies}</strong> to{' '}
                      <strong className={SHARED_CLASS_3}>{previewResult.targetSpecies}</strong>.
                    </li>

                    <li>
                      <strong className={SHARED_CLASS_3}>Linked records moving:</strong>{' '}
                      {formatCountNoun(previewResult.photosMigrated, 'photo')},{' '}
                      {formatCountNoun(previewResult.careLogsMigrated, 'care/weight log')},{' '}
                      {formatCountNoun(previewResult.tasksMigrated, 'task')},{' '}
                      {formatCountNoun(previewResult.breedingsMigrated, 'breeding record')},{' '}
                      {isAppRouteEnabled('cages')
                        ? `${formatCountNoun(previewResult.cagesMigratedOrAdded, 'cage/pen location')}, `
                        : ''}
                      {formatCountNoun(previewResult.showsUpdated, 'show entry').replace('show entrys', 'show entries')}
                      {previewResult.feedBatchesMigrated > 0 ||
                      previewResult.feedAllocationsMigrated > 0
                        ? `, ${formatCountNoun(previewResult.feedBatchesMigrated, 'feed batch').replace('feed batchs', 'feed batches')}, and ${formatCountNoun(previewResult.feedAllocationsMigrated, 'feed allocation')}`
                        : ''}
                      .
                    </li>

                    {previewResult.createdTargetProfile ? (
                      <li>
                        A new <strong className={SHARED_CLASS_3}>{previewResult.targetSpecies}</strong>{' '}
                        species hub &amp; breeding schedule will be created automatically.
                      </li>
                    ) : (
                      <li>
                        All migrated records will merge into your existing{' '}
                        <strong className={SHARED_CLASS_3}>{previewResult.targetSpecies}</strong>{' '}
                        workspace (no duplicate animals created).
                      </li>
                    )}

                    <li>
                      <strong className={SHARED_CLASS_3}>
                        After migration, {sourceSpecies} will have:
                      </strong>{' '}
                      {previewResult.remainingSourceAnimalsCount} remaining animal
                      {previewResult.remainingSourceAnimalsCount === 1 ? '' : 's'} and{' '}
                      {previewResult.remainingSourceRecordsCount} total remaining record
                      {previewResult.remainingSourceRecordsCount === 1 ? '' : 's'} (the{' '}
                      {sourceSpecies} species card &amp; schedule stay configured unless deleted).
                    </li>
                  </ul>
                </div>

                {(previewResult.splitParentLinksCount > 0 ||
                  previewResult.splitBreedingsCount > 0 ||
                  previewResult.splitLinkedRecordsCount > 0) && (
                  <div className="p-3.5 rounded-xl bg-[var(--workspace-terracotta-tint)]/55 border border-[var(--workspace-terracotta)]/50 flex items-start gap-2.5 text-[var(--workspace-ink)]">
                    <AlertTriangle
                      className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-1 leading-relaxed text-[11px]">
                      {previewResult.splitParentLinksCount > 0 && (
                        <p>
                          <strong>{previewResult.splitParentLinksCount}</strong> moved animal(s) still
                          have a parent staying in {sourceSpecies}. Sire/Dam IDs stay preserved so
                          pedigrees reconnect if those parents are moved later.
                        </p>
                      )}
                      {previewResult.splitBreedingsCount > 0 && (
                        <p>
                          <strong>{previewResult.splitBreedingsCount}</strong> breeding record(s)
                          will stay in {sourceSpecies} because one parent is not included in this
                          migration.
                        </p>
                      )}
                      {previewResult.splitLinkedRecordsCount > 0 && (
                        <p>
                          <strong>{previewResult.splitLinkedRecordsCount}</strong> linked record(s)
                          (
                          {isAppRouteEnabled('youth-4h-books') ||
                          isAppRouteEnabled('youth-ffa-books')
                            ? 'ledger, feed, journal or project book'
                            : 'ledger, feed or journal'}
                          ) name animals on both sides. Each stays whole with its main animal;
                          journal notes are copied to both
                          species naming only that species' animals.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {animalsToMove.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="font-medium text-[var(--workspace-muted)]">
                      Animals included in this migration ({animalsToMove.length}):
                    </div>
                    <div
                      role="region"
                      tabIndex={0}
                      aria-label="Animals included in this migration"
                      className="max-h-36 overflow-y-auto rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-2.5 space-y-1 text-[11px] scrollbar-themed"
                    >
                      {animalsToMove.map((a) => (
                        <div key={a.id} className={SHARED_CLASS_5}>
                          <span className={SHARED_CLASS_6}>
                            {a.name}
                            {a.tattoo ? ` (${a.tattoo})` : ''}
                          </span>
                          <span className={SHARED_CLASS_7}>
                            {a.sex} · {a.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium"
              >
                {errorMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--workspace-border)]">
              <button
                type="button"
                disabled={isMigrating}
                onClick={() => setStep('configure')}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-[var(--workspace-border)] font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Back
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isMigrating}
                  onClick={onClose}
                  className={SHARED_CLASS_2}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!canProceed}
                  onClick={() => void handleConfirmExecute()}
                  className={SHARED_CLASS_1}
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  {isMigrating
                    ? 'Migrating...'
                    : `Confirm & Migrate to ${previewResult?.targetSpecies || effectiveTarget}`}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DialogShell>
  );
}
