/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Packs the logs, and optionally a copy of your data, into one file you can send for support.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Support Bundle Exporter (.ZIP with Logs + Optional Copy of User Workspace Data) & Email/Share Helper.
 *
 * Packages:
 * - `diagnostics/support-report.txt`: Human-readable device, memory, quota & crash summary
 * - `diagnostics/error-logs.json`: Complete verbose structured log history within retention window
 * - Optional copy of user data (`pedigree-backup.json` + optional `photos/...`) placed at archive
 *   root so maintainers can inspect reports AND 1-click restore the exact workspace into
 *   The Free Pedigree Project to reproduce issues.
 */

import { strToU8, zipSync, Zippable } from 'fflate';
import { buildCompleteBackupZipFiles } from './backupArchive';
import { formatByteSizePure } from './imageOptimizationSpec';
import { countOpenTasks, WorkspaceSnapshot, nowIsoUtc } from './models';
import { exportWorkspaceBackupJson, formatTimestampedBackupSlug } from './syncAndExports';

export type DiagnosticLogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export type DiagnosticCategory =
  | 'runtime'
  | 'promise'
  | 'react'
  | 'memory'
  | 'storage'
  | 'media'
  | 'lifecycle'
  | 'console';

export interface MemorySample {
  usedHeapBytes: number | null;
  totalHeapBytes: number | null;
  heapLimitBytes: number | null;
  heapPercent: number | null;
  deviceMemoryGb: number | null;
  storageUsageBytes?: number;
  storageQuotaBytes?: number;
}

export interface DiagnosticLogEntry {
  id: string;
  timestampIso: string;
  timestampMs: number;
  sessionId: string;
  level: DiagnosticLogLevel;
  category: DiagnosticCategory;
  route: string;
  message: string;
  stack?: string;
  componentStack?: string;
  details?: string;
  memory?: MemorySample;
}

export type LogRetentionDays = 3 | 7 | 14;

export interface DiagnosticConfig {
  verboseEnabled: boolean;
  retentionDays: LogRetentionDays;
  supportEmail: string;
}

export interface DiagnosticSummary {
  totalEntries: number;
  errorCount: number;
  memoryWarningCount: number;
  crashCount: number;
  oldestEntryIso: string | null;
  newestEntryIso: string | null;
  currentMemory: MemorySample;
  config: DiagnosticConfig;
  sessionId: string;
  userAgent: string;
  platformInfo: string;
}

// Kept literal on purpose: importing upgradeGate here splits it out of the boot chunk and adds
// a boot chunk; releaseReadiness.test.ts pins this to package.json / CURRENT_APP_VERSION.
const REPORT_APP_VERSION = '0.1.0-alpha.3';

export interface DiagnosticBuildInfo {
  /** App version the running bundle carries. */
  appVersion: string;
  /** Commit label compiled into this bundle, same stamp as /build.json. */
  commit: string;
  /** Entry module the document booted from, e.g. `index-DYPudGxk.js`. */
  entry: string;
}

function compiledBuildCommit(): string {
  const stamped = import.meta.env?.VITE_BUILD_COMMIT;
  return typeof stamped === 'string' && stamped.trim().length > 0 ? stamped.trim() : 'unknown';
}

function resolveDiagnosticBuildInfo(
  buildInfo?: Partial<DiagnosticBuildInfo>
): DiagnosticBuildInfo {
  const appVersion = buildInfo?.appVersion?.trim() || REPORT_APP_VERSION;
  const commit = buildInfo?.commit?.trim() || compiledBuildCommit();
  const entry = buildInfo?.entry?.trim() || 'unknown';
  return { appVersion, commit, entry };
}

export interface SupportBundleBuildResult {
  bytes: Uint8Array;
  filename: string;
  logCount: number;
  includedData: boolean;
  includedPhotos: boolean;
  animalCount: number;
  photoCount: number;
}

interface CompactAppStateSummary {
  workspaceName: string;
  breederName: string;
  themeMode: string;
  preferredUnit: string;
  defaultSpecies: string;
  pinnedLandingSpecies: string;
  defaultGenerations: number;
  imageOptimizationPreset: string;
  speciesCount: number;
  animalCount: number;
  photoCount: number;
  totalPhotoStoredBytes: number;
  breedingCount: number;
  openTaskCount: number;
  cageCount: number;
  careLogCount: number;
  showCount: number;
  speciesBreakdown: Array<{ name: string; animals: number; breedings: number }>;
}

function buildCompactAppStateSummary(
  snapshot?: WorkspaceSnapshot | null
): CompactAppStateSummary | null {
  if (!snapshot) return null;
  const photos = snapshot.animalPhotos ?? [];
  return {
    workspaceName: snapshot.settings.workspaceName,
    breederName: snapshot.settings.breederName,
    themeMode: snapshot.settings.themeMode,
    preferredUnit: snapshot.settings.preferredUnit,
    defaultSpecies: snapshot.settings.defaultSpecies,
    pinnedLandingSpecies: snapshot.settings.pinnedLandingSpecies || '(Home Screen)',
    defaultGenerations: snapshot.settings.defaultGenerations,
    imageOptimizationPreset: snapshot.settings.imageOptimizationPreset || 'balanced',
    speciesCount: snapshot.speciesProfiles.length,
    animalCount: snapshot.animals.length,
    photoCount: photos.length,
    totalPhotoStoredBytes: photos.reduce((sum, p) => sum + (p.storedBytes || 0), 0),
    breedingCount: snapshot.breedings.length,
    openTaskCount: countOpenTasks(snapshot.tasks),
    cageCount: snapshot.cages.length,
    careLogCount: snapshot.careLogs.length,
    showCount: snapshot.shows.length,
    speciesBreakdown: snapshot.speciesProfiles.map((sp) => {
      const key = sp.name.trim().toLowerCase();
      return {
        name: sp.name,
        animals: snapshot.animals.filter((a) => a.species.trim().toLowerCase() === key).length,
        breedings: snapshot.breedings.filter((b) => b.species.trim().toLowerCase() === key).length,
      };
    }),
  };
}

/**
 * Support-bundle redaction.
 *
 * A bundle is written to be e-mailed to a maintainer, so the device-side strings it carries — log
 * messages, details, stacks, the route and the workspace's own names — must not carry a breeder's
 * address book with them. These rules run on export only: the in-app log keeps its full detail so
 * the diagnostics screen still shows what happened.
 *
 * Deliberately not redacted: the app's own `supportEmail` config, byte sizes, ids and ISO
 * timestamps (a 13-digit epoch id would not match the phone rule, whose lookarounds reject it).
 * The opt-in copy of workspace data (`pedigree-backup.json`) is the user's own export and is left intact;
 * the redaction contract covers the `diagnostics/` members.
 */
const EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const FILE_URL_PATTERN = /\bfile:\/\/[^\s"'`)<>,;]+/g;
const POSIX_PATH_PATTERN =
  /(?<![\w.:/-])\/(?:Users|home|root|var|tmp|private|opt|mnt|media|data|storage|sdcard|Volumes)\/[^\s"'`)<>,;]+/g;
const WINDOWS_PATH_PATTERN = /\b[A-Za-z]:\\[^\s"'`)<>,;]+/g;
/**
 * A phone is recognised by its separators, not by its digit count: a bare digit run is far more
 * often an epoch id, a byte size or a hash than a number someone can call. `+1 (555) 123-4567`,
 * `555-123-4567` and `555.123.4567` match; a 13-digit timestamp does not.
 */
const PHONE_PATTERN =
  /(?<![\w.-])(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d{3}[\s.-]\d{3}[\s.-]?\d{4}(?![\w.-])/g;
/** `(555) 123-4567` / `+1 (555) 123-4567`: the area code is bracketed, so only 3+4 digits follow. */
const PHONE_PARENS_PATTERN =
  /(?:\+\d{1,3}[\s.-]?)?\(\d{2,4}\)[\s.-]?\d{3}[\s.-]\d{4}(?![\w.-])/g;
const SECRET_PATTERN =
  /\b(passphrase|password|passcode|secret|token|api[-_]?key)\b(\s*[:=]\s*)("(?:[^"\\]|\\.)*"|'[^']*'|[^\s,;}]+)/gi;

/** Replaces addresses, phone numbers, absolute paths and secret assignments in exported text. */
export function redactSensitiveText(input: string): string {
  if (!input) return input;
  return input
    .replace(EMAIL_PATTERN, '[email redacted]')
    .replace(FILE_URL_PATTERN, '[path redacted]')
    .replace(POSIX_PATH_PATTERN, '[path redacted]')
    .replace(WINDOWS_PATH_PATTERN, '[path redacted]')
    .replace(PHONE_PARENS_PATTERN, '[phone redacted]')
    .replace(PHONE_PATTERN, '[phone redacted]')
    .replace(SECRET_PATTERN, (_match, key: string, separator: string) => `${key}${separator}[secret redacted]`);
}

/** Redacts the free-text fields of one log entry, leaving ids, levels, timing and sizes alone. */
export function redactDiagnosticEntry(entry: DiagnosticLogEntry): DiagnosticLogEntry {
  return {
    ...entry,
    route: redactSensitiveText(entry.route),
    message: redactSensitiveText(entry.message),
    ...(entry.stack ? { stack: redactSensitiveText(entry.stack) } : {}),
    ...(entry.componentStack
      ? { componentStack: redactSensitiveText(entry.componentStack) }
      : {}),
    ...(entry.details ? { details: redactSensitiveText(entry.details) } : {}),
  };
}

function redactAppState(appState: CompactAppStateSummary | null): CompactAppStateSummary | null {
  if (!appState) return null;
  return {
    ...appState,
    workspaceName: redactSensitiveText(appState.workspaceName),
    breederName: redactSensitiveText(appState.breederName),
    defaultSpecies: redactSensitiveText(appState.defaultSpecies),
    pinnedLandingSpecies: redactSensitiveText(appState.pinnedLandingSpecies),
    speciesBreakdown: appState.speciesBreakdown.map((species) => ({
      ...species,
      name: redactSensitiveText(species.name),
    })),
  };
}

/**
 * Newest entries a support bundle carries. The stored log is capped at 500 rows; a bundle sent by
 * mail should not ship all of them, so it keeps the most recent slice that explains a failure.
 */
export const MAX_BUNDLE_LOG_ENTRIES = 200;

/** Everything the two diagnostics members are allowed to contain, redacted once. */
function buildRedactedContext(
  entries: DiagnosticLogEntry[],
  summary: DiagnosticSummary,
  snapshot?: WorkspaceSnapshot | null
): {
  entries: DiagnosticLogEntry[];
  summary: DiagnosticSummary;
  appState: CompactAppStateSummary | null;
} {
  return {
    entries: entries.slice(0, MAX_BUNDLE_LOG_ENTRIES).map(redactDiagnosticEntry),
    summary: {
      ...summary,
      userAgent: redactSensitiveText(summary.userAgent),
      platformInfo: redactSensitiveText(summary.platformInfo),
    },
    appState: redactAppState(buildCompactAppStateSummary(snapshot)),
  };
}

export function formatSupportReportText(
  rawEntries: DiagnosticLogEntry[],
  rawSummary: DiagnosticSummary,
  snapshot?: WorkspaceSnapshot | null,
  omissionReason?: string | null,
  buildInfo?: Partial<DiagnosticBuildInfo>
): string {
  const { entries, summary, appState } = buildRedactedContext(rawEntries, rawSummary, snapshot);
  const build = resolveDiagnosticBuildInfo(buildInfo);
  const mem = summary.currentMemory;
  const heapUsed =
    mem.usedHeapBytes !== null ? formatByteSizePure(mem.usedHeapBytes) : 'Unavailable';
  const heapLimit =
    mem.heapLimitBytes !== null ? formatByteSizePure(mem.heapLimitBytes) : 'Unavailable';
  const storageUsed =
    mem.storageUsageBytes !== undefined ? formatByteSizePure(mem.storageUsageBytes) : 'Unavailable';
  const storageQuota =
    mem.storageQuotaBytes !== undefined
      ? formatByteSizePure(mem.storageQuotaBytes)
      : 'Unavailable';

  const headerLines = [
    '====================================================================',
    'Pedigree — Crash & Diagnostic Support Report',
    '====================================================================',
    `Generated UTC:      ${nowIsoUtc()}`,
    `App Version:        ${build.appVersion}`,
    `Build Stamp:        commit=${build.commit} · entry=${build.entry}`,
    `Active Session:     ${summary.sessionId}`,
    `Platform / Screen:  ${summary.platformInfo}`,
    `Browser User-Agent: ${summary.userAgent}`,
    `Retention Window:   ${summary.config.retentionDays} days (Verbose: ${
      summary.config.verboseEnabled ? 'ON' : 'OFF'
    })`,
    `JS Heap Memory:     ${heapUsed} / ${heapLimit}${
      mem.heapPercent !== null ? ` (${mem.heapPercent}%)` : ''
    }`,
    `Browser Storage:    ${storageUsed} / ${storageQuota}`,
    `Total Log Entries:  ${summary.totalEntries} (Errors/Fatal: ${summary.errorCount}, Memory Warnings: ${summary.memoryWarningCount}, React Crashes: ${summary.crashCount})`,
    `Log Time Span:      ${summary.oldestEntryIso || 'none'} -> ${summary.newestEntryIso || 'none'}`,
    ...(appState
      ? [
          '--------------------------------------------------------------------',
          `App State:          Workspace="${appState.workspaceName}" · Theme=${appState.themeMode} · Default=${appState.defaultSpecies} (${appState.defaultGenerations}-Gen)`,
          `Totals:             ${appState.speciesCount} species · ${appState.animalCount} animals · ${appState.photoCount} photos (${formatByteSizePure(appState.totalPhotoStoredBytes)}) · ${appState.breedingCount} breedings · ${appState.openTaskCount} open chores`,
          `Species Counts:     ${appState.speciesBreakdown.map((s) => `${s.name}: ${s.animals}`).join(' | ')}`,
        ]
      : []),
    ...(omissionReason
      ? [
          '--------------------------------------------------------------------',
          `Workspace Data:     Omitted — ${omissionReason}`,
        ]
      : []),
    '====================================================================',
    '',
  ];

  if (entries.length === 0) {
    headerLines.push('No diagnostic log entries recorded within the active retention window.');
    return headerLines.join('\n');
  }

  const logLines = entries.map((e) => {
    const memTag =
      e.memory?.heapPercent !== null && e.memory?.heapPercent !== undefined
        ? ` | heap=${e.memory.heapPercent}% (${formatByteSizePure(e.memory.usedHeapBytes || 0)})`
        : '';
    const parts = [
      `[${e.timestampIso}] [${e.level.toUpperCase()}] [${e.category}] [route=${e.route}]${memTag}`,
      `  Message: ${e.message}`,
    ];
    if (e.details) parts.push(`  Details: ${e.details}`);
    if (e.stack) parts.push(`  Stack:\n    ${e.stack.replace(/\n/g, '\n    ')}`);
    if (e.componentStack) {
      parts.push(`  Component Stack:\n    ${e.componentStack.replace(/\n/g, '\n    ')}`);
    }
    return parts.join('\n');
  });

  return [...headerLines, ...logLines].join('\n\n');
}

export function buildErrorLogsJson(
  rawEntries: DiagnosticLogEntry[],
  rawSummary: DiagnosticSummary,
  snapshot?: WorkspaceSnapshot | null,
  buildInfo?: Partial<DiagnosticBuildInfo>
): string {
  const { entries, summary, appState } = buildRedactedContext(rawEntries, rawSummary, snapshot);
  const build = resolveDiagnosticBuildInfo(buildInfo);
  return JSON.stringify(
    {
      format: 'pedigree-diagnostics-v1',
      package: 'Pedigree',
      appVersion: build.appVersion,
      buildStamp: { commit: build.commit, entry: build.entry },
      exportedAtIsoUtc: nowIsoUtc(),
      summary,
      appState,
      entries,
    },
    null,
    2
  );
}

export interface SupportBundleBuildParams {
  entries: DiagnosticLogEntry[];
  summary: DiagnosticSummary;
  snapshot?: WorkspaceSnapshot | null;
  /** Why the workspace copy is missing, so the report can say it was omitted on purpose. */
  snapshotOmissionReason?: string | null;
  /** Running app version and build stamp, copied into both diagnostics members. */
  buildInfo?: Partial<DiagnosticBuildInfo>;
  includeData: boolean;
  includePhotos: boolean;
}

export function buildSupportBundleZipArchive(
  params: SupportBundleBuildParams
): SupportBundleBuildResult {
  const {
    entries,
    summary,
    snapshot,
    includeData,
    includePhotos,
    snapshotOmissionReason,
    buildInfo,
  } = params;
  const stamp = formatTimestampedBackupSlug();
  let zipFiles: Zippable = {};

  let photoCount = 0;
  let animalCount = 0;

  if (includeData && snapshot) {
    animalCount = snapshot.animals.length;
    if (includePhotos) {
      const built = buildCompleteBackupZipFiles(snapshot);
      zipFiles = built.zipFiles;
      photoCount = built.photoCount;
    } else {
      const dbOnlySnapshot: WorkspaceSnapshot = {
        ...snapshot,
        animalPhotos: [],
      };
      zipFiles['pedigree-backup.json'] = [
        strToU8(exportWorkspaceBackupJson(dbOnlySnapshot)),
        { level: 6 },
      ];
    }
  }

  zipFiles['diagnostics/support-report.txt'] = [
    strToU8(
      formatSupportReportText(entries, summary, snapshot, snapshotOmissionReason, buildInfo)
    ),
    { level: 6 },
  ];
  zipFiles['diagnostics/error-logs.json'] = [
    strToU8(buildErrorLogsJson(entries, summary, snapshot, buildInfo)),
    { level: 6 },
  ];

  const filename = includeData
    ? `pedigree-support-bundle-with-data-${stamp}.zip`
    : `pedigree-error-logs-${stamp}.zip`;

  return {
    bytes: zipSync(zipFiles),
    filename,
    logCount: entries.length,
    includedData: Boolean(includeData && snapshot),
    includedPhotos: Boolean(includeData && snapshot && includePhotos),
    animalCount,
    photoCount,
  };
}

export function buildSupportMailtoHref(params: {
  recipientEmail: string;
  filename: string;
  summary: DiagnosticSummary;
  includedData: boolean;
  includedPhotos: boolean;
  snapshotOmissionReason?: string | null;
}): string {
  const {
    recipientEmail,
    filename,
    summary,
    includedData,
    includedPhotos,
    snapshotOmissionReason,
  } = params;
  // No support address is configured (see `DEFAULT_SUPPORT_EMAIL`): an empty recipient is the
  // normal case, and `mailto:?subject=…` still opens a draft the user can address themselves.
  const email = (recipientEmail || '').trim();
  const subject = `[Pedigree] Bug Report & Diagnostic Bundle (${
    summary.errorCount
  } errors, ${summary.memoryWarningCount} memory warnings)`;

  const mem = summary.currentMemory;
  const bodyLines = [
    'Hello,',
    '',
    'I am sending a bug report & diagnostic export from Pedigree.',
    `Attached / Downloaded File: ${filename}`,
    ...(email
      ? []
      : [
          'Recipient: (none configured — add the support address you were given here, or send this file yourself.)',
        ]),
    '',
    '--- Device & Diagnostic Summary ---',
    `Platform / Screen: ${summary.platformInfo}`,
    `Errors / Fatal: ${summary.errorCount}`,
    `Memory Warnings: ${summary.memoryWarningCount}`,
    `JS Heap: ${
      mem.usedHeapBytes !== null ? formatByteSizePure(mem.usedHeapBytes) : 'n/a'
    } / ${mem.heapLimitBytes !== null ? formatByteSizePure(mem.heapLimitBytes) : 'n/a'}${
      mem.heapPercent !== null ? ` (${mem.heapPercent}%)` : ''
    }`,
    `Includes Copy of Workspace Data: ${
      includedData ? (includedPhotos ? 'Yes (Database + Photos)' : 'Yes (Database Only)') : 'Logs Only'
    }`,
    ...(snapshotOmissionReason
      ? [`Workspace Data Omitted Because: ${snapshotOmissionReason}`]
      : []),
    '',
    'What I was doing when the problem occurred:',
    '(Please describe what you tapped before the crash/error, and make sure the downloaded .ZIP file above is attached to this email.)',
  ];

  return `mailto:${email ? encodeURIComponent(email) : ''}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
}
