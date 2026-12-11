/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Lost & Found page: the screens, dialogs and error states you almost never
 * see, in one list. Look at each one, mark it seen, and a stale row shows up by its date.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin Lost & Found Page (`LostAndFoundPage`).
 *
 * Rendered by `AdminScreen` as a full-page view inside the admin cluster, like
 * `HumanAttentionRegisterPage`, so it inherits the `admin` module and costs no module id and no route.
 * It is loaded with `React.lazy` from `AdminScreen`, which is what keeps the promise that nothing
 * runs before the page is opened: the list, the committed log (`src/domain/adminSeenLog.json`) and the
 * demo components all arrive with this chunk, not with boot or with Admin.
 *
 * Two logs, one view:
 * - `src/domain/adminSeenLog.json` is committed and hand-edited by an agent. It is read here and
 *   never written: GitHub Pages cannot write to a repository, and no token is kept in the page.
 * - The browser's own log lives in `window.localStorage` under one versioned key. `Mark as seen`
 *   writes it, so it survives a reload on this device.
 * `mergeLatestEntries(repo, local)` shows the newer of the two per row, and the export button copies
 * the local log in the committed file's shape so a person can paste it in and commit it.
 *
 * The demos are the point, so they are real: the crash rows mount the real `CrashErrorBoundary` and
 * `DevelopmentErrorBoundary` around a component that throws, the storage rows mount the real
 * `WipedStorageRecoveryModal` (the failure row passes rejecting restore callbacks so the real error
 * path runs), the import row calls the real importers on bad input, and the structured-data row reads
 * the JSON-LD blocks out of the page the site just served. No screenshots.
 *
 * No modal inside a modal: this page is a page, and a demo renders inside a bordered frame. A
 * `fixed` overlay inside that frame is contained by the frame's own `transform`, so a full-screen
 * dialog draws as a dialog inside the panel instead of covering the app.
 */

import { ArrowLeft, Check, ClipboardCheck, Copy, ExternalLink, LifeBuoy, Play, RotateCcw } from 'lucide-react';
import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import SEEN_LOG_RAW from '../domain/adminSeenLog.json?raw';
import {
  LOST_AND_FOUND_ITEMS,
  LOST_AND_FOUND_ITEM_IDS,
  LOST_AND_FOUND_WINDOW_DAYS,
  countSeenWithinDays,
  exportSeenLog,
  mergeLatestEntries,
  parseSeenLog,
  todayIso,
  type LostAndFoundDemo,
  type LostAndFoundItem,
  type LostAndFoundSeenEntry,
} from '../domain/lostAndFound';
import type { WorkspaceSnapshot } from './routes/types';
import type { WipedStorageRecoveryContext } from '../app/ports/opfsStorage';

// Every demo component is imported on demand, not with this page: they all already ship for the
// screen that owns them, so a static import here would put a second copy of each in the Admin chunk
// and grow the precache for a page the owner opens by hand.
const CrashErrorBoundary = React.lazy(() =>
  import('./CrashErrorBoundary').then((module) => ({ default: module.CrashErrorBoundary }))
);
const DevelopmentErrorBoundary = React.lazy(() =>
  import('./DevelopmentErrorBoundary').then((module) => ({ default: module.DevelopmentErrorBoundary }))
);
const GettingStartedScreen = React.lazy(() =>
  import('./GettingStartedScreen').then((module) => ({ default: module.GettingStartedScreen }))
);
const SampleDataNotice = React.lazy(() =>
  import('./SampleDataNotice').then((module) => ({ default: module.SampleDataNotice }))
);
const WipedStorageRecoveryModal = React.lazy(() =>
  import('./WipedStorageRecoveryModal').then((module) => ({ default: module.WipedStorageRecoveryModal }))
);

interface LostAndFoundPageProps {
  onBackToAdmin: () => void;
  /** The live workspace, so a demo shows real counts instead of a fixture. */
  snapshot: WorkspaceSnapshot;
  /** Opens a route for a row that has a real address. */
  onOpenRoute: (route: string) => void;
}

/** One versioned key: the browser log. Pruned against the current list on read. */
const LOCAL_LOG_KEY = 'pedigree.adminLostAndFound.seen.v1';

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';
const BUTTON_CLASS =
  'min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap';
const BADGE_CLASS =
  'inline-flex items-center rounded-full border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap text-[var(--workspace-muted)]';

/**
 * Reads the browser log, dropping ids this version no longer has and surviving dead storage.
 *
 * A guarded `window.localStorage` call rather than the engine's storage probe, for the reason
 * `HumanAttentionRegisterPage` records: importing the probe pulls `browserProbes` into the boot
 * closure, and four lines of try/catch are the cheaper trade.
 */
function readLocalLog(): readonly LostAndFoundSeenEntry[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(LOCAL_LOG_KEY);
    if (!raw) return [];
    return parseSeenLog(raw);
  } catch {
    // Absence is the answer: blocked or corrupt storage shows every row unmarked.
    return [];
  }
}

function writeLocalLog(entries: readonly LostAndFoundSeenEntry[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(LOCAL_LOG_KEY, JSON.stringify({ schema: 1, entries }));
  } catch {
    // A blocked or full storage only costs the memory of which rows were marked.
  }
}

/** The committed log, read once per mount from the bundled copy of the file. */
const REPO_LOG = parseSeenLog(SEEN_LOG_RAW);

/** A bordered frame that contains a full-screen demo, including a `fixed` overlay inside it. */
function DemoFrame({
  label,
  children,
  heightClass = 'h-[24rem]',
}: {
  label: string;
  children: React.ReactNode;
  heightClass?: string;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-semibold text-[var(--workspace-muted)]">{label}</p>
              <div className={`relative overflow-auto rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] ${heightClass} [transform:translateZ(0)]`}>
        <Suspense fallback={<p className="p-4 text-xs text-[var(--workspace-muted)]">Loading the real component…</p>}>
          {children}
        </Suspense>
      </div>
    </div>
  );
}

/** Throws a real render error, on request, so the real recovery boundary catches it. */
function FaultOnDemand({ message }: { message: string }) {
  const [armed, setArmed] = useState(false);
  if (armed) throw new Error(message);
  return (
    <div className="space-y-2 p-4">
      <p className="text-xs text-[var(--workspace-muted)]">
        Nothing on the screen yet. Press the button to throw a real fault and watch the boundary
        answer it.
      </p>
      <button type="button" className={BUTTON_CLASS} onClick={() => setArmed(true)}>
        <Play className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Throw the fault</span>
      </button>
    </div>
  );
}

/** The structured-data row: the JSON-LD blocks the served page really carries. */
function StructuredDataDemo() {
  const [state, setState] = useState<
    { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; blocks: string[] }
  >({ status: 'loading' });

  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const response = await fetch('.', { cache: 'no-store', headers: { Accept: 'text/html' } });
        const html = await response.text();
        const parsed = new DOMParser().parseFromString(html, 'text/html');
        const blocks = [...parsed.querySelectorAll('script[type="application/ld+json"]')].map(
          (node) => (node.textContent ?? '').trim()
        );
        if (live) setState({ status: 'ready', blocks });
      } catch (error) {
        if (live) {
          setState({
            status: 'error',
            message: error instanceof Error ? error.message : 'The page could not be read.',
          });
        }
      }
    };
    void load();
    return () => {
      live = false;
    };
  }, []);

  if (state.status === 'loading') {
    return <p className="p-4 text-xs text-[var(--workspace-muted)]">Reading the served page…</p>;
  }
  if (state.status === 'error') {
    return (
      <p className="p-4 text-xs text-[var(--workspace-tomato,#b4523a)]">
        The served page could not be read: {state.message}
      </p>
    );
  }
  if (state.blocks.length === 0) {
    return <p className="p-4 text-xs text-[var(--workspace-muted)]">The served page carries no JSON-LD blocks.</p>;
  }
  return (
    <div className="space-y-2 p-4">
      <p className="text-[11px] text-[var(--workspace-muted)]">
        {state.blocks.length} block(s), read from {`${window.location.origin}${window.location.pathname}`}.
      </p>
      {state.blocks.map((block, index) => (
        <pre
          key={index}
          className="max-h-40 overflow-auto rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-2 text-[10px] leading-relaxed text-[var(--workspace-ink)]"
        >
          {prettyJson(block)}
        </pre>
      ))}
    </div>
  );
}

function prettyJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

/** The two importers' real refusals, produced by running the real readers on bad input. */
function ImportRefusalsDemo({ snapshot }: { snapshot: WorkspaceSnapshot }) {
  const [probes, setProbes] = useState<
    readonly { label: string; importer: string; warnings: readonly string[] }[] | null
  >(null);

  useEffect(() => {
    let live = true;
    const run = async () => {
      // Loaded on demand so the readers stay where they already live (the import hub's chunks) and
      // the Admin chunk does not carry a second copy of them.
      const [{ UniversalPedigreeImporter }, { EvansPedigreeImporter }] = await Promise.all([
        import('../domain/importers/csvPedigreeImporter'),
        import('../domain/importers/evansPedigreeImporter'),
      ]);
      const encoder = new TextEncoder();
      const evansChart = [
        '<!DOCTYPE html><html><head><title>Evans Software Pedigree</title></head><body>',
        '<table><tr><td>Name: Copper</td></tr></table></body></html>',
      ].join('');
      const options = { fallbackSpeciesName: 'Rabbit' };
      const spreadsheet = UniversalPedigreeImporter.parse(
        [
          { fileName: 'notes.csv', bytes: encoder.encode('   \n  ') },
          { fileName: 'copper-pedigree.htm', bytes: encoder.encode(evansChart) },
        ],
        snapshot,
        options
      );
      const evans = EvansPedigreeImporter.parse(
        [{ fileName: 'herd-export.csv', bytes: encoder.encode('Ear Tag,Name\nCP-1,Copper') }],
        snapshot,
        options
      );
      if (!live) return;
      setProbes([
        {
          label: 'Empty file, then an Evans chart dropped on the spreadsheet importer',
          importer: 'Universal pedigree importer (CSV / JSON)',
          warnings: spreadsheet.warnings,
        },
        {
          label: 'A spreadsheet dropped on the Evans chart importer',
          importer: 'Evans Software pedigree importer',
          warnings: evans.warnings,
        },
      ]);
    };
    void run();
    return () => {
      live = false;
    };
  }, [snapshot]);

  if (!probes) {
    return <p className="p-4 text-xs text-[var(--workspace-muted)]">Running the real importers…</p>;
  }

  return (
    <div className="space-y-3 p-4">
      {probes.map((probe) => (
        <div key={probe.label} className="space-y-1.5">
          <p className="text-[11px] font-semibold text-[var(--workspace-ink)]">{probe.importer}</p>
          <p className="text-[11px] text-[var(--workspace-muted)]">{probe.label}</p>
          {probe.warnings.length === 0 ? (
            <p className="text-[11px] text-[var(--workspace-muted)]">No refusal: the reader accepted the file.</p>
          ) : (
            <ul className="space-y-1">
              {probe.warnings.map((warning) => (
                <li
                  key={warning}
                  role="note"
                  className="rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-2 py-1.5 text-[11px] text-[var(--workspace-ink)]"
                >
                  {warning}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

/** The offline row: the reader's real network state, and what the cached copy does with it. */
function OfflineDemo() {
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);
  return (
    <div className="space-y-2 p-4">
      <p className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--workspace-ink)]">
        <span
          aria-hidden="true"
          className={`inline-block h-2 w-2 rounded-full ${online ? 'bg-[var(--workspace-sage)]' : 'bg-[var(--workspace-terracotta,#c2703d)]'}`}
        />
        This browser reports: {online ? 'online' : 'offline'}
      </p>
      <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
        With the network off, the installed copy answers from its own cache: the landing page, the
        default page for each screen, and the 404 page. Turn the network off in the browser&apos;s
        developer tools and reload this row to see the state change.
      </p>
    </div>
  );
}

/** The wiped-storage context the demo passes: a real shape, so the real dialog draws. */
function demoWipedContext(): WipedStorageRecoveryContext {
  return {
    detected: true,
    reason: 'opfs_backups',
    sentinel: null,
    latestOpfsBackup: null,
    opfsBackupsCount: 2,
    opfsArchivesCount: 0,
    rollingBackupsCount: 0,
    corruptionError: null,
  };
}

const noopAsync = async () => {};

/** Every demo the page can draw. The union in the domain file is the compile-time half of this. */
function DemoView({
  demo,
  snapshot,
}: {
  demo: LostAndFoundDemo;
  snapshot: WorkspaceSnapshot;
}) {
  switch (demo) {
    case 'structured-data':
      return (
        <DemoFrame label="The JSON-LD blocks served by this page">
          <StructuredDataDemo />
        </DemoFrame>
      );
    case 'first-run':
      return (
        <DemoFrame label="First-run setup, drawn with this workspace" heightClass="h-[30rem]">
          <GettingStartedScreen
            snapshot={snapshot}
            onComplete={noopAsync}
            onOpenImport={() => {}}
          />
        </DemoFrame>
      );
    case 'sample-strip':
      return (
        <DemoFrame label="Sample data strip, drawn with this workspace" heightClass="h-[16rem]">
          <div className="p-4">
            <SampleDataNotice
              snapshot={snapshot}
              onRemoveAllSampleData={noopAsync}
              onRemoveSpeciesSampleData={noopAsync}
              onLoadSampleData={noopAsync}
            />
          </div>
        </DemoFrame>
      );
    case 'crash-app':
      return (
        <DemoFrame label="The app-wide crash screen" heightClass="h-[30rem]">
          <CrashErrorBoundary>
            <FaultOnDemand message="Lost & Found demo: a render crash, thrown on purpose." />
          </CrashErrorBoundary>
        </DemoFrame>
      );
    case 'crash-route':
      return (
        <DemoFrame label="The one-screen fault screen" heightClass="h-[30rem]">
          <DevelopmentErrorBoundary onExitToSettings={() => {}} onExitToHome={() => {}}>
            <FaultOnDemand message="Lost & Found demo: a screen fault, thrown on purpose." />
          </DevelopmentErrorBoundary>
        </DemoFrame>
      );
    case 'wiped-storage':
      return (
        <DemoFrame label="The recovery dialog on a wiped browser" heightClass="h-[30rem]">
          <WipedStorageRecoveryModal
            context={demoWipedContext()}
            archivedHerdBundles={[]}
            rollingBackups={[]}
            onRestoreLatestOpfs={noopAsync}
            onImportJsonReplace={noopAsync}
            onImportArchiveReplace={noopAsync}
            onImportSqlite={noopAsync}
            onReloadSampleData={noopAsync}
            onStartOverEmpty={noopAsync}
          />
        </DemoFrame>
      );
    case 'restore-failure':
      return (
        <DemoFrame
          label="The same dialog after a restore is refused — press a Restore button"
          heightClass="h-[30rem]"
        >
          <WipedStorageRecoveryModal
            context={demoWipedContext()}
            archivedHerdBundles={[]}
            rollingBackups={[]}
            onRestoreLatestOpfs={async () => {
              throw new Error('The backup file is unreadable (demo).');
            }}
            onImportJsonReplace={async () => {
              throw new Error('The chosen file is not a workspace backup (demo).');
            }}
            onImportArchiveReplace={async () => {
              throw new Error('The archive could not be opened (demo).');
            }}
            onImportSqlite={async () => {
              throw new Error('The database file could not be read (demo).');
            }}
            onReloadSampleData={noopAsync}
            onStartOverEmpty={noopAsync}
          />
        </DemoFrame>
      );
    case 'import-refusals':
      return (
        <DemoFrame label="Refusals from the real importers, run on bad input" heightClass="h-[22rem]">
          <ImportRefusalsDemo snapshot={snapshot} />
        </DemoFrame>
      );
    case 'offline':
      return (
        <DemoFrame label="This browser's own network state" heightClass="h-[12rem]">
          <OfflineDemo />
        </DemoFrame>
      );
    default:
      return null;
  }
}

/** One row: what it is, when it bites, its door, and its seen line. */
function ItemRow({
  item,
  entry,
  localEntry,
  snapshot,
  demoOpen,
  onMarkSeen,
  onOpenRoute,
  onToggleDemo,
}: {
  item: LostAndFoundItem;
  entry: LostAndFoundSeenEntry | undefined;
  localEntry: LostAndFoundSeenEntry | undefined;
  snapshot: WorkspaceSnapshot;
  demoOpen: boolean;
  onMarkSeen: (id: string) => void;
  onOpenRoute: (route: string) => void;
  onToggleDemo: () => void;
}) {
  const door = item.door;
  return (
    <li className="space-y-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <h3 className="text-sm font-semibold text-[var(--workspace-ink)]">{item.title}</h3>
          <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">{item.summary}</p>
          <p className="text-[11px] italic leading-relaxed text-[var(--workspace-muted)]">
            You meet it when: {item.when}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {door.kind === 'route' ? (
            <button type="button" className={BUTTON_CLASS} onClick={() => onOpenRoute(door.route)}>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open</span>
            </button>
          ) : null}
          {door.kind === 'document' ? (
            <a className={BUTTON_CLASS} href={door.href}>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open</span>
            </a>
          ) : null}
          {door.kind === 'demo' ? (
            <button
              type="button"
              className={BUTTON_CLASS}
              onClick={onToggleDemo}
              aria-expanded={demoOpen}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{demoOpen ? 'Hide' : 'Show me'}</span>
            </button>
          ) : null}
          <button
            type="button"
            className={BUTTON_CLASS}
            onClick={() => onMarkSeen(item.id)}
            aria-label={`Mark ${item.title} as seen`}
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mark as seen</span>
          </button>
        </div>
      </div>
      <p className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--workspace-muted)]">
        <span className={BADGE_CLASS}>
          {entry
            ? `Seen ${entry.seenOn} · ${entry.by}${entry.verdict ? ` · ${entry.verdict}` : ''}`
            : 'Not seen yet'}
        </span>
        {localEntry && entry && localEntry.seenOn !== entry.seenOn ? (
          <span className={BADGE_CLASS}>This device: {localEntry.seenOn}</span>
        ) : null}
        {entry?.verdict === 'broken' ? <span className={BADGE_CLASS}>Reported broken</span> : null}
        {entry?.verdict === 'stale' ? <span className={BADGE_CLASS}>Reported stale</span> : null}
      </p>
      {demoOpen && door.kind === 'demo' ? (
        <div className="pt-1">
          <DemoView demo={door.demo} snapshot={snapshot} />
        </div>
      ) : null}
    </li>
  );
}

export function LostAndFoundPage({ onBackToAdmin, snapshot, onOpenRoute }: LostAndFoundPageProps) {
  const [localEntries, setLocalEntries] = useState<readonly LostAndFoundSeenEntry[]>(() =>
    readLocalLog()
  );
  const [openDemoId, setOpenDemoId] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const merged = useMemo(() => mergeLatestEntries(REPO_LOG, localEntries), [localEntries]);
  const byId = useMemo(() => new Map(merged.map((entry) => [entry.id, entry])), [merged]);
  const localById = useMemo(
    () => new Map(localEntries.map((entry) => [entry.id, entry])),
    [localEntries]
  );
  const seenInWindow = useMemo(() => countSeenWithinDays(merged, todayIso()), [merged]);
  const total = LOST_AND_FOUND_ITEM_IDS.length;
  const exportedBlock = useMemo(() => exportSeenLog(localEntries), [localEntries]);

  const markSeen = useCallback((id: string) => {
    const today = todayIso();
    setLocalEntries((previous) => {
      const next = [
        ...previous.filter((entry) => entry.id !== id),
        { id, seenOn: today, by: 'owner' as const, verdict: 'ok' as const },
      ];
      writeLocalLog(next);
      return next;
    });
  }, []);

  const clearDeviceLog = useCallback(() => {
    writeLocalLog([]);
    setLocalEntries([]);
    setCopied(null);
  }, []);

  const exportLog = useCallback(async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(exportedBlock);
        setCopied('Copied. Paste it into src/domain/adminSeenLog.json and commit it.');
        return;
      }
    } catch {
      // A refused clipboard is answered by the block below, which is shown either way.
    }
    setCopied('Select the block below and copy it into src/domain/adminSeenLog.json.');
  }, [exportedBlock]);

  return (
    <section className="space-y-5" aria-labelledby="lost-and-found-title">
      <header className={`${CARD_CLASS} flex flex-wrap items-start justify-between gap-3`}>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <LifeBuoy className="h-5 w-5 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
            <h1
              id="lost-and-found-title"
              className="font-display text-xl font-bold text-[var(--workspace-ink)]"
            >
              Lost &amp; Found
            </h1>
          </div>
          <p className="max-w-2xl text-xs leading-relaxed text-[var(--workspace-muted)]">
            The screens, dialogs and error states you almost never see. Look at each one, mark it
            seen, and a row that has gone stale shows by its date.
          </p>
          <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
            {seenInWindow} of {total} seen in the last {LOST_AND_FOUND_WINDOW_DAYS} days.
          </p>
          <p className="max-w-2xl text-[11px] leading-relaxed text-[var(--workspace-muted)]">
            The dates you mark here stay in this browser. The permanent log is{' '}
            <span className="font-mono">src/domain/adminSeenLog.json</span>, which an agent updates
            and commits; this page reads it and shows the newer of the two.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" className={BUTTON_CLASS} onClick={() => void exportLog()}>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export log</span>
          </button>
          <button type="button" className={BUTTON_CLASS} onClick={clearDeviceLog}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear this device</span>
          </button>
          <button type="button" className={BUTTON_CLASS} onClick={onBackToAdmin}>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Admin</span>
          </button>
        </div>
      </header>

      {copied ? (
        <div className="space-y-2 rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-3.5">
          <p role="status" className="text-[11px] text-[var(--workspace-ink)]">
            {copied}
          </p>
          <textarea
            readOnly
            aria-label="The exported log block"
            className="h-40 w-full resize-y rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-2 font-mono text-[10px] text-[var(--workspace-ink)]"
            value={exportedBlock}
          />
        </div>
      ) : null}

      <section className="space-y-2" aria-labelledby="lost-and-found-list-title">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
          <h2
            id="lost-and-found-list-title"
            className="font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            The list
          </h2>
        </div>
        <ul className="space-y-2">
          {LOST_AND_FOUND_ITEMS.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              entry={byId.get(item.id)}
              localEntry={localById.get(item.id)}
              snapshot={snapshot}
              demoOpen={openDemoId === item.id}
              onMarkSeen={markSeen}
              onOpenRoute={onOpenRoute}
              onToggleDemo={() => setOpenDemoId((current) => (current === item.id ? null : item.id))}
            />
          ))}
        </ul>
      </section>
    </section>
  );
}
