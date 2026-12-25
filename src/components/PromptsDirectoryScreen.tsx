/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A developer screen listing the project prompts and what each one is for.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Developer Prompts Directory Screen (`src/components/PromptsDirectoryScreen.tsx`).
 *
 * Documentation & Maintenance Note:
 * Prompts are listed from `/prompts/` and every subfolder under it (including
 * `prompts/preflight/uni/`), minus the readme/template companions. The corpus arrives as one
 * gzipped payload from `scripts/vite-plugin-prompts-prose.ts` (`virtual:prompts-prose`) and is
 * inflated once below, because plain inlined text cost 712 KiB of JavaScript. If prompt files are
 * ever moved or renamed in the repository, update that plugin's reader, the constants in
 * `src/domain/promptsCatalog.ts`, and the recursive `/prompts/` disk scanner in `vite.config.ts` —
 * the catalogue decides which paths count as prompts (`isCataloguedPromptPath`), so the reader
 * must reach them all.
 */

import { gunzipSync, strFromU8 } from 'fflate';
import {
  Archive,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  FileCode2,
  Info,
  Lock,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useCallback, useDeferredValue, useId, useMemo, useState } from 'react';
import { formatByteSizePure } from '../domain/imageOptimizationSpec';
import {
  buildPromptsCatalogManifest,
  isValidPromptsManifest,
  partitionPromptsByStatus,
  PROMPTS_FILE_STRUCTURE_BREADCRUMB,
  PROMPTS_FOLDER_PATH,
  PROMPTS_MOVED_DOCUMENTATION_NOTE,
  PromptCatalogEntry,
  PromptsCatalogManifest,
} from '../domain/promptsCatalog';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { getDiagnosticsPort } from '../app/ports/diagnostics';

import bundledPromptsGzip from 'virtual:prompts-prose';

/**
 * Inflates the gzipped prompt corpus the build put in `virtual:prompts-prose`.
 *
 * The payload is base64 gzip of `{"/prompts/<path>.md": "<markdown>"}`. It inflates once, when
 * this screen's chunk loads, and costs about 10 ms for 700 KiB of text.
 *
 * @param base64Gzip - The payload, as the plugin wrote it.
 * @returns Every prompt file, keyed like the retired `import.meta.glob`.
 */
function decodePromptCorpus(base64Gzip: string): Record<string, string> {
  try {
    const binary = atob(base64Gzip);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return JSON.parse(strFromU8(gunzipSync(bytes))) as Record<string, string>;
  } catch {
    throw new Error('Bundled prompt corpus could not be read as JSON.');
  }
}

const BUNDLED_PROMPT_FILES = decodePromptCorpus(bundledPromptsGzip);

/**
 * The build writes the corpus under `assets/`, not into the crawlable static root: it is a
 * developer artifact fetched on demand by this screen, never a page a crawler should index.
 */
const PROMPTS_MANIFEST_URL = `${import.meta.env.BASE_URL}assets/prompts-manifest.json`;

function buildBundledSnapshot(): PromptsCatalogManifest {
  return buildPromptsCatalogManifest(BUNDLED_PROMPT_FILES, new Date().toISOString(), true);
}

interface PromptsDirectoryScreenProps {
  onBackToAdmin: () => void;
}

export function PromptsDirectoryScreen({ onBackToAdmin }: PromptsDirectoryScreenProps) {
  const searchId = useId();
  const refreshLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });

  const [manifest, setManifest] = useState<PromptsCatalogManifest>(() => buildBundledSnapshot());
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFiles, setExpandedFiles] = useState<Record<string, boolean>>({});
  const [refreshStatus, setRefreshStatus] = useState<{
    tone: 'ok' | 'info' | 'warn';
    message: string;
  } | null>(null);
  const [sourceOrigin, setSourceOrigin] = useState<'bundled' | 'live_scan'>('bundled');

  const handleForceRefresh = useCallback(async () => {
    await refreshLock.runLocked(async () => {
      const previousFilenames = new Set(manifest.entries.map((e) => e.relativePath));
      const bundled = buildBundledSnapshot();

      try {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          throw new Error('Offline: cannot scan the live prompts folder.');
        }
        const cacheBust = Date.now();
        const response = await fetch(`${PROMPTS_MANIFEST_URL}?ts=${cacheBust}`, {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache',
          },
          signal: AbortSignal.timeout?.(8000),
        });

        if (!response.ok) {
          getDiagnosticsPort().logDiagnosticEvent({
            level: 'warn',
            category: 'runtime',
            message: `Prompts folder request failed (HTTP ${response.status}).`,
          });
          throw new Error('The prompts folder could not be found. Check the folder path.');
        }

        const parsed: unknown = await response.json();
        if (!isValidPromptsManifest(parsed)) {
          throw new Error('Manifest response format was invalid.');
        }

        const nextFilenames = new Set(parsed.entries.map((e) => e.relativePath));
        const added = parsed.entries
          .filter((e) => !previousFilenames.has(e.relativePath))
          .map((e) => e.relativePath);
        const removed = Array.from(previousFilenames).filter((name) => !nextFilenames.has(name));

        setManifest(parsed);
        setSourceOrigin('live_scan');

        const { active, archived } = partitionPromptsByStatus(parsed.entries);
        if (added.length > 0) {
          setRefreshStatus({
            tone: 'ok',
            message: `Folder scan complete: ${parsed.entries.length} file(s) in ${PROMPTS_FOLDER_PATH} (${active.length} active, ${archived.length} archived). Newly detected: ${added.join(', ')}.`,
          });
        } else if (removed.length > 0) {
          setRefreshStatus({
            tone: 'warn',
            message: `Folder scan complete: ${parsed.entries.length} file(s) remaining in ${PROMPTS_FOLDER_PATH}. No longer present: ${removed.join(', ')}.`,
          });
        } else {
          setRefreshStatus({
            tone: 'ok',
            message: `Refreshed ${PROMPTS_FOLDER_PATH} — ${parsed.entries.length} file(s) verified (${active.length} active, ${archived.length} archived). No new scripts found.`,
          });
        }
      } catch (err) {
        // Fallback: missing or unreadable live manifest uses bundled corpus.
        setManifest(bundled);
        setSourceOrigin('bundled');
        const { active, archived } = partitionPromptsByStatus(bundled.entries);
        const caughtMessage = err instanceof Error ? err.message : '';
        const folderMissing = caughtMessage.startsWith('The prompts folder');
        setRefreshStatus({
          tone: folderMissing ? 'warn' : 'info',
          message: folderMissing
            ? caughtMessage
            : `Live folder endpoint unavailable (offline or static preview). Re-evaluated ${bundled.entries.length} bundled file(s) from ${PROMPTS_FOLDER_PATH} (${active.length} active, ${archived.length} archived).`,
        });
      }
    });
  }, [manifest.entries, refreshLock]);

  const deferredSearchQuery = useDeferredValue(searchQuery);

  const filteredEntries = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    if (!q) return manifest.entries;
    return manifest.entries.filter(
      (entry) =>
        entry.filename.toLowerCase().includes(q) ||
        entry.title.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.whenToUse.toLowerCase().includes(q)
    );
  }, [manifest.entries, deferredSearchQuery]);

  const { active: activePrompts, archived: archivedPrompts } = useMemo(
    () => partitionPromptsByStatus(filteredEntries),
    [filteredEntries]
  );

  const totalCounts = useMemo(
    () => partitionPromptsByStatus(manifest.entries),
    [manifest.entries]
  );

  const toggleSourcePreview = (entryPath: string) => {
    setExpandedFiles((prev) => ({
      ...prev,
      [entryPath]: !prev[entryPath],
    }));
  };

  const renderPromptCard = (entry: PromptCatalogEntry) => {
    const isExpanded = Boolean(expandedFiles[entry.relativePath]);
    const isArchived = entry.status === 'archived';

    return (
      <article
        key={entry.relativePath}
        className={`p-4 sm:p-5 rounded-xl border space-y-2.5 ${
          isArchived
            ? 'bg-[var(--workspace-canvas)]/70 border-[var(--workspace-border)] opacity-90'
            : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)]'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0 flex-1">
            <h3 className="font-display text-base sm:text-lg font-semibold text-[var(--workspace-ink)] break-words">
              {entry.title}
            </h3>

            {/* Unboxed Metadata Line (Zero-Pill Discipline) */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono text-[var(--workspace-muted)] tabular-nums">
              <span className="inline-flex items-center gap-1 text-[var(--workspace-ink)] font-semibold">
                <FileCode2 className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                {entry.relativePath}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  isArchived
                    ? 'text-[var(--workspace-muted)] font-medium'
                    : 'text-[var(--workspace-sage)] font-semibold'
                }
              >
                {isArchived ? 'Archived (Reference Only)' : 'Active Prompt'}
              </span>
              <span aria-hidden="true">·</span>
              {entry.protectedDoNotRemove ? (
                <span className="inline-flex items-center gap-1 text-[var(--workspace-ink)]">
                  <Lock className="w-3 h-3 text-[var(--workspace-sage)]" aria-hidden="true" />
                  <span>{entry.protectionFlag ?? 'DO_NOT_REMOVE_WITHOUT_CONFIRMATION'}</span>
                </span>
              ) : (
                // A file that never carried the guard flag is not a fault: only the protected
                // files are meant to have one, so this reads as a fact, not a warning.
                <span className="text-[var(--workspace-muted)]">No guard flag</span>
              )}
              {entry.lastEdited && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Edited {entry.lastEdited}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{entry.lineCount.toLocaleString('en-US')} lines</span>
              <span aria-hidden="true">·</span>
              <span>{formatByteSizePure(entry.byteLength)}</span>
            </div>
          </div>

          {typeof entry.rawContent === 'string' && (
            <button
              type="button"
              onClick={() => toggleSourcePreview(entry.relativePath)}
              aria-expanded={isExpanded}
              className="prompt-source-toggle min-h-[36px] max-w-full px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold inline-flex items-center gap-1.5"
            >
              {isExpanded ? (
                <>
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Hide Source</span>
                </>
              ) : (
                <>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>View Source</span>
                </>
              )}
            </button>
          )}
        </div>

        <p className="text-xs text-[var(--workspace-ink)] leading-relaxed">{entry.summary}</p>
        <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
          <strong className="text-[var(--workspace-ink)]">When to use:</strong> {entry.whenToUse}
        </p>

        {isExpanded && typeof entry.rawContent === 'string' && (
          <pre
            role="region"
            tabIndex={0}
            aria-label="Prompt file content"
            className="mt-2 p-3.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[11px] font-mono text-[var(--workspace-ink)] overflow-x-auto max-h-96 overflow-y-auto whitespace-pre-wrap break-words leading-relaxed scrollbar-themed"
          >
            {entry.rawContent}
          </pre>
        )}
      </article>
    );
  };

  return (
    <div className="prompts-directory space-y-6">
      {/* Top Header, Breadcrumb & Refresh Action */}
      <header className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0 flex-1">
            {/* Workspace & Repository File-Structure Breadcrumb Tidbit */}
            <nav
              aria-label="Prompt folder file structure breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-[var(--workspace-muted)]"
            >
              <FileCode2 className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span>Admin</span>
              <span aria-hidden="true">/</span>
              <span className="text-[var(--workspace-ink)] font-semibold">Prompts Directory</span>
              <span aria-hidden="true">·</span>
              <span>File Location:</span>
              {PROMPTS_FILE_STRUCTURE_BREADCRUMB.map((segment, idx) => (
                <span key={segment} className="inline-flex items-center gap-1.5">
                  {idx > 0 && <span aria-hidden="true">/</span>}
                  <code className="text-[var(--workspace-ink)] font-semibold">{segment}</code>
                </span>
              ))}
              <span aria-hidden="true">/</span>
              <code className="text-[var(--workspace-sage)] font-semibold">**/*.md</code>
            </nav>

            <h1 id="page-title" className="font-display text-2xl font-semibold text-[var(--workspace-ink)]">
              Repository Prompts Directory
            </h1>
            <p className="text-xs text-[var(--workspace-muted)] max-w-3xl leading-relaxed">
              Central catalog of system and workflow prompts stored under{' '}
              <code className="font-mono text-[var(--workspace-ink)]">{PROMPTS_FOLDER_PATH}/</code>,
              including every preflight step prompt in{' '}
              <code className="font-mono text-[var(--workspace-ink)]">{PROMPTS_FOLDER_PATH}/preflight/</code>.
              Active prompts are separated from archived historical versions, and every protected
              file carries a{' '}
              <code className="font-mono text-[var(--workspace-ink)]">
                DO_NOT_REMOVE_WITHOUT_CONFIRMATION
              </code>{' '}
              guard flag.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto max-w-full">
            <button
              type="button"
              onClick={onBackToAdmin}
              className="min-h-[40px] max-w-full px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Back to Admin</span>
            </button>

            <button
              type="button"
              disabled={refreshLock.isSubmitting}
              aria-busy={refreshLock.isSubmitting}
              onClick={() => void handleForceRefresh()}
              className="min-h-[40px] max-w-full px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 shrink-0 ${refreshLock.isSubmitting ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>
                {refreshLock.isSubmitting ? 'Scanning /prompts/...' : 'Refresh / Check for New Prompts'}
              </span>
            </button>
          </div>
        </div>

        {/* Summary Telemetry Strip & Filter Input */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--workspace-border)]/70">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--workspace-muted)] tabular-nums">
            <span>
              <strong className="text-[var(--workspace-ink)]">{manifest.entries.length}</strong> total
              files
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-[var(--workspace-sage)]">{totalCounts.active.length}</strong> active
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-[var(--workspace-ink)]">{totalCounts.archived.length}</strong>{' '}
              archived
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[11px]">
              Source: {sourceOrigin === 'live_scan' ? 'Live /prompts/ scan' : 'Bundled snapshot'} ·
              Checked {new Date(manifest.scannedAtIso).toLocaleTimeString('en-US')}
            </span>
          </div>

          <div className="relative w-full sm:w-72">
            <label htmlFor={searchId} className="sr-only">
              Filter prompts by filename or description
            </label>
            <Search
              className="w-3.5 h-3.5 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id={searchId}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter prompts or scripts..."
              className="w-full min-h-[36px] pl-8 pr-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-ink)]"
            />
          </div>
        </div>

        {refreshStatus && (
          <div
            role="status"
            aria-live="polite"
            className={`p-3 rounded-xl border text-xs ${
              refreshStatus.tone === 'ok'
                ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] text-[var(--workspace-ink)]'
                : refreshStatus.tone === 'warn'
                  ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)] text-[var(--workspace-ink)]'
                  : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)] text-[var(--workspace-ink)]'
            }`}
          >
            {refreshStatus.message}
          </div>
        )}
      </header>

      {/* Section 1: Active Prompts */}
      <section
        aria-label="Active Prompts"
        className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--workspace-ink)]">
              Active Prompts
            </h2>
            <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
              Current operational instructions and automated task workflows living in{' '}
              <code className="font-mono text-[var(--workspace-ink)]">{PROMPTS_FOLDER_PATH}/</code>.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-[var(--workspace-sage)] font-semibold">
            {activePrompts.length} shown
          </span>
        </div>

        {activePrompts.length === 0 ? (
          <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)]">
            {searchQuery.trim()
              ? `No active prompts match "${searchQuery.trim()}".`
              : `No active prompt files were found in ${PROMPTS_FOLDER_PATH}/, so there are no current prompts to show. Use Refresh / Check for New Prompts above to scan the folder again.`}
          </div>
        ) : (
          <div className="space-y-3">{activePrompts.map(renderPromptCard)}</div>
        )}
      </section>

      {/* Section 2: Old / Archived Prompts */}
      <section
        aria-label="Archived and Old Prompts"
        className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--workspace-ink)] flex items-center gap-2">
              <Archive className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
              <span>Old &amp; Archived Prompts (Reference Only)</span>
            </h2>
            <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
              Superseded Master System Prompt versions retained in{' '}
              <code className="font-mono text-[var(--workspace-ink)]">{PROMPTS_FOLDER_PATH}/</code>{' '}
              strictly for historical audit and comparison. Do not use these as active rules.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-[var(--workspace-muted)]">
            {archivedPrompts.length} shown
          </span>
        </div>

        {archivedPrompts.length === 0 ? (
          <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)]">
            {searchQuery.trim()
              ? `No archived prompts match "${searchQuery.trim()}".`
              : `No archived prompts were detected in ${PROMPTS_FOLDER_PATH}/, so there are no old versions to compare. Use Refresh / Check for New Prompts above to scan the folder again.`}
          </div>
        ) : (
          <div className="space-y-3">{archivedPrompts.map(renderPromptCard)}</div>
        )}
      </section>

      {/* Maintenance & Relocation Documentation Note */}
      <section
        aria-label="Prompts Relocation Documentation Note"
        className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 space-y-2 text-xs"
      >
        <div className="flex items-center gap-2 font-semibold text-[var(--workspace-ink)]">
          <Info className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
          <span>Repository Path &amp; Update Documentation Note</span>
        </div>
        <p className="text-[var(--workspace-muted)] leading-relaxed">
          {PROMPTS_MOVED_DOCUMENTATION_NOTE}
        </p>
      </section>
    </div>
  );
}
