/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The backup check dry-run panel: counts, warnings, replace/merge effects and the confirm buttons.
 * PART 2 — FOR AI / DEVELOPERS: Extracted verbatim from HubImportsPanel.tsx (spaghetti audit HIGH).
 */
import { CheckCircle2, Loader2 } from 'lucide-react';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import { hasWorkspaceDataToProtect } from '../../domain/backupStatus';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { sanitizeFileName } from '../../domain/inputSanitization';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { CLASSES } from './hubClasses';
import { countLabel, HUB_SAGE_ICON_CLASS } from './HubHeader';
import type { PendingRestoreInspection } from './hubImportsTypes';
import { describeFailedRestore } from './backupSentences';
import {
  HUB_CLASS_2,
  HUB_CLASS_3,
  HUB_CLASS_6,
  HUB_CLASS_8,
  HUB_CLASS_9,
  I,
  M,
  STAT_CARD_CLASS,
} from './hubImportsClasses';
import { TRANSFER_PREVIEW_PARENTS_SENTENCE } from './transferPreviewSentence';

export interface HubRestoreInspectionPanelProps {
  pendingRestoreInspection: PendingRestoreInspection;
  restoreInspection: PreRestoreArchiveInspection | undefined;
  replaceImpact: PreRestoreArchiveInspection['replaceImpact'] | undefined;
  mergeImpact: PreRestoreArchiveInspection['mergeImpact'] | undefined;
  droppedAnimalNames: string[];
  droppedPreview: string[];
  droppedRestCount: number;
  matchedPhotoNames: string[];
  matchedPhotoPreview: string[];
  matchedPhotoRestCount: number;
  showAllDroppedAnimals: boolean;
  setShowAllDroppedAnimals: Dispatch<SetStateAction<boolean>>;
  showAllMatchedPhotos: boolean;
  setShowAllMatchedPhotos: Dispatch<SetStateAction<boolean>>;
  missingRecordSentence: string;
  confirmRowRef: RefObject<HTMLDivElement | null>;
  cancelInspection: () => void;
  handleConfirmPendingRestore: () => Promise<void>;
  restoreCommitLock: ReturnType<typeof useAsyncSubmitLock>;
  snapshot: WorkspaceSnapshot;
  youthBooksEnabled: boolean;
  youthBooksLabel: string;
}

export function HubRestoreInspectionPanel({
  pendingRestoreInspection,
  restoreInspection,
  replaceImpact,
  mergeImpact,
  droppedAnimalNames,
  droppedPreview,
  droppedRestCount,
  matchedPhotoNames,
  matchedPhotoPreview,
  matchedPhotoRestCount,
  showAllDroppedAnimals,
  setShowAllDroppedAnimals,
  showAllMatchedPhotos,
  setShowAllMatchedPhotos,
  missingRecordSentence,
  confirmRowRef,
  cancelInspection,
  handleConfirmPendingRestore,
  restoreCommitLock,
  snapshot,
  youthBooksEnabled,
  youthBooksLabel,
}: HubRestoreInspectionPanelProps) {
  const isReplace = pendingRestoreInspection?.mode === 'replace';
  return (
    <>
        {pendingRestoreInspection && restoreInspection && (
          <div
            role="region"
            aria-label="Backup check"
            className={`p-4 ${CLASSES.m} border-2 border-[var(--workspace-sage)] text-base space-y-3`}
          >
            <div className={`${CLASSES.L} gap-2`}>
              <div>
                <div className={`${CLASSES.h} flex flex-wrap items-center gap-1.5`}>
                  <CheckCircle2
                    className={HUB_SAGE_ICON_CLASS}
                    aria-hidden="true"
                  />
                  <span>
                    Backup check: {sanitizeFileName(restoreInspection.fileName)}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded bg-[var(--workspace-surface)] ${CLASSES.a} font-mono text-[10px] uppercase`}>
                    {restoreInspection.sourceFormat}
                  </span>
                  {restoreInspection.encrypted && (
                    <span className={`px-1.5 py-0.5 rounded ${CLASSES.k} font-mono text-[10px]`}>
                      Encrypted
                    </span>
                  )}
                </div>
                <p className={`${CLASSES.b} mt-0.5`}>
                  {restoreInspection.workspaceName} ·{' '}
                  <strong className={HUB_CLASS_8}>
                    {isReplace ? 'Replace all data in this app' : 'Add to this app'}
                  </strong>
                  {restoreInspection.isPhotosOnly
                    ? ' · Photos Folder Backup'
                    : ''}
                </p>
                {restoreInspection.transferShape === 'single-animal' && (
                  <>
                    <p className={`${CLASSES.b} mt-0.5`}>
                      Animal Transfer File: one animal with its photos, tasks and care log, not a full backup; parents not in the file are not linked.
                    </p>
                    <p className={`${CLASSES.b} mt-0.5`}>
                      {TRANSFER_PREVIEW_PARENTS_SENTENCE}
                    </p>
                  </>
                )}
              </div>
            </div>

            {restoreInspection.fileWarnings && restoreInspection.fileWarnings.length > 0 && (
              <div
                role="status"
                className={`p-2.5 rounded-lg ${CLASSES.c} ${CLASSES.x} space-y-1`}
              >
                {restoreInspection.fileWarnings.map((warning, idx) => (
                  <p key={`${idx}-${warning}`}>{warning}</p>
                ))}
              </div>
            )}

            {restoreInspection.preBirthDateWarnings.length > 0 && (
              <div className={`p-2.5 rounded-lg ${CLASSES.c} text-base space-y-1`}>
                <div className={HUB_CLASS_6}>
                  Dates before birth in this backup
                </div>
                <p className={HUB_CLASS_3}>
                  These dates fall before an animal&apos;s birth date. The backup is not blocked.
                  Check the dates; the rows stay as written.
                </p>
                <ul className={`list-disc pl-4 space-y-0.5 ${I}`}>
                  {restoreInspection.preBirthDateWarnings.map((warning, idx) => (
                    <li key={`${idx}-${warning}`}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}

            {isReplace && restoreInspection.isPhotosOnly && (
              <p>
                {describeFailedRestore(
                  sanitizeFileName(restoreInspection.fileName),
                  new Error('contains only animal photos')
                )}
              </p>
            )}

            <div ref={confirmRowRef} className={HUB_CLASS_9}>
              <button
                type="button"
                disabled={restoreCommitLock.isSubmitting}
                aria-busy={restoreCommitLock.isSubmitting}
                onClick={() => void handleConfirmPendingRestore()}
                className={`min-h-[44px] sm:min-h-[44px] px-4 py-1.5 rounded-lg ${CLASSES.o} inline-flex items-center gap-1.5 disabled:opacity-60 ${
                  isReplace
                    ? 'bg-[var(--workspace-terracotta-button)] text-white'
                    : 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                }`}
              >
                {restoreCommitLock.isSubmitting && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                )}
                {restoreCommitLock.isSubmitting
                  ? 'Applying Restore...'
                  : isReplace
                  ? 'Confirm & Replace App Data'
                  : 'Confirm & Merge Into App Data'}
              </button>
              <button
                type="button"
                disabled={restoreCommitLock.isSubmitting}
                onClick={cancelInspection}
                className={`min-h-[44px] sm:min-h-[44px] px-3 py-1.5 rounded-lg border ${CLASSES.d} text-base`}
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-base">
              <div className={STAT_CARD_CLASS}>
                <div className={HUB_CLASS_3}>Animals</div>
                <div className={HUB_CLASS_2}>
                  {restoreInspection.animalCount} (
                  {restoreInspection.activeAnimalCount} active /{' '}
                  {restoreInspection.archivedAnimalCount} archived)
                </div>
              </div>
              <div className={STAT_CARD_CLASS}>
                <div className={HUB_CLASS_3}>Photos</div>
                <div className={HUB_CLASS_2}>
                  {restoreInspection.photoCount} ·{' '}
                  {formatByteSizePure(restoreInspection.photoBytes)}
                </div>
              </div>
              <div className={STAT_CARD_CLASS}>
                <div className={HUB_CLASS_3}>Breedings / Tasks</div>
                <div className={HUB_CLASS_2}>
                  {restoreInspection.breedingCount} /{' '}
                  {restoreInspection.taskCount}
                </div>
              </div>
              <div className={STAT_CARD_CLASS}>
                <div className={HUB_CLASS_3}>Shows</div>
                <div className={HUB_CLASS_2}>
                  {restoreInspection.showCount > 0
                    ? restoreInspection.showCount
                    : 'No shows'}
                </div>
              </div>
              <div className={STAT_CARD_CLASS}>
                <div className={HUB_CLASS_3}>Record checks</div>
                <div className={`${HUB_CLASS_6} tabular-nums`} style={{ letterSpacing: '-0.05em' }}>
                  <div>{`Duplicate tattoos: ${restoreInspection.duplicateTattooCount}`}</div>
                  <div>{`Parent sex mismatch: ${restoreInspection.parentSexMismatchCount}`}</div>
                  <div>{`Health issues: ${restoreInspection.healthIssueCount}`}</div>
                  {restoreInspection.healthIssueCount > 0 &&
                    (restoreInspection.healthIssueLines ?? []).length > 0 && (
                      <div className={`space-y-0.5 ${M}`}>
                        {(restoreInspection.healthIssueLines ?? []).slice(0, 2).map((line) => (
                          <div key={line}>&middot; {line}</div>
                        ))}
                        {(restoreInspection.healthIssueLines ?? []).length > 2 && (
                          <div>
                            &middot; and {(restoreInspection.healthIssueLines ?? []).length - 2} more
                          </div>
                        )}
                      </div>
                    )}
                </div>
              </div>
            </div>

            {(restoreInspection.feedBatchCount > 0 ||
              restoreInspection.feedAllocationCount > 0 ||
              restoreInspection.ledgerEntryCount > 0 ||
              restoreInspection.processingLogCount > 0 ||
              (youthBooksEnabled && restoreInspection.youthProjectBookCount > 0)) && (
              <div className={`${STAT_CARD_CLASS} text-base font-mono tabular-nums ${M} flex flex-wrap gap-x-4 gap-y-1`}>
                <span>Feed Lots: {restoreInspection.feedBatchCount}</span>
                <span>Feed Logs: {restoreInspection.feedAllocationCount}</span>
                <span>Ledger: {restoreInspection.ledgerEntryCount}</span>
                <span>Processing: {restoreInspection.processingLogCount}</span>
                {youthBooksEnabled && (
                  <span>
                    {youthBooksLabel}: {restoreInspection.youthProjectBookCount}
                  </span>
                )}
              </div>
            )}

            {restoreInspection.speciesBreakdown.length > 0 && (
              <div className={`${STAT_CARD_CLASS} space-y-1 text-base`}>
                <div className={`font-semibold ${M}`}>
                  Species in this backup file
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono tabular-nums">
                  {restoreInspection.speciesBreakdown.map((sp) => (
                    <span key={sp.species}>
                      {sp.species}: {countLabel(sp.animalCount, 'animal')},{' '}
                      {countLabel(sp.photoCount, 'photo')} (
                      {formatByteSizePure(sp.photoBytes)})
                    </span>
                  ))}
                </div>
              </div>
            )}

            {isReplace && replaceImpact && (
                <div className={`p-2.5 rounded-lg ${CLASSES.c} text-base space-y-0.5`}>
                  <div className={HUB_CLASS_6}>
                    What replacing will change
                  </div>
                  <p className={HUB_CLASS_3}>
                    Current workspace (
                    {countLabel(replaceImpact.currentAnimalCount, 'animal')}:{' '}
                    {replaceImpact.currentActiveAnimalCount} active,{' '}
                    {replaceImpact.currentArchivedAnimalCount} archived)
                    &rarr; Incoming (
                    {countLabel(restoreInspection.animalCount, 'animal')}:{' '}
                    {restoreInspection.activeAnimalCount} active,{' '}
                    {restoreInspection.archivedAnimalCount} archived,{' '}
                    {replaceImpact.netAnimalDelta === 0
                      ? 'same number of animals'
                      : replaceImpact.netAnimalDelta > 0
                        ? countLabel(replaceImpact.netAnimalDelta, 'more animal')
                        : countLabel(-replaceImpact.netAnimalDelta, 'fewer animal')}
                    ).{' '}
                    {replaceImpact.currentAnimalsNotInIncoming > 0 && (
                      <strong className={HUB_CLASS_8}>
                        {countLabel(
                          replaceImpact.currentAnimalsNotInIncoming,
                          'existing local animal'
                        )}{' '}
                        {replaceImpact.currentAnimalsNotInIncoming === 1 ? 'is' : 'are'} not in this backup
                        {droppedPreview.length > 0 && !showAllDroppedAnimals
                          ? `: ${droppedPreview.join(', ')}${
                              droppedRestCount > 0 ? `, and ${droppedRestCount} more` : ''
                            }.`
                          : '.'}
                      </strong>
                    )}{' '}
                    {missingRecordSentence && (
                      <strong className={HUB_CLASS_8}>{missingRecordSentence}</strong>
                    )}{' '}
                    {hasWorkspaceDataToProtect(snapshot) &&
                      'A Backup Copy of your current workspace is saved first in Local Backups, under Section 01. Restore it from there.'}
                  </p>
                  {droppedRestCount > 0 && (
                    <button
                      type="button"
                      aria-expanded={showAllDroppedAnimals}
                      onClick={() => setShowAllDroppedAnimals((shown) => !shown)}
                      className={`${CLASSES.G} border ${CLASSES.d} ${CLASSES.o}`}
                    >
                      {showAllDroppedAnimals
                        ? 'Show fewer names'
                        : `Show all ${droppedAnimalNames.length} names`}
                    </button>
                  )}
                  {showAllDroppedAnimals && droppedAnimalNames.length > 0 && (
                    <p className={`${M} break-words`}>
                      {droppedAnimalNames.join(', ')}.
                    </p>
                  )}
                </div>
              )}

            {pendingRestoreInspection.mode === 'merge' && mergeImpact && (
                <div className={`p-2.5 rounded-lg ${CLASSES.k} text-base space-y-0.5`}>
                  <div className={HUB_CLASS_6}>
                    What adding will change
                  </div>
                  <p className={HUB_CLASS_3}>
                    Will add{' '}
                    <strong className={HUB_CLASS_8}>
                      {countLabel(mergeImpact.newAnimalsToAdd, 'new animal')}
                    </strong>{' '}
                    &amp;{' '}
                    <strong className={HUB_CLASS_8}>
                      {countLabel(mergeImpact.newPhotosToAdd, 'new photo')}
                    </strong>
                    , while matching{' '}
                    {countLabel(mergeImpact.existingAnimalsMatched, 'existing animal')}{' '}
                    and{' '}
                    {countLabel(mergeImpact.existingPhotosMatched, 'photo')}
                    {matchedPhotoNames.length > 0 && !showAllMatchedPhotos
                      ? `: ${matchedPhotoPreview.join(', ')}${matchedPhotoRestCount > 0 ? `, and ${matchedPhotoRestCount} more` : ''}`
                      : ''}. Of the matched animals,{' '}
                    {mergeImpact.matchedAnimalsToReplace ?? 0} will be replaced by the file copy
                    and {mergeImpact.matchedAnimalsKept ?? 0} keep the copy already here.
                  </p>
                  {matchedPhotoRestCount > 0 && (
                    <button
                      type="button"
                      aria-expanded={showAllMatchedPhotos}
                      onClick={() => setShowAllMatchedPhotos((shown) => !shown)}
                      className={`${CLASSES.G} border ${CLASSES.d} ${CLASSES.o}`}
                    >
                      {showAllMatchedPhotos
                        ? 'Show fewer names'
                        : `Show all ${matchedPhotoNames.length} names`}
                    </button>
                  )}
                  {showAllMatchedPhotos && matchedPhotoNames.length > 0 && (
                    <p className={`${M} break-words`}>
                      {matchedPhotoNames.join(', ')}.
                    </p>
                  )}
                </div>
              )}

          </div>
        )}
    </>
  );
}
