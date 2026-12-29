/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The profile top action row, status banners and offloaded-animal block.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section of `src/components/herd/AnimalProfileView.tsx`, moved verbatim to
 * `src/components/herd/animalProfile/AnimalProfileTop.tsx`.
 */
import React from 'react';
import { AlertCircle, AlertTriangle, Archive, ArchiveRestore, ArrowRightLeft, CheckCircle2, ChevronLeft, ChevronRight, Edit3, RotateCcw, ShieldAlert } from 'lucide-react';
import { BackControl } from '../../BackControl';
import { SaveFailureNotice } from '../../SaveFailureNotice';
import { doesAnimalNeedAttention, formatIsoDateForDisplay, formatReadableDate, formatSexForSpecies, isAnimalArchived } from '../../../domain/models';
import type { AnimalProfileViewDeps } from './types';
import type { ProfileCullKind } from './helpers';
import { CLASSES } from './classes';
import { BUTTON_PROPS, ICON_PROPS } from './helpers';

function renderEditDetailsButton(
  activeAnimal: AnimalProfileViewDeps['activeAnimal'],
  setEditingAnimal: AnimalProfileViewDeps['setEditingAnimal'],
  setShowAnimalModal: AnimalProfileViewDeps['setShowAnimalModal']
) {
  return (
    <button
      {...BUTTON_PROPS}
      onClick={() => {
        setEditingAnimal(activeAnimal);
        setShowAnimalModal(true);
      }}
      className={CLASSES.b}
    >
      <Edit3 className="w-3.5 h-3.5" {...ICON_PROPS} />
      Edit Details
    </button>
  );
}

export function renderAnimalProfileTop(
  deps: AnimalProfileViewDeps,
  cullKind: ProfileCullKind,
  activeAnimal: AnimalProfileViewDeps['activeAnimal'],
  store: AnimalProfileViewDeps['store'],
  speciesProfile: AnimalProfileViewDeps['speciesProfile'],
  conflictsByAnimalId: AnimalProfileViewDeps['conflictsByAnimalId'],
  inlineAnimalLock: AnimalProfileViewDeps['inlineAnimalLock'],
  onSaveAnimal: AnimalProfileViewDeps['onSaveAnimal'],
  setEditingAnimal: AnimalProfileViewDeps['setEditingAnimal'],
  setShowAnimalModal: AnimalProfileViewDeps['setShowAnimalModal'],
  showAdjacentNav: boolean,
  adjacentNav: { prevId: string | null; nextId: string | null; index: number; total: number },
  onNavigateAdjacent: (targetId: string | null) => void
) {
  const { activeAnimalWithdrawal, idLabels, onIgnoreConflicts, onRestoreConflictAlert } = deps;
  return (
    <>
  {/* One shared top row: Back top-left, with the two record moves beside it on a phone. */}
  <div className="flex flex-wrap items-center gap-3">
    <BackControl
      onBack={() => {
        const returnedId = activeAnimal.id;
        store.setSelectedAnimalId(null);
        // Match the other focus returns: land on the row the animal was opened from, or on
        // the herd list heading when that row is not shown, instead of leaving focus on <body>.
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const row = Array.from(
              document.querySelectorAll<HTMLElement>('[data-animal-open-id]')
            ).find((el) => el.dataset.animalOpenId === returnedId);
            if (row) {
              row.focus();
              return;
            }
            document.getElementById('hl')?.focus();
          });
        });
      }}
    />
    {showAdjacentNav && (
      <div
        role="group"
        aria-label="Step between animals"
        className="inline-flex items-center gap-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-0.5"
      >
        <button
          type="button"
          aria-label="Previous animal"
          disabled={!adjacentNav.prevId}
          onClick={() => onNavigateAdjacent(adjacentNav.prevId)}
          className="min-h-11 min-w-11 px-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 hover:bg-[var(--workspace-subtle)] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
        >
          <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Prev</span>
        </button>
        <span className="px-1.5 text-xs font-mono tabular-nums text-[var(--workspace-muted)] whitespace-nowrap">
          {adjacentNav.index + 1} of {adjacentNav.total}
        </span>
        <button
          type="button"
          aria-label="Next animal"
          disabled={!adjacentNav.nextId}
          onClick={() => onNavigateAdjacent(adjacentNav.nextId)}
          className="min-h-11 min-w-11 px-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 hover:bg-[var(--workspace-subtle)] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      </div>
    )}
      {/* A finished hard cull is final: no restore control, and the line below says which archive it is. */}
      {!(isAnimalArchived(activeAnimal) && cullKind === 'Hard') && (
      <button
        {...BUTTON_PROPS}
        disabled={inlineAnimalLock.isKeyLocked(`archive-${activeAnimal.id}`)}
        onClick={() =>
          void inlineAnimalLock.runKeyLocked(`archive-${activeAnimal.id}`, () =>
            store.archiveAnimals([activeAnimal.id], !isAnimalArchived(activeAnimal))
          )
        }
        className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-55 ${
          isAnimalArchived(activeAnimal)
            ? 'border-[var(--workspace-sage)] text-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]'
            : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)]'
        }`}
      >
        {isAnimalArchived(activeAnimal) ? (
          <>
            <ArchiveRestore className="w-3.5 h-3.5" {...ICON_PROPS} />
            Restore to Active
          </>
        ) : (
          <>
            <Archive className="w-3.5 h-3.5" {...ICON_PROPS} />
            Move to Archived
          </>
        )}
      </button>
      )}
      {isAnimalArchived(activeAnimal) && (
        <p className="basis-full text-[11px] text-[var(--workspace-muted)]">
          {cullKind === 'Hard'
            ? 'Archived after a hard cull; it cannot return to breeding.'
            : cullKind === 'Soft'
            ? 'Archived after a soft cull. Restore to Active moves it back to the Active Herd.'
            : 'This animal is archived. Restore to Active moves it back to the Active Herd. A deleted animal comes back without its cleared details.'}
        </p>
      )}

      <button
        {...BUTTON_PROPS}
        onClick={() =>
          deps.setMigrationModalState({ mode: 'single', animalIds: [activeAnimal.id] })
        }
        className="min-h-[44px] px-2.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 whitespace-nowrap"
      >
        <ArrowRightLeft className="w-3.5 h-3.5" {...ICON_PROPS} />
        Move to Species
      </button>
  </div>

  {/* The save line for this animal's record, and for the archive/restore control above it. */}
  <SaveFailureNotice scope="animal" />
  <SaveFailureNotice scope="herd" />

  {activeAnimalWithdrawal?.isActive && (
    <div
      role="status"
      className={CLASSES.c}
    >
      <div className={CLASSES.q}>
        <ShieldAlert
          className={CLASSES.j}
          {...ICON_PROPS}
        />
        <div className="text-xs space-y-1 min-w-0">
          <div className="font-semibold text-[var(--workspace-ink)] font-mono tabular-nums">
            Active Medication Withdrawal · {activeAnimalWithdrawal.countdownLabel} · Clears{' '}
            {formatReadableDate(activeAnimalWithdrawal.clearDateIso)}
          </div>
          <p className={CLASSES.d}>
            Medications: <strong className={CLASSES.n}>{activeAnimalWithdrawal.medicationSummary}</strong>.
            Hold off on processing, sale without disclosure, or exhibition overlapping the withdrawal window.
          </p>
        </div>
      </div>
    </div>
  )}

  {doesAnimalNeedAttention(activeAnimal) && (
    <div className={CLASSES.c}>
      <div className={CLASSES.q}>
        <AlertCircle
          className={CLASSES.j}
          {...ICON_PROPS}
        />
        <div className="text-xs space-y-0.5">
          <div className={CLASSES.i}>
            This {speciesProfile.name.toLowerCase()} record is marked for review
          </div>
          <p className={CLASSES.d}>
            Complete any missing details ({idLabels.shortLabel.toLowerCase()}, breed, pedigree, or owner), then resolve
            to clear the Home &amp; Hub reminders.
          </p>
        </div>
      </div>
      <div className={CLASSES.k}>
        {renderEditDetailsButton(activeAnimal, setEditingAnimal, setShowAnimalModal)}
        <button
          {...BUTTON_PROPS}
          disabled={inlineAnimalLock.isKeyLocked(`attention-${activeAnimal.id}`)}
          onClick={() =>
            void inlineAnimalLock.runKeyLocked(`attention-${activeAnimal.id}`, () =>
              onSaveAnimal({ ...activeAnimal, needsAttention: false })
            )
          }
          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
        >
          <CheckCircle2 className="w-3.5 h-3.5" {...ICON_PROPS} />
          Mark Attention Resolved
        </button>
      </div>
    </div>
  )}

  {/* Profile Conflict Alert OR Ignored Soft Warning */}
  {(() => {
    const conflictSummary = conflictsByAnimalId.get(activeAnimal.id);
    if (!conflictSummary || !conflictSummary.hasAnyConflict) return null;
    const urgent = conflictSummary.hasActiveConflict;
    return (
      <div
        role={urgent ? 'alert' : 'status'}
        className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
          urgent
            ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)]'
            : 'bg-[var(--workspace-surface)] border-[var(--workspace-terracotta)]/65 border-dashed'
        }`}
      >
        <div className={CLASSES.q}>
          {urgent ? (
            <ShieldAlert
              className={CLASSES.j}
              {...ICON_PROPS}
            />
          ) : (
            <AlertTriangle
              className="w-5 h-5 text-[var(--workspace-terracotta)]/85 mt-0.5 shrink-0"
              {...ICON_PROPS}
            />
          )}
          <div className="text-xs space-y-1.5 min-w-0">
            <div className={CLASSES.i}>
              {urgent
                ? 'Profile Data Conflict Detected'
                : 'Soft Warning — Conflict Alert Ignored'}
            </div>
            <ul className="space-y-1 text-[var(--workspace-muted)]">
              {conflictSummary.duplicateTattooPeers.length > 0 && (
                <li>
                  Same {speciesProfile.name} {idLabels.shortLabel.toLowerCase()} &ldquo;
                  <span className="font-mono font-semibold text-[var(--workspace-ink)]">
                    {activeAnimal.tattoo}
                  </span>
                  &rdquo; matches:{' '}
                  {conflictSummary.duplicateTattooPeers.map((dp, idx) => (
                    <React.Fragment key={dp.peer.id}>
                      {idx > 0 && ', '}
                      <button
                        {...BUTTON_PROPS}
                        onClick={() => store.setSelectedAnimalId(dp.peer.id)}
                        className={CLASSES.f}
                      >
                        {dp.peer.name} ({formatSexForSpecies(dp.peer.sex, speciesProfile)})
                      </button>
                    </React.Fragment>
                  ))}
                </li>
              )}
              {conflictSummary.sireSexMismatch && (
                <li>
                  Linked Sire{' '}
                  <button
                    {...BUTTON_PROPS}
                    onClick={() => {
                      const mismatch = conflictSummary.sireSexMismatch;
                      if (mismatch) store.setSelectedAnimalId(mismatch.parent.id);
                    }}
                    className={CLASSES.f}
                  >
                    {conflictSummary.sireSexMismatch.parent.name}
                  </button>{' '}
                  is recorded as{' '}
                  <strong>
                    {formatSexForSpecies(conflictSummary.sireSexMismatch.actualSex, speciesProfile)}
                  </strong>{' '}
                  instead of {speciesProfile.maleLabel}.
                </li>
              )}
              {conflictSummary.damSexMismatch && (
                <li>
                  Linked Dam{' '}
                  <button
                    {...BUTTON_PROPS}
                    onClick={() => {
                      const mismatch = conflictSummary.damSexMismatch;
                      if (mismatch) store.setSelectedAnimalId(mismatch.parent.id);
                    }}
                    className={CLASSES.f}
                  >
                    {conflictSummary.damSexMismatch.parent.name}
                  </button>{' '}
                  is recorded as{' '}
                  <strong>
                    {formatSexForSpecies(conflictSummary.damSexMismatch.actualSex, speciesProfile)}
                  </strong>{' '}
                  instead of {speciesProfile.femaleLabel}.
                </li>
              )}
            </ul>
            {conflictSummary.isIgnoredWithSoftWarning && (
              <p className={CLASSES.l}>
                Active alert is ignored, but this soft warning stays visible until the
                underlying duplicate {idLabels.shortLabel.toLowerCase()} or parent sex mismatch is fixed.
              </p>
            )}
          </div>
        </div>

        <div className={CLASSES.k}>
          {renderEditDetailsButton(activeAnimal, setEditingAnimal, setShowAnimalModal)}
          {urgent && onIgnoreConflicts && (
            <button
              {...BUTTON_PROPS}
              onClick={() => onIgnoreConflicts(activeAnimal.id, conflictSummary.activeKinds)}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
            >
              Ignore Conflict (Keep Soft Warning)
            </button>
          )}
          {!urgent && onRestoreConflictAlert && (
            <button
              {...BUTTON_PROPS}
              onClick={() => onRestoreConflictAlert(activeAnimal.id)}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" {...ICON_PROPS} />
              Re-enable Alert
            </button>
          )}
        </div>
      </div>
    );
  })()}

  {activeAnimal.offloadedColdKey && (
    <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
      <div className="space-y-0.5 min-w-0">
        <div className="font-semibold text-[var(--workspace-ink)] flex items-center gap-1.5">
          <Archive className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" {...ICON_PROPS} />
          <span>Offloaded animal (photos and care logs kept here)</span>
        </div>
        <p className={CLASSES.d}>
          Full-resolution photos and historical care logs were offloaded
          {activeAnimal.offloadedAtIso
            ? ` on ${formatIsoDateForDisplay(activeAnimal.offloadedAtIso)}`
            : ''}{' '}
          while keeping lineage links intact for descendants.
        </p>
      </div>
      <div className={CLASSES.k}>
        {store.restoreColdStoreBundle && (
          <button
            {...BUTTON_PROPS}
            onClick={() => {
              const restoreBundle = store.restoreColdStoreBundle;
              const coldKey = activeAnimal.offloadedColdKey;
              if (restoreBundle && coldKey) {
                void restoreBundle(coldKey, {
                  restoreToActiveStatus: false,
                  deleteColdBundleAfterRestore: true,
                });
              }
            }}
            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <ArchiveRestore className="w-3.5 h-3.5" {...ICON_PROPS} />
            Restore Full Photos &amp; Logs
          </button>
        )}
        <button
          {...BUTTON_PROPS}
          onClick={() => deps.setShowColdStoreModal(true)}
          className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-medium hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
        >
          Open offloaded animals
        </button>
      </div>
    </div>
  )}
    </>
  );
}
