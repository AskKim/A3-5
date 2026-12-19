/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The admin room. The tools that are not breeding work, listed in one place so the owner's toolkit leaves together.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin Screen (`AdminScreen`).
 *
 * A read-only operator surface, reached from the Quick Launchers at the top of Settings:
 * - Admin tools it hosts today: the Prompts Directory, the Suggestion Backlog and the Module
 *   reference, each an existing screen opened as its own route so their back behaviour and lazy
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
 * - The run page (`RunPage`) opens in place for the same reason: it reports the plan queue from
 *   committed, test-checked data, and it is read-only, so it earns no route of its own.
 * It is deliberately not a control panel: the Module Hider stays a one-word edit in
 * `src/app/ModuleHider.ts`, which is what the release flow reviews. This screen must never write.
 */

import { Activity, AlertTriangle, ArrowLeft, BookOpen, ClipboardCheck, ClipboardList, Download, FileCode2, FileText, HelpCircle, Layers, LayoutGrid, Lightbulb, ShieldCheck, X } from 'lucide-react';
import { Suspense, lazy, useState } from 'react';
// Both pages live under `src/app/adminDocs/` so they ride this Admin chunk. A root-level `docs/`
// import is a layer violation (`verify:layers`), and a `.md` import outside a chunk would either
// fail the build or move the prose into a shared chunk.
import AGENT_EXPECTATIONS_MARKDOWN from '../app/adminDocs/AGENT_EXPECTATIONS.md?raw';
import PRE_RELEASE_VERIFICATION_MARKDOWN from '../app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md?raw';
import PROJECT_RULES_MARKDOWN from '../app/adminDocs/PROJECT_RULES.md?raw';
import { ADMIN_PLAN_RUN_SUMMARY } from '../app/adminPlanRunSummary';
import { HUMAN_REGISTER_OPEN_ITEMS } from '../domain/humanAttentionRegister';
import { HumanAttentionRegisterPage } from './HumanAttentionRegisterPage';
import { AdminInstallerBuildsPage } from './AdminInstallerBuildsPage';
import { RunPage } from './RunPage';
import { MarkdownLite } from './MarkdownLite';
import { DialogShell } from './DialogShell';
import type { WorkspaceSnapshot } from './routes/types';
import type { WorkspaceStore } from '../hooks/workspaceStore/storeFacades';
import { saveBackupNowAction } from '../app/backupNowAction';
// Imported, not lazily split: Lost & Found is a page inside Admin, and Admin is one chunk that a
// release build drops whole. A lazy page here would buy a separate chunk, a route-shaped edge and a
// boot-closure entry for a page nobody but the owner opens.
import { LostAndFoundPage } from './LostAndFoundPage';
// An owner tool with a full-page view inside this screen, like Lost & Found: it costs no module id
// and no route, and it leaves the build whole when this Admin route is stubbed.
import { StorageStressPage, type StorageStressStorePort } from './StorageStressPage';
// Admin-only in-place page, like Storage Stress: it leaves the build whole when Admin is stubbed.
// Lazy-loaded so its page code and the SIMULATED marker stay out of the rescue chunk and precache.
const SimulateErrorsPage = lazy(() =>
  import('./SimulateErrorsPage').then((module) => ({ default: module.SimulateErrorsPage }))
);

interface AdminScreenProps {
  onBackToSettings: () => void;
  onOpenPrompts: () => void;
  onOpenSuggestions: () => void;
  onOpenModules: () => void;
  onOpenWorkflows: () => void;
  /** The live workspace, so a Lost & Found demo draws real counts. Absent only in a bare test. */
  snapshot?: WorkspaceSnapshot;
  /** The store handle the Storage Stress page and Back Up Now write through. Absent only in a bare test. */
  store?: StorageStressStorePort &
    Partial<Pick<WorkspaceStore, 'hydrateSnapshotForExport' | 'recordBackupExport'>>;
  /** Opens one of the routes a Lost & Found row links to. */
  onOpenRoute?: (route: string) => void;
}

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';

/**
 * The "Hide Module Helper" door: one button to the page that owns both halves of module hiding,
 * so Admin carries no module table and no second title of its own.
 */
function HideModuleHelperButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
    >
      <div className="flex items-center gap-2">
        <Layers className="h-4 w-4 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
        <span className="text-sm font-semibold text-[var(--workspace-ink)]">Hide Module Helper</span>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
        The module chart and the live switch list: every module, what hiding it removes, and the
        copyable <span className="font-mono">MODULE_STATUS</span> block.
      </p>
    </button>
  );
}

const OPERATOR_DOCS = [
  {
    id: 'release' as const,
    label: 'Pre-release verification',
    blurb:
      'The browser and device sweep to run on a preview before merging to release and pinning a version tag.',
    body: PRE_RELEASE_VERIFICATION_MARKDOWN,
    icon: ShieldCheck,
  },
  {
    id: 'agents' as const,
    label: 'Agent expectations',
    blurb: 'How any agent reports verification, and when it has to push back instead of agreeing.',
    body: AGENT_EXPECTATIONS_MARKDOWN,
    icon: FileText,
  },
];

type OperatorDocId = (typeof OPERATOR_DOCS)[number]['id'];

export function AdminScreen({
  onBackToSettings,
  onOpenPrompts,
  onOpenSuggestions,
  onOpenModules,
  onOpenWorkflows,
  snapshot,
  store,
  onOpenRoute,
}: AdminScreenProps) {
  const [openDoc, setOpenDoc] = useState<OperatorDocId | null>(null);
  const [showAttentionRegister, setShowAttentionRegister] = useState(false);
  const [showLostAndFound, setShowLostAndFound] = useState(false);
  const [showStorageStress, setShowStorageStress] = useState(false);
  const [showSimulateErrors, setShowSimulateErrors] = useState(false);
  const [showRunPage, setShowRunPage] = useState(false);
  const [showInstallerBuilds, setShowInstallerBuilds] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const openDocContent = OPERATOR_DOCS.find((doc) => doc.id === openDoc) ?? null;

  const handleBackupNow = async () => {
    if (backupBusy) return;
    setBackupBusy(true);
    setBackupError(null);
    setBackupFeedback(null);
    try {
      if (!snapshot) {
        throw new Error(
          'The workspace is not ready to back up yet. Wait for the app to finish opening, then try again.'
        );
      }
      const result = await saveBackupNowAction({
        liveSnapshot: snapshot,
        hydrateSnapshotForExport: store?.hydrateSnapshotForExport
          ? () => store.hydrateSnapshotForExport!(snapshot)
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

  if (showInstallerBuilds) {
    return <AdminInstallerBuildsPage onBackToAdmin={() => setShowInstallerBuilds(false)} />;
  }

  if (showRunPage) {
    return <RunPage onBackToAdmin={() => setShowRunPage(false)} />;
  }

  if (showStorageStress) {
    return (
      <StorageStressPage
        store={store as StorageStressStorePort}
        onBackToAdmin={() => setShowStorageStress(false)}
      />
    );
  }

  if (showSimulateErrors) {
    return (
      <Suspense
        fallback={
          <p role="status" className="text-xs text-[var(--workspace-muted)]">
            Opening Simulate errors…
          </p>
        }
      >
        <SimulateErrorsPage
          onBackToAdmin={() => setShowSimulateErrors(false)}
          onOpenRoute={onOpenRoute}
        />
      </Suspense>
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
          <div className="flex items-center gap-2">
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
        Back Up Now: the one durable rescue action before the V3 tag (Bea's ruling, 2026-12-17
        18:04, on Kim's tag bar line). It sits in the always-cached Admin rescue screen and calls
        the existing full-backup builder through the local file save, with no network.
      */}
      <section className={CARD_CLASS} aria-labelledby="admin-backup-now-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <Download
                className="h-4 w-4 shrink-0 text-[var(--workspace-sage)]"
                aria-hidden="true"
              />
              <h2
                id="admin-backup-now-title"
                className="font-display text-sm font-bold text-[var(--workspace-ink)]"
              >
                Back Up Now
              </h2>
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              One press saves a full workspace backup file from the data already on this device,
              using the local file save. It works offline and never uses the network.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleBackupNow()}
            disabled={backupBusy}
            aria-busy={backupBusy}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{backupBusy ? 'Backing Up…' : 'Back Up Now'}</span>
          </button>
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
        The project state card. Every number here is read from data the repo already generates —
        the plan snapshot from `npm run plan-run-summary` (a test fails when it drifts) and the
        owner register — so this page never holds a count of its own.
      */}
      <section className="space-y-3" aria-labelledby="admin-project-state-title">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
          <h2
            id="admin-project-state-title"
            className="font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            Project state
          </h2>
        </div>
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: 'Free',
              value: ADMIN_PLAN_RUN_SUMMARY.freePlans,
              detail: 'Open plans no chat holds right now.',
            },
            {
              label: 'Claimed',
              value: ADMIN_PLAN_RUN_SUMMARY.claimedNow,
              detail: 'Held by a chat whose heartbeat is inside 8 hours.',
            },
            {
              label: 'Gated',
              value: ADMIN_PLAN_RUN_SUMMARY.gatedPlans,
              detail: `Aimed past ${ADMIN_PLAN_RUN_SUMMARY.milestone}.`,
            },
            {
              label: 'Done today',
              value: ADMIN_PLAN_RUN_SUMMARY.finishedToday,
              detail: 'Plan files deleted since midnight.',
            },
          ].map((tile) => (
            <div key={tile.label} className={CARD_CLASS}>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
                {tile.label}
              </span>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[var(--workspace-ink)]">
                {tile.value}
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
                {tile.detail}
              </p>
            </div>
          ))}
        </div>
        <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
          {Number(ADMIN_PLAN_RUN_SUMMARY.totalPlans)} open plan file
          {Number(ADMIN_PLAN_RUN_SUMMARY.totalPlans) === 1 ? '' : 's'} in{' '}
          <code className="font-mono">docs/plans/</code>. These counts are rebuilt from those files
          and their claim files by <code className="font-mono">npm run plan-run-summary</code>, and a
          test fails when they drift, so this page cannot describe a queue that moved. The Run page
          holds the same numbers plus every plan row.
        </p>
        <div className="grid gap-3 lg:grid-cols-2">
          <div className={CARD_CLASS}>
            <h3 className="mb-2 font-display text-sm font-bold text-[var(--workspace-ink)]">
              Rules an agent follows
            </h3>
            <MarkdownLite source={PROJECT_RULES_MARKDOWN} />
          </div>
          <div className={CARD_CLASS}>
            <h3 className="font-display text-sm font-bold text-[var(--workspace-ink)]">
              Needs the owner ({HUMAN_REGISTER_OPEN_ITEMS.length})
            </h3>
            <ul className="mt-2 space-y-2">
              {[...HUMAN_REGISTER_OPEN_ITEMS]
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
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
          <h2
            id="admin-tools-title"
            className="font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            Admin tools
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <button
            type="button"
            onClick={onOpenPrompts}
            className={`${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
          >
            <div className="flex items-center gap-2">
              <FileCode2 className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                Prompts directory
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              The system instructions and prompts this project keeps, with their status and purpose.
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenSuggestions}
            className={`${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
          >
            <div className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-[var(--workspace-terracotta)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                Suggestion backlog
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              The owner's scratch pad of ideas, worked one entry at a time between releases. Moves
              with this page when the admin module is hidden.
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenWorkflows}
            className={`${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
          >
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                Workflows
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              Every GitHub workflow in this build, grouped by the work it does, with the human
              summary from the top of each file.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setShowAttentionRegister(true)}
            className={`${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
          >
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-[var(--workspace-terracotta)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                Human attention
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              Everything that waits on a person — release checks, owner decisions, accounts and
              device proofs — with a tick list kept on this device.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setShowLostAndFound(true)}
            className={`${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
          >
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                Lost &amp; Found
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              The rare screens, dialogs and error states in one list: open each one for real, mark it
              seen, and a stale row shows by its date.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setShowStorageStress(true)}
            className={`${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[var(--workspace-terracotta)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                Storage Stress
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              Write a named amount of fake herd data into its own species, then clear it again, to see
              where this device breaks.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setShowSimulateErrors(true)}
            className={`${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[var(--workspace-terracotta)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                Simulate errors
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              Make one real error path fail at a time, see the recovery route it should show, and
              clear every simulated fault with one press or a reload.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setShowInstallerBuilds(true)}
            className={`${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
          >
            <div className="flex items-center gap-2">
              <FileCode2 className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                Installer builds
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              The newest Android APK and Windows installer builds on main, with GitHub links and a
              plain fresh or stale check.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setShowRunPage(true)}
            className={`${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
          >
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                Run page
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              How many plans wait, how many are claimed right now, and how many are not waiting on
              the next release — with a pointer to the decision table.
            </p>
          </button>
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="admin-module-hider-title">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
          <h2
            id="admin-module-hider-title"
            className="font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            Hide Module Helper
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <HideModuleHelperButton onOpen={onOpenModules} />
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="admin-docs-title">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
          <h2
            id="admin-docs-title"
            className="font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            Documentation
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {OPERATOR_DOCS.map((doc) => {
            const Icon = doc.icon;
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => setOpenDoc(doc.id)}
                className={`${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
              >
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
                  <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                    {doc.label}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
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
          className="fixed inset-0 kb-overlay-lg z-50 flex items-start justify-center overflow-hidden bg-black/40"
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
