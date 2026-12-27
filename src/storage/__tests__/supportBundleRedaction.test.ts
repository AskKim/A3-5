/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves a support bundle cannot carry an address book, a phone number, a
 * computer's folder layout or a passphrase out of the device, while the diagnostics stay useful.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Support-bundle redaction (`src/storage/__tests__/supportBundleRedaction.test.ts`).
 *
 * The bundle leaves the device by e-mail, so `diagnostics/support-report.txt` and
 * `diagnostics/error-logs.json` are checked as the recipient receives them: the ZIP is opened and
 * both members are scanned for the raw values that went in. A second case pins what must survive
 * redaction — an ISO timestamp, the route, the byte sizes and the summary header — because a rule
 * that eats the evidence is as useless as no rule at all.
 *
 * Scope: the opt-in `pedigree-backup.json` copy is the user's own export and is deliberately not
 * redacted; these cases build without it (`includeData: false`) so the contract stays about the
 * diagnostics members.
 */

import { describe, expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { buildSupportBundleZipArchive } from '../../domain/supportBundle';
import type { DiagnosticLogEntry, DiagnosticSummary } from '../../domain/supportBundle';
import {
  buildErrorLogsJson,
  formatSupportReportText,
  redactSensitiveText,
} from '../../domain/supportBundleText';

const SUMMARY: DiagnosticSummary = {
  totalEntries: 1,
  errorCount: 1,
  memoryWarningCount: 0,
  crashCount: 0,
  oldestEntryIso: '2026-11-18T12:00:00.000Z',
  newestEntryIso: '2026-11-18T12:00:00.000Z',
  currentMemory: {
    usedHeapBytes: 12 * 1024 * 1024,
    totalHeapBytes: 24 * 1024 * 1024,
    heapLimitBytes: 1024 * 1024 * 1024,
    heapPercent: 42,
    deviceMemoryGb: 8,
  },
  config: { verboseEnabled: true, retentionDays: 7, supportEmail: 'support@example.org' },
  sessionId: 'sess-redaction',
  userAgent: 'Mozilla/5.0 (Linux; Android 14) keeper@example.com',
  platformInfo: '1280x800 @1x · 8 cores',
};

function hostileEntry(): DiagnosticLogEntry {
  return {
    id: 'log-redact-1',
    timestampIso: '2026-11-18T12:00:00.000Z',
    timestampMs: 1_795_003_200_000,
    sessionId: 'sess-redaction',
    level: 'error',
    category: 'storage',
    route: '/settings/backup',
    message: 'Restore refused for breeder@example.com — call +1 (555) 123-4567',
    details:
      'Opened /Users/example/Documents/herd.db and C:\\Users\\Example\\AppData\\herd.db before failing',
    stack:
      'Error: cannot read /data/user/0/org.askkim.pedigree/files/herd.sqlite\n    at file:///android_asset/www/assets/app.js:1:1',
    componentStack: 'passphrase=hunter2 password: "s3cret-value" apiKey=abc123token',
  };
}

function hostileSnapshot() {
  const snapshot = makeCompactSampleSnapshot();
  return {
    ...snapshot,
    settings: {
      ...snapshot.settings,
      workspaceName: 'Riverbend Warren',
      breederName: 'keeper@example.com',
    },
  };
}

async function diagnosticsMembers(includeData: boolean): Promise<{
  report: string;
  logs: string;
}> {
  const result = await buildSupportBundleZipArchive({
    entries: [hostileEntry()],
    summary: SUMMARY,
    snapshot: hostileSnapshot(),
    includeData,
    includePhotos: false,
  });
  const files = unzipSync(result.bytes);
  const report = files['diagnostics/support-report.txt'];
  const logs = files['diagnostics/error-logs.json'];
  const reportText = strFromU8(report);
  const logsText = strFromU8(logs);
  expect(reportText, 'support-report.txt must carry the report heading').toContain(
    'Pedigree — Crash & Diagnostic Support Report'
  );
  expect(JSON.parse(logsText)).toMatchObject({
    format: 'pedigree-diagnostics-v1',
    entries: [expect.objectContaining({ id: 'log-redact-1' })],
  });
  return { report: reportText, logs: logsText };
}

const LEAKS = [
  'breeder@example.com',
  'keeper@example.com',
  '555) 123-4567',
  '/Users/example',
  'C:\\Users\\Example',
  '/data/user/0/org.askkim.pedigree',
  'file:///android_asset',
  'hunter2',
  's3cret-value',
  'abc123token',
];

describe('support bundle redaction', () => {
  it('exports no e-mail address, phone number, absolute path or secret into either diagnostics member', async () => {
    const { report, logs } = await diagnosticsMembers(false);

    for (const leak of LEAKS) {
      expect(report, `support-report.txt leaked ${leak}`).not.toContain(leak);
      expect(logs, `error-logs.json leaked ${leak}`).not.toContain(leak);
    }

    for (const marker of [
      '[email redacted]',
      '[phone redacted]',
      '[path redacted]',
      '[secret redacted]',
    ]) {
      expect(report).toContain(marker);
      expect(logs).toContain(marker);
    }
  });

  it('ships only redacted diagnostics in the default report ZIP, with no workspace name, breeder name, herd records or photos', async () => {
    const snapshot = hostileSnapshot();
    snapshot.settings = {
      ...snapshot.settings,
      workspaceName: 'Riverbend Warren',
      breederName: 'Breeder Wren Hollow',
    };
    const entry: DiagnosticLogEntry = {
      ...hostileEntry(),
      message: 'Restore failed for Riverbend Warren (Breeder Wren Hollow)',
    };
    const result = await buildSupportBundleZipArchive({
      entries: [entry],
      summary: {
        ...SUMMARY,
        userAgent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
        platformInfo: '1024x659 @1x · 12 cores · 32GB RAM',
      },
      snapshot,
      includeData: false,
      includePhotos: false,
    });
    const files = unzipSync(result.bytes);
    expect(Object.keys(files).sort()).toEqual([
      'diagnostics/error-logs.json',
      'diagnostics/support-report.txt',
    ]);
    const report = strFromU8(files['diagnostics/support-report.txt']);
    const logs = strFromU8(files['diagnostics/error-logs.json']);

    for (const privateValue of [
      'Riverbend Warren',
      'Breeder Wren Hollow',
      'Copper Creek Red Baron',
      'NZR101',
      'workspaceName',
      'breederName',
      'animalCount',
      'photoCount',
      'speciesBreakdown',
      '1024x659',
      '12 cores',
      '32GB RAM',
      'Mozilla/5.0',
      'Chrome/158',
      'pedigree-backup.json',
      'records/animals.csv',
      'photos/',
    ]) {
      expect(report, `support-report.txt leaked ${privateValue}`).not.toContain(privateValue);
      expect(logs, `error-logs.json leaked ${privateValue}`).not.toContain(privateValue);
    }

    expect(report).toContain('Privacy Note:');
    expect(report).toContain('Chrome 158 on Windows');
    expect(result.includedData).toBe(false);
    expect(result.includedPhotos).toBe(false);
    const parsed = JSON.parse(logs) as {
      appState?: Record<string, unknown>;
      summary?: Record<string, unknown>;
    };
    expect(parsed.appState?.workspaceName).toBeUndefined();
    expect(parsed.appState?.breederName).toBeUndefined();
    expect(parsed.summary?.userAgent).toBeUndefined();
    expect(parsed.summary?.platformInfo).toBeUndefined();
  });

  it('keeps the evidence: timestamps, route, sizes and header survive redaction', async () => {
    const { report, logs } = await diagnosticsMembers(false);

    expect(report).toContain('2026-11-18T12:00:00.000Z');
    expect(report).toContain('route=/settings/backup');
    expect(report).toContain('Restore refused for [email redacted]');
    expect(report).toContain('Errors/Fatal: 1');
    expect(report).toContain('JS Heap Memory:');

    const parsed = JSON.parse(logs) as {
      format: string;
      entries: DiagnosticLogEntry[];
      summary: DiagnosticSummary;
    };
    expect(parsed.format).toBe('pedigree-diagnostics-v1');
    expect(parsed.entries).toHaveLength(1);
    expect(parsed.entries[0].timestampIso).toBe('2026-11-18T12:00:00.000Z');
    expect(parsed.entries[0].route).toBe('/settings/backup');
    expect(parsed.entries[0].level).toBe('error');
    expect(parsed.summary.sessionId).toBe('sess-redaction');
    expect(parsed.summary.config.supportEmail).toBe('support@example.org');
  });

  it('leaves workspace and breeder names out of exported diagnostics and app state', async () => {
    const { report, logs } = await diagnosticsMembers(false);
    const parsed = JSON.parse(logs) as {
      appState: Record<string, unknown>;
    };

    expect(parsed.appState).not.toHaveProperty('workspaceName');
    expect(parsed.appState).not.toHaveProperty('breederName');
    expect(parsed.appState).not.toHaveProperty('animalCount');
    expect(parsed.appState).not.toHaveProperty('photoCount');
    expect(report).not.toContain('Riverbend Warren');
    expect(logs).not.toContain('Riverbend Warren');
    expect(report).not.toContain('Copper Creek Red Baron');
    expect(logs).not.toContain('Copper Creek Red Baron');
  });

  it('applies the same rules to the text report and the JSON payload', () => {
    const entry = hostileEntry();
    const report = formatSupportReportText([entry], SUMMARY, null);
    const logs = buildErrorLogsJson([entry], SUMMARY, null);

    expect(report).toContain('[phone redacted]');
    expect(logs).toContain('[path redacted]');
    expect(report).not.toContain('hunter2');
    expect(logs).not.toContain('hunter2');
  });

  it('leaves ordinary diagnostic text untouched and keeps a 13-digit epoch id intact', () => {
    expect(redactSensitiveText('QuotaExceededError after 3 retries in 1200ms')).toBe(
      'QuotaExceededError after 3 retries in 1200ms'
    );
    expect(redactSensitiveText('entry 1795003200000 survived')).toBe('entry 1795003200000 survived');
    expect(redactSensitiveText('variant=thumb-2048 bytes=1048576')).toBe(
      'variant=thumb-2048 bytes=1048576'
    );
  });
});
