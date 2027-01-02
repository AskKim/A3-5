/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Plain-English 3-2-1 backup safety check card with real vault check date,
 * honest Downloads reminder, keeper-logged off-device copy date, and short iPhone/Android/Windows copy steps.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-30. Never fabricates unverified download or external USB/SD dates.
 */

import { useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  HelpCircle,
} from 'lucide-react';
import { todayDateIso } from '../../domain/models';
import {
  buildSafetyCheckSummary,
  clearExternalBackupDate,
  loadExternalBackupDate,
  saveExternalBackupDate,
  type BackupFreshness,
} from '../../domain/backupSafetyCheck';

interface BackupSafetyCheckCardProps {
  vaultLastIso?: string | null;
  downloadedLastIso?: string | null;
  todayIso?: string;
}

function FreshnessIcon({ freshness }: { freshness: BackupFreshness }) {
  if (freshness === 'recent') {
    return (
      <CheckCircle2
        className="w-4 h-4 text-[var(--workspace-sage)] shrink-0"
        aria-hidden="true"
      />
    );
  }
  if (freshness === 'aging') {
    return (
      <Clock
        className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0"
        aria-hidden="true"
      />
    );
  }
  if (freshness === 'overdue') {
    return (
      <AlertTriangle
        className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0"
        aria-hidden="true"
      />
    );
  }
  return (
    <HelpCircle
      className="w-4 h-4 text-[var(--workspace-muted)] shrink-0"
      aria-hidden="true"
    />
  );
}

function statusTextClass(freshness: BackupFreshness): string {
  if (freshness === 'recent') return 'text-[var(--workspace-sage)] font-medium';
  if (freshness === 'aging' || freshness === 'overdue') {
    return 'text-[var(--workspace-terracotta)] font-semibold';
  }
  return 'text-[var(--workspace-muted)]';
}

export function BackupSafetyCheckCard({
  vaultLastIso = null,
  downloadedLastIso = null,
  todayIso,
}: BackupSafetyCheckCardProps) {
  const guideId = useId();
  const effectiveToday = todayIso ?? todayDateIso();
  const [externalDateIso, setExternalDateIso] = useState<string | null>(() =>
    loadExternalBackupDate()
  );
  const [guideOpen, setGuideOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      buildSafetyCheckSummary({
        vaultLastIso,
        downloadedLastIso,
        externalCopyDateIso: externalDateIso,
        todayIso: effectiveToday,
      }),
    [vaultLastIso, downloadedLastIso, externalDateIso, effectiveToday]
  );

  const handleMarkCopiedToday = () => {
    const ok = saveExternalBackupDate(effectiveToday);
    setExternalDateIso(effectiveToday);
    setNotice(
      ok
        ? `Logged external backup copy for ${effectiveToday}.`
        : `Could not save to device storage; noted ${effectiveToday} for this session only.`
    );
  };

  const handleClearDate = () => {
    const ok = clearExternalBackupDate();
    setExternalDateIso(null);
    setNotice(
      ok
        ? 'Cleared logged external backup copy date.'
        : 'Cleared for this session only — could not update device storage.'
    );
  };

  return (
    <section
      aria-label="3-2-1 backup safety check"
      className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3.5 space-y-3"
    >
      <div className="space-y-1">
        <h4 className="text-xs font-semibold text-[var(--workspace-ink)]">
          3-2-1 Backup Safety Check
        </h4>
        <p className="text-sm text-[var(--workspace-muted)]">
          3 copies on 2 kinds of storage, 1 off this device: local Backup Copy, download, and USB stick, SD card, or 2nd device.
        </p>
      </div>

      <ul className="divide-y divide-[var(--workspace-border)] rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)]">
        {rows.map((row) => (
          <li
            key={row.id}
            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
          >
            <span className="inline-flex items-center gap-2 font-medium text-[var(--workspace-ink)] min-w-0">
              <FreshnessIcon freshness={row.freshness} />
              <span className="break-words">{row.label}</span>
            </span>
            <span className={`text-xs ${statusTextClass(row.freshness)}`}>
              {row.statusText}
            </span>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleMarkCopiedToday}
          className="min-h-11 min-w-11 px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
        >
          I copied a backup today
        </button>
        {externalDateIso && (
          <button
            type="button"
            onClick={handleClearDate}
            className="min-h-11 min-w-11 px-3 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
          >
            Clear date
          </button>
        )}
      </div>

      {notice && (
        <p role="status" aria-live="polite" className="text-xs text-[var(--workspace-ink)]">
          {notice}
        </p>
      )}

      <div>
        <button
          type="button"
          aria-expanded={guideOpen}
          aria-controls={guideId}
          onClick={() => setGuideOpen((prev) => !prev)}
          className="min-h-11 min-w-11 w-full sm:w-auto px-3 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-between sm:justify-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
        >
          <span>How to copy a backup off this device</span>
          {guideOpen ? (
            <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
        </button>

        {guideOpen && (
          <ol
            id={guideId}
            className="mt-2.5 list-decimal list-inside space-y-1.5 text-xs text-[var(--workspace-ink)] bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-lg p-3"
          >
            <li>Download a Backup Copy (.zip).</li>
            <li>
              iPhone/iPad iOS Safari: Save to Files, AirDrop, Email to yourself.
            </li>
            <li>
              Android: Files &gt; Downloads, .zip menu &gt; Copy to SD or USB.
            </li>
            <li>
              Windows: drag .zip from Downloads to USB, then eject.
            </li>
          </ol>
        )}
      </div>
    </section>
  );
}
