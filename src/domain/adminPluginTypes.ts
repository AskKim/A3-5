/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The app-level data and actions the Admin screen takes from the host app, so
 * Admin does not reach into app or hook code on its own.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Props boundary for `AdminScreen` (`@domain/adminPluginTypes`).
 *
 * `AdminPluginProps` names the app-owned markdown pages, owner-register rows and backup action the
 * host route passes into the Admin screen. `AdminStoreActions` is the minimal store surface the
 * Admin rescue and backup cards use, so the screen never imports the workspace-store types.
 */

import type {
  AdminQuickAddBatch,
  AdminQuickAddIds,
  AdminQuickAddPhoto,
} from './adminQuickAdd';
import type { Animal, AnimalPhoto, WorkspaceSnapshot } from './models';
import type { CapturedIdeaEntry } from './suggestionsBacklog';
import type { StorageStressRowSet } from './storageStress';

/** One owner-register row shown on the Admin project-state card. */
interface AdminAttentionItem {
  readonly id: string;
  readonly title: string;
  readonly tier: 'hard' | 'soft';
  readonly action: string;
}

/** Result of the host app's Back Up Now action. */
interface AdminBackupNowResult {
  readonly filename: string;
  readonly animals: number;
  readonly photos: number;
  readonly unreadableColdCount: number;
}

/** Arguments the host app's Back Up Now action takes. */
interface AdminBackupNowDeps {
  readonly liveSnapshot: WorkspaceSnapshot;
  readonly hydrateSnapshotForExport?: (() => Promise<WorkspaceSnapshot>) | undefined;
}

/** Host app action that writes a full workspace backup file from local data. */
type AdminSaveBackupNow = (deps: AdminBackupNowDeps) => Promise<AdminBackupNowResult>;

/** Diagnostics warning callback supplied by the host for the Prompts Directory. */
export interface AdminPromptsServices {
  readonly logDiagnosticWarn: (message: string) => void;
}

/** Captured-ideas persistence port supplied by the host for the Suggestions Backlog. */
export interface AdminIdeasBacklog {
  readonly load: () => Promise<CapturedIdeaEntry[]>;
  readonly save: (rawText: string) => Promise<{
    readonly entry: CapturedIdeaEntry;
    readonly ideas: CapturedIdeaEntry[];
    readonly truncated: boolean;
  }>;
  readonly remove: (id: string) => Promise<CapturedIdeaEntry[]>;
  readonly clear: () => Promise<CapturedIdeaEntry[]>;
}

/** Host-supplied backlog markdown, ideas port and storage-protection callbacks. */
export interface AdminSuggestionsServices {
  readonly ideasBacklog: AdminIdeasBacklog;
  readonly backlogMarkdown: string;
  readonly storageFullBannerMessage: string;
  readonly isQuotaExceededError: (err: unknown) => boolean;
  readonly reportStorageWriteFailure: (actionLabel: string, err: unknown) => void;
}

export type AdminModuleStatus = 'active' | 'hidden';
export type AdminModuleHideEffect = 'screen' | 'launcher' | 'controls' | 'none';
export type AdminModuleEvidence = 'tested' | 'untested' | 'nothing';
export type AdminModuleCheckAuthor = 'ai' | 'human';

/** One outside-suite check shown in the module chart. */
interface AdminModuleCheckView {
  readonly by: AdminModuleCheckAuthor;
  readonly who: string;
  readonly on: string;
  readonly what: string;
}

/** One row of the module chart. */
export interface AdminModuleChartRowView {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly suite: string | null;
  readonly evidence: AdminModuleEvidence;
  readonly hideEffect: AdminModuleHideEffect;
  readonly hideNote: string;
  readonly checks?: readonly AdminModuleCheckView[];
  readonly category: 'framework' | 'content';
  readonly status: AdminModuleStatus;
}

/** Counts shown in the module chart header. */
export interface AdminModuleChartSummary {
  readonly framework: number;
  readonly content: number;
  readonly hidden: number;
  readonly inert: number;
  readonly aiChecked: number;
  readonly humanChecked: number;
}

/** Host-supplied module registry, copy, labels and override callbacks for Hide Module Helper. */
export interface AdminModuleRegistryProps {
  readonly frameworkIds: readonly string[];
  readonly contentIds: readonly string[];
  readonly statusFor: (id: string) => AdminModuleStatus;
  readonly ownerFor: (id: string) => string | undefined;
  readonly hideEffectFor: (id: string) => AdminModuleHideEffect;
  readonly talksToFor: (id: string) => readonly string[];
  readonly chartRows: readonly AdminModuleChartRowView[];
  readonly summarizeChart: (
    rows: readonly AdminModuleChartRowView[]
  ) => AdminModuleChartSummary;
  readonly hideEffectLabels: Readonly<Record<AdminModuleHideEffect, string>>;
  readonly evidenceLabels: Readonly<Record<AdminModuleEvidence, string>>;
  readonly checkLabels: Readonly<Record<AdminModuleCheckAuthor, string>>;
  readonly hiderBehaviour: {
    readonly hides: readonly string[];
    readonly keeps: readonly string[];
  };
  readonly chartLegend: readonly string[];
  readonly effectiveStatusFor: (id: string) => AdminModuleStatus;
  readonly isModuleId: (id: string) => boolean;
  readonly setSandboxOverride: (id: string, status: AdminModuleStatus) => void;
  readonly clearSandboxOverrides: () => void;
}

/** One tracked one-off UI item switch. */
export interface AdminUiItemSwitchView {
  readonly where: string;
  readonly description: string;
  readonly status: AdminModuleStatus;
}

/** One UI item switch row with its id. */
interface AdminUiItemSwitchRowView extends AdminUiItemSwitchView {
  readonly id: string;
}

/** Host-supplied one-off UI item switches, formatters and snippet builder. */
export interface AdminUiItemSwitchesProps {
  readonly switches: Readonly<Record<string, AdminUiItemSwitchView>>;
  readonly listRows: (
    switches: Readonly<Record<string, AdminUiItemSwitchView>>
  ) => readonly AdminUiItemSwitchRowView[];
  readonly summarizeRows: (
    rows: readonly AdminUiItemSwitchRowView[]
  ) => { readonly total: number; readonly active: number; readonly hidden: number };
  readonly buildSnippet: (rows: readonly AdminUiItemSwitchRowView[]) => string;
  readonly uiItemKey: (id: string) => string;
}

/** One package boundary listed by the engine extraction report. */
export interface AdminExtractionSurfaceView {
  readonly path: string;
  readonly owns: string;
  readonly provenBy: string;
}

/** Counted engine extraction readiness figures. */
export interface AdminEngineExtractionSummary {
  readonly reusableModules: readonly string[];
  readonly appShellModules: readonly string[];
  readonly contentModules: readonly string[];
  readonly activeModules: number;
  readonly hiddenModules: number;
  readonly surfaceCount: number;
  readonly gates: readonly string[];
}

/** Host-supplied engine extraction report data and formatters. */
export interface AdminEngineExtractionProps {
  readonly surfaces: readonly AdminExtractionSurfaceView[];
  readonly proofGates: readonly string[];
  readonly summarize: (
    overrides: Readonly<Record<string, AdminModuleStatus | undefined>>
  ) => AdminEngineExtractionSummary;
  readonly describe: (
    overrides: Readonly<Record<string, AdminModuleStatus | undefined>>
  ) => readonly string[];
}

/** All host data and callbacks the Hide Module Helper page and its sections use. */
export interface AdminHiderHelperProps {
  readonly modules: AdminModuleRegistryProps;
  readonly uiItems: AdminUiItemSwitchesProps;
  readonly engineExtraction: AdminEngineExtractionProps;
}

/** App-level data and callbacks the host app passes into `AdminScreen` and Admin sub-views. */
export interface AdminPluginProps {
  /** Agent expectations markdown page, bundled by the host app. */
  readonly agentExpectationsMarkdown: string;
  /** Pre-release verification markdown page, bundled by the host app. */
  readonly preReleaseVerificationMarkdown: string;
  /** Project rules markdown card shown on the Admin screen. */
  readonly projectRulesMarkdown: string;
  /** Open owner-register rows shown on the project-state card. */
  readonly humanRegisterOpenItems: readonly AdminAttentionItem[];
  /** Back Up Now action provided by the host app. */
  readonly saveBackupNow: AdminSaveBackupNow;
  /** Prompts Directory host callbacks. */
  readonly prompts: AdminPromptsServices;
  /** Suggestions Backlog host data, port and storage callbacks. */
  readonly suggestions: AdminSuggestionsServices;
  /** Hide Module Helper host data, labels and callbacks. */
  readonly hiderHelper: AdminHiderHelperProps;
  /** Workflows route catalog. */
  readonly workflows: AdminWorkflowsData;
  /** Storage Stress host port, run helpers and content. */
  readonly storageStress: AdminStorageStressServices;
  /** Installer builds page host reader, formatters and quick-add pack cache. */
  readonly installerBuilds: AdminInstallerBuildsPageServices;
}

import type { ImportSummaryLine } from './importedAnimalCompleteness';

/** Minimal workspace-store members the Admin backup and restore cards use. */
export interface AdminStoreActions {
  readonly hydrateSnapshotForExport: (
    targetSnapshot?: WorkspaceSnapshot
  ) => Promise<WorkspaceSnapshot>;
  readonly recordBackupExport: (format: 'zip' | 'sqlite' | 'json', fileName?: string) => Promise<void>;
  readonly importJsonBackup: (
    jsonText: string,
    mode: 'merge' | 'replace'
  ) => Promise<ImportSummaryLine[] | undefined>;
  readonly importBackupArchiveBytes: (
    bytes: Uint8Array,
    fileName: string,
    mode: 'merge' | 'replace'
  ) => Promise<ImportSummaryLine[] | undefined>;
}

/**
 * Admin Quick Add panel boundary: host-supplied adapter, write and cache callbacks.
 *
 * Host adapter in this repo: `src/app/ports/storageStress.ts`,
 * `src/app/ports/adminQuickAddRun.ts` and `src/app/adminQuickAddPack.ts`. Because the panel mounts
 * inside the staying `AnimalEditorModal`, the adapter must be stubbed or lazy-gated with the
 * admin module so those imports do not enter the keeper build.
 */
export interface AdminQuickAddWriteAdapter {
  saveAnimalsBatch(rows: Animal[]): Promise<void>;
  saveAnimalPhotosBatch(rows: AnimalPhoto[]): Promise<void>;
  deleteAnimalsBatch(ids: string[]): Promise<void>;
  deleteAnimalPhotosBatch?(ids: string[]): Promise<void>;
  deleteAnimalPhoto?(id: string): Promise<void>;
}

/** The cached photo pack shape the panel loads on open. */
export interface AdminQuickAddPackLoad {
  readonly photos: readonly AdminQuickAddPhoto[];
  readonly source: 'cache' | 'none';
}

/** Callbacks `AdminQuickAddPanel` receives instead of importing app code. */
export interface AdminQuickAddServices {
  readonly getAdapter: () => AdminQuickAddWriteAdapter | null;
  readonly writeBatch: (
    adapter: AdminQuickAddWriteAdapter,
    batch: Pick<AdminQuickAddBatch, 'animals' | 'photos'>
  ) => Promise<void>;
  readonly clearIds: (
    adapter: AdminQuickAddWriteAdapter,
    ids: AdminQuickAddIds
  ) => Promise<void>;
  readonly loadPack: () => Promise<AdminQuickAddPackLoad>;
}

/** One workflow row the Workflows screen renders. */
export interface AdminWorkflowEntryView {
  readonly file: string;
  readonly name: string;
  readonly group: string;
  readonly humans: string;
}

/** One grouped section the Workflows screen renders. */
interface AdminWorkflowSectionView {
  readonly group: string;
  readonly entries: readonly AdminWorkflowEntryView[];
}

/** Host-supplied workflow catalog for `AdminWorkflowsScreen`. */
export interface AdminWorkflowsData {
  readonly workflows: readonly AdminWorkflowEntryView[];
  readonly sections: readonly AdminWorkflowSectionView[];
}

/** Installer artifact line shape used by `AdminInstallerBuildsPage`. */
export interface AdminInstallerArtifactView {
  readonly name: string;
  readonly state: 'available' | 'expired' | 'missing';
  readonly sizeInBytes: number | null;
  readonly expiresAt: string | null;
}

/** Workflow metadata used by `AdminInstallerBuildsPage`. */
interface AdminInstallerWorkflowSpec {
  readonly id: 'android' | 'windows';
  readonly label: string;
  readonly workflowFile: string;
  readonly expectedArtifacts: readonly string[];
}

/** GitHub run fields used by `AdminInstallerBuildsPage`. */
interface AdminInstallerRun {
  readonly id: number;
  readonly status: string;
  readonly conclusion: string | null;
  readonly headSha: string;
  readonly createdAt: string | null;
  readonly updatedAt: string | null;
  readonly htmlUrl: string | null;
}

/** One build card report used by `AdminInstallerBuildsPage`. */
export interface AdminInstallerBuildReport {
  readonly workflow: AdminInstallerWorkflowSpec;
  readonly state: 'fresh' | 'stale';
  readonly staleReasons: readonly string[];
  readonly run: AdminInstallerRun | null;
  readonly artifacts: readonly AdminInstallerArtifactView[];
  readonly inProgressRun: AdminInstallerRun | null;
  readonly workflowUrl: string;
  readonly runUrl: string | null;
  readonly artifactsUrl: string | null;
}

/** Failure answer from the installer build check. */
export interface AdminInstallerBuildsFailure {
  readonly ok: false;
  readonly kind: 'offline' | 'rate-limited' | 'network' | 'http' | 'bad-response';
  readonly message: string;
  readonly detail: string | null;
  readonly status: number | null;
  readonly rateLimitResetMs: number | null;
}

/** Success answer from the installer build check. */
export interface AdminInstallerBuildsSuccess {
  readonly ok: true;
  readonly repo: string;
  readonly fetchedAtMs: number;
  readonly mainHeadSha: string;
  readonly mainHeadDate: string | null;
  readonly builds: readonly AdminInstallerBuildReport[];
}

/** Snapshot returned by the host installer build reader. */
type AdminInstallerBuildsSnapshot =
  | AdminInstallerBuildsSuccess
  | AdminInstallerBuildsFailure;

/** Host-supplied installer builds reader and formatting helpers. */
interface AdminInstallerBuildsServices {
  readonly repo: string;
  readonly fetchBuilds: (
    options?: { readonly signal?: AbortSignal }
  ) => Promise<AdminInstallerBuildsSnapshot>;
  readonly shortSha: (sha: string | null) => string;
  readonly formatUtc: (iso: string | null) => string | null;
  readonly formatBytes: (bytes: number | null) => string | null;
  readonly daysUntil: (iso: string | null, nowMs: number) => number | null;
  readonly plainRunStatus: (status: string) => string;
}

/** Host-supplied quick-add pack reader, fetcher and URL data. */
export interface AdminQuickAddPackServices {
  readonly filename: string;
  readonly packUrl: string;
  readonly readCached: () => Promise<AdminQuickAddPackLoad | null>;
  readonly fetchAndCache: () => Promise<{
    readonly photos: readonly AdminQuickAddPhoto[];
    readonly text: string;
  } | null>;
}

/** Full host service slice for the Admin Installer builds page. */
export interface AdminInstallerBuildsPageServices
  extends AdminInstallerBuildsServices, AdminQuickAddPackServices {}

/** Storage facts and adapter handle `StorageStressPage` gets from the host. */
export interface AdminStorageStressAdapterPort {
  saveSpeciesProfile(profile: WorkspaceSnapshot['speciesProfiles'][number]): Promise<void>;
  deleteSpeciesProfile(id: string): Promise<void>;
  saveAnimalsBatch(rows: Animal[]): Promise<void>;
  saveBreeding(row: WorkspaceSnapshot['breedings'][number]): Promise<void>;
  saveBreedingsBatch?(rows: WorkspaceSnapshot['breedings'][number][]): Promise<void>;
  saveAnimalPhotosBatch(rows: AnimalPhoto[]): Promise<void>;
  deleteAnimalsBatch(ids: string[]): Promise<void>;
  deleteBreeding(id: string): Promise<void>;
  deleteBreedingsBatch?(ids: string[]): Promise<void>;
  deleteAnimalPhoto(id: string): Promise<void>;
  deleteAnimalPhotosBatch?(ids: string[]): Promise<void>;
  releaseDuplicateMirror?(): Promise<void>;
}

/** Host storage port the Storage Stress page asks for device and backup facts. */
interface AdminStorageStressStoragePort {
  hasLocalBackupStore(): boolean;
  saveRollingBackup(snapshot: WorkspaceSnapshot): Promise<void>;
  readUsageBytes(): Promise<number | null>;
  readStorageEstimate(): Promise<{ usageBytes: number; quotaBytes: number } | null>;
  resetRunBytesWritten(): void;
  readRunBytesWritten(): number;
  releaseStressCopies(): Promise<void>;
  describeDevice(): string;
}

/** Write, clear and row-set helpers the Storage Stress page uses. */
interface AdminStorageStressRunServices {
  readonly writeRun: (
    adapter: AdminStorageStressAdapterPort,
    dataset: StorageStressRowSet,
    onProgress?: (rowsDone: number) => void
  ) => Promise<number>;
  readonly removeRun: (
    adapter: AdminStorageStressAdapterPort,
    ids: {
      readonly animalIds: readonly string[];
      readonly breedingIds: readonly string[];
      readonly photoIds: readonly string[];
      readonly profileIds: readonly string[];
    },
    onProgress?: (rowsDone: number) => void
  ) => Promise<number>;
  readonly rowSetWritten: (
    dataset: StorageStressRowSet,
    rowsDone: number
  ) => StorageStressRowSet | null;
}

/** Host-supplied callbacks and content for `StorageStressPage`. */
export interface AdminStorageStressServices {
  readonly storagePort: AdminStorageStressStoragePort;
  readonly getAdapter: () => AdminStorageStressAdapterPort | null;
  readonly run: AdminStorageStressRunServices;
  readonly getLocalStorage: () => Storage | null;
  readonly outsideToolsRaw: string;
}
