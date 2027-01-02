/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Diagnostics & support panel deep render tests (part).
 */

// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { HealthReport } from '../../domain/dataHealthCheck';
import { DESTRUCTIVE_CONFIRM_PHRASES } from '../../domain/developmentGuardrails';
import { resetDiagnosticsPort, setDiagnosticsPort } from '../../app/ports/diagnostics';
import type { DiagnosticQuotaPreflightResult } from '../../app/ports/storageProtection';
import {
  mocks,
  diagnosticsPort,
  deferred,
  snapshotWith,
  healthyReport,
  unhealthyReport,
  footprint,
  buildPanelProps,
  resetDiagnosticsTestState,
} from './diagnosticsAndSupportPanel.deep.helper';
import { DiagnosticsAndSupportPanel } from '../DiagnosticsAndSupportPanel';

beforeEach(() => {
  resetDiagnosticsTestState();
  setDiagnosticsPort(diagnosticsPort);
});

afterEach(() => {
  cleanup();
  resetDiagnosticsPort();
  vi.clearAllMocks();
});

async function settleRefresh(listCallsBefore: number, summaryCallsBefore: number): Promise<void> {
  await waitFor(() =>
    expect(mocks.listDiagnosticLogs.mock.calls.length).toBeGreaterThan(listCallsBefore)
  );
  await waitFor(() =>
    expect(mocks.getDiagnosticSummary.mock.calls.length).toBeGreaterThan(summaryCallsBefore)
  );
  await act(async () => {
    await Promise.all(
      mocks.listDiagnosticLogs.mock.results
        .slice(listCallsBefore)
        .map((result) => Promise.resolve(result.value))
    );
    await Promise.all(
      mocks.getDiagnosticSummary.mock.results
        .slice(summaryCallsBefore)
        .map((result) => Promise.resolve(result.value))
    );
    await Promise.resolve();
  });
}

function renderPanel(
  overrides: Partial<React.ComponentProps<typeof DiagnosticsAndSupportPanel>> = {}
) {
  const snapshot = overrides.snapshot ?? snapshotWith();
  const props = buildPanelProps(snapshot, overrides);
  const { onHydrateSnapshotForExport } = props;
  const utils = render(<DiagnosticsAndSupportPanel {...props} />);
  return {
    ...utils,
    snapshot,
    onHydrateSnapshotForExport,
    onAnalyzePhotoFootprint: props.onAnalyzePhotoFootprint,
    onPruneOrphanPhotos: props.onPruneOrphanPhotos,
    onReoptimizeOversizedPhotos: props.onReoptimizeOversizedPhotos,
    onPruneFullResPhotoPayloads: props.onPruneFullResPhotoPayloads,
  };
}

describe('DiagnosticsAndSupportPanel exports', () => {
  it('copies the support text report and falls back to a selectable box', async () => {
    renderPanel();

    const txtAnswer = deferred<undefined>();
    mocks.downloadTextFile.mockReturnValueOnce(txtAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Save Self-Check Report \(\.TXT\)/i }));
    await waitFor(() => expect(mocks.downloadTextFile).toHaveBeenCalledTimes(1));
    expect(mocks.downloadTextFile.mock.results[0]?.value).toBe(txtAnswer.promise);
    await act(async () => {
      txtAnswer.resolve(undefined);
      await txtAnswer.promise;
    });
    expect(screen.getByRole('button', { name: /Copy Self-Check Report/i })).toBeTruthy();

    const copyAnswer = deferred<typeof mocks.state.copyMode>();
    mocks.copyTextWithFallback.mockReturnValueOnce(copyAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Copy Self-Check Report/i }));
    await waitFor(() => expect(mocks.copyTextWithFallback).toHaveBeenCalledTimes(1));
    expect(mocks.copyTextWithFallback.mock.results[0]?.value).toBe(copyAnswer.promise);
    await act(async () => {
      copyAnswer.resolve('clipboard');
      await copyAnswer.promise;
    });
    expect(screen.getByRole('button', { name: /Copied Self-Check Report/i })).toBeTruthy();
    expect(mocks.copyTextWithFallback).toHaveBeenCalledTimes(1);

    mocks.state.copyMode = 'unsupported';
    const unsupportedAnswer = deferred<typeof mocks.state.copyMode>();
    mocks.copyTextWithFallback.mockReturnValueOnce(unsupportedAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Copied Self-Check Report/i }));
    await waitFor(() => expect(mocks.copyTextWithFallback).toHaveBeenCalledTimes(2));
    expect(mocks.copyTextWithFallback.mock.results[1]?.value).toBe(unsupportedAnswer.promise);
    await act(async () => {
      unsupportedAnswer.resolve('unsupported');
      await unsupportedAnswer.promise;
    });
    expect(screen.getByLabelText(/Selectable Self-Check Report/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Hide box/i }));
    expect(screen.queryByLabelText(/Selectable Self-Check Report/i)).toBeNull();
  });
});

describe('DiagnosticsAndSupportPanel maintenance', () => {
  it('analyzes photo storage, prunes orphans and re-optimizes oversized photos', async () => {
    const { onAnalyzePhotoFootprint, onPruneOrphanPhotos, onReoptimizeOversizedPhotos } =
      renderPanel();

    const analyzeAnswer = deferred<Awaited<ReturnType<typeof onAnalyzePhotoFootprint>>>();
    onAnalyzePhotoFootprint.mockReturnValueOnce(analyzeAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Analyze Photo Space/i }));

    await waitFor(() => expect(onAnalyzePhotoFootprint).toHaveBeenCalledTimes(1));
    expect(onAnalyzePhotoFootprint.mock.results[0]?.value).toBe(analyzeAnswer.promise);
    await act(async () => {
      analyzeAnswer.resolve(footprint());
      await analyzeAnswer.promise;
    });
    expect(screen.getByText(/Scanned 3 photo\(s\).*1 orphan\(s\), 1 oversized/i)).toBeTruthy();
    expect(screen.getByText(/Per-Species Photo Breakdown/i)).toBeTruthy();
    expect(screen.getByText(/1 orphan · 1 oversized/i)).toBeTruthy();

    const pruneAnswer = deferred<Awaited<ReturnType<typeof onPruneOrphanPhotos>>>();
    onPruneOrphanPhotos.mockReturnValueOnce(pruneAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Remove Orphan Photos \(1\)/i }));
    await waitFor(() => expect(onPruneOrphanPhotos).toHaveBeenCalledTimes(1));
    expect(onPruneOrphanPhotos.mock.results[0]?.value).toBe(pruneAnswer.promise);
    await act(async () => {
      pruneAnswer.resolve({ removedCount: 2, reclaimedBytes: 1024 });
      await pruneAnswer.promise;
    });
    await waitFor(() => expect(onAnalyzePhotoFootprint).toHaveBeenCalledTimes(2));
    await act(async () => {
      await Promise.resolve(onAnalyzePhotoFootprint.mock.results[1]?.value);
      await Promise.resolve();
    });
    expect(screen.getByRole('status').textContent).toMatch(/Removed 2 orphan photo\(s\)/i);

    const reoptAnswer = deferred<Awaited<ReturnType<typeof onReoptimizeOversizedPhotos>>>();
    onReoptimizeOversizedPhotos.mockReturnValueOnce(reoptAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Re-Optimize Oversized \(1\)/i }));
    await waitFor(() => expect(onReoptimizeOversizedPhotos).toHaveBeenCalledTimes(1));
    expect(onReoptimizeOversizedPhotos.mock.results[0]?.value).toBe(reoptAnswer.promise);
    await act(async () => {
      reoptAnswer.resolve({ updatedCount: 1, oversizedFound: 1, reclaimedBytes: 2048 });
      await reoptAnswer.promise;
    });
    await waitFor(() => expect(onAnalyzePhotoFootprint).toHaveBeenCalledTimes(3));
    await act(async () => {
      await Promise.resolve(onAnalyzePhotoFootprint.mock.results[2]?.value);
      await Promise.resolve();
    });
    expect(screen.getByRole('status').textContent).toMatch(/Re-optimized 1 of 1/i);
  });

  it('blocks re-optimization when the quota preflight refuses and cancels a full-res compaction', async () => {
    const { onAnalyzePhotoFootprint, onReoptimizeOversizedPhotos, onPruneFullResPhotoPayloads } =
      renderPanel();

    const analyzeAnswer = deferred<Awaited<ReturnType<typeof onAnalyzePhotoFootprint>>>();
    onAnalyzePhotoFootprint.mockReturnValueOnce(analyzeAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Analyze Photo Space/i }));
    await waitFor(() => expect(onAnalyzePhotoFootprint).toHaveBeenCalledTimes(1));
    expect(onAnalyzePhotoFootprint.mock.results[0]?.value).toBe(analyzeAnswer.promise);
    await act(async () => {
      analyzeAnswer.resolve(footprint());
      await analyzeAnswer.promise;
    });
    expect(screen.getByText(/Per-Species Photo Breakdown/i)).toBeTruthy();

    mocks.state.quota = 'blocked';
    const blockedQuota = deferred<DiagnosticQuotaPreflightResult>();
    mocks.verifyQuota.mockReturnValueOnce(blockedQuota.promise);
    fireEvent.click(screen.getByRole('button', { name: /Re-Optimize Oversized \(1\)/i }));
    await waitFor(() => expect(mocks.verifyQuota).toHaveBeenCalledTimes(1));
    expect(mocks.verifyQuota.mock.results[0]?.value).toBe(blockedQuota.promise);
    await act(async () => {
      blockedQuota.resolve(mocks.quotaResult());
      await blockedQuota.promise;
    });
    expect(screen.getByRole('status').textContent).toMatch(/Not enough storage/i);
    expect(onReoptimizeOversizedPhotos).not.toHaveBeenCalled();

    mocks.state.quota = 'ok';
    fireEvent.click(screen.getByRole('button', { name: /Preview Full-Res Compaction/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/Backup Copy/i);
    fireEvent.click(screen.getByRole('button', { name: /Cancel/ }));
    expect(screen.queryByRole('alert')).toBeNull();

    const compactAnswer = deferred<Awaited<ReturnType<typeof onPruneFullResPhotoPayloads>>>();
    onPruneFullResPhotoPayloads.mockReturnValueOnce(compactAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Preview Full-Res Compaction/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Compact to Thumbnails/i }));
    await waitFor(() => expect(onPruneFullResPhotoPayloads).toHaveBeenCalledTimes(1));
    expect(onPruneFullResPhotoPayloads.mock.results[0]?.value).toBe(compactAnswer.promise);
    await act(async () => {
      compactAnswer.resolve({ prunedCount: 1, reclaimedBytes: 2048 });
      await compactAnswer.promise;
    });
    await waitFor(() => expect(onAnalyzePhotoFootprint).toHaveBeenCalledTimes(2));
    await act(async () => {
      await Promise.resolve(onAnalyzePhotoFootprint.mock.results[1]?.value);
      await Promise.resolve();
    });
    expect(screen.getByRole('status').textContent).toMatch(/Compacted 1 full-res/i);
  });

  it('previews full-res compaction with MB estimates, guards quota, and blocks Escape or cancel during a write', async () => {
    const onAnalyzePhotoFootprint = vi.fn(async () =>
      footprint({
        totalStoredBytes: 3 * 1024 * 1024,
        totalThumbnailBytes: 1024 * 1024,
        estimatedReclaimableFullResBytes: 2 * 1024 * 1024,
      })
    );
    const onPruneFullResPhotoPayloads = vi.fn(async () => ({
      prunedCount: 1,
      reclaimedBytes: 2 * 1024 * 1024,
    }));
    renderPanel({ onAnalyzePhotoFootprint, onPruneFullResPhotoPayloads });
    fireEvent.click(screen.getByRole('button', { name: /Analyze Photo Space/i }));
    await waitFor(() => expect(screen.getByText(/Scanned 3 photo/)).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: /Preview Full-Res Compaction/i }));
    const preview = screen.getByRole('alert');
    expect(preview.textContent).toMatch(/3\.00 MB before, 1\.00 MB after/i);
    expect(preview.textContent).toMatch(/Storage check and Backup Copy run first/i);
    expect(preview.textContent).toMatch(/undo/i);
    expect(onPruneFullResPhotoPayloads).not.toHaveBeenCalled();
    expect(mocks.verifyQuota).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Cancel/ }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(onPruneFullResPhotoPayloads).not.toHaveBeenCalled();

    mocks.state.quota = 'blocked';
    fireEvent.click(screen.getByRole('button', { name: /Preview Full-Res Compaction/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Compact to Thumbnails/i }));
    await waitFor(() => expect(mocks.verifyQuota).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(/Not enough storage/i)
    );
    expect(onPruneFullResPhotoPayloads).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeTruthy();

    mocks.state.quota = 'ok';
    const compactAnswer = deferred<Awaited<ReturnType<typeof onPruneFullResPhotoPayloads>>>();
    onPruneFullResPhotoPayloads.mockReturnValueOnce(compactAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Confirm Compact to Thumbnails/i }));
    await waitFor(() => expect(onPruneFullResPhotoPayloads).toHaveBeenCalledTimes(1));
    const cancelBtn = screen.getByRole('button', { name: /Cancel/ }) as HTMLButtonElement;
    const confirmBtn = screen.getByRole('button', {
      name: /Confirm Compact to Thumbnails/i,
    }) as HTMLButtonElement;
    expect(cancelBtn.disabled).toBe(true);
    expect(confirmBtn.disabled).toBe(true);
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(cancelBtn);
    fireEvent.click(document.body);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(/Not enough storage/i);
    await act(async () => {
      compactAnswer.resolve({ prunedCount: 1, reclaimedBytes: 2 * 1024 * 1024 });
      await compactAnswer.promise;
    });
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(/Backup Copy saved first/i)
    );
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(onPruneFullResPhotoPayloads).toHaveBeenCalledTimes(1);
  });

  it('reports the health scan, repairs and locates conflicts', async () => {
    const onScanDatabaseHealth = vi.fn(async () => unhealthyReport);
    const onRepairDatabaseHealth = vi.fn(async () => ({
      nextSnapshot: snapshotWith(),
      repairsApplied: ['Relinked two orphaned parents', 'Cleared a circular sire link'],
      reportBefore: unhealthyReport,
      reportAfter: healthyReport,
    }));
    const onLocateConflicts = vi.fn();
    renderPanel({
      onScanDatabaseHealth,
      onRepairDatabaseHealth,
      onLocateConflicts,
    });

    const scanAnswer = deferred<HealthReport>();
    onScanDatabaseHealth.mockReturnValueOnce(scanAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Check Herd Health/i }));
    await waitFor(() => expect(onScanDatabaseHealth).toHaveBeenCalledTimes(1));
    expect(onScanDatabaseHealth.mock.results[0]?.value).toBe(scanAnswer.promise);
    await act(async () => {
      scanAnswer.resolve(unhealthyReport);
      await scanAnswer.promise;
    });
    expect(screen.getByText(/Found 3 structural issue\(s\)/i)).toBeTruthy();
    expect(screen.getByText(/Two rabbits share tag A1/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Locate Conflicts in Herd/i }));
    expect(onLocateConflicts).toHaveBeenCalledTimes(1);

    const repairAnswer = deferred<Awaited<ReturnType<typeof onRepairDatabaseHealth>>>();
    onRepairDatabaseHealth.mockReturnValueOnce(repairAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Auto-Repair \(Zero Data Loss\)/i }));
    await waitFor(() => expect(onRepairDatabaseHealth).toHaveBeenCalledTimes(1));
    expect(onRepairDatabaseHealth.mock.results[0]?.value).toBe(repairAnswer.promise);
    await act(async () => {
      repairAnswer.resolve({
        nextSnapshot: snapshotWith(),
        repairsApplied: ['Relinked two orphaned parents', 'Cleared a circular sire link'],
        reportBefore: unhealthyReport,
        reportAfter: healthyReport,
      });
      await repairAnswer.promise;
    });
    expect(screen.getByText(/All Clear/i)).toBeTruthy();
    expect(screen.getByText(/Applied 2 safe repair\(s\)/i)).toBeTruthy();
    expect(screen.getByText(/Relinked two orphaned parents/i)).toBeTruthy();
  });

  it('runs rung 1 and rung 2 safe actions and reports failures without a success line', async () => {
    const onPurgeCorruptedCaches = vi.fn<
      (options: { downloadBackupFirst: boolean; rebuildLocalDb: boolean }) => Promise<{
        cachesCleared: number;
        serviceWorkersUnregistered: number;
        backupFilename: string | null;
        backupFailed?: boolean;
      }>
    >(async () => ({
      cachesCleared: 2,
      serviceWorkersUnregistered: 1,
      backupFilename: 'pedigree-backup-2026.zip',
      backupFailed: false,
    }));
    renderPanel({ onPurgeCorruptedCaches });

    const rungTitles = screen.getAllByText(/^Rung [1-4] —/).map((el) => el.textContent?.slice(0, 6));
    expect(rungTitles).toEqual(['Rung 1', 'Rung 2', 'Rung 3', 'Rung 4']);
    expect(screen.getByRole('button', { name: /Clear old app files/i }).className).toContain(
      'min-h-[44px]'
    );
    expect(screen.getByRole('button', { name: /Clear caches/i }).className).toContain(
      'min-h-[44px]'
    );

    const purgeAnswer = deferred<Awaited<ReturnType<typeof onPurgeCorruptedCaches>>>();
    onPurgeCorruptedCaches.mockReturnValueOnce(purgeAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Clear caches/i }));
    await waitFor(() =>
      expect(onPurgeCorruptedCaches).toHaveBeenCalledWith({
        downloadBackupFirst: true,
        rebuildLocalDb: false,
      })
    );
    await act(async () => {
      purgeAnswer.resolve({
        cachesCleared: 2,
        serviceWorkersUnregistered: 1,
        backupFilename: 'pedigree-backup-2026.zip',
        backupFailed: false,
      });
      await purgeAnswer.promise;
    });
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(
        /Cleared 2 cache\(s\).*Backup: pedigree-backup-2026\.zip/i
      )
    );

    mocks.state.quota = 'blocked';
    fireEvent.click(screen.getByRole('button', { name: /Clear caches/i }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Low space|Free space is too low/i));
    expect(onPurgeCorruptedCaches).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('status')).toBeNull();

    mocks.state.quota = 'ok';
    onPurgeCorruptedCaches.mockResolvedValueOnce({
      cachesCleared: 1,
      serviceWorkersUnregistered: 0,
      backupFilename: null,
      backupFailed: true,
    });
    fireEvent.click(screen.getByRole('button', { name: /Clear caches/i }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/safety copy failed/i));
    expect(screen.queryByRole('status')).toBeNull();

    onPurgeCorruptedCaches.mockRejectedValueOnce(new Error('Cache purge failed.'));
    fireEvent.click(screen.getByRole('button', { name: /Clear caches/i }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Cache purge failed.'));
  });

  it('never shows a rung 1 success banner when old app files clear without a safety copy', async () => {
    const onPurgeCorruptedCaches = vi.fn(async () => ({
      cachesCleared: 2,
      serviceWorkersUnregistered: 1,
      backupFilename: null,
      backupFailed: true,
    }));
    renderPanel({ onPurgeCorruptedCaches });
    fireEvent.click(screen.getByRole('button', { name: /Clear old app files/i }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/safety copy failed/i));
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(/Old app files cleared\./i)).toBeNull();
  });

  it('blocks Rung 3 without a verified backup, and never shows success when the backup step fails', async () => {
    const onPurgeCorruptedCaches = vi.fn(async () => ({
      cachesCleared: 3,
      serviceWorkersUnregistered: 1,
      backupFilename: null,
      backupFailed: false,
    }));
    const onCreateVerifiedPreUpgradeBackup = vi.fn<
      () => Promise<{ verified: boolean; checksumSha256: string; fileName: string } | null>
    >(async () => ({
      verified: true,
      checksumSha256: 'a'.repeat(64),
      fileName: 'pedigree-pre-upgrade-backup-test.json',
    }));
    renderPanel({ onPurgeCorruptedCaches, onCreateVerifiedPreUpgradeBackup });

    const phraseInput = screen.getByLabelText(/Type REBUILD DB to confirm/i);
    expect(phraseInput.getAttribute('autoCorrect')).toBe('off');
    expect(phraseInput.getAttribute('autoCapitalize')).toBe('none');
    expect(phraseInput.getAttribute('spellCheck')).toBe('false');
    expect(phraseInput.className).toContain('min-h-[44px]');

    const rebuildButton = screen.getByRole('button', { name: /Rebuild local database/i });
    fireEvent.change(phraseInput, {
      target: { value: DESTRUCTIVE_CONFIRM_PHRASES.rebuild_local_db },
    });
    expect(rebuildButton.hasAttribute('disabled')).toBe(true);
    fireEvent.click(rebuildButton);
    expect(onPurgeCorruptedCaches).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Verify backup/i }));
    await waitFor(() => expect(onCreateVerifiedPreUpgradeBackup).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(
        /Verified backup: pedigree-pre-upgrade-backup-test\.json/i
      )
    );
    expect(rebuildButton.hasAttribute('disabled')).toBe(false);
    fireEvent.click(rebuildButton);
    await waitFor(() =>
      expect(onPurgeCorruptedCaches).toHaveBeenCalledWith({
        downloadBackupFirst: false,
        rebuildLocalDb: true,
      })
    );
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(
        /Local database rebuilt\. Verified backup: pedigree-pre-upgrade-backup-test\.json/i
      )
    );
    expect(screen.queryByRole('alert')).toBeNull();

    onCreateVerifiedPreUpgradeBackup.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: /Verify backup/i }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Backup not verified/i));
    fireEvent.change(phraseInput, {
      target: { value: DESTRUCTIVE_CONFIRM_PHRASES.rebuild_local_db },
    });
    expect(rebuildButton.hasAttribute('disabled')).toBe(true);
    fireEvent.click(screen.getByRole('checkbox', { name: /I have no verified backup/i }));
    expect(rebuildButton.hasAttribute('disabled')).toBe(false);
    onPurgeCorruptedCaches.mockResolvedValueOnce({
      cachesCleared: 3,
      serviceWorkersUnregistered: 1,
      backupFilename: null,
      backupFailed: true,
    });
    fireEvent.click(rebuildButton);
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(/safety backup failed/i)
    );
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(/Retained /)).toBeNull();
  });

  it('stops a Rung 3 rebuild when space is short unless the keeper also chooses no backup copy', async () => {
    const onPurgeCorruptedCaches = vi.fn(async () => ({
      cachesCleared: 2,
      serviceWorkersUnregistered: 1,
      backupFilename: null,
      backupFailed: false,
    }));
    renderPanel({
      onPurgeCorruptedCaches,
      onCreateVerifiedPreUpgradeBackup: vi.fn<
        () => Promise<{ verified: boolean; checksumSha256: string; fileName: string } | null>
      >(async () => null),
    });
    mocks.state.quota = 'blocked';
    fireEvent.change(screen.getByLabelText(/Type REBUILD DB to confirm/i), {
      target: { value: DESTRUCTIVE_CONFIRM_PHRASES.rebuild_local_db },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: /I have no verified backup/i }));
    const rebuildButton = screen.getByRole('button', { name: /Rebuild local database/i });
    expect(rebuildButton.hasAttribute('disabled')).toBe(false);
    fireEvent.click(rebuildButton);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Low space|Free space is too low/i));
    expect(onPurgeCorruptedCaches).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).toBeNull();

    fireEvent.click(screen.getByRole('checkbox', { name: /Proceed without a backup copy/i }));
    fireEvent.click(rebuildButton);
    await waitFor(() =>
      expect(onPurgeCorruptedCaches).toHaveBeenCalledWith({
        downloadBackupFirst: false,
        rebuildLocalDb: true,
      })
    );
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(/rebuilt without a backup copy/i)
    );
  });

  it('keeps Rung 3 blocked when a verified backup check is not available', async () => {
    const onPurgeCorruptedCaches = vi.fn(async () => ({
      cachesCleared: 3,
      serviceWorkersUnregistered: 1,
      backupFilename: null,
    }));
    renderPanel({ onPurgeCorruptedCaches });
    fireEvent.click(screen.getByRole('button', { name: /Verify backup/i }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(/No verified backup check/i)
    );
    fireEvent.change(screen.getByLabelText(/Type REBUILD DB to confirm/i), {
      target: { value: DESTRUCTIVE_CONFIRM_PHRASES.rebuild_local_db },
    });
    expect(
      screen.getByRole('button', { name: /Rebuild local database/i }).hasAttribute('disabled')
    ).toBe(true);
    expect(onPurgeCorruptedCaches).not.toHaveBeenCalled();
  });

  it('places Rung 4 start-over with a plain typed confirmation', async () => {
    renderPanel();
    expect(screen.getByText('Rung 4 — Start over (factory reset)')).toBeTruthy();
    await screen.findByTestId('maintenance-factory-reset');
    fireEvent.click(screen.getByRole('button', { name: /Erase everything in this browser/i }));
    const input = screen.getByPlaceholderText(DESTRUCTIVE_CONFIRM_PHRASES.erase_everything);
    expect(input.getAttribute('autoCorrect')).toBe('off');
    expect(input.getAttribute('autoCapitalize')).toBe('none');
    expect(input.getAttribute('spellCheck')).toBe('false');
    expect(input.className).toContain('min-h-[44px]');
  });

  it('honours the visibleSections and collapsible props', () => {
    const onToggleExpanded = vi.fn();
    const { rerender } = renderPanel({
      visibleSections: 'maintenance',
      collapsible: true,
      expanded: false,
      onToggleExpanded,
    });

    expect(screen.queryByRole('button', { name: /Inspect Captured Logs/i })).toBeNull();
    expect(screen.getByText(/Device Storage, Photo Space & Cache Recovery/i)).toBeTruthy();

    const toggle = screen.getByRole('button', { expanded: false });
    fireEvent.click(toggle);
    expect(onToggleExpanded).toHaveBeenCalledTimes(1);

    rerender(
      <DiagnosticsAndSupportPanel
        snapshot={snapshotWith()}
        onScanDatabaseHealth={async () => healthyReport}
        onRepairDatabaseHealth={vi.fn(async () => null)}
        onResetDatabaseConnection={vi.fn(async () => undefined)}
        onPurgeCorruptedCaches={vi.fn(async () => ({
          cachesCleared: 0,
          serviceWorkersUnregistered: 0,
          backupFilename: null,
        }))}
        visibleSections="logs-and-support"
        collapsible={false}
      />
    );

    expect(screen.getByRole('button', { name: /Inspect Captured Logs/i })).toBeTruthy();
    expect(screen.queryByText(/Photo Space & Orphan Attachment Pruner/i)).toBeNull();
  });
});
