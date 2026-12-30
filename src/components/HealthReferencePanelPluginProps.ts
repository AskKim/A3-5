/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The inputs the Health Reference library takes from the app it is shown in.
 * PART 2 — FOR AI / DEVELOPERS: Standalone prop contract for the `healthReference` plugin package.
 * Only types cross the boundary, so the package keeps no runtime dependency on host code.
 */

import type {
  PreferredWikiSource,
  RestrictedWikiSource,
  VetDocFileEntry,
  VetDocsBackupReminderEvaluation,
  VetDocsFolderMeta,
  VetDocsReminderIntervalDays,
} from '@askkim/health-reference/healthReference';

export type HealthReferenceVetDocsPermissionState =
  | 'granted'
  | 'prompt'
  | 'denied'
  | 'unsupported';

export interface HealthReferenceVetDocsStatus {
  supported: boolean;
  hasDirectoryHandle: boolean;
  permissionState: HealthReferenceVetDocsPermissionState;
  meta: VetDocsFolderMeta;
  reminder: VetDocsBackupReminderEvaluation;
}

export interface HealthReferenceVetFileHandle {
  readonly kind?: 'file' | 'directory';
  readonly name?: string;
  getFile?(): Promise<Blob | File>;
}

export interface HealthReferenceVetDocsScan {
  entries: VetDocFileEntry[];
  fileHandles: Map<string, HealthReferenceVetFileHandle>;
  truncated: boolean;
  scannedAtIso: string;
}

/** Host-supplied storage port for the local veterinary PDF folder and wiki source settings. */
export interface HealthReferenceVetDocsPort {
  getVetDocsFolderStatus(): Promise<HealthReferenceVetDocsStatus>;
  connectVetDocsFolder(): Promise<{
    status: HealthReferenceVetDocsStatus;
    scan: HealthReferenceVetDocsScan;
  }>;
  reauthorizeVetDocsFolder(): Promise<{
    status: HealthReferenceVetDocsStatus;
    scan: HealthReferenceVetDocsScan | null;
  }>;
  refreshVetDocsFolderScan(): Promise<{
    status: HealthReferenceVetDocsStatus;
    scan: HealthReferenceVetDocsScan | null;
  }>;
  disconnectVetDocsFolder(): Promise<HealthReferenceVetDocsStatus>;
  saveVetDocsLocationNote(note: string): VetDocsFolderMeta;
  markVetDocsBackedUpNow(): VetDocsFolderMeta;
  snoozeVetDocsBackupReminder(days?: number): VetDocsFolderMeta;
  setVetDocsReminderIntervalDays(intervalDays: VetDocsReminderIntervalDays): VetDocsFolderMeta;
  readVetPdfFromHandle(
    handle: HealthReferenceVetFileHandle,
    fallbackName: string
  ): Promise<{ blob: Blob; fileName: string; sizeBytes: number }>;
  subscribeVetDocsMetaChange(listener: (meta: VetDocsFolderMeta) => void): () => void;
  subscribeRestrictedWikiSourcesChange(listener: (sources: RestrictedWikiSource[]) => void): () => void;
  subscribePreferredWikiSourcesChange(listener: (sources: PreferredWikiSource[]) => void): () => void;
  subscribeAllowedWikiLanguagesChange(listener: (languages: string[]) => void): () => void;
  readAllowedWikiLanguages(): string[];
  readPreferredWikiSources(): PreferredWikiSource[];
  readRestrictedWikiSources(): RestrictedWikiSource[];
  addCustomRestrictedWikiSource(input: {
    name: string;
    domain?: string;
    reason?: string;
  }): RestrictedWikiSource[];
  removeCustomRestrictedWikiSource(id: string): RestrictedWikiSource[];
  addCustomPreferredWikiSource(input: {
    name: string;
    domain?: string;
    domainSuffix?: string;
    description?: string;
  }): PreferredWikiSource[];
  removeCustomPreferredWikiSource(id: string): PreferredWikiSource[];
}

export interface HealthReferencePanelProps {
  speciesName: string;
  initialSection?: 'all' | 'wikis' | 'pdfs';
  onStatusNotice?: (msg: string) => void;
  isOnline: boolean;
  offlineLinkMessage: string;
  vetDocs: HealthReferenceVetDocsPort;
  openExternalUrl?: (url: string, purpose: string) => boolean | void;
  downloadPdf: (fileName: string, blob: Blob) => Promise<void> | void;
}

export interface HealthReferenceModalProps {
  speciesName: string;
  initialSection?: 'all' | 'wikis' | 'pdfs';
  onStatusNotice?: (msg: string) => void;
  onClose: () => void;
}
