import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it, vi } from 'vitest';
import { buildFullPredefinedSampleSnapshot } from '../sampleData';
import { buildSupportBundleZipArchive } from '../supportBundle';
import type { DiagnosticLogEntry, DiagnosticSummary } from '../supportBundle';
import {
  buildErrorLogsJson,
  buildSupportMailtoHref,
  formatSupportReportText,
} from '../supportBundleText';

function collectCoreTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      out.push(...collectCoreTsFiles(full));
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe('src/domain/ isolation & supportBundle', () => {
  it('enforces zero upward imports from src/domain/ into storage/, hooks/, components/, or utils/', () => {
    const coreDir = resolve(process.cwd(), 'src/domain');
    const files = collectCoreTsFiles(coreDir);
    expect(files.length).toBeGreaterThan(10);

    const forbiddenImportPattern =
      /(?:from|import)\s+['"][^'"]*(?:\/storage\/|\/hooks\/|\/components\/|\/utils\/)['"]/g;
    const violations: string[] = [];

    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      const matches = content.match(forbiddenImportPattern);
      if (matches && matches.length > 0) {
        violations.push(`${file}: ${matches.join(', ')}`);
      }
    }

    expect(violations).toEqual([]);
  });

  it('builds diagnostic text report, JSON log payload, mailto link, and ZIP archive purely in core', async () => {
    const snapshot = buildFullPredefinedSampleSnapshot();
    const summary: DiagnosticSummary = {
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
        heapPercent: 1.2,
        deviceMemoryGb: 8,
      },
      config: {
        verboseEnabled: true,
        retentionDays: 7,
        supportEmail: '',
      },
      sessionId: 'sess-test',
      userAgent: 'Vitest',
      platformInfo: '1280x800 @1x · 8 cores',
    };
    const entries: DiagnosticLogEntry[] = [
      {
        id: 'log-1',
        timestampIso: '2026-11-18T12:00:00.000Z',
        timestampMs: 1795003200000,
        sessionId: 'sess-test',
        level: 'error',
        category: 'storage',
        route: 'settings',
        message: 'Sample diagnostic event',
      },
    ];

    const reportText = formatSupportReportText(entries, summary, snapshot);
    expect(reportText).toContain('Sample diagnostic event');
    expect(reportText).toContain('Errors/Fatal: 1');

    const logsJson = JSON.parse(buildErrorLogsJson(entries, summary, snapshot)) as {
      format: string;
      entries: DiagnosticLogEntry[];
    };
    expect(logsJson.format).toBe('pedigree-diagnostics-v1');
    expect(logsJson.entries).toHaveLength(1);

    const zipResult = await buildSupportBundleZipArchive({
      entries,
      summary,
      snapshot,
      includeData: true,
      includePhotos: false,
    });
    expect(zipResult.bytes.byteLength).toBeGreaterThan(100);
    expect(zipResult.includedData).toBe(true);
    expect(zipResult.includedPhotos).toBe(false);

    const mailto = buildSupportMailtoHref({
      recipientEmail: 'support@example.com',
      filename: zipResult.filename,
      summary,
      includedData: true,
      includedPhotos: false,
    });
    expect(mailto).toContain('mailto:support%40example.com');
  });

  it('opens an unaddressed draft while no support address is configured', () => {
    const summary: DiagnosticSummary = {
      totalEntries: 0,
      errorCount: 0,
      memoryWarningCount: 0,
      crashCount: 0,
      oldestEntryIso: null,
      newestEntryIso: null,
      currentMemory: {
        usedHeapBytes: null,
        totalHeapBytes: null,
        heapLimitBytes: null,
        heapPercent: null,
        deviceMemoryGb: null,
      },
      config: { verboseEnabled: true, retentionDays: 7, supportEmail: '' },
      sessionId: 'sess-test',
      userAgent: 'vitest',
      platformInfo: 'test',
    };

    const mailto = buildSupportMailtoHref({
      recipientEmail: '',
      filename: 'pedigree-error-logs-2026-11-30.zip',
      summary,
      includedData: false,
      includedPhotos: false,
    });

    expect(mailto.startsWith('mailto:?subject=')).toBe(true);
    expect(decodeURIComponent(mailto)).toContain('add the support address you were given');
  });

  it('puts the keeper action in the TXT, JSON, ZIP and logs-only ZIP reports, and says Not given when empty', async () => {
    const summary: DiagnosticSummary = {
      totalEntries: 1,
      errorCount: 0,
      memoryWarningCount: 0,
      crashCount: 0,
      oldestEntryIso: '2026-11-30T00:00:00.000Z',
      newestEntryIso: '2026-11-30T00:00:00.000Z',
      currentMemory: {
        usedHeapBytes: null,
        totalHeapBytes: null,
        heapLimitBytes: null,
        heapPercent: null,
        deviceMemoryGb: null,
      },
      config: { verboseEnabled: true, retentionDays: 7, supportEmail: '' },
      sessionId: 'sess-action',
      userAgent: 'vitest',
      platformInfo: 'test',
    };
    const entries: DiagnosticLogEntry[] = [
      {
        id: 'log-action',
        timestampIso: '2026-11-30T00:00:00.000Z',
        timestampMs: 1795003200000,
        sessionId: 'sess-action',
        level: 'error',
        category: 'runtime',
        route: 'herd',
        message: 'Something failed',
      },
    ];
    const action = 'Adding a new rabbit and saving it';

    const txt = formatSupportReportText(entries, summary, null, null, undefined, action);
    expect(txt).toContain('What you were doing:');
    expect(txt).toContain(action);

    const json = JSON.parse(buildErrorLogsJson(entries, summary, null, undefined, action)) as {
      whatYouWereDoing: string;
    };
    expect(json.whatYouWereDoing).toBe(action);

    for (const includeData of [true, false]) {
      const zipResult = await buildSupportBundleZipArchive({
        entries,
        summary,
        snapshot: includeData ? buildFullPredefinedSampleSnapshot() : null,
        includeData,
        includePhotos: false,
        keeperAction: action,
      });
      const files = unzipSync(zipResult.bytes);
      const zipTxt = strFromU8(files['diagnostics/support-report.txt']);
      const zipJson = JSON.parse(strFromU8(files['diagnostics/error-logs.json'])) as {
        whatYouWereDoing: string;
      };
      expect(zipTxt).toContain('What you were doing:');
      expect(zipTxt).toContain(action);
      expect(zipJson.whatYouWereDoing).toBe(action);
    }

    const blankTxt = formatSupportReportText(entries, summary, null, null, undefined, '   ');
    expect(blankTxt).toContain('What you were doing: Not given');
    const blankJson = JSON.parse(buildErrorLogsJson(entries, summary, null, undefined, '')) as {
      whatYouWereDoing: string;
    };
    expect(blankJson.whatYouWereDoing).toBe('Not given');
  });

  it('ships only the newest bundle-sized slice of a long log', () => {
    const summary: DiagnosticSummary = {
      totalEntries: 250,
      errorCount: 250,
      memoryWarningCount: 0,
      crashCount: 0,
      oldestEntryIso: '2026-11-01T00:00:00.000Z',
      newestEntryIso: '2026-11-30T00:00:00.000Z',
      currentMemory: {
        usedHeapBytes: null,
        totalHeapBytes: null,
        heapLimitBytes: null,
        heapPercent: null,
        deviceMemoryGb: null,
      },
      config: { verboseEnabled: true, retentionDays: 14, supportEmail: '' },
      sessionId: 'sess-cap',
      userAgent: 'vitest',
      platformInfo: 'test',
    };
    const entries: DiagnosticLogEntry[] = Array.from({ length: 250 }, (_, i) => ({
      id: `log-${i}`,
      timestampIso: '2026-11-30T00:00:00.000Z',
      timestampMs: 1795003200000 - i,
      sessionId: 'sess-cap',
      level: 'error' as const,
      category: 'storage' as const,
      route: 'settings',
      message: `entry ${i}`,
    }));

    const logsJson = JSON.parse(buildErrorLogsJson(entries, summary)) as {
      entries: DiagnosticLogEntry[];
    };
    expect(logsJson.entries).toHaveLength(200);
    expect(logsJson.entries[0].message).toBe('entry 0');
    expect(logsJson.entries.some((e) => e.message === 'entry 249')).toBe(false);
  });

  it('stamps the app version and running build into every downloaded report', async () => {
    const summary: DiagnosticSummary = {
      totalEntries: 1,
      errorCount: 1,
      memoryWarningCount: 0,
      crashCount: 0,
      oldestEntryIso: '2026-12-18T12:00:00.000Z',
      newestEntryIso: '2026-12-18T12:00:00.000Z',
      currentMemory: {
        usedHeapBytes: null,
        totalHeapBytes: null,
        heapLimitBytes: null,
        heapPercent: null,
        deviceMemoryGb: null,
      },
      config: { verboseEnabled: true, retentionDays: 7, supportEmail: '' },
      sessionId: 'sess-build',
      userAgent: 'vitest',
      platformInfo: 'test',
    };
    const entries: DiagnosticLogEntry[] = [
      {
        id: 'log-build',
        timestampIso: '2026-12-18T12:00:00.000Z',
        timestampMs: 1795003200000,
        sessionId: 'sess-build',
        level: 'error',
        category: 'runtime',
        route: 'settings',
        message: 'Report build identity',
      },
    ];
    const buildInfo = {
      appVersion: '0.1.0-alpha.3',
      commit: '57e7eb4e',
      entry: 'index-DYPudGxk.js',
    };

    const reportText = formatSupportReportText(entries, summary, null, undefined, buildInfo);
    expect(reportText).toContain('App Version:        0.1.0-alpha.3');
    expect(reportText).toContain(
      'Build Stamp:        commit=57e7eb4e · entry=index-DYPudGxk.js'
    );

    const logsJson = JSON.parse(buildErrorLogsJson(entries, summary, null, buildInfo)) as {
      appVersion: string;
      buildStamp: { commit: string; entry: string };
    };
    expect(logsJson.appVersion).toBe('0.1.0-alpha.3');
    expect(logsJson.buildStamp).toEqual({ commit: '57e7eb4e', entry: 'index-DYPudGxk.js' });

    const snapshot = buildFullPredefinedSampleSnapshot();
    for (const includeData of [false, true]) {
      const archive = await buildSupportBundleZipArchive({
        entries,
        summary,
        snapshot: includeData ? snapshot : null,
        includeData,
        includePhotos: false,
        buildInfo,
      });
      const members = unzipSync(archive.bytes);
      const zippedText = strFromU8(members['diagnostics/support-report.txt']);
      const zippedJson = JSON.parse(strFromU8(members['diagnostics/error-logs.json'])) as {
        appVersion: string;
        buildStamp: { commit: string; entry: string };
      };
      expect(zippedText).toContain('App Version:        0.1.0-alpha.3');
      expect(zippedText).toContain(
        'Build Stamp:        commit=57e7eb4e · entry=index-DYPudGxk.js'
      );
      expect(zippedJson.appVersion).toBe('0.1.0-alpha.3');
      expect(zippedJson.buildStamp).toEqual({
        commit: '57e7eb4e',
        entry: 'index-DYPudGxk.js',
      });
    }
  });

  it('redacts contact details and paths before a log leaves the device', () => {
    const summary: DiagnosticSummary = {
      totalEntries: 1,
      errorCount: 1,
      memoryWarningCount: 0,
      crashCount: 0,
      oldestEntryIso: '2026-11-30T00:00:00.000Z',
      newestEntryIso: '2026-11-30T00:00:00.000Z',
      currentMemory: {
        usedHeapBytes: null,
        totalHeapBytes: null,
        heapLimitBytes: null,
        heapPercent: null,
        deviceMemoryGb: null,
      },
      config: { verboseEnabled: true, retentionDays: 7, supportEmail: '' },
      sessionId: 'sess-redact',
      userAgent: 'vitest',
      platformInfo: 'test',
    };
    const entries: DiagnosticLogEntry[] = [
      {
        id: 'log-redact',
        timestampIso: '2026-11-30T00:00:00.000Z',
        timestampMs: 1795003200000,
        sessionId: 'sess-redact',
        level: 'error',
        category: 'storage',
        route: 'settings',
        message: 'Failed for breeder@example.com at /Users/example/Pedigree/herd.db, call (555) 123-4567',
        stack: 'at run (/home/example/src/app.ts:12:3)',
      },
    ];

    // Pin the clock: the bundle stamps `exportedAtIsoUtc`, and a millisecond value ending in the
    // phone fragment below failed this assertion in about one run in a thousand.
    let text: string;
    vi.useFakeTimers({ now: new Date('2026-11-30T00:00:00.000Z') });
    try {
      text = buildErrorLogsJson(entries, summary);
    } finally {
      vi.useRealTimers();
    }
    expect(text).not.toContain('breeder@example.com');
    expect(text).not.toContain('/Users/example');
    expect(text).not.toContain('/home/example');
    expect(text).not.toContain('555');
    expect(text).toContain('[email redacted]');
    expect(text).toContain('[path redacted]');
    // Ids and timings are what make a bundle readable, so they are deliberately kept.
    expect(text).toContain('log-redact');
    expect(text).toContain('1795003200000');
  });
});
