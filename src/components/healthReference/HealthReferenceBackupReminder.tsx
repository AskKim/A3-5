/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The reminder strip for backups of the external vet-PDF folder, with Mark Backed Up Today, Snooze and cadence controls.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the reminder status and interval control from `useHealthReferencePanel`.
 */

import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { ALLOWED_VET_DOCS_REMINDER_INTERVALS } from '@askkim/health-reference/healthReference';
import type { useHealthReferencePanel } from './useHealthReferencePanel';

type Ctx = ReturnType<typeof useHealthReferencePanel>;

export function HealthReferenceBackupReminder({ ctx }: { ctx: Ctx }) {
  const { status, handleMarkBackedUpToday, handleSnooze7Days, handleIntervalChange } = ctx;
  return (
    <div className="border-t border-[var(--workspace-border)] pt-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5 min-w-0 flex-1">
          <div className="text-xs font-semibold flex items-center gap-1.5">
            {status?.reminder.needsReminder ? (
              <AlertTriangle
                className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2
                className="w-4 h-4 text-[var(--workspace-sage)] shrink-0"
                aria-hidden="true"
              />
            )}
            <span>{status?.reminder.headline || 'External Document Folder Backup Reminder'}</span>
          </div>
          <p className="text-[11px] text-[var(--workspace-muted)]">
            {status?.reminder.detail ||
              'External PDF folders remain outside Pedigree .ZIP backups; set a reminder interval to back them up separately.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!status?.reminder.isConfigured}
            onClick={handleMarkBackedUpToday}
            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
          >
            Mark Backed Up Today
          </button>
          {status?.reminder.showBanner && (
            <button
              type="button"
              onClick={handleSnooze7Days}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium whitespace-nowrap"
            >
              Snooze 7d
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[11px] text-[var(--workspace-muted)]">
          Reminder cadence for external vet folder backups:
        </span>
        <div
          role="group"
          aria-label="Veterinary folder backup reminder interval"
          className="inline-flex items-center p-0.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
        >
          {ALLOWED_VET_DOCS_REMINDER_INTERVALS.map((days) => {
            const active = (status?.meta.reminderIntervalDays ?? 30) === days;
            return (
              <button
                key={days}
                type="button"
                aria-pressed={active}
                onClick={() => handleIntervalChange(days)}
                className={`min-h-[30px] px-2.5 py-1 rounded-md text-[11px] font-mono tabular-nums transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--workspace-surface)] text-[var(--workspace-ink)] font-semibold shadow-sm'
                    : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                }`}
              >
                {days}d
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
