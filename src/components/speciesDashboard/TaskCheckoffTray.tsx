/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two checkoff affordances of a breeding chore row: the quick
 * palpation choice/record-birth buttons, and the birth tray that records live/stillborn counts.
 * PART 2 — FOR AI / DEVELOPERS: Presentational only (IMP-488). The screen keeps the palpation
 * choice's open task id, the tray's open task id and its four quick-birth fields, because closing
 * and reopening either control restores them from the linked breeding; moving that state here
 * would reset it on unmount.
 */

import type { FormEvent } from 'react';
import { Check, Loader2, X } from 'lucide-react';
import {
  PALPATION_RESULTS,
  formatReadableDate,
  type PalpationResult,
} from '../../domain/models';

export interface TaskQuickCheckoffProps {
  isPalpation: boolean;
  isPalpationChoiceOpen: boolean;
  currentPalpationResult?: PalpationResult;
  currentPalpationDateIso?: string;
  isWeaning: boolean;
  isBirthTrayOpen: boolean;
  isWeanTrayOpen: boolean;
  birthEventLabel: string;
  disabled: boolean;
  onTogglePalpationChoice: () => void;
  onChoosePalpationResult: (result: Exclude<PalpationResult, ''>) => void;
  onCancelPalpationChoice: () => void;
  onMissed: () => void;
  onToggleTray: () => void;
  onToggleWeanTray: () => void;
}

export function TaskQuickCheckoff({
  isPalpation,
  isPalpationChoiceOpen,
  currentPalpationResult = '',
  currentPalpationDateIso = '',
  isWeaning,
  isBirthTrayOpen,
  isWeanTrayOpen,
  birthEventLabel,
  disabled,
  onTogglePalpationChoice,
  onChoosePalpationResult,
  onCancelPalpationChoice,
  onMissed,
  onToggleTray,
  onToggleWeanTray,
}: TaskQuickCheckoffProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 mt-2">
      {isPalpation ? (
        <>
          <button
            type="button"
            disabled={disabled}
            aria-expanded={isPalpationChoiceOpen}
            onClick={onTogglePalpationChoice}
            className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/50 text-sm font-semibold text-[var(--workspace-ink)] hover:brightness-95 inline-flex items-center gap-1 disabled:opacity-55 whitespace-nowrap"
          >
            <Check className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
            Palpate
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={onMissed}
            className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-sm font-medium text-[var(--workspace-terracotta)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 disabled:opacity-55 whitespace-nowrap"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            Missed / Open
          </button>
          {currentPalpationResult && (
            <span className="basis-full text-xs text-[var(--workspace-muted)]">
              Palpation: <strong>{currentPalpationResult}</strong>
              {currentPalpationDateIso
                ? ` · ${formatReadableDate(currentPalpationDateIso)}`
                : ''}
            </span>
          )}
          {isPalpationChoiceOpen && (
            <div
              role="group"
              aria-label="Palpation result"
              className="basis-full mt-1 p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2 text-xs"
            >
              <p className="text-[var(--workspace-muted)]">
                {currentPalpationResult
                  ? `Current: ${currentPalpationResult}${
                      currentPalpationDateIso
                        ? ` · ${formatReadableDate(currentPalpationDateIso)}`
                        : ''
                    }. Pick the new answer:`
                  : 'What did you feel?'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {PALPATION_RESULTS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    disabled={disabled}
                    onClick={() => onChoosePalpationResult(option.value)}
                    className="min-h-[48px] px-3 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-sm font-semibold hover:brightness-95 disabled:opacity-55"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={onCancelPalpationChoice}
                  className="min-h-[44px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={onCancelPalpationChoice}
                  className="min-h-[44px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] text-sm font-medium"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
        </>
      ) : isWeaning ? (
        <button
          type="button"
          disabled={disabled}
          aria-expanded={isWeanTrayOpen}
          onClick={onToggleWeanTray}
          className="min-h-[44px] px-3 py-2 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/50 text-xs font-semibold text-[var(--workspace-ink)] hover:brightness-95 inline-flex items-center gap-1.5 disabled:opacity-55 whitespace-nowrap"
        >
          <Check className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
          Record Weaning
        </button>
      ) : (
          <>
            <button
              type="button"
              disabled={disabled}
              aria-expanded={isBirthTrayOpen}
              onClick={onToggleTray}
              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/50 text-xs font-semibold text-[var(--workspace-ink)] hover:brightness-95 inline-flex items-center gap-1 disabled:opacity-55 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
              Record {birthEventLabel}
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={onMissed}
              aria-label={`Mark expected ${birthEventLabel.toLowerCase()} as missed or false`}
              className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-xs font-medium text-[var(--workspace-terracotta)] hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 disabled:opacity-55 whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Missed / False
            </button>
          </>
        )}
      </div>
  );
}

export interface WeaningTrayProps {
  idBase: string;
  taskId: string;
  isRowBusy: boolean;
  quickWeanDateIso: string;
  setQuickWeanDateIso: (value: string) => void;
  quickWeanedCount: string;
  setQuickWeanedCount: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

export function WeaningTray({
  idBase,
  taskId,
  isRowBusy,
  quickWeanDateIso,
  setQuickWeanDateIso,
  quickWeanedCount,
  setQuickWeanedCount,
  onSubmit,
  onCancel,
}: WeaningTrayProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="ml-8 p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-xs"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label
            htmlFor={`${idBase}-qw-date-${taskId}`}
            className="block text-[11px] text-[var(--workspace-muted)] mb-1"
          >
            Weaning Date
          </label>
          <input
            id={`${idBase}-qw-date-${taskId}`}
            type="date"
            required
            value={quickWeanDateIso}
            onChange={(e) => setQuickWeanDateIso(e.target.value)}
            className="w-full min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono"
          />
        </div>
        <div>
          <label
            htmlFor={`${idBase}-qw-count-${taskId}`}
            className="block text-[11px] text-[var(--workspace-muted)] mb-1"
          >
            Weaned (kits)
          </label>
          <input
            id={`${idBase}-qw-count-${taskId}`}
            type="number"
            min={0}
            inputMode="numeric"
            value={quickWeanedCount}
            onChange={(e) => setQuickWeanedCount(e.target.value)}
            className="w-full min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono tabular-nums"
          />
        </div>
      </div>
      <p className="text-[11px] text-[var(--workspace-muted)]">
        Enter 0 if no kits were weaned. Zero is saved as the answer.
      </p>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          disabled={isRowBusy}
          onClick={onCancel}
          className="min-h-[44px] px-4 py-2 rounded-lg border border-[var(--workspace-border)] text-xs"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isRowBusy}
          className="min-h-[44px] px-4 py-2 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
        >
          {isRowBusy && (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          )}
          Save
        </button>
      </div>
    </form>
  );
}

export interface BirthCheckoffTrayProps {
  birthEventLabel: string;
  idBase: string;
  taskId: string;
  isRowBusy: boolean;
  quickBirthDateIso: string;
  setQuickBirthDateIso: (value: string) => void;
  quickLiveCount: string;
  setQuickLiveCount: (value: string) => void;
  quickStillbornCount: string;
  setQuickStillbornCount: (value: string) => void;
  quickShiftPostBirth: boolean;
  setQuickShiftPostBirth: (value: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

export function BirthCheckoffTray({
  birthEventLabel,
  idBase,
  taskId,
  isRowBusy,
  quickBirthDateIso,
  setQuickBirthDateIso,
  quickLiveCount,
  setQuickLiveCount,
  quickStillbornCount,
  setQuickStillbornCount,
  quickShiftPostBirth,
  setQuickShiftPostBirth,
  onSubmit,
  onCancel,
}: BirthCheckoffTrayProps) {
  return (
                                <form
      onSubmit={onSubmit}
      className="ml-8 p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-xs"
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <label
            htmlFor={`${idBase}-qb-date-${taskId}`}
            className="block text-[11px] text-[var(--workspace-muted)] mb-1"
          >
            {birthEventLabel} Date
          </label>
          <input
            id={`${idBase}-qb-date-${taskId}`}
            type="date"
            required
            value={quickBirthDateIso}
            onChange={(e) => setQuickBirthDateIso(e.target.value)}
            className="w-full min-h-[36px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono"
          />
        </div>
        <div>
          <label
            htmlFor={`${idBase}-qb-live-${taskId}`}
            className="block text-[11px] text-[var(--workspace-muted)] mb-1"
          >
            Live Born
          </label>
          <input
            id={`${idBase}-qb-live-${taskId}`}
            type="number"
            min={0}
            value={quickLiveCount}
            onChange={(e) => setQuickLiveCount(e.target.value)}
            className="w-full min-h-[36px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono tabular-nums"
          />
        </div>
        <div>
          <label
            htmlFor={`${idBase}-qb-still-${taskId}`}
            className="block text-[11px] text-[var(--workspace-muted)] mb-1"
          >
            Stillborn
          </label>
          <input
            id={`${idBase}-qb-still-${taskId}`}
            type="number"
            min={0}
            value={quickStillbornCount}
            onChange={(e) => setQuickStillbornCount(e.target.value)}
            className="w-full min-h-[36px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono tabular-nums"
          />
        </div>
      </div>
      <label className="flex items-center gap-2 text-[11px] text-[var(--workspace-muted)] cursor-pointer">
        <input
          type="checkbox"
          checked={quickShiftPostBirth}
          onChange={(e) => setQuickShiftPostBirth(e.target.checked)}
          className="accent-[var(--workspace-sage)]"
        />
        Shift pending weaning/rebreed chores to actual date
      </label>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          disabled={isRowBusy}
          onClick={onCancel}
          className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] text-xs"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isRowBusy}
          className="min-h-[34px] px-3.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
        >
          {isRowBusy && (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          )}
          Save &amp; Complete
        </button>
      </div>
    </form>
  );
}
