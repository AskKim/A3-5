/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: "Test This Backup Safely" lets a keeper pick a backup file they downloaded
 * and check it in memory. It reads and counts records and prints a pass or fail receipt. It never
 * writes to the workspace, so the live herd stays untouched.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Read-only drill mounted inside `HubBackupPanel`. JSON and ZIP files go through the existing
 * backup archive inspector. No store, storage adapter, localStorage or IndexedDB write is made
 * here. This module rides the excluded `DailyBarnWrapUpSheet` lazy chunk, so it adds no precache byte.
 */
import { useEffect, useId, useRef, useState } from 'react';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import type { WorkspaceSnapshot } from '../../domain/models';
import { inspectBackupArchiveOffThread } from '../../app/ports/offThreadWorkerClient';

interface HubBackupSafeDrillProps {
  snapshot: WorkspaceSnapshot;
}

type DrillTone = 'pass' | 'note' | 'fail';

interface DrillReceipt {
  tone: DrillTone;
  title: string;
  detail: string;
}

function readBlob(file: Blob, as: 'text' | 'arrayBuffer'): Promise<string | ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string | ArrayBuffer);
    reader.onerror = () => reject(reader.error ?? new Error('read failed'));
    if (as === 'text') reader.readAsText(file);
    else reader.readAsArrayBuffer(file);
  });
}

function countText(count: number, one: string, many: string): string {
  return `${count.toLocaleString()} ${count === 1 ? one : many}`;
}

function recordsSentence(inspection: PreRestoreArchiveInspection): string {
  const parts = [
    countText(inspection.animalCount, 'animal', 'animals'),
    countText(inspection.photoCount, 'photo', 'photos'),
    countText(inspection.breedingCount, 'breeding', 'breedings'),
    countText(inspection.taskCount, 'task', 'tasks'),
    countText(inspection.careLogCount, 'care log', 'care logs'),
  ];
  if (inspection.showCount > 0) parts.push(countText(inspection.showCount, 'show', 'shows'));
  return parts.join(', ');
}

function backendKind(bytes: Uint8Array): 'sqlite' | 'zip' | 'json' | '' {
  if (bytes.length >= 16 && new TextDecoder('utf-8').decode(bytes.subarray(0, 16)) === 'SQLite format 3\0') {
    return 'sqlite';
  }
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return 'zip';
  const head = new TextDecoder('utf-8').decode(bytes.subarray(0, 64)).trimStart();
  return head.startsWith('{') ? 'json' : '';
}

export function HubBackupSafeDrill({ snapshot }: HubBackupSafeDrillProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const mountedRef = useRef(true);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<DrillReceipt | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fail = (detail: string) => {
    if (mountedRef.current) setReceipt({ tone: 'fail', title: 'Backup test failed — pick another file', detail });
  };

  const runDrill = async (file: File | undefined) => {
    if (!file) return;
    const safeName = file.name || 'backup';
    setBusy(true);
    setReceipt(null);
    try {
      if (file.size > 1024 * 1024 * 1024) {
        fail(`"${safeName}" is too large to test here. Nothing in your records was changed.`);
        return;
      }
      const head = new Uint8Array((await readBlob(file.slice(0, 64), 'arrayBuffer')) as ArrayBuffer);
      const kind = backendKind(head);
      if (kind !== 'json' && kind !== 'zip') {
        fail(`"${safeName}" is not a backup file from this app. Pick a .JSON or .ZIP backup. Nothing in your records was changed.`);
        return;
      }
      const jsonText = kind === 'json' ? (await readBlob(file, 'text')) as string : null;
      const bytes = kind === 'json'
        ? new TextEncoder().encode(jsonText as string)
        : new Uint8Array((await readBlob(file, 'arrayBuffer')) as ArrayBuffer);
      const { parsed, inspection } = await inspectBackupArchiveOffThread(bytes, safeName, snapshot, false);
      if (!mountedRef.current) return;
      if (parsed.kind === 'photos_only') {
        fail(`"${safeName}" is a photos-only archive, not a full backup. Pick a full backup. Nothing in your records was changed.`);
        return;
      }
      const counts = recordsSentence(inspection);
      const unchanged = ' Nothing in your records was changed.';
      const unsealed = Boolean(
        parsed.readWarnings?.some((warning) => warning.indexOf('before the app could check') >= 0)
      );
      if (unsealed) {
        setReceipt({
          tone: 'note',
          title: 'Backup opened — older file with no damage check',
          detail: `"${safeName}" opened in memory. It was made before the app could check backups for damage, so check the counts: ${counts}.${unchanged}`,
        });
        return;
      }
      setReceipt({
        tone: 'pass',
        title: 'Backup test passed',
        detail: `"${safeName}" opened in memory and its damage check passed. Found ${counts}.${unchanged}`,
      });
    } catch {
      // The keeper sees the refusal in the drill receipt; no error is swallowed silently.
      fail(`"${safeName}" could not be read as a clean backup. Pick another file. Nothing in your records was changed.`);
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  const toneClasses =
    receipt?.tone === 'fail'
      ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)]'
      : 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)]';

  return (
    <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3.5 space-y-2.5">
      <div className="space-y-1">
        <h3 className="font-semibold text-[var(--workspace-ink)]">Test This Backup Safely</h3>
        <p className="text-[var(--workspace-muted)]">
          Pick a backup file you saved. The app opens it in memory, checks it and counts its records.
          It never changes your herd or replaces your data.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy}
          aria-busy={busy}
          onClick={() => inputRef.current?.click()}
          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)] text-base font-semibold hover:opacity-95 disabled:opacity-60 inline-flex items-center justify-center gap-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
        >
          <span>{busy ? 'Testing Backup…' : 'Test This Backup Safely'}</span>
        </button>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept=".json,.zip,application/json,application/zip"
          aria-label="Choose a backup file to test"
          tabIndex={-1}
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            void runDrill(file);
          }}
        />
      </div>
      {receipt && (
        <div
          role={receipt.tone === 'fail' ? 'alert' : 'status'}
          aria-live={receipt.tone === 'fail' ? 'assertive' : 'polite'}
          className={`p-3 rounded-xl border text-base ${toneClasses}`}
        >
          <div className="min-w-0 space-y-0.5">
            <div className="font-semibold text-[var(--workspace-ink)]">{receipt.title}</div>
            <p className="text-[var(--workspace-ink)] break-words">{receipt.detail}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default HubBackupSafeDrill;
