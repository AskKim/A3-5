/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Vault list of the Local Backups panel: OPFS Backup Copies and rolling fallback rows with
 * inline restore and delete confirmations.
 *
 * PART 1 — FOR HUMANS: The Local Backups list: Backup Copies and rolling fallback rows with restore, delete and check confirmations.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the vault rows and inline confirmations from the vault controller model.
 */
import { ArrowLeftRight, Download, RotateCcw, Trash2 } from 'lucide-react';
import { VAULT_KIND_LABELS } from '../../domain/backupVault';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { formatLocalDateTime } from '../../domain/localeFormatter';
import { removeBackupDrillStamp } from '../../domain/backupDrillStamps';
import { ConfirmDeletePrompt } from '../ConfirmDeletePrompt';
import {
  B, C, D, DELETE_VAULT_ERROR, FS, H, IFI, MUTED, NW, RESTORE_REPLACES_NOTICE, RLG, ROLLING_BACKUP_KIND_LABEL,
  RXL, S, SHARED_CLASS_5, SHARED_CLASS_6, SHARED_CLASS_7, SHARED_CLASS_8, SHARED_CLASS_9, SHARED_CLASS_10,
  SHARED_CLASS_11, TB, restoreBackupButtonName,
} from './shared';
import type { UnifiedBackupVaultModel } from './useUnifiedBackupVaultController';

const MH = 'min-h-[44px]';
const C1 = `${MH} px-3 py-1.5 ${RLG} border ${B} ${S} ${TB} font-medium ${H} ${IFI} gap-1 ${NW}`;
const C2 = `${MH} min-w-[44px] px-2.5 py-1.5 ${RLG} border ${B} ${S} ${MUTED} hover:text-[var(--workspace-danger)] ${H} ${IFI} justify-center`;
const C3 = `${MH} px-3 py-1.5 ${RLG} bg-[var(--workspace-terracotta-button)] text-white ${TB} ${FS} ${NW} ${D}`;
const C4 = `${MH} px-2.5 py-1.5 ${RLG} border ${B} ${S} ${TB}`;

export function UnifiedBackupVaultList(m: UnifiedBackupVaultModel) {
  const [
    , , rollingBackups, , , , , , , , , , , onDeleteOpfsBackup, onDeleteRollingBackup,
    onDownloadOpfsBackup, , , , , , , busyKey, confirmRestoreKey, setConfirmRestoreKey,
    confirmDeleteKey, setConfirmDeleteKey, , openedBackup, setOpenedBackup, , comparingKey, , , , ,
    drillStamps, setDrillStamps, , , , shownOpfsBackups, totalEntries, , , runVaultAction,
    restoreVaultOpfs, restoreVaultRolling, , inspectBackupReadOnly
  ] = m;
  const forgetStamp = (stampKey: string) => {
    removeBackupDrillStamp(stampKey);
    setDrillStamps((prev) => {
      if (!(stampKey in prev)) return prev;
      const next = { ...prev };
      delete next[stampKey];
      return next;
    });
  };
  const confirmRestoreRow = (isBusy: boolean, onConfirm: () => void) => (
    <>
      <p className={SHARED_CLASS_6}>{RESTORE_REPLACES_NOTICE}</p>
      <button type="button" disabled={isBusy} onClick={onConfirm} className={C3}>{isBusy ? 'Restoring...' : 'Confirm Restore'}</button>
      <button type="button" onClick={() => setConfirmRestoreKey(null)} className={C4}>Cancel</button>
    </>
  );
  const rowHeading = (label: string, iso: string) => (
    <div className={SHARED_CLASS_7}>
      <span>{label}</span>
      <span className={`${MUTED}`}>·</span>
      <span className={SHARED_CLASS_8}>{formatLocalDateTime(iso)}</span>
    </div>
  );
  const deletePrompt = (isBusy: boolean, message: string, onConfirm: () => void) => (
    <ConfirmDeletePrompt message={message} busy={isBusy} onConfirm={onConfirm} onCancel={() => setConfirmDeleteKey(null)} />
  );
  const rowActions = (
    isBusy: boolean, compareDisabled: boolean, compareKey: string, compareLabel: string,
    onCompare: (triggerEl: HTMLButtonElement) => void, restoreLabel: string, restoreDisabled: boolean | undefined,
    onRestore: () => void, deleteLabel: string, onDelete: () => void,
    downloadLabel?: string, onDownload?: () => void
  ) => (
    <>
      {downloadLabel && onDownload && (
        <button type="button" disabled={isBusy} aria-busy={isBusy} onClick={onDownload} aria-label={downloadLabel} className={C1}>
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Download
        </button>
      )}
      <button type="button" disabled={compareDisabled} onClick={(e) => onCompare(e.currentTarget)} aria-label={compareLabel} className={C1}>
        <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
        {comparingKey === compareKey ? 'Reading backup…' : 'Compare'}
      </button>
      <button type="button" disabled={restoreDisabled} aria-label={restoreLabel} onClick={onRestore} className={C1}>
        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        Restore
      </button>
      <button type="button" disabled={isBusy} onClick={onDelete} aria-label={deleteLabel} className={C2}>
        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </>
  );
  return (
    <>
      {totalEntries === 0 ? (
        <div className={`p-4 ${RXL} ${C} border ${B} ${TB} ${MUTED}`}>
          No local backups saved yet. Save a manual Backup Copy anytime or edit records to trigger automatic rolling &amp; monthly Backup Copies.
        </div>
      ) : (
        <div className={`divide-y divide-[var(--workspace-border)] border ${B} ${RXL} ${C} overflow-hidden`}>
          {shownOpfsBackups.map((item) => {
            const rowKey = `opfs:${item.key}`;
            const isConfirmRestore = confirmRestoreKey === rowKey;
            const isConfirmDelete = confirmDeleteKey === rowKey;
            const isBusy = busyKey === item.key;
            const inspection =
              isConfirmRestore && openedBackup?.key === item.key ? openedBackup.inspection : null;
            const ri = inspection?.replaceImpact;
            const countWord = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
            const checkText = inspection && ri
              ? `Backup Copy check: ${inspection.fileName}\n${inspection.workspaceName}\nAnimals: ${inspection.animalCount} (${inspection.activeAnimalCount} active / ${inspection.archivedAnimalCount} archived) · Photos: ${inspection.photoCount} · ${formatByteSizePure(inspection.photoBytes)}\nBreedings / Tasks: ${inspection.breedingCount} / ${inspection.taskCount} · Shows: ${inspection.showCount}\nDuplicate tattoos: ${inspection.duplicateTattooCount} · Parent sex mismatch: ${inspection.parentSexMismatchCount} · Health issues: ${inspection.healthIssueCount}\nCurrent workspace (${countWord(ri.currentAnimalCount, 'animal')}: ${ri.currentActiveAnimalCount} active, ${ri.currentArchivedAnimalCount} archived) → Incoming (${countWord(inspection.animalCount, 'animal')}: ${inspection.activeAnimalCount} active, ${inspection.archivedAnimalCount} archived).`
              : '';

            return (
              <div key={rowKey} className={`${SHARED_CLASS_5}${inspection ? ' flex-wrap' : ''}`}>
                <div className="min-w-0 space-y-0.5">
                  {rowHeading(VAULT_KIND_LABELS[item.kind], item.createdAtIso)}
                  <div className={SHARED_CLASS_10}>
                    Local backup · v{item.schemaVersion} · {item.animalCount} animal
                    {item.animalCount === 1 ? '' : 's'} ·{' '}
                    {item.photoCount} photo{item.photoCount === 1 ? '' : 's'} ·{' '}
                    {formatByteSizePure(item.byteSize)}
                    {item.note ? ` · ${item.note}` : ''}
                    {drillStamps[`opfs:${item.key}`] ? ` · ${drillStamps[`opfs:${item.key}`].label}` : ''}
                  </div>
                </div>
                <div className={inspection ? 'basis-full min-w-0 flex flex-wrap items-center gap-1.5' : SHARED_CLASS_9}>
                  {isConfirmRestore ? (
                    <>
                      {checkText && (
                        <div role="region" aria-label="Backup Copy check" className={`${SHARED_CLASS_6} whitespace-pre-line p-3 ${RXL} ${C} border ${B}`}>{checkText}</div>
                      )}
                      {confirmRestoreRow(isBusy, () => void restoreVaultOpfs(item.key))}
                    </>
                  ) : isConfirmDelete ? (
                    deletePrompt(isBusy, `Delete the Backup Copy “${item.fileName}”? Your live workspace stays. This cannot be undone.`, () =>
                      void runVaultAction(item.key, onDeleteOpfsBackup, DELETE_VAULT_ERROR, () => {
                        setConfirmDeleteKey(null);
                        if (openedBackup?.key === item.key) setOpenedBackup(null);
                        forgetStamp(`opfs:${item.key}`);
                      })
                    )
                  ) : rowActions(
                    isBusy, comparingKey !== null, `opfs:${item.key}`,
                    `Compare ${VAULT_KIND_LABELS[item.kind]} from ${formatLocalDateTime(item.createdAtIso)} with current herd`,
                    (triggerEl) => void inspectBackupReadOnly({ source: 'opfs', item }, { triggerEl }),
                    restoreBackupButtonName(VAULT_KIND_LABELS[item.kind], item.createdAtIso, item.byteSize), undefined,
                    () => {
                      setConfirmDeleteKey(null);
                      setConfirmRestoreKey(`opfs:${item.key}`);
                    },
                    `Delete backup ${item.fileName}`,
                    () => {
                      setConfirmRestoreKey(null);
                      setConfirmDeleteKey(`opfs:${item.key}`);
                    },
                    `Download ${item.fileName}`,
                    () => void runVaultAction(item.key, onDownloadOpfsBackup, 'Could not download this Backup Copy. Try again.')
                  )}
                </div>
              </div>
            );
          })}
          {rollingBackups.map((rb) => {
            const isConfirmRestore = confirmRestoreKey === `idb:${rb.key}`;
            const isConfirmDelete = confirmDeleteKey === `idb:${rb.key}`;
            const isBusy = busyKey === rb.key;
            return (
              <div key={`idb:${rb.key}`} className={SHARED_CLASS_5}>
                <div className="min-w-0 space-y-0.5">
                  {rowHeading(ROLLING_BACKUP_KIND_LABEL, rb.savedAtIso)}
                  <div className={SHARED_CLASS_10}>
                    {rb.animalCount} animal
                    {rb.animalCount === 1 ? '' : 's'} · {rb.photoCount ?? 0} photo
                    {(rb.photoCount ?? 0) === 1 ? '' : 's'} ·{' '}
                    {rb.speciesCount} species · {formatByteSizePure(rb.byteSize)}
                    {drillStamps[`idb:${rb.key}`] ? ` · ${drillStamps[`idb:${rb.key}`].label}` : ''}
                  </div>
                  <p className={SHARED_CLASS_11}>
                    A Backup Copy the app keeps in this browser. You can restore it.
                  </p>
                </div>
                <div className={SHARED_CLASS_9}>
                  {isConfirmRestore ? confirmRestoreRow(isBusy, () => void restoreVaultRolling(rb.key)) : isConfirmDelete ? (
                    deletePrompt(isBusy, `Delete the Backup Copy from ${formatLocalDateTime(rb.savedAtIso)}? Your live workspace stays. This cannot be undone.`, () =>
                      void runVaultAction(rb.key, onDeleteRollingBackup, DELETE_VAULT_ERROR, () => {
                        setConfirmDeleteKey(null);
                        forgetStamp(`idb:${rb.key}`);
                      })
                    )
                  ) : rowActions(
                    isBusy, isBusy || comparingKey !== null, `idb:${rb.key}`,
                    `Compare ${ROLLING_BACKUP_KIND_LABEL} from ${formatLocalDateTime(rb.savedAtIso)} with current herd`,
                    (triggerEl) => void inspectBackupReadOnly({ source: 'idb', item: rb }, { triggerEl }),
                    restoreBackupButtonName(ROLLING_BACKUP_KIND_LABEL, rb.savedAtIso, rb.byteSize), isBusy,
                    () => {
                      setConfirmDeleteKey(null);
                      setConfirmRestoreKey(`idb:${rb.key}`);
                    },
                    `Delete Backup Copy ${rb.savedAtIso}`,
                    () => {
                      setConfirmRestoreKey(null);
                      setConfirmDeleteKey(`idb:${rb.key}`);
                    }
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
