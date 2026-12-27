/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the plain-English MANIFEST.txt and JSON summary that travel inside a
 * Rescue Bundle, and lists honestly what was included, missing or unreadable. It also redacts
 * token-like strings before any text goes into the bundle.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper for the one-tap Rescue Bundle (WO-57). It reads no storage, touches no DOM and does
 * not call the clock: the caller passes the timestamp, app version and storage summary, so the
 * output is deterministic for the same input. `buildRescueBundleZip` reuses the repo's existing
 * `fflate` zip helper (no new dependency).
 */

import { strToU8, zipSync, type Zippable } from 'fflate';
import { redactSensitiveText } from './supportBundleText';

export type RescueBundleItemStatus = 'included' | 'missing' | 'unreadable';

export interface RescueBundleCollectedItem {
  /** Stable id, e.g. `database-image`, `workspace-mirror`, `rolling-copy-1`. */
  readonly id: string;
  /** Plain-English component name shown in MANIFEST.txt. */
  readonly label: string;
  /** Path inside the zip when the item is included. */
  readonly archivePath: string;
  readonly status: RescueBundleItemStatus;
  /** Plain-English reason when the item is missing or unreadable. */
  readonly reason?: string | null;
  /** File bytes when `status === 'included'`. */
  readonly bytes?: Uint8Array;
}

export interface RescueBundleManifestItem {
  readonly id: string;
  readonly label: string;
  readonly archivePath: string;
  readonly status: RescueBundleItemStatus;
  readonly reason: string | null;
  readonly byteSize: number | null;
}

export interface RescueBundleStorageSummary {
  readonly lane: string;
  readonly laneLabel: string;
  readonly writeEpoch: number;
  readonly engineName: string;
  readonly appVersion: string;
  readonly schemaVersion: number | null;
  readonly persisted: boolean | null;
  readonly usageBytes: number | null;
  readonly quotaBytes: number | null;
  readonly storageCheckedAtIso: string | null;
}

export interface RescueBundleSummary {
  readonly format: 'pedigree-rescue-bundle-manifest';
  readonly version: 1;
  readonly generatedAtIso: string;
  readonly appVersion: string;
  readonly buildCommit: string | null;
  readonly storage: RescueBundleStorageSummary;
  readonly items: readonly RescueBundleManifestItem[];
}

export interface RescueBundleManifestParams {
  readonly generatedAtIso: string;
  readonly appVersion: string;
  readonly buildCommit?: string | null;
  readonly storage: RescueBundleStorageSummary;
  readonly items: readonly RescueBundleCollectedItem[];
}

export interface RescueBundleManifestResult {
  readonly summary: RescueBundleSummary;
  readonly summaryJson: string;
  readonly manifestText: string;
}

export interface RescueBundleZipParams extends RescueBundleManifestParams {
  readonly filename: string;
}

export interface RescueBundleZipResult extends RescueBundleManifestResult {
  readonly filename: string;
  readonly bytes: Uint8Array;
  readonly includedCount: number;
  readonly missingCount: number;
  readonly unreadableCount: number;
}

const RESCUE_SECRET_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\b(Authorization\s*:\s*(?:Basic|Bearer)\s+)[A-Za-z0-9._~+/=-]{6,}/gi, '$1[secret redacted]'],
  [/\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, 'Bearer [secret redacted]'],
  [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{6,}\b/g, '[secret redacted]'],
  [/\b(?:sk|pk|rk)-[A-Za-z0-9_-]{12,}\b/g, '[secret redacted]'],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}\b/g, '[secret redacted]'],
  [/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[secret redacted]'],
  [/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g, '[secret redacted]'],
  [
    /\b(access_token|refresh_token|id_token|client_secret|private_key|session_token)(\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s&,;}]+)/gi,
    '$1$2[secret redacted]',
  ],
];

/**
 * Redacts token-like strings in rescue bundle text. Runs the shared support-bundle redaction
 * first (e-mails, paths, phone numbers, key/value secrets), then removes bearer tokens, JWTs and
 * common token shapes that can appear in a raw diagnostic line.
 */
export function redactRescueText(input: string): string {
  if (!input) return input;
  let out = redactSensitiveText(input);
  for (const [pattern, replacement] of RESCUE_SECRET_PATTERNS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

function toManifestItem(item: RescueBundleCollectedItem): RescueBundleManifestItem {
  const included = item.status === 'included';
  return {
    id: item.id,
    label: redactRescueText(item.label),
    archivePath: redactRescueText(item.archivePath),
    status: item.status,
    reason: item.reason ? redactRescueText(item.reason) : null,
    byteSize: included && item.bytes ? item.bytes.byteLength : null,
  };
}

/**
 * Builds the deterministic summary object, its JSON text and the plain-English MANIFEST.txt.
 * Items are ordered by id so the same gathered pieces always produce the same manifest text.
 */
export function buildRescueBundleManifest(
  params: RescueBundleManifestParams
): RescueBundleManifestResult {
  const items = [...params.items]
    .sort((left, right) => left.id.localeCompare(right.id))
    .map(toManifestItem);
  const storage: RescueBundleStorageSummary = {
    lane: redactRescueText(params.storage.lane),
    laneLabel: redactRescueText(params.storage.laneLabel),
    writeEpoch: Math.max(0, Math.trunc(params.storage.writeEpoch) || 0),
    engineName: redactRescueText(params.storage.engineName),
    appVersion: redactRescueText(params.storage.appVersion),
    schemaVersion: params.storage.schemaVersion,
    persisted: params.storage.persisted,
    usageBytes: params.storage.usageBytes,
    quotaBytes: params.storage.quotaBytes,
    storageCheckedAtIso: params.storage.storageCheckedAtIso,
  };
  const summary: RescueBundleSummary = {
    format: 'pedigree-rescue-bundle-manifest',
    version: 1,
    generatedAtIso: params.generatedAtIso,
    appVersion: redactRescueText(params.appVersion),
    buildCommit: params.buildCommit ? redactRescueText(params.buildCommit) : null,
    storage,
    items,
  };
  const includedCount = items.filter((item) => item.status === 'included').length;
  const missingCount = items.filter((item) => item.status === 'missing').length;
  const unreadableCount = items.filter((item) => item.status === 'unreadable').length;

  const lines: string[] = [
    'Pedigree Rescue Bundle',
    '======================',
    `Generated: ${summary.generatedAtIso}`,
    `App version: ${summary.appVersion}${summary.buildCommit ? ` (commit ${summary.buildCommit})` : ''}`,
    `Engine: ${storage.engineName || 'Unknown'}`,
    `Schema: ${storage.schemaVersion !== null ? `v${storage.schemaVersion}` : 'Unknown'}`,
    `Storage lane: ${storage.laneLabel} (lane: ${storage.lane}, write epoch: ${storage.writeEpoch})`,
    `Storage persistence: ${
      storage.persisted === null ? 'Unknown' : storage.persisted ? 'Granted' : 'Not locked'
    }`,
    `Storage usage: ${
      storage.usageBytes !== null ? `${storage.usageBytes} bytes` : 'Not reported'
    } of ${storage.quotaBytes !== null ? `${storage.quotaBytes} bytes` : 'unknown quota'}`,
    `Storage checked: ${storage.storageCheckedAtIso || 'Unknown'}`,
    '',
    'What is in this zip',
    '-------------------',
  ];

  if (items.length === 0) {
    lines.push('No items were gathered.');
  } else {
    for (const item of items) {
      const statusLabel =
        item.status === 'included'
          ? 'Included'
          : item.status === 'missing'
            ? 'Missing'
            : 'Unreadable';
      const size = item.byteSize !== null ? ` (${item.byteSize} bytes)` : '';
      const reason = item.reason ? ` — ${item.reason}` : '';
      lines.push(
        `- [${statusLabel}] ${item.label} — ${item.archivePath}${size}${reason}`
      );
    }
  }

  lines.push(
    '',
    `Totals: ${includedCount} included, ${missingCount} missing, ${unreadableCount} unreadable.`,
    'This bundle was gathered read-only. Nothing in browser storage was written or deleted.',
    ''
  );

  return {
    summary,
    summaryJson: `${JSON.stringify(summary, null, 2)}\n`,
    manifestText: lines.join('\n'),
  };
}

/**
 * Packs the included items plus MANIFEST.txt and diagnostics/rescue-summary.json into one zip
 * using the existing fflate helper. Missing or unreadable items are still listed in the manifest.
 */
export function buildRescueBundleZip(params: RescueBundleZipParams): RescueBundleZipResult {
  const manifest = buildRescueBundleManifest(params);
  const zipFiles: Zippable = {
    'MANIFEST.txt': [strToU8(manifest.manifestText), { level: 6 }],
    'diagnostics/rescue-summary.json': [strToU8(manifest.summaryJson), { level: 6 }],
  };
  const orderedDescriptions = manifest.summary.items;
  const itemsById = new Map(params.items.map((item) => [item.id, item]));
  for (const description of orderedDescriptions) {
    const source = itemsById.get(description.id);
    if (!source || source.status !== 'included' || !source.bytes) continue;
    if (
      source.archivePath === 'MANIFEST.txt' ||
      source.archivePath === 'diagnostics/rescue-summary.json'
    ) {
      continue;
    }
    zipFiles[source.archivePath] = [source.bytes, { level: 6 }];
  }
  const includedCount = manifest.summary.items.filter((item) => item.status === 'included').length;
  const missingCount = manifest.summary.items.filter((item) => item.status === 'missing').length;
  const unreadableCount = manifest.summary.items.filter(
    (item) => item.status === 'unreadable'
  ).length;
  return {
    ...manifest,
    filename: params.filename,
    bytes: zipSync(zipFiles),
    includedCount,
    missingCount,
    unreadableCount,
  };
}
