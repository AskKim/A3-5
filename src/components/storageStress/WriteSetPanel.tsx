/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Write a set panel: the four sizes, Detonate and Find the edge questions, and Export.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)).
 */

import { Activity, AlertTriangle, Download, ShieldCheck } from 'lucide-react';
import {
  STORAGE_STRESS_GROWTH,
  STORAGE_STRESS_PRESETS,
  describeStorageStressGrowthCap,
  formatStorageStressBytes,
  type StorageStressGrowthBatch,
  type StorageStressPresetId,
} from '@domain/storageStress';
import { CARD_CLASS, CLASSES, CLS_1, CLS_11, CLS_2, CLS_8, CLS_9 } from './classNames';
import { ConfirmPress } from './ConfirmPress';
import { describeCounts } from './format';
import { PRESET_LABELS, PRESET_NOTES } from './types';

interface WriteSetPanelProps {
  readonly busy: boolean;
  readonly blockingKeeperRows: number;
  readonly deviceLine: string;
  readonly pendingPress: 'detonate' | 'clear' | 'edge' | null;
  readonly setPendingPress: (next: 'detonate' | 'clear' | 'edge' | null) => void;
  readonly handleRun: (presetId: StorageStressPresetId) => Promise<void>;
  readonly handleFindEdge: () => Promise<void>;
  readonly handleExport: () => Promise<void>;
  readonly detonateRows: number;
  readonly detonateNeedsBytes: number;
  readonly edgeReachable: { readonly rows: number; readonly count: number; readonly lastAnimals: number };
  readonly edgeBatches: readonly StorageStressGrowthBatch[];
  readonly edgeEstimateBytes: number;
  readonly backupAt: string | null;
}

export function WriteSetPanel({
  busy,
  blockingKeeperRows,
  deviceLine,
  pendingPress,
  setPendingPress,
  handleRun,
  handleFindEdge,
  handleExport,
  detonateRows,
  detonateNeedsBytes,
  edgeReachable,
  edgeBatches,
  edgeEstimateBytes,
  backupAt,
}: WriteSetPanelProps) {
  return (
    <section className={`${CARD_CLASS} space-y-3`} aria-labelledby="storage-stress-run-title">
      <div className={CLS_9}>
        <h2
          id="storage-stress-run-title"
          className={CLS_1}
        >
          Write a set
        </h2>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-[var(--workspace-muted)]">
          <Activity className="h-3.5 w-3.5" aria-hidden="true" />
          {deviceLine}
        </span>
      </div>
      <p className={CLS_2}>
        Small is the default and the safest place to start. Each larger size says what it will do
        before you press it. Nothing runs by itself.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {STORAGE_STRESS_PRESETS.map((preset) => {
          const isDetonate = preset.id === 'detonate';
          const isSmall = preset.id === 'small';
          return (
            <button
              key={preset.id}
              type="button"
              disabled={busy || blockingKeeperRows > 0}
              onClick={() => {
                if (isDetonate) {
                  setPendingPress('detonate');
                  return;
                }
                setPendingPress(null);
                void handleRun(preset.id);
              }}
              className={`${CLASSES.BUTTON} flex-col items-start text-left disabled:opacity-50 ${
                isDetonate
                  ? 'border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)]'
                  : ''
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--workspace-ink)]">
                {isDetonate ? <AlertTriangle className="h-4 w-4" aria-hidden="true" /> : null}
                {PRESET_LABELS[preset.id]}
                {isSmall ? (
                  <span className="rounded-full border border-[var(--workspace-sage)] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[var(--workspace-sage)]">
                    Default
                  </span>
                ) : null}
              </span>
              <span className="text-[10px] font-normal leading-relaxed text-[var(--workspace-muted)]">
                {describeCounts(preset.counts)}
              </span>
              <span className="text-[10px] font-normal leading-relaxed text-[var(--workspace-ink)]">
                {PRESET_NOTES[preset.id]}
              </span>
            </button>
          );
        })}
      </div>
      {pendingPress === 'detonate' ? (
        <ConfirmPress
          question="Write the Detonate set?"
          detail={`It writes ${detonateRows.toLocaleString(
            'en-US'
          )} rows and needs about ${formatStorageStressBytes(
            detonateNeedsBytes
          )}. The app may become slow or fail; that is the measurement. This cannot be undone until you clear it.`}
          confirmLabel="Yes, write Detonate"
          cancelLabel="No, keep it clean"
          onConfirm={() => {
            setPendingPress(null);
            void handleRun('detonate');
          }}
          onCancel={() => setPendingPress(null)}
          disabled={busy}
        />
      ) : null}
      <p className={CLS_2}>
        Find the edge writes growing batches until this browser refuses or the tool reaches its cap
        of {describeStorageStressGrowthCap()}, then names the row count and the bytes at that
        point. Detonate is one fixed size; this one shows where a tight phone really stops.
      </p>
      <div className={CLS_8}>
        <button
          type="button"
          disabled={busy || blockingKeeperRows > 0}
          onClick={() => setPendingPress('edge')}
          className={`${CLASSES.BUTTON} disabled:opacity-50`}
        >
          <Activity className={CLS_11} aria-hidden="true" />
          <span>Find the edge</span>
        </button>
      </div>
      {pendingPress === 'edge' ? (
        <ConfirmPress
          question="Find where this phone stops?"
          detail={`It writes up to ${edgeReachable.rows.toLocaleString(
            'en-US'
          )} rows in ${edgeReachable.count.toLocaleString('en-US')} growing batches of ${(
            edgeBatches[0]?.animals ?? STORAGE_STRESS_GROWTH.startAnimals
          ).toLocaleString('en-US')} to ${edgeReachable.lastAnimals.toLocaleString(
            'en-US'
          )} animals (about ${formatStorageStressBytes(
            edgeEstimateBytes
          )} on disk if it reaches that size), and stops the moment the browser refuses or reaches the tool's cap: ${describeStorageStressGrowthCap()}. The app may become slow or fail; that is the measurement. Clear removes everything it wrote.`}
          confirmLabel="Yes, find the edge"
          cancelLabel="No, keep it clean"
          onConfirm={() => {
            setPendingPress(null);
            void handleFindEdge();
          }}
          onCancel={() => setPendingPress(null)}
          disabled={busy}
        />
      ) : null}
      <div className={CLS_8}>
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleExport()}
          className={`${CLASSES.BUTTON} disabled:opacity-50`}
        >
          <Download className={CLS_11} aria-hidden="true" />
          <span>Export the bloat workspace</span>
        </button>
        <span className="inline-flex items-center gap-1.5 text-[10px] text-[var(--workspace-muted)]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {backupAt
            ? `Local backup finished at ${backupAt}.`
            : 'A local backup is taken before the first write.'}
        </span>
      </div>
    </section>
  );
}
