/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The single place the UI listens for files another app handed to Pedigree.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Incoming-file capability port (`src/app/ports/incomingFile.tsx`).
 *
 * Two hosts can hand Pedigree a file from outside:
 *
 * - The Android shell is launched with `ACTION_VIEW` (a tapped `.json`/`.db` link) or `ACTION_SEND`
 *   (the system share sheet). Only the shell sees that `Intent`; it forwards one
 *   `OPEN_EXTERNAL_FILE` envelope.
 * - An installed browser PWA is launched through the manifest's `file_handlers` entry ("Open with"),
 *   which arrives as `window.launchQueue` handles rather than bytes.
 *
 * This port is the only UI-facing way to hear about both. Parsing stays in the caller: the port
 * hands over a `File` and never guesses a backup format.
 *
 * Injectable like the other ports: `setIncomingFilePort` / `resetIncomingFilePort` for tests and
 * alternate shells, plus a provider for component-level injection.
 */
import { createContext, useContext, type ReactNode } from 'react';
import {
  SHARE_INBOX_CACHE,
  SHARE_INBOX_NAME_HEADER,
  SHARE_INBOX_PREFIX,
} from '../../domain/shareTargetInbox';
import {
  SHARE_INTAKE_MESSAGE_TYPE,
  describeShareIntake,
  isShareIntakeResult,
} from '../../domain/shareTargetIntake';
import { logDiagnosticEvent } from '../../storage/crashLogger';
import {
  MAX_CSV_TEXT_BYTES,
  MAX_JSON_BACKUP_BYTES,
  MAX_SQLITE_DB_BYTES,
  MAX_ZIP_ARCHIVE_BYTES,
  hasJsonMagic,
  hasZipMagic,
  sanitizeFileName,
  validateSqliteFileHeader,
  validateUploadFileSize,
} from '../../domain/inputSanitization';
import {
  MAX_INCOMING_BASE64_CHARS,
  isIncomingBase64WithinLimit,
  pedigreeBridge,
  type IncomingExternalFile,
} from '../../native/pedigreeBridge';

export type { IncomingExternalFile };

export interface IncomingFilePort {
  /** True when the host can deliver files from other apps at all (native shell or a browser). */
  isSupported(): boolean;
  /** Subscribes to incoming files; returns an unsubscribe function. */
  subscribe(listener: (file: IncomingExternalFile) => void): () => void;
  /** Decodes the shell payload, or null when the shell could not attach bytes. */
  readBytes(file: IncomingExternalFile): Uint8Array | null;
  /**
   * Materializes the handoff as a `File` the import controller already understands, or null when it
   * cannot be read (no bytes from the shell, unreadable file handle, or an already-consumed web
   * handoff). One-shot on the web so a launched multi-hundred-MB database is not kept alive twice.
   */
  toFile(file: IncomingExternalFile): Promise<File | null>;
}

function decodeBase64(data: string): Uint8Array | null {
  if (typeof atob !== 'function') {
    return null;
  }
  try {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch (err) {
    // The shell delivered a payload this page cannot decode: the file is dropped from the batch,
    // so the drop is recorded (no filename or content in the message).
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: 'An incoming file could not be decoded and was dropped',
      error: err,
    });
    return null;
  }
}

function bytesToFile(bytes: Uint8Array, name: string, type: string): File {
  // Copy into a plain ArrayBuffer first: a decoded payload can be backed by a shared buffer, which
  // is not a valid `BlobPart`.
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new File([new Blob([copy.buffer], { type })], name, { type });
}

/**
 * Every file kind another app may hand over. A spreadsheet, an XML pedigree, a GEDCOM file and a
 * calendar file can be checked here; reading them stays in the importer that owns that format.
 */
type IncomingKind = 'json' | 'zip' | 'sqlite' | 'csv' | 'xml' | 'ged' | 'ics';

/** What a keeper reads when a file of this kind cannot be opened, in plain words. */
const INCOMING_KIND_LABEL: Record<IncomingKind, string> = {
  json: 'a .json backup file',
  zip: 'a backup .zip archive',
  sqlite: 'a SQLite database',
  csv: 'a spreadsheet table',
  xml: 'an XML pedigree file',
  ged: 'a GEDCOM pedigree file',
  ics: 'a calendar file',
};

const INCOMING_REFUSAL_TAIL =
  'Open a backup (.json, .zip, .sqlite), a spreadsheet (.csv), an XML pedigree (.xml), a GEDCOM file (.ged) or a calendar file (.ics). Nothing in your records was changed.';

function refuseIncoming(safeName: string, message?: string): null {
  logDiagnosticEvent({
    level: 'warn',
    category: 'storage',
    message:
      message ??
      `"${safeName}" cannot be opened as an incoming file here. ${INCOMING_REFUSAL_TAIL}`,
  });
  return null;
}

function incomingSafeName(rawName: string, size: number): [string, IncomingKind] | null {
  const safeName = sanitizeFileName(rawName);
  const lower = safeName.toLowerCase();
  const spec: [number, string, IncomingKind] | null = lower.endsWith('.json')
    ? [MAX_JSON_BACKUP_BYTES, INCOMING_KIND_LABEL.json, 'json']
    : lower.endsWith('.zip') || lower.endsWith('.pedigree')
      ? [MAX_ZIP_ARCHIVE_BYTES, INCOMING_KIND_LABEL.zip, 'zip']
      : /\.(sqlite3?|db)$/.test(lower)
        ? [MAX_SQLITE_DB_BYTES, INCOMING_KIND_LABEL.sqlite, 'sqlite']
        : lower.endsWith('.csv')
          ? [MAX_CSV_TEXT_BYTES, INCOMING_KIND_LABEL.csv, 'csv']
          : lower.endsWith('.xml')
            ? [MAX_CSV_TEXT_BYTES, INCOMING_KIND_LABEL.xml, 'xml']
            : lower.endsWith('.ged')
              ? [MAX_CSV_TEXT_BYTES, INCOMING_KIND_LABEL.ged, 'ged']
              : lower.endsWith('.ics') || lower.endsWith('.cal')
                ? [MAX_CSV_TEXT_BYTES, INCOMING_KIND_LABEL.ics, 'ics']
                : null;
  if (!spec) return refuseIncoming(safeName);
  const check = validateUploadFileSize(safeName, size, spec[0], spec[1]);
  return check.ok ? [safeName, spec[2]] : refuseIncoming(safeName, check.error);
}

/** Plain text holds no NUL byte; a table, a pedigree file and a calendar file are all text. */
function looksLikeText(bytes: Uint8Array): boolean {
  for (const byte of bytes) {
    if (byte === 0) return false;
  }
  return true;
}

/** A calendar file starts with `BEGIN:VCALENDAR` after any byte-order mark and blank lines. */
function hasCalendarMagic(bytes: Uint8Array): boolean {
  const head = new TextDecoder('utf-8').decode(bytes.subarray(0, 256));
  return /^\uFEFF?\s*BEGIN:VCALENDAR/i.test(head);
}

/** The first bytes decide the kind, so a renamed file is refused by its real content. */
function headMatchesKind(head: Uint8Array, kind: IncomingKind): boolean {
  switch (kind) {
    case 'json':
      return hasJsonMagic(head);
    case 'zip':
      return hasZipMagic(head);
    case 'ics':
      return hasCalendarMagic(head);
    case 'sqlite':
      // Checked on the whole file by `validateSqliteFileHeader`.
      return true;
    default:
      return looksLikeText(head);
  }
}

function validateIncomingBytes(bytes: Uint8Array, rawName: string, type: string): File | null {
  const checked = incomingSafeName(rawName, bytes.byteLength);
  if (!checked) return null;
  const [safeName, kind] = checked;
  if (kind === 'sqlite') {
    const headerCheck = validateSqliteFileHeader(bytes, safeName);
    if (!headerCheck.ok) return refuseIncoming(safeName, headerCheck.error);
  } else if (!headMatchesKind(bytes.subarray(0, 256), kind)) {
    return refuseIncoming(safeName);
  }
  return bytesToFile(bytes, safeName, type);
}

async function validateIncomingWebFile(file: File, rawName: string): Promise<File | null> {
  const checked = incomingSafeName(rawName, file.size);
  if (!checked) return null;
  const [safeName, kind] = checked;
  if (kind === 'sqlite') {
    return validateIncomingBytes(
      new Uint8Array(await file.arrayBuffer()),
      safeName,
      file.type || 'application/octet-stream'
    );
  }
  const head = new Uint8Array(await file.slice(0, 256).arrayBuffer());
  if (!headMatchesKind(head, kind)) return refuseIncoming(safeName);
  return safeName === file.name
    ? file
    : new File([file], safeName, {
        type: file.type || guessMimeType(safeName),
        lastModified: file.lastModified,
      });
}

/**
 * Decodes a shell-supplied payload only after checking its encoded length. The bridge refuses an
 * envelope over the same ceiling, so this is the second of two guards rather than the only one: a
 * port given bytes another way still cannot make the page allocate a buffer past the import limit.
 * `maxBase64Chars` exists so the boundary is testable without building a 200 MB string.
 */
export function readNativeIncomingFileBytes(
  file: IncomingExternalFile,
  maxBase64Chars: number = MAX_INCOMING_BASE64_CHARS
): Uint8Array | null {
  if (!file.base64Data) {
    return null;
  }
  if (!isIncomingBase64WithinLimit(file.base64Data, maxBase64Chars)) {
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: 'Refused to decode an incoming file larger than the import limit',
    });
    return null;
  }
  return decodeBase64(file.base64Data);
}

/** The native implementation: the singleton bridge's incoming-file channel. */
export const nativeIncomingFilePort: IncomingFilePort = {
  isSupported: () => pedigreeBridge.isNativeWrapper(),
  subscribe: (listener) => pedigreeBridge.onIncomingFile(listener),
  readBytes: (file) => readNativeIncomingFileBytes(file),
  toFile: async (file) => {
    const bytes = nativeIncomingFilePort.readBytes(file);
    if (!bytes) {
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message: 'The native shell delivered a file with no readable bytes',
      });
      return null;
    }
    return validateIncomingBytes(bytes, file.filename, file.mimeType);
  },
};

/* ------------------------------------------------------------------------------------------------
 * Web host: manifest `file_handlers` -> `window.launchQueue`
 * ---------------------------------------------------------------------------------------------- */

interface LaunchQueueConsumerParams {
  files?: FileSystemFileHandle[];
}

interface LaunchQueueLike {
  setConsumer(consumer: (params: LaunchQueueConsumerParams) => void): void;
}

declare global {
  interface Window {
    /** Only present when the manifest declares `file_handlers` and the browser implements it. */
    launchQueue?: LaunchQueueLike;
  }
}

/** File handles are one-shot: a launched file is handed to the importer once and then released. */
const webHandoffs = new WeakMap<IncomingExternalFile, File>();
const webListeners = new Set<(file: IncomingExternalFile) => void>();
/** A cold launch can deliver the file before React has mounted its subscriber. */
const webBacklog: IncomingExternalFile[] = [];
const WEB_BACKLOG_LIMIT = 2;
let launchConsumerInstalled = false;

function guessMimeType(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.json')) return 'application/json';
  if (lower.endsWith('.zip')) return 'application/zip';
  if (lower.endsWith('.sqlite') || lower.endsWith('.sqlite3') || lower.endsWith('.db')) {
    return 'application/vnd.sqlite3';
  }
  if (lower.endsWith('.csv')) return 'text/csv';
  if (lower.endsWith('.xml')) return 'application/xml';
  if (lower.endsWith('.ged')) return 'text/plain';
  if (lower.endsWith('.ics') || lower.endsWith('.cal')) return 'text/calendar';
  return 'application/octet-stream';
}

function notifyWebHandoff(handoff: IncomingExternalFile): void {
  if (webListeners.size === 0) {
    if (webBacklog.length >= WEB_BACKLOG_LIMIT) {
      const dropped = webBacklog.shift();
      if (dropped) {
        webHandoffs.delete(dropped);
      }
    }
    webBacklog.push(handoff);
    return;
  }
  webListeners.forEach((listener) => listener(handoff));
}

/**
 * Records one launched file and announces it. Exported because a `launchQueue` consumer cannot be
 * faked in jsdom, so tests drive the announcement directly.
 */
export function deliverLaunchedWebFile(file: File): IncomingExternalFile {
  const safeName = sanitizeFileName(file.name);
  const handoff: IncomingExternalFile = {
    filename: safeName,
    mimeType: file.type || guessMimeType(safeName),
    source: 'view',
    sizeBytes: file.size,
  };
  webHandoffs.set(handoff, file);
  notifyWebHandoff(handoff);
  return handoff;
}

/** Installs the one-shot `launchQueue` consumer. Safe to call repeatedly and outside a browser. */
export function installWebFileLaunchConsumer(): boolean {
  if (launchConsumerInstalled) return true;
  if (typeof window === 'undefined' || !window.launchQueue) return false;
  launchConsumerInstalled = true;
  window.launchQueue.setConsumer((params) => {
    const handles = params.files ?? [];
    handles.forEach((handle) => {
      void handle
        .getFile()
        .then((file) => {
          deliverLaunchedWebFile(file);
        })
        .catch((err) => {
          // A revoked or moved handle cannot be read; there is nothing to hand to the importer,
          // but the launched file disappearing is worth a diagnostic line.
          logDiagnosticEvent({
            level: 'warn',
            category: 'storage',
            message: 'A launched file handle could not be read and was dropped',
            error: err,
          });
        });
    });
  });
  return true;
}

/**
 * Reads and clears any file the service worker parked after a share-sheet POST. Export exists for the
 * port tests: the worker side cannot run in jsdom, but the inbox contract it writes is real Cache API
 * storage, so a fake `caches` proves the read-and-clear half.
 */
export async function collectSharedTargetFiles(): Promise<File[]> {
  if (typeof window === 'undefined' || typeof caches === 'undefined') return [];
  try {
    const cache = await caches.open(SHARE_INBOX_CACHE);
    const keys = await cache.keys();
    const files: File[] = [];
    for (const key of keys) {
      if (!key.url.includes(SHARE_INBOX_PREFIX)) continue;
      try {
        const response = await cache.match(key);
        if (!response) continue;
        // Read bytes directly instead of handing a cross-realm `response.blob()` into `File`: Node 22's
        // `Response.blob()` returns a non-jsdom Blob that jsdom's `File` stringifies as `[object Blob]`,
        // and `response.arrayBuffer()` also avoids an extra full-file Blob copy for large shared archives.
        const bytes = await response.arrayBuffer();
        const encodedName = response.headers.get(SHARE_INBOX_NAME_HEADER) ?? '';
        let name: string;
        try {
          name = encodedName ? decodeURIComponent(encodedName) : `shared-${files.length}`;
        } catch {
          // A malformed parked name can never become a file; remove that stuck cache entry.
          await cache.delete(key);
          continue;
        }
        name = sanitizeFileName(name);
        const type =
          (response.headers.get('content-type') ?? '').split(';')[0].trim() || 'application/octet-stream';
        files.push(new File([bytes], name, { type }));
        await cache.delete(key);
      } catch {
        // One bad inbox entry is skipped without deleting it, so files already read stay returned
        // and the bad key can be retried later.
        continue;
      }
    }
    // Slot order must survive `cache.keys()`, which is insertion-ordered but not guaranteed so.
    return files.sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    // Absence is the answer: unreadable/missing inbox returns empty list.
    return [];
  }
}

/**
 * Applies one share-intake notice from the service worker: records it in the diagnostics ledger and,
 * when files were parked, hands them to the import channel immediately instead of waiting for the
 * next launch. Exported for the port tests — the worker itself cannot run in jsdom, but the notice
 * it posts is the only record a page gets when a share is refused before any page code runs.
 */
export function applyShareIntakeNotice(data: unknown): boolean {
  const payload = data as { type?: unknown; result?: unknown } | undefined;
  if (!payload || payload.type !== SHARE_INTAKE_MESSAGE_TYPE) return false;
  if (!isShareIntakeResult(payload.result)) return false;
  const result = payload.result;
  const line = describeShareIntake(result);
  logDiagnosticEvent({
    level: line.level,
    category: 'storage',
    message: `Share intake: ${line.message}`,
  });
  if (result.status === 'accepted') {
    void collectSharedTargetFiles().then((files) =>
      files.forEach((file) => deliverLaunchedWebFile(file))
    );
  }
  return true;
}

interface TauriIncomingHost {
  __pedigreeTakePendingTauriFiles?: () => unknown[];
  __pedigreeOnTauriFileReady?: (file: unknown) => void;
}

let tauriIncomingBridgeInstalled = false;

/** Windows shell file association, Jump List task and window drop all land in one queue. */
function installTauriIncomingFileBridge(): void {
  if (tauriIncomingBridgeInstalled || typeof window === 'undefined') return;
  const host = window as unknown as TauriIncomingHost;
  const take = host.__pedigreeTakePendingTauriFiles;
  if (typeof take !== 'function') return;
  tauriIncomingBridgeInstalled = true;
  const accept = (file: unknown) => {
    if (file && typeof file === 'object') notifyWebHandoff(file as IncomingExternalFile);
  };
  host.__pedigreeOnTauriFileReady = accept;
  take().forEach(accept);
}

let shareIntakeObserverInstalled = false;

/** Starts listening for the worker's notices; idempotent, and harmless outside a browser. */
export function installShareIntakeObserver(): boolean {
  if (shareIntakeObserverInstalled) return true;
  if (typeof navigator === 'undefined' || !navigator.serviceWorker) return false;
  shareIntakeObserverInstalled = true;
  navigator.serviceWorker.addEventListener('message', (event) => {
    const ev = event as MessageEvent;
    if (ev.origin && ev.origin !== globalThis.location?.origin) return;
    applyShareIntakeNotice(ev.data);
  });
  return true;
}

/** The browser implementation: files another app opened with this installed PWA. */
export const webIncomingFilePort: IncomingFilePort = {
  // Always supported in a browser: `file_handlers` needs `launchQueue`, but a `share_target` only
  // needs the service worker, and both are collected through this same port.
  isSupported: () => typeof window !== 'undefined',
  subscribe: (listener) => {
    installWebFileLaunchConsumer();
    installShareIntakeObserver();
    webListeners.add(listener);
    installTauriIncomingFileBridge();
    // Replay anything that arrived during the cold launch, then keep the backlog empty.
    while (webBacklog.length > 0) {
      const handoff = webBacklog.shift();
      if (handoff) listener(handoff);
    }
    // A share-sheet POST parks its file in the inbox; collect it on the first subscriber.
    void collectSharedTargetFiles().then((files) => {
      files.forEach((file) => deliverLaunchedWebFile(file));
    });
    return () => {
      webListeners.delete(listener);
    };
  },
  // The web host has the `File` itself, so there are no bytes to decode synchronously.
  readBytes: () => null,
  toFile: async (file) => {
    const handedOff = webHandoffs.get(file) ?? null;
    webHandoffs.delete(file);
    if (!handedOff) return null;
    return validateIncomingWebFile(handedOff, file.filename || handedOff.name);
  },
};

/**
 * The default port: whichever host this build is running in. The Android shell and a browser PWA
 * each answer one half, and a browser silently reports "unsupported" for the native half.
 */
export const defaultIncomingFilePort: IncomingFilePort = {
  isSupported: () => nativeIncomingFilePort.isSupported() || webIncomingFilePort.isSupported(),
  subscribe: (listener) => {
    const stopNative = nativeIncomingFilePort.subscribe(listener);
    const stopWeb = webIncomingFilePort.subscribe(listener);
    return () => {
      stopNative();
      stopWeb();
    };
  },
  readBytes: (file) => nativeIncomingFilePort.readBytes(file),
  toFile: async (file) =>
    (await webIncomingFilePort.toFile(file)) ?? (await nativeIncomingFilePort.toFile(file)),
};

let activePort: IncomingFilePort = defaultIncomingFilePort;

export function getIncomingFilePort(): IncomingFilePort {
  return activePort;
}

/** Swaps the port (tests, alternate shells). Returns the previous port for easy restoration. */
export function setIncomingFilePort(next: IncomingFilePort): IncomingFilePort {
  const previous = activePort;
  activePort = next;
  return previous;
}

export function resetIncomingFilePort(): void {
  activePort = defaultIncomingFilePort;
}

const IncomingFilePortContext = createContext<IncomingFilePort | null>(null);

function useIncomingFilePort(): IncomingFilePort {
  const injected = useContext(IncomingFilePortContext);
  return injected ?? getIncomingFilePort();
}

function IncomingFilePortProvider({
  value,
  children,
}: {
  value: IncomingFilePort;
  children: ReactNode;
}) {
  return <IncomingFilePortContext.Provider value={value}>{children}</IncomingFilePortContext.Provider>;
}
