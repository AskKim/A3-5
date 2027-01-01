/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shows what the species migration will move before the keeper confirms it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the configure and confirm previews — animal counts, herd records, statuses and warnings — from the migration form.
 */

import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { formatCountNoun } from '../../domain/models';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { CLASSES } from './shared';
import type { SpeciesMigrationForm } from './useSpeciesMigration';

export function MigrationPreview({
  form,
  step,
}: {
  form: SpeciesMigrationForm;
  step: 'configure' | 'confirm';
}) {
  const {
    previewResult,
    sourceSpecies,
    animalsToMove,
    statusBreakdown,
    includeConnectedPedigree,
    extraFamilyCount,
    familyExpansion,
    isBulkAll,
  } = form;

  const showsVisible = isAppRouteEnabled('shows');
  const feedVisible = isAppRouteEnabled('feed');
  const cagesVisible = isAppRouteEnabled('cages');

  if (step === 'configure') {
    if (!previewResult) return null;
    const hiddenModuleRecordCount =
      (showsVisible ? 0 : previewResult.showsUpdated) +
      (feedVisible
        ? 0
        : previewResult.feedBatchesMigrated + previewResult.feedAllocationsMigrated) +
      (cagesVisible ? 0 : previewResult.cagesMigratedOrAdded);
    return (
      <div className="p-3.5 rounded-xl bg-[var(--workspace-sage-tint)]/45 border border-[var(--workspace-sage)]/40 flex items-start gap-2.5 text-[var(--workspace-muted)]">
        <Info className="w-4 h-4 text-[var(--workspace-sage)] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1 leading-relaxed">
          <p>
            Ready to review migration to{' '}
            <strong className={CLASSES.SHARED_CLASS_3}>{previewResult.targetSpecies}</strong>:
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
            {cagesVisible && previewResult.cagesMigratedOrAdded > 0
              ? `, ${formatCountNoun(previewResult.cagesMigratedOrAdded, 'cage')}`
              : ''}
            {showsVisible && previewResult.showsUpdated > 0
              ? `, ${formatCountNoun(previewResult.showsUpdated, 'show')}`
              : ''}
            {feedVisible && previewResult.feedBatchesMigrated > 0
              ? `, ${formatCountNoun(previewResult.feedBatchesMigrated, 'feed batch').replace('feed batchs', 'feed batches')}`
              : ''}
            {feedVisible && previewResult.feedAllocationsMigrated > 0
              ? `, ${formatCountNoun(previewResult.feedAllocationsMigrated, 'feed log')}`
              : ''}
            .
          </p>
          {hiddenModuleRecordCount > 0 && (
            <p className="text-xs text-[var(--workspace-muted)]">
              {formatCountNoun(hiddenModuleRecordCount, 'record')} from hidden modules will also
              move — nothing is lost.
            </p>
          )}
          <p className="text-[11px]">
            Click <strong>Review &amp; Confirm</strong> next to verify everything that will
            happen before any data changes.
          </p>
        </div>
      </div>
    );
  }

  // confirm step
  if (!previewResult) return null;
  const hiddenModuleRecordCount =
    (showsVisible ? 0 : previewResult.showsUpdated) +
    (feedVisible
      ? 0
      : previewResult.feedBatchesMigrated + previewResult.feedAllocationsMigrated) +
    (cagesVisible ? 0 : previewResult.cagesMigratedOrAdded);
  const movingRecordParts = [
    formatCountNoun(previewResult.photosMigrated, 'photo'),
    formatCountNoun(previewResult.careLogsMigrated, 'care/weight log'),
    formatCountNoun(previewResult.tasksMigrated, 'task'),
    formatCountNoun(previewResult.breedingsMigrated, 'breeding record'),
  ];
  if (cagesVisible && previewResult.cagesMigratedOrAdded > 0) {
    movingRecordParts.push(formatCountNoun(previewResult.cagesMigratedOrAdded, 'cage/pen location'));
  }
  if (showsVisible && previewResult.showsUpdated > 0) {
    movingRecordParts.push(
      formatCountNoun(previewResult.showsUpdated, 'show entry').replace('show entrys', 'show entries')
    );
  }
  if (feedVisible) {
    if (previewResult.feedBatchesMigrated > 0) {
      movingRecordParts.push(
        formatCountNoun(previewResult.feedBatchesMigrated, 'feed batch').replace('feed batchs', 'feed batches')
      );
    }
    if (previewResult.feedAllocationsMigrated > 0) {
      movingRecordParts.push(formatCountNoun(previewResult.feedAllocationsMigrated, 'feed allocation'));
    }
  }
  return (
    <>
      <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-sage)] space-y-2.5">
        <div className="flex items-center gap-2 font-semibold text-sm text-[var(--workspace-ink)]">
          <CheckCircle2 className={CLASSES.SHARED_CLASS_8} />
          <span>
            What will happen when migrating {sourceSpecies} → {previewResult.targetSpecies}
          </span>
        </div>

        <ul className="space-y-1.5 text-[var(--workspace-muted)] list-disc pl-5 leading-relaxed">
          <li>
            <strong className={CLASSES.SHARED_CLASS_3}>
              {previewResult.animalsMigrated} animal
              {previewResult.animalsMigrated === 1 ? '' : 's'}
            </strong>{' '}
            {isBulkAll
              ? `(100% of ${sourceSpecies} animals across ALL statuses: ${
                  statusBreakdown.map((s) => `${s.count} ${s.status}`).join(', ') || 'all'
                })`
              : includeConnectedPedigree && extraFamilyCount > 0
                ? `(${familyExpansion.directIds.length} selected + ${extraFamilyCount} connected pedigree relatives: parents, offspring & linked co-parents)`
                : ''}{' '}
            will move from <strong className={CLASSES.SHARED_CLASS_3}>{sourceSpecies}</strong> to{' '}
            <strong className={CLASSES.SHARED_CLASS_3}>{previewResult.targetSpecies}</strong>.
          </li>

          <li>
            <strong className={CLASSES.SHARED_CLASS_3}>Linked records moving:</strong>{' '}
            {movingRecordParts.join(', ')}.
          </li>

          {hiddenModuleRecordCount > 0 && (
            <li className="text-xs text-[var(--workspace-muted)]">
              {formatCountNoun(hiddenModuleRecordCount, 'record')} from hidden modules will also
              move — nothing is lost.
            </li>
          )}

          {previewResult.createdTargetProfile ? (
            <li>
              A new <strong className={CLASSES.SHARED_CLASS_3}>{previewResult.targetSpecies}</strong>{' '}
              species hub &amp; breeding schedule will be created automatically.
            </li>
          ) : (
            <li>
              All migrated records will merge into your existing{' '}
              <strong className={CLASSES.SHARED_CLASS_3}>{previewResult.targetSpecies}</strong>{' '}
              workspace (no duplicate animals created).
            </li>
          )}

          <li>
            <strong className={CLASSES.SHARED_CLASS_3}>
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
                (ledger, feed or journal) name animals on both sides. Each stays whole with its main animal;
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
              <div key={a.id} className={CLASSES.SHARED_CLASS_5}>
                <span className={CLASSES.SHARED_CLASS_6}>
                  {a.name}
                  {a.tattoo ? ` (${a.tattoo})` : ''}
                </span>
                <span className={CLASSES.SHARED_CLASS_7}>
                  {a.sex} · {a.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
