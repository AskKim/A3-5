/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A small notebook that is written before the database opens. It says what each
 * opening of the app did, how big the workspace was, how long the opening took, and every message the
 * app tried to show. It survives a crash, a reload and a cleared database, and it keeps only the last
 * twenty entries so it can never fill a phone.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Boot and crash record (`@storage/bootLog`).
 *
 * Plain localStorage on purpose: IndexedDB is the thing that fails, and the workspace is the thing
 * that is being read, so neither may hold this record. The path is `getSafeLocalStorage()`, which
 * already answers a blocked store with `null` instead of throwing.
 *
 * Three rules:
 * 1. `beginBoot()` runs before any database work. It settles the previous entry first: a boot still
 *    marked `started` is the proof that the last opening never finished, so it becomes `crashed`.
 *    This is what makes a crash readable after a reload — nothing has to be in memory for it.
 * 2. The ring is bounded twice: twenty entries, and a stored-text cap that drops the oldest entry
 *    until the JSON fits. One long message can therefore cost an old entry, never the whole log.
 * 3. It reports what was raised, in full, with the screen — never a summary that a keeper cannot act
 *    on. The stored message is capped per entry only so one runaway string cannot crowd the ring.
 */
import { nowEpochMs } from '../domain/models/helpers';
import { scopeStorageKey } from './storageNamespace';
import { getSafeLocalStorage } from './storageProbes';

/** What one opening of the app did. `started` is only ever seen on the newest, unfinished entry. */
type BootOutcome = 'started' | 'landed' | 'recovery_shown' | 'crashed';

type BootLogKind = 'boot' | 'notice' | 'crash';

export interface BootLogEntry {
  readonly id: string;
  readonly kind: BootLogKind;
  readonly atIso: string;
  /** 1 for the first boot since install. Survives a reload; it is the count in the ring, not a file. */
  readonly bootNumber: number;
  /** Boot entries only: whether the workspace was empty when it opened. */
  readonly workspaceEmpty?: boolean;
  /** Boot entries only: the rows found, as the app counts them (animals + litters + photos + species). */
  readonly rowCount?: number;
  /** Boot entries only: the seconds the opening took. */
  readonly seconds?: number;
  /** Boot entries only. */
  readonly outcome?: BootOutcome;
  /** Notice and crash entries: what raised it. */
  readonly raised?: string;
  /** Notice and crash entries: the full message text. */
  readonly message?: string;
  /** Notice and crash entries: the screen it was raised on. */
  readonly screen?: string;
}

export const BOOT_LOG_KEY = scopeStorageKey('pedigree.bootLog.v1');

/** The ring size Kim reads on a phone. Oldest dropped first. */
export const BOOT_LOG_RING_SIZE = 20;

/** One message keeps its reading matter; a runaway string is cut rather than allowed to own the ring. */
export const BOOT_LOG_MAX_MESSAGE_CHARS = 2000;

function nextBootEventRandom(): string {
  const cryptoApi = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    const bytes = new Uint8Array(4);
    cryptoApi.getRandomValues(bytes);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }
  return Math.floor(Math.random() * 0x100000000)
    .toString(36)
    .padStart(7, '0');
}

/** The stored JSON never passes this, whatever the entries hold. */
const BOOT_LOG_MAX_STORED_CHARS = 24_000;

/** True once the shell has painted the workspace; before that, nothing may auto-dismiss. */
let bootStable = false;

export function markBootStable(): void {
  bootStable = true;
}

export function isBootStable(): boolean {
  return bootStable;
}

/** Between tests only. */
export function resetBootStableForTests(): void {
  bootStable = false;
}

/** Keep a stored message readable as plain text: newlines stay, other control characters do not. */
function sanitizeMessage(text: string): string {
  let cleaned = '';
  for (const character of text.replaceAll('\r\n', '\n')) {
    const code = character.codePointAt(0) ?? 0;
    const isControl = (code < 32 && character !== '\n') || code === 127;
    cleaned += isControl ? ' ' : character;
  }
  return cleaned.length > BOOT_LOG_MAX_MESSAGE_CHARS
    ? `${cleaned.slice(0, BOOT_LOG_MAX_MESSAGE_CHARS)}…`
    : cleaned;
}

function isEntry(value: unknown): value is BootLogEntry {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    (row.kind === 'boot' || row.kind === 'notice' || row.kind === 'crash') &&
    typeof row.atIso === 'string' &&
    typeof row.bootNumber === 'number'
  );
}

/** The stored entries, oldest first. Always read from storage: this is the point of the record. */
function readBootLogOldestFirst(): BootLogEntry[] {
  const ls = getSafeLocalStorage();
  if (!ls) return [];
  try {
    const raw = ls.getItem(BOOT_LOG_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isEntry) : [];
  } catch {
    // An unreadable record is an empty one; the next boot replaces it rather than throwing.
    return [];
  }
}

/** The entries as a keeper reads them: newest first. */
export function readBootLog(): BootLogEntry[] {
  return [...readBootLogOldestFirst()].reverse();
}

function writeBootLog(entries: BootLogEntry[]): void {
  const ls = getSafeLocalStorage();
  if (!ls) return;
  let next = entries.slice(-BOOT_LOG_RING_SIZE);
  try {
    let json = JSON.stringify(next);
    while (next.length > 1 && json.length > BOOT_LOG_MAX_STORED_CHARS) {
      next = next.slice(1);
      json = JSON.stringify(next);
    }
    ls.setItem(BOOT_LOG_KEY, json);
  } catch {
    // A full or blocked store costs this entry only; it must never break the boot that wrote it.
  }
}

/**
 * Opens a record for this boot. Call it before any database work, so a crash during the opening
 * leaves this entry behind and the next boot marks it `crashed`.
 */
export function beginBoot(nowIso: string = new Date().toISOString()): {
  id: string;
  bootNumber: number;
} {
  const previous = readBootLogOldestFirst();
  // Nothing has to be in memory to learn that the last opening never finished.
  const settled = previous.map((entry) =>
    entry.kind === 'boot' && entry.outcome === 'started'
      ? { ...entry, outcome: 'crashed' as BootOutcome }
      : entry
  );
  const bootNumber = settled.reduce((max, entry) => Math.max(max, entry.bootNumber), 0) + 1;
  const entry: BootLogEntry = {
    id: `boot-${bootNumber}-${nowIso}`,
    kind: 'boot',
    atIso: nowIso,
    bootNumber,
    outcome: 'started',
  };
  writeBootLog([...settled, entry]);
  return { id: entry.id, bootNumber };
}

/** Closes the boot entry opened by `beginBoot`, with what it found and how it ended. */
export function finishBoot(
  id: string,
  patch: {
    workspaceEmpty: boolean;
    rowCount: number;
    seconds: number;
    outcome: Exclude<BootOutcome, 'started'>;
  }
): void {
  const entries = readBootLogOldestFirst();
  let found = false;
  const next = entries.map((entry) => {
    if (entry.id !== id) return entry;
    found = true;
    return {
      ...entry,
      workspaceEmpty: patch.workspaceEmpty,
      rowCount: patch.rowCount,
      seconds: Math.max(0, Math.round(patch.seconds * 10) / 10),
      outcome: patch.outcome,
    };
  });
  if (found) writeBootLog(next);
}

/**
 * Records what the app tried to show — a notice or a crash — with its full text and the screen it
 * appeared on. It uses the current boot number so one opening reads as one block.
 */
export function recordBootEntry(input: {
  kind: 'notice' | 'crash';
  raised: string;
  message: string;
  screen?: string;
  nowIso?: string;
}): BootLogEntry {
  const entries = readBootLogOldestFirst();
  const currentBoot = [...entries].reverse().find((entry) => entry.kind === 'boot');
  const entry: BootLogEntry = {
    id: `evt-${nowEpochMs()}-${entries.length}-${nextBootEventRandom()}`,
    kind: input.kind,
    atIso: input.nowIso ?? new Date().toISOString(),
    bootNumber: currentBoot?.bootNumber ?? 1,
    raised: sanitizeMessage(input.raised),
    message: sanitizeMessage(input.message),
    screen: input.screen ?? 'unknown',
  };
  writeBootLog([...entries, entry]);
  return entry;
}

function outcomeWord(entry: BootLogEntry): string {
  if (entry.kind !== 'boot') return entry.kind === 'crash' ? 'Crash' : 'Notice';
  if (entry.outcome === 'started') return 'did not finish';
  if (entry.outcome === 'crashed') return 'crashed';
  if (entry.outcome === 'recovery_shown') return 'recovery shown';
  return 'landed';
}

function bootLine(entry: BootLogEntry): string {
  const parts = [
    entry.atIso,
    `Boot ${entry.bootNumber}`,
    entry.workspaceEmpty ? 'empty workspace' : 'workspace had rows',
    `${entry.rowCount ?? 0} row${(entry.rowCount ?? 0) === 1 ? '' : 's'}`,
    `${entry.seconds ?? 0} s`,
    outcomeWord(entry),
  ];
  return parts.join(' · ');
}

/** The whole record as plain text, newest first, for the copy button and for a paste to support. */
export function bootLogAsPlainText(entries: BootLogEntry[] = readBootLog()): string {
  const header = `Boot and crash log — ${entries.length} entr${entries.length === 1 ? 'y' : 'ies'}, newest first`;
  const body = entries.map((entry) => {
    if (entry.kind === 'boot') return bootLine(entry);
    return [
      `${entry.atIso} · Boot ${entry.bootNumber} · ${outcomeWord(entry)} · ${entry.raised ?? 'unknown'}`,
      `Screen: ${entry.screen ?? 'unknown'}`,
      entry.message ?? '',
    ].join('\n');
  });
  return [header, ...body].join('\n\n');
}
