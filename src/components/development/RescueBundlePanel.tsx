/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one-tap Rescue Bundle controls on the Developer page and the quiet link
 * in Backup Copies. One button gathers the diagnostics, error logs, database image, JSON mirror,
 * rolling safety copies and storage lane summary into one zip for a helper.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Owned by the `rescue-bundle` module, hidden by default through the Module Hider. Both exports are
 * stubbed out of the keeper build while hidden and gated at runtime with `isModulePanelOn`.
 * Assembly is read-only through `@app/ports/rescueBundle`; this component never writes to storage,
 * and shows an honest per-item summary after the download is built.
 */

import { useCallback, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Loader2 } from 'lucide-react';
import { isModulePanelOn } from '../../app/moduleHiderIds';
import { collectRescueBundle } from '../../app/ports/rescueBundle';
import type { StorageProtectionStatus } from '../../app/ports/storageProtection';
import type { WorkspaceSnapshot } from '../../domain/models';
import { CURRENT_APP_VERSION } from '../../domain/upgradeGate';
import type { RescueBundleZipResult } from '../../domain/rescueBundleManifest';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { downloadBlobDirect } from '@utils/webFileActions';
import { runningShellBuildInfo } from '@utils/staleShell';

interface RescueBundleSourceProps {
  readonly snapshot: WorkspaceSnapshot;
  readonly storageStatus?: StorageProtectionStatus | null;
  readonly engineName?: string | null;
}

function useRescueBundleDownload({
  snapshot,
  storageStatus = null,
  engineName = null,
}: RescueBundleSourceProps) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RescueBundleZipResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const buildInfo = { ...runningShellBuildInfo(), appVersion: CURRENT_APP_VERSION };
      const built = await collectRescueBundle({ snapshot, storageStatus, engineName, buildInfo });
      setResult(built);
      // Direct blob download: no OPFS /tmp staging write while the bundle is handed over.
      await downloadBlobDirect(
        built.filename,
        new Blob([built.bytes.slice() as unknown as BlobPart], { type: 'application/zip' })
      );
    } catch {
      // Shown as a plain status message; logging here would write to storage during a read-only action.
      setError(
        'The Rescue Bundle could not be made. Try again, or download the error logs from Logs & Support.'
      );
    } finally {
      setBusy(false);
    }
  }, [busy, snapshot, storageStatus, engineName]);

  return { busy, result, error, handleDownload };
}

function statusLabel(status: 'included' | 'missing' | 'unreadable'): string {
  if (status === 'included') return 'Included';
  if (status === 'missing') return 'Missing';
  return 'Unreadable';
}

function RescueBundleSummaryBlock({ result }: { result: RescueBundleZipResult }) {
  return (
    <div className="space-y-2 text-xs">
      <p className="font-semibold text-[var(--workspace-ink)]">
        {result.filename} · {formatByteSizePure(result.bytes.byteLength)} · {result.includedCount}{' '}
        included, {result.missingCount} missing, {result.unreadableCount} unreadable
      </p>
      <ul className="space-y-1.5">
        {result.summary.items.map((item) => (
          <li
            key={item.id}
            className="rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 py-2"
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[var(--workspace-ink)]">
              <span className="font-semibold">{item.label}</span>
              <span
                className={
                  item.status === 'included'
                    ? 'text-[var(--workspace-sage)]'
                    : item.status === 'missing'
                      ? 'text-[var(--workspace-muted)]'
                      : 'text-[var(--workspace-danger)]'
                }
              >
                {statusLabel(item.status)}
              </span>
              {item.byteSize !== null && (
                <span className="text-[var(--workspace-muted)] tabular-nums">
                  {formatByteSizePure(item.byteSize)}
                </span>
              )}
            </div>
            <p className="font-mono text-[10px] text-[var(--workspace-muted)] break-all">
              {item.archivePath}
            </p>
            {item.reason && (
              <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                {item.reason}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The main Rescue Bundle card on the Developer page. Shows the button, progress and the exact
 * summary of bundled, missing and unreadable pieces after assembly.
 */
export function RescueBundlePanel({
  snapshot,
  storageStatus = null,
  engineName = null,
}: RescueBundleSourceProps) {
  const { busy, result, error, handleDownload } = useRescueBundleDownload({
    snapshot,
    storageStatus,
    engineName,
  });

  return (
    <section
      aria-labelledby="rescue-bundle-title"
      className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <h2
            id="rescue-bundle-title"
            className="font-display text-lg font-semibold text-[var(--workspace-ink)]"
          >
            Rescue Bundle
          </h2>
          <p className="text-xs text-[var(--workspace-muted)] leading-relaxed max-w-2xl">
            Gathers the database image (if readable), a JSON copy of the workspace, rolling safety
            copies, the diagnostics report and recent error log, and the storage lane summary into
            one zip. Nothing in storage is changed while it is made.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleDownload()}
          aria-busy={busy}
          aria-describedby="rescue-bundle-note"
          disabled={busy}
          className="min-h-11 px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 whitespace-nowrap"
        >
          {busy ? (
            <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
          ) : (
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          {busy ? 'Assembling Rescue Bundle...' : 'Download Rescue Bundle'}
        </button>
      </div>
      <p id="rescue-bundle-note" className="text-[11px] text-[var(--workspace-muted)]">
        Read-only: this button does not write or delete anything in browser storage.
      </p>
      <div role="status" aria-live="polite" className="space-y-2">
        {error && (
          <p className="text-xs text-[var(--workspace-danger)] inline-flex items-start gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
        {result && (
          <>
            <p className="text-xs text-[var(--workspace-sage)] inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Rescue Bundle is ready. Check the download list for the zip file.</span>
            </p>
            <RescueBundleSummaryBlock result={result} />
          </>
        )}
      </div>
    </section>
  );
}

/**
 * Quiet link from the Backup Copies panel to the same one-tap Rescue Bundle download. Hidden when
 * the `rescue-bundle` module is off, and renders nothing without a workspace snapshot.
 */
export function RescueBundleLink({
  snapshot,
  storageStatus = null,
  engineName = null,
}: RescueBundleSourceProps) {
  const { busy, result, error, handleDownload } = useRescueBundleDownload({
    snapshot,
    storageStatus,
    engineName,
  });
  if (!isModulePanelOn('rescue-bundle')) return null;

  return (
    <div className="text-xs space-y-1.5">
      <button
        type="button"
        onClick={() => void handleDownload()}
        aria-busy={busy}
        disabled={busy}
        className="min-h-11 px-1 py-2 text-xs font-semibold text-[var(--workspace-sage)] underline underline-offset-2 inline-flex items-center gap-1.5 disabled:opacity-60"
      >
        {busy ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        {busy ? 'Assembling Rescue Bundle...' : 'Download Rescue Bundle for a helper'}
      </button>
      <div role="status" aria-live="polite" className="space-y-1.5">
        {error && (
          <p className="text-[11px] text-[var(--workspace-danger)]">{error}</p>
        )}
        {result && (
          <p className="text-[11px] text-[var(--workspace-sage)]">
            {result.filename} · {result.includedCount} included, {result.missingCount} missing,{' '}
            {result.unreadableCount} unreadable.
          </p>
        )}
      </div>
    </div>
  );
}
