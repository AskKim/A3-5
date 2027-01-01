/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The care journal history rows, delete prompt and paging.
 * PART 2 — FOR AI / DEVELOPERS: History markup split from `HerdCareJournalContent.tsx`.
 */
import type { Dispatch, RefObject, SetStateAction } from 'react';
import { Edit3, Trash2 } from 'lucide-react';
import { formatLegCount } from '@askkim/pedigree-shows/showResults';
import { formatReadableDate, formatWeight } from '../../domain/models';
import {
  formatBodyConditionScore,
  OLD_BODY_CONDITION_NOTE,
  resolveBodyConditionScale,
} from '../../domain/bodyConditionScale';
import { CLASSES, type HerdCareJournalProps } from './herdCareJournalShared';

export function HerdCareJournalHistory(
  journal: HerdCareJournalProps,
  pendingDeleteLogId: string | null,
  setPendingDeleteLogId: Dispatch<SetStateAction<string | null>>,
  returnFocusAfterDeleteRef: { current: boolean },
  logToggleRef: RefObject<HTMLButtonElement | null>,
  cancelCareDelete: () => void
) {
  const {
    activeAnimalLogs,
    visibleCareLogCount,
    setVisibleCareLogCount,
    effectiveWeightUnit,
    onDeleteCareLog,
    onEditCareLog,
  } = journal;

  return activeAnimalLogs.length === 0 ? (
    <p className={`text-xs ${CLASSES.l}`}>
      No care or weight entries yet. Use Log weight or care above to add the first entry.
    </p>
  ) : (
    <div className="divide-y divide-[var(--workspace-border)]">
      {activeAnimalLogs.slice(0, visibleCareLogCount).map((log) => {
        const hasBcsScore = (log.bodyConditionScore ?? 0) > 0;
        const bcsScale = resolveBodyConditionScale(log);
        const rawLogTitle = log.title || log.type;
        const oldBcsTitle = hasBcsScore
          ? /^Body Condition Score \((\d+(?:\.\d+)?)\)$/.exec(rawLogTitle)
          : null;
        const displayLogTitle = oldBcsTitle
          ? `Body Condition Score (${oldBcsTitle[1]}/${bcsScale})`
          : rawLogTitle;
        const extraDetails = [
          log.medicationName
            ? `${log.medicationName}${log.dosage ? ` (${log.dosage})` : ''}${log.administrationRoute ? ` via ${log.administrationRoute}` : ''}`
            : '',
          (log.withdrawalDays ?? 0) > 0
            ? `Withdrawal ${log.withdrawalDays}d${log.withdrawalClearDateIso ? ` (clears ${formatReadableDate(log.withdrawalClearDateIso)})` : ''}`
            : '',
          typeof log.bodyConditionScore === 'number' && log.bodyConditionScore > 0
            ? formatBodyConditionScore(log.bodyConditionScore, bcsScale)
            : '',
          (log.famachaScore ?? 0) > 0 ? `FAMACHA ${log.famachaScore}` : '',
          (log.fecalEggCount ?? 0) > 0 ? `FEC ${log.fecalEggCount} EPG` : '',
          log.ultrasoundResult
            ? `Scan: ${log.ultrasoundResult}${(log.ultrasoundFetalCount ?? 0) > 0 ? ` (est. ${log.ultrasoundFetalCount})` : ''}`
            : '',
          log.notes || '',
        ]
          .filter(Boolean)
          .join(' · ');

        return (
          <div
            key={log.id}
            className={`clr ${CLASSES.u} justify-between gap-2 py-2.5 text-xs`}
          >
            <div className="min-w-0 break-words">
              <div className="font-medium">
                {displayLogTitle}
                {log.weightGrams > 0 && (
                  <>
                    {' '}
                    <span className="font-mono tabular-nums text-[var(--workspace-sage)]">
                      {formatWeight(log.weightGrams, effectiveWeightUnit)}
                    </span>
                  </>
                )}
                {log.showLegEarned && (
                  <>
                    {' '}
                    <span className="text-[var(--workspace-terracotta)] font-semibold">
                      +{formatLegCount(1)}
                    </span>
                  </>
                )}
              </div>
              <div className={`${CLASSES.l}`}>
                {formatReadableDate(log.dateIso)} · {log.type}
                {extraDetails ? ` · ${extraDetails}` : ''}
              </div>
              {hasBcsScore && bcsScale === 5 && (
                <div className={`${CLASSES.s} ${CLASSES.l} mt-0.5`}>
                  {OLD_BODY_CONDITION_NOTE}
                </div>
              )}
            </div>
            {pendingDeleteLogId === log.id ? (
              <div
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    event.preventDefault();
                    cancelCareDelete();
                  }
                }}
                className={`basis-full flex flex-wrap items-center gap-2 ${CLASSES.t} border border-[var(--workspace-danger)]/60 bg-[var(--workspace-terracotta-tint)]/40 p-2`}
              >
                <span role="alert" className={`flex-1 min-w-[160px] ${CLASSES.s} font-medium ${CLASSES.p}`}>
                  Delete this {log.type.toLowerCase()} entry from {formatReadableDate(log.dateIso)}?
                  This cannot be undone.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    returnFocusAfterDeleteRef.current = false;
                    setPendingDeleteLogId(null);
                    onDeleteCareLog(log.id);
                    logToggleRef.current?.focus();
                  }}
                  className={`${CLASSES.q} px-2.5 py-1 rounded-md bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] ${CLASSES.s} font-semibold`}
                >
                  Yes, delete
                </button>
                <button
                  autoFocus
                  type="button"
                  onClick={cancelCareDelete}
                  className={`${CLASSES.q} px-2.5 py-1 rounded-md ${CLASSES.k} ${CLASSES.s}`}
                >
                  Keep
                </button>
              </div>
            ) : (
              <div className={`cla ${CLASSES.u} gap-2 shrink-0`}>
                {onEditCareLog && (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingDeleteLogId(null);
                      onEditCareLog(log);
                    }}
                    aria-label={`Edit ${log.type} entry from ${formatReadableDate(log.dateIso)}`}
                    className={`${CLASSES.q} ${CLASSES.r} ${CLASSES.t} ${CLASSES.l} hover:text-[var(--workspace-sage)] ${CLASSES.o} ${CLASSES.u} justify-center shrink-0`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  ref={(e) => {
                    if (e && returnFocusAfterDeleteRef.current) {
                      returnFocusAfterDeleteRef.current = false;
                      e.focus();
                    }
                  }}
                  type="button"
                  onClick={() => setPendingDeleteLogId(log.id)}
                  aria-label={`Delete ${log.type} entry from ${formatReadableDate(log.dateIso)}`}
                  className={`${CLASSES.q} ${CLASSES.r} ${CLASSES.t} ${CLASSES.l} hover:${CLASSES.p} ${CLASSES.o} ${CLASSES.u} justify-center shrink-0`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        );
      })}
      {activeAnimalLogs.length > visibleCareLogCount && (
        <div className="pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className={`${CLASSES.l}`}>
            Showing {visibleCareLogCount} of {activeAnimalLogs.length} care logs
          </span>
          <div className={`${CLASSES.u} gap-2`}>
            <button
              type="button"
              onClick={() => setVisibleCareLogCount((n) => n + 30)}
              className={`${CLASSES.q} px-3 py-1 ${CLASSES.t} ${CLASSES.k} ${CLASSES.o} font-medium`}
            >
              Show Next 30
            </button>
            <button
              type="button"
              onClick={() => setVisibleCareLogCount(activeAnimalLogs.length)}
              className={`${CLASSES.q} px-2.5 py-1 ${CLASSES.t} ${CLASSES.k} ${CLASSES.o} ${CLASSES.l}`}
            >
              Show All
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
