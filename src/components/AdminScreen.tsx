/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The admin room. The tools that are not breeding work, listed in one place so the owner's toolkit leaves together.
 *
 * This screen is precached on purpose so it stays reachable offline and after a failed update
 * (owner ruling 2026-12-17); that ruling is why this file carries so much bundle weight, and it
 * must not be split out or trimmed for size.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin Screen (`AdminScreen`).
 *
 * A read-only operator surface, reached from the Quick Launchers at the top of Settings:
 * - Admin tools it hosts today: the Prompts Directory, the Suggestion Backlog and the Module
 *   reference, each an existing screen opened as its own route so their back behavior and lazy
 *   chunks are unchanged. They follow the `admin` module (`MODULE_OWNERS`), so this page is only a
 *   list of doors.
 * - The human attention register opens in place (`HumanAttentionRegisterPage`) rather than as a
 *   fourth route: it is owner-only, hidden with `admin`, and a route would cost a module id, a
 *   lazy chunk and a chunk-budget re-pin for a page no adopter ever opens. It has its own
 *   "Back to Admin" so it still reads as a page.
 * - "Hide Module Helper" is one door to the Hide Module Helper page, which holds the module
 *   chart and the live switch list together. Nothing module-related stays behind as a second
 *   entry point on this page, so there is one heading and one place to edit a module.
 *
 * - The run page (`RunPage`) opens in place for the same reason: it says where the plan queue went
 *   when the plans left this repo, and it holds no count of its own.
 *   committed, test-checked data, and it is read-only, so it earns no route of its own.
 * It is deliberately not a control panel: the Module Hider stays a one-word edit in
 * `src/app/ModuleHider.ts`, which is what the release flow reviews. This screen must never write.
 */

import { Activity, AlertTriangle, ArrowLeft, BookOpen, ClipboardCheck, ClipboardList, Download, FileCode2, FileText, HelpCircle, Layers, LayoutGrid, Lightbulb, ShieldCheck, Upload, X } from 'lucide-react';
import React, { Suspense, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import { readBlobAsArrayBuffer, readBlobAsText } from '@utils/es2018Shims';
import {
  MAX_JSON_BACKUP_BYTES,
  MAX_ZIP_ARCHIVE_BYTES,
  hasJsonMagic,
  hasZipMagic,
  sanitizeFileName,
  validateUploadFileSize,
} from '../domain/inputSanitization';
import { HumanAttentionRegisterPage } from './HumanAttentionRegisterPage';
import { AdminInstallerBuildsPage } from './AdminInstallerBuildsPage';
import { RunPage } from './RunPage';
import { MarkdownLite } from './MarkdownLite';
import { DialogShell } from './DialogShell';
import type { WorkspaceSnapshot } from '../domain/models';
import type { AdminPluginProps, AdminStoreActions } from '../domain/adminPluginTypes';
// Imported, not lazily split: Lost & Found is a page inside Admin, and Admin is one chunk that a
// release build drops whole. A lazy page here would buy a separate chunk, a route-shaped edge and a
// boot-closure entry for a page nobody but the owner opens.
import { LostAndFoundPage } from './LostAndFoundPage';
// An owner tool with a full-page view inside this screen, like Lost & Found: it costs no module id
// and no route, and it leaves the build whole when this Admin route is stubbed. The page itself is
// loaded only when the keeper opens it, so Admin does not carry its table and export code.
import type { StorageStressStorePort } from './StorageStressPage';
import { InlineChunkBoundary, retryableLazy } from '@utils/lazyRoute';
const StorageStressPage = retryableLazy<
  React.ComponentProps<typeof import('./StorageStressPage')['StorageStressPage']>
>(() => import('./StorageStressPage').then((module) => ({ default: module.StorageStressPage })));
import { TeamworkViewerPage } from './TeamworkViewerPage';
import { SimulateErrorsPage as BuiltInSimulateErrorsPage, type SimulateErrorsPageProps } from './SimulateErrorsPage';

export interface AdminScreenProps extends AdminPluginProps {
  onBackToSettings: () => void;
  onOpenPrompts: () => void;
  onOpenSuggestions: () => void;
  onOpenModules: () => void;
  onOpenWorkflows: () => void;
  /** The live workspace, so a Lost & Found demo draws real counts. Absent only in a bare test. */
  snapshot?: WorkspaceSnapshot;
  /** The store handle the Storage Stress page and Back Up / Restore Now write through. Absent only in a bare test. */
  store?: StorageStressStorePort & Partial<AdminStoreActions>;
  /** Opens one of the routes a Lost & Found row links to. */
  onOpenRoute?: (route: string) => void;
  /** Diagnostics hook the Admin route passes in for the Simulate errors page. */
  getDiagnosticsPort?: SimulateErrorsPageProps['getDiagnosticsPort'];
  /** Real CrashErrorBoundary the Admin route passes in for the boot panic tile. */
  crashErrorBoundary?: SimulateErrorsPageProps['CrashErrorBoundary'];
  /** The lazily loaded Simulate errors page, handed over by the Admin route. */
  simulateErrorsPage?: ComponentType<SimulateErrorsPageProps>;
}

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';
const CARD_BUTTON_CLASS = `${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`;
const FLEX_ROW_CLASS = 'flex items-center gap-2';
const SECTION_TITLE_CLASS = 'font-display text-sm font-bold text-[var(--workspace-ink)]';
const SAGE_ICON_CLASS = 'h-4 w-4 text-[var(--workspace-sage)]';
const SAGE_ICON_LOCK_CLASS = 'h-4 w-4 shrink-0 text-[var(--workspace-sage)]';
const TEXT_LABEL_CLASS = 'text-sm font-semibold text-[var(--workspace-ink)]';
const MUTED_HINT_CLASS = 'mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]';

/**
 * The "Hide Module Helper" door: one button to the page that owns both halves of module hiding,
 * so Admin carries no module table and no second title of its own.
 */
function HideModuleHelperButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={CARD_BUTTON_CLASS}
    >
      <div className={FLEX_ROW_CLASS}>
        <Layers className={SAGE_ICON_LOCK_CLASS} aria-hidden="true" />
        <span className={TEXT_LABEL_CLASS}>Hide Module Helper</span>
      </div>
      <p className={MUTED_HINT_CLASS}>
        The module chart and the live switch list: every module, what hiding it removes, and the
        copyable <span className="font-mono">MODULE_STATUS</span> block.
      </p>
    </button>
  );
}


type AdminToolTone = 'sage' | 'terracotta';

function AdminToolCard({
  label,
  blurb,
  icon: Icon,
  tone = 'sage',
  onClick,
}: {
  label: string;
  blurb: React.ReactNode;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: 'true' }>;
  tone?: AdminToolTone;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={CARD_BUTTON_CLASS}
    >
      <div className={FLEX_ROW_CLASS}>
        <Icon
          className={
            tone === 'terracotta'
              ? 'h-4 w-4 text-[var(--workspace-terracotta)]'
              : SAGE_ICON_CLASS
          }
          aria-hidden="true"
        />
        <span className={TEXT_LABEL_CLASS}>{label}</span>
      </div>
      <p className={MUTED_HINT_CLASS}>{blurb}</p>
    </button>
  );
}

type OperatorDocId = 'release' | 'agents';

export function AdminScreen({
  onBackToSettings,
  onOpenPrompts,
  onOpenSuggestions,
  onOpenModules,
  onOpenWorkflows,
  snapshot,
  store,
  onOpenRoute,
  getDiagnosticsPort,
  crashErrorBoundary,
  simulateErrorsPage,
  agentExpectationsMarkdown,
  preReleaseVerificationMarkdown,
  projectRulesMarkdown,
  humanRegisterOpenItems,
  saveBackupNow,
  storageStress,
  installerBuilds,
}: AdminScreenProps) {
  const operatorDocs = [
    {
      id: 'release' as const,
      label: 'Pre-release verification',
      blurb:
        'The browser and device sweep to run on a preview before merging to release and pinning a version tag.',
      body: preReleaseVerificationMarkdown,
      icon: ShieldCheck,
    },
    {
      id: 'agents' as const,
      label: 'Agent expectations',
      blurb:
        'How any agent reports verification, and when it has to push back instead of agreeing.',
      body: agentExpectationsMarkdown,
      icon: FileText,
    },
  ];
  const [openDoc, setOpenDoc] = useState<OperatorDocId | null>(null);
  const [showAttentionRegister, setShowAttentionRegister] = useState(false);
  const [showLostAndFound, setShowLostAndFound] = useState(false);
  const [showStorageStress, setShowStorageStress] = useState(false);
  const [showSimulateErrors, setShowSimulateErrors] = useState(false);
  const [showRunPage, setShowRunPage] = useState(false);
  const [showInstallerBuilds, setShowInstallerBuilds] = useState(false);
  const [showTeamworkViewer, setShowTeamworkViewer] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const restoreFileInputRef = useRef<HTMLInputElement | null>(null);
  const openDocContent = operatorDocs.find((doc) => doc.id === openDoc) ?? null;

  const handleBackupNow = async () => {
    if (backupBusy || restoreBusy) return;
    setBackupBusy(true);
    setBackupError(null);
    setBackupFeedback(null);
    try {
      if (!snapshot) {
        throw new Error(
          'The workspace is not ready to back up yet. Wait for the app to finish opening, then try again.'
        );
      }
      const hydrateSnapshotForExport = store?.hydrateSnapshotForExport;
      const result = await saveBackupNow({
        liveSnapshot: snapshot,
        hydrateSnapshotForExport: hydrateSnapshotForExport
          ? () => hydrateSnapshotForExport(snapshot)
          : undefined,
      });
      await store?.recordBackupExport?.('json', result.filename);
      const coldWarning =
        result.unreadableColdCount > 0
          ? `; ${result.unreadableColdCount} cold-store bundle${result.unreadableColdCount === 1 ? '' : 's'} could not be read`
          : '';
      setBackupFeedback(
        `Saved ${result.filename} (${result.animals} animal${result.animals === 1 ? '' : 's'}, ${result.photos} embedded photo${result.photos === 1 ? '' : 's'}${coldWarning}).`
      );
    } catch (err: unknown) {
      // The rescue card shows this failure in its alert line; no backup file was written.
      setBackupError(err instanceof Error ? err.message : 'Could not save a workspace backup.');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleRestoreFilePick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || backupBusy || restoreBusy) return;
    setRestoreBusy(true);
    setBackupError(null);
    setBackupFeedback(null);
    const safeName = sanitizeFileName(file.name);
    const lower = safeName.toLowerCase();
    const isArchive = lower.endsWith('.zip') || lower.endsWith('.pedigree');
    const isJson = lower.endsWith('.json');
    try {
      const sizeCheck = validateUploadFileSize(
        safeName,
        file.size,
        isArchive ? MAX_ZIP_ARCHIVE_BYTES : MAX_JSON_BACKUP_BYTES,
        isArchive ? 'a ZIP' : 'a JSON'
      );
      if (!sizeCheck.ok) {
        setBackupError(`${sizeCheck.error} Nothing in your records was changed.`);
        return;
      }
      if (!isArchive && !isJson) {
        setBackupError(
          `File "${safeName}" is not a .JSON or .ZIP backup file. Pick a .JSON or .ZIP backup this app wrote. Nothing in your records was changed.`
        );
        return;
      }
      if (isArchive) {
        const head = new Uint8Array(await readBlobAsArrayBuffer(file.slice(0, 64)));
        if (!hasZipMagic(head)) {
          setBackupError(
            `File "${safeName}" is not a valid ZIP backup archive. Pick a .ZIP backup this app wrote. Nothing in your records was changed.`
          );
          return;
        }
        if (!store?.importBackupArchiveBytes) {
          throw new Error('The workspace is not ready to restore a backup yet.');
        }
        const buf = await readBlobAsArrayBuffer(file);
        const summary = await store.importBackupArchiveBytes(new Uint8Array(buf), safeName, 'replace');
        setBackupFeedback(
          `Restored ${safeName}${summary?.length ? ` (${summary[0]})` : ''}.`
        );
      } else {
        const head = new Uint8Array(await readBlobAsArrayBuffer(file.slice(0, 64)));
        if (!hasJsonMagic(head)) {
          setBackupError(
            `File "${safeName}" is not a valid JSON backup file. Pick a .JSON backup this app wrote. Nothing in your records was changed.`
          );
          return;
        }
        if (!store?.importJsonBackup) {
          throw new Error('The workspace is not ready to restore a backup yet.');
        }
        const text = await readBlobAsText(file);
        const summary = await store.importJsonBackup(text, 'replace');
        setBackupFeedback(
          `Restored ${safeName}${summary?.length ? ` (${summary[0]})` : ''}.`
        );
      }
    } catch (err: unknown) {
      // The rescue card shows this failure in its alert line; no restore was applied.
      const rawMessage =
        err instanceof Error ? err.message : 'Could not restore that backup file.';
      setBackupError(
        safeName === file.name ? rawMessage : rawMessage.split(file.name).join(safeName)
      );
    } finally {
      setRestoreBusy(false);
    }
  };

  if (showInstallerBuilds) {
    return (
      <AdminInstallerBuildsPage
        onBackToAdmin={() => setShowInstallerBuilds(false)}
        services={installerBuilds}
      />
    );
  }

  if (showRunPage) {
    return <RunPage onBackToAdmin={() => setShowRunPage(false)} />;
  }

  if (showTeamworkViewer) {
    return <TeamworkViewerPage onBackToAdmin={() => setShowTeamworkViewer(false)} />;
  }

  if (showStorageStress) {
    return (
      <InlineChunkBoundary label="the Storage Stress page">
        <Suspense fallback={null}>
          <StorageStressPage
            store={store as StorageStressStorePort}
            services={storageStress}
            onBackToAdmin={() => setShowStorageStress(false)}
          />
        </Suspense>
      </InlineChunkBoundary>
    );
  }

  const SimulateErrorsPageView = simulateErrorsPage ?? BuiltInSimulateErrorsPage;
  if (showSimulateErrors && getDiagnosticsPort && crashErrorBoundary) {
    return (
      <InlineChunkBoundary label="the Simulate errors page">
        <Suspense fallback={null}>
          <SimulateErrorsPageView
            React={React}
            CrashErrorBoundary={crashErrorBoundary}
            getDiagnosticsPort={getDiagnosticsPort}
            onBackToAdmin={() => setShowSimulateErrors(false)}
            onOpenRoute={onOpenRoute}
          />
        </Suspense>
      </InlineChunkBoundary>
    );
  }

  if (showAttentionRegister) {
    return <HumanAttentionRegisterPage onBackToAdmin={() => setShowAttentionRegister(false)} />;
  }

  if (showLostAndFound) {
    return (
      <LostAndFoundPage
        snapshot={snapshot as WorkspaceSnapshot}
        onBackToAdmin={() => setShowLostAndFound(false)}
        onOpenRoute={(route) => onOpenRoute?.(route)}
      />
    );
  }

  return (
    <section className="space-y-5" aria-labelledby="page-title">
      {/* This header is the page's anchor target: a link to `#admin-screen-title` lands on the
          Admin title instead of a dead fragment. */}
      <header
        id="admin-screen-title"
        className={`${CARD_CLASS} flex flex-wrap items-start justify-between gap-3`}
      >
        <div className="min-w-0 space-y-1">
          <div className={FLEX_ROW_CLASS}>
            <LayoutGrid
              className="h-5 w-5 shrink-0 text-[var(--workspace-sage)]"
              aria-hidden="true"
            />
            <h1
              id="page-title"
              className="font-display text-xl font-bold text-[var(--workspace-ink)]"
            >
              Admin
            </h1>
          </div>
          <p className="text-xs text-[var(--workspace-muted)] max-w-2xl leading-relaxed">
            The owner&apos;s tools in one room. Nothing here changes your records, and nothing here
            switches a module off.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToSettings}
          className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Back to Settings</span>
        </button>
      </header>

      {/*
        Back Up Now & Restore Backup (D1/D2): the durable rescue actions in the always-cached Admin
        screen. Both use the existing full-backup builder/importer with no network.
      */}
      <section className={CARD_CLASS} aria-labelledby="admin-backup-now-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className={FLEX_ROW_CLASS}>
              <Download
                className={SAGE_ICON_LOCK_CLASS}
                aria-hidden="true"
              />
              <h2
                id="admin-backup-now-title"
                className={SECTION_TITLE_CLASS}
              >
                Back Up Now
              </h2>
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              One press saves a full workspace backup file from the data already on this device,
              using the local file save. It works offline and never uses the network.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleBackupNow()}
              disabled={backupBusy || restoreBusy}
              aria-busy={backupBusy}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{backupBusy ? 'Backing Up…' : 'Back Up Now'}</span>
            </button>
            <button
              type="button"
              onClick={() => restoreFileInputRef.current?.click()}
              disabled={backupBusy || restoreBusy}
              aria-busy={restoreBusy}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-[var(--workspace-ink)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{restoreBusy ? 'Restoring…' : 'Restore Backup'}</span>
            </button>
            <input
              ref={restoreFileInputRef}
              type="file"
              accept=".json,.zip,.pedigree,application/json,application/zip"
              aria-label="Restore backup file"
              className="hidden"
              onChange={(event) => void handleRestoreFilePick(event)}
            />
          </div>
        </div>
        {backupFeedback && (
          <p
            role="status"
            className="mt-3 text-xs leading-relaxed text-[var(--workspace-ink)]"
          >
            {backupFeedback}
          </p>
        )}
        {backupError && (
          <p role="alert" className="mt-3 text-xs leading-relaxed text-[var(--workspace-danger)]">
            {backupError}
          </p>
        )}
      </section>

      {/*
        The project state card. Its numbers come from the owner register, which the repo generates,
        so this page never holds a count of its own. The plan counts left with the plans queue
        (2026-12-19).
      */}
      <section className="space-y-3" aria-labelledby="admin-project-state-title">
        <div className={FLEX_ROW_CLASS}>
          <Activity className={SAGE_ICON_CLASS} aria-hidden="true" />
          <h2
            id="admin-project-state-title"
            className={SECTION_TITLE_CLASS}
          >
            Project state
          </h2>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <div className={CARD_CLASS}>
            <h3 className="mb-2 font-display text-sm font-bold text-[var(--workspace-ink)]">
              Rules an agent follows
            </h3>
            <MarkdownLite source={projectRulesMarkdown} />
          </div>
          <div className={CARD_CLASS}>
            <h3 className={SECTION_TITLE_CLASS}>
              Needs the owner ({humanRegisterOpenItems.length})
            </h3>
            <ul className="mt-2 space-y-2">
              {[...humanRegisterOpenItems]
                .sort((a, b) => (a.tier === b.tier ? 0 : a.tier === 'hard' ? -1 : 1))
                .slice(0, 3)
                .map((item) => (
                  <li key={item.id} className="text-[11px] leading-relaxed">
                    <span className="font-semibold text-[var(--workspace-ink)]">{item.title}</span>{' '}
                    <span className="text-[var(--workspace-muted)]">({item.tier})</span>
                    <p className="text-[var(--workspace-muted)]">{item.action}</p>
                  </li>
                ))}
            </ul>
            <button
              type="button"
              onClick={() => setShowAttentionRegister(true)}
              className="mt-3 min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold"
            >
              All owner rows
            </button>
          </div>
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="admin-tools-title">
        <div className={FLEX_ROW_CLASS}>
          <LayoutGrid className={SAGE_ICON_CLASS} aria-hidden="true" />
          <h2
            id="admin-tools-title"
            className={SECTION_TITLE_CLASS}
          >
            Admin tools
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <AdminToolCard
            label="Prompts Directory"
            blurb="The system instructions and prompts this project keeps, with their status and purpose."
            icon={FileCode2}
            onClick={onOpenPrompts}
          />
          <AdminToolCard
            label="Suggestion Backlog"
            blurb="The owner's scratch pad of ideas, worked one entry at a time between releases. Moves with this page when the admin module is hidden."
            icon={Lightbulb}
            tone="terracotta"
            onClick={onOpenSuggestions}
          />
          <AdminToolCard
            label="Workflows"
            blurb="Every GitHub workflow in this build, grouped by the work it does, with the human summary from the top of each file."
            icon={ClipboardList}
            onClick={onOpenWorkflows}
          />
          <AdminToolCard
            label="Human attention"
            blurb="Everything that waits on a person — release checks, owner decisions, accounts and device proofs — with a tick list kept on this device."
            icon={ClipboardCheck}
            tone="terracotta"
            onClick={() => setShowAttentionRegister(true)}
          />
          <AdminToolCard
            label="Lost & Found"
            blurb="The rare screens, dialogs and error states in one list: open each one for real, mark it seen, and a stale row shows by its date."
            icon={HelpCircle}
            onClick={() => setShowLostAndFound(true)}
          />
          <AdminToolCard
            label="Storage Stress"
            blurb="Write a named amount of fake herd data into its own species, then clear it again, to see where this device breaks."
            icon={AlertTriangle}
            tone="terracotta"
            onClick={() => setShowStorageStress(true)}
          />
          <AdminToolCard
            label="Simulate errors"
            blurb="Fail one real error path at a time to see its recovery route."
            icon={AlertTriangle}
            tone="terracotta"
            onClick={() => setShowSimulateErrors(true)}
          />
          <AdminToolCard
            label="Installer builds"
            blurb="The newest Android APK and Windows installer builds on main, with GitHub links and a plain fresh or stale check."
            icon={FileCode2}
            onClick={() => setShowInstallerBuilds(true)}
          />
          <AdminToolCard
            label="Run page"
            blurb="Where the plan counts and the plan list went when the plans moved to staging, with the owner register beside it."
            icon={ClipboardList}
            onClick={() => setShowRunPage(true)}
          />
          <AdminToolCard
            label="Teamwork viewer"
            blurb="The team files — README, state of play, ownership, decisions and landed — shown from this repo's own copies."
            icon={FileText}
            onClick={() => setShowTeamworkViewer(true)}
          />
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="admin-module-hider-title">
        <div className={FLEX_ROW_CLASS}>
          <Layers className={SAGE_ICON_CLASS} aria-hidden="true" />
          <h2
            id="admin-module-hider-title"
            className={SECTION_TITLE_CLASS}
          >
            Hide Module Helper
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <HideModuleHelperButton onOpen={onOpenModules} />
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="admin-docs-title">
        <div className={FLEX_ROW_CLASS}>
          <BookOpen className={SAGE_ICON_CLASS} aria-hidden="true" />
          <h2
            id="admin-docs-title"
            className={SECTION_TITLE_CLASS}
          >
            Documentation
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {operatorDocs.map((doc) => {
            const Icon = doc.icon;
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => setOpenDoc(doc.id)}
                className={CARD_BUTTON_CLASS}
              >
                <div className={FLEX_ROW_CLASS}>
                  <Icon className={SAGE_ICON_CLASS} aria-hidden="true" />
                  <span className={TEXT_LABEL_CLASS}>
                    {doc.label}
                  </span>
                </div>
                <p className={MUTED_HINT_CLASS}>
                  {doc.blurb}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {openDocContent ? (
        <DialogShell
          ariaLabelledBy="admin-doc-title"
          onBackdropDismiss={() => setOpenDoc(null)}
          tabIndex={undefined}
          className="fixed inset-0 kb-overlay-lg z-(--z-modal) flex items-start justify-center overflow-hidden bg-black/40"
        >
          <div
            className={`${CARD_CLASS} w-full max-w-3xl kb-sheet-85vh overflow-y-auto scrollbar-themed`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="admin-doc-title"
                  className="font-display text-base font-bold text-[var(--workspace-ink)]"
                >
                  {openDocContent.label}
                </h2>
                <p className="mt-0.5 text-[11px] text-[var(--workspace-muted)]">
                  Project documentation, bundled with this Admin chunk only — hiding the admin module
                  means the app never requests it.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpenDoc(null)}
                className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>
            <div className="mt-3 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-3.5">
              <MarkdownLite source={openDocContent.body} />
            </div>
          </div>
        </DialogShell>
      ) : null}
    </section>
  );
}
