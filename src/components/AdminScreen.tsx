/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The admin room. The tools that are not breeding work, plus a straight answer to "what is in this build, and what happens if I switch it off before a release?"
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Admin Screen (`AdminScreen`).
 *
 * A read-only operator surface, reached from the Quick Launchers at the top of Settings:
 * - Admin tools it hosts today: the Prompts Directory and the Suggestion Backlog, both existing
 *   screens opened as their own routes so their back behaviour and lazy chunks are unchanged.
 * - The Module Hider: `buildAdminModuleChart()` joins the app's registry (`@app/ModuleHider`) to
 *   the copy in `@app/adminModuleReference`, grouped framework-then-content, and shows each
 *   module's registration state, what hiding it actually removes, and the suite that drives it.
 *   The "what hiding removes / what it leaves alone" block is rendered from
 *   `MODULE_HIDER_BEHAVIOUR`, so the page cannot disagree with the README about whether hiding is
 *   a surface switch or a code switch.
 *
 * It is deliberately not a control panel: the Module Hider stays a one-word edit in
 * `src/app/ModuleHider.ts`, which is what the release flow reviews. This screen must never write.
 */

import {
  ArrowLeft,
  BookOpen,
  FileCode2,
  LayoutGrid,
  Lightbulb,
  ScrollText,
  ShieldCheck,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
// Both pages live under `src/app/adminDocs/` so they ride this Admin chunk. A root-level `docs/`
// import is a layer violation (`verify:layers`), and a `.md` import outside a chunk would either
// fail the build or move the prose into a shared chunk.
import AGENT_EXPECTATIONS_MARKDOWN from '../app/adminDocs/AGENT_EXPECTATIONS.md?raw';
import PRE_RELEASE_VERIFICATION_MARKDOWN from '../app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md?raw';
import {
  buildAdminModuleChart,
  MODULE_CHART_LEGEND,
  MODULE_EVIDENCE_LABELS,
  MODULE_HIDER_BEHAVIOUR,
  MODULE_HIDE_EFFECT_LABELS,
  summarizeAdminModuleChart,
  type AdminModuleRow,
} from '../app/adminModuleReference';

interface AdminScreenProps {
  onBackToSettings: () => void;
  onOpenPrompts: () => void;
  onOpenSuggestions: () => void;
}

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';
const BADGE_CLASS =
  'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap';

function HideEffectBadge({ row }: { row: AdminModuleRow }) {
  const tone =
    row.hideEffect === 'screen'
      ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]'
      : row.hideEffect === 'launcher'
      ? 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)]'
      : 'border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-danger)]';
  return (
    <span className={`${BADGE_CLASS} ${tone}`}>{MODULE_HIDE_EFFECT_LABELS[row.hideEffect]}</span>
  );
}

function EvidenceBadge({ row }: { row: AdminModuleRow }) {
  const tone =
    row.evidence === 'tested'
      ? 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)]'
      : 'border-[var(--workspace-warning,#b45309)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)]';
  return <span className={`${BADGE_CLASS} ${tone}`}>{MODULE_EVIDENCE_LABELS[row.evidence]}</span>;
}

function StateBadge({ row }: { row: AdminModuleRow }) {
  return row.status === 'hidden' ? (
    <span
      className={`${BADGE_CLASS} border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-danger)]`}
    >
      Hidden
    </span>
  ) : (
    <span className={`${BADGE_CLASS} border-[var(--workspace-border)] text-[var(--workspace-muted)]`}>
      Active
    </span>
  );
}

function ModuleTable({ caption, rows }: { caption: string; rows: readonly AdminModuleRow[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-[var(--workspace-border)]">
      <table className="w-full min-w-[720px] border-collapse text-left align-top">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="bg-[var(--workspace-canvas)] text-[10px] uppercase tracking-wider text-[var(--workspace-muted)]">
            <th scope="col" className="px-3 py-2 font-semibold">
              Module
            </th>
            <th scope="col" className="px-3 py-2 font-semibold">
              What it does
            </th>
            <th scope="col" className="px-3 py-2 font-semibold">
              Hiding it
            </th>
            <th scope="col" className="px-3 py-2 font-semibold">
              Tests
            </th>
            <th scope="col" className="px-3 py-2 font-semibold">
              State
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              className={`border-t border-[var(--workspace-border)] align-top ${
                row.status === 'hidden' ? 'bg-[var(--workspace-terracotta-tint)]/40' : ''
              }`}
            >
              <th scope="row" className="px-3 py-3 font-normal">
                <div className="font-semibold text-[var(--workspace-ink)] text-xs">{row.title}</div>
                <div className="font-mono text-[10px] text-[var(--workspace-muted)]">{row.id}</div>
              </th>
              <td className="px-3 py-3">
                <p className="text-[11px] leading-relaxed text-[var(--workspace-ink)] max-w-md">
                  {row.summary}
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-[var(--workspace-muted)]">
                  {row.hideNote}
                </p>
              </td>
              <td className="px-3 py-3">
                <HideEffectBadge row={row} />
              </td>
              <td className="px-3 py-3">
                <EvidenceBadge row={row} />
                {row.suite && (
                  <div className="mt-1 font-mono text-[10px] text-[var(--workspace-muted)] break-all max-w-[14rem]">
                    {row.suite.replace(/^src\/(components|domain|app)\/__tests__\//, '')}
                  </div>
                )}
              </td>
              <td className="px-3 py-3">
                <StateBadge row={row} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminScreen({ onBackToSettings, onOpenPrompts, onOpenSuggestions }: AdminScreenProps) {
  const [openDoc, setOpenDoc] = useState<'agents' | 'release' | null>(null);
  const openDocContent =
    openDoc === 'agents'
      ? { title: 'Agent expectations', body: AGENT_EXPECTATIONS_MARKDOWN }
      : openDoc === 'release'
      ? { title: 'Pre-release verification', body: PRE_RELEASE_VERIFICATION_MARKDOWN }
      : null;
  const rows = useMemo(() => buildAdminModuleChart(), []);
  const summary = useMemo(() => summarizeAdminModuleChart(rows), [rows]);
  const frameworkRows = useMemo(() => rows.filter((row) => row.category === 'framework'), [rows]);
  const contentRows = useMemo(() => rows.filter((row) => row.category === 'content'), [rows]);

  return (
    <section className="space-y-5" aria-labelledby="admin-screen-title">
      <header className={`${CARD_CLASS} flex flex-wrap items-start justify-between gap-3`}>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck
              className="h-5 w-5 shrink-0 text-[var(--workspace-sage)]"
              aria-hidden="true"
            />
            <h1
              id="admin-screen-title"
              className="font-display text-xl font-bold text-[var(--workspace-ink)]"
            >
              Admin
            </h1>
          </div>
          <p className="text-xs text-[var(--workspace-muted)] max-w-2xl leading-relaxed">
            The owner's toolkit: the Prompts Directory and the Suggestion Backlog live here now,
            next to the Module Hider reference for release time. This whole cluster follows one
            switch — hiding the <span className="font-mono">admin</span> module takes this page,
            both screens and their shortcuts together. Nothing here changes your records, and
            nothing here switches a module off: the Module Hider stays a one-word edit in{' '}
            <span className="font-mono">src/app/ModuleHider.ts</span> so every release reviews it as
            code.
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
            onClick={() => setOpenDoc('agents')}
            className={`${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
          >
            <div className="flex items-center gap-2">
              <ScrollText className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                Agent expectations
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              How agents report verification and when they must push back, opened in a modal from
              this page instead of the repository.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setOpenDoc('release')}
            className={`${CARD_CLASS} text-left hover:bg-[var(--workspace-subtle)] transition-colors`}
          >
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--workspace-ink)]">
                Pre-release verification
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              The browser and device sweep to run on a preview before merging to release — tools,
              legacy matrix, offline checks and sign-off.
            </p>
          </button>

          <div
            className={`${CARD_CLASS} border-dashed text-[var(--workspace-muted)]`}
            aria-label="Room for more admin tools"
          >
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span className="text-sm font-semibold">More tools land here</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed">
              New operator surfaces are added as cards on this page, so the list stays in one place
              instead of spreading through Settings.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="admin-modules-title">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="admin-modules-title"
            className="font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            Module reference
          </h2>
          <p className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
            {summary.framework} framework · {summary.content} content · {summary.hidden} hidden ·{' '}
            {summary.inert} with no effect
          </p>
        </div>
        <p className="text-xs leading-relaxed text-[var(--workspace-muted)] max-w-3xl">
          Read straight from the Module Hider. A module is taken off the screens by setting it to{' '}
          <span className="font-mono">status: 'hidden'</span> in{' '}
          <span className="font-mono">src/app/ModuleHider.ts</span>; this chart tells you what that
          edit would actually remove.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className={`${CARD_CLASS} space-y-1.5`}>
            <h3 className="text-xs font-bold text-[var(--workspace-ink)]">Hiding removes</h3>
            <ul className="space-y-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              {MODULE_HIDER_BEHAVIOUR.hides.map((line) => (
                <li key={line} className="flex gap-1.5">
                  <span aria-hidden="true">·</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className={`${CARD_CLASS} space-y-1.5`}>
            <h3 className="text-xs font-bold text-[var(--workspace-ink)]">
              Hiding leaves alone
            </h3>
            <ul className="space-y-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              {MODULE_HIDER_BEHAVIOUR.keeps.map((line) => (
                <li key={line} className="flex gap-1.5">
                  <span aria-hidden="true">·</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <ul className="space-y-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
          {MODULE_CHART_LEGEND.map((line) => (
            <li key={line} className="flex gap-1.5">
              <span aria-hidden="true">·</span>
              <span>{line}</span>
            </li>
          ))}
        </ul>

        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--workspace-muted)] pt-1">
          Framework modules ({frameworkRows.length})
        </h3>
        <ModuleTable caption="Framework modules: plumbing the shell ships" rows={frameworkRows} />

        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--workspace-muted)] pt-2">
          Content modules ({contentRows.length})
        </h3>
        <ModuleTable caption="Content modules: screens and feature packs" rows={contentRows} />
      </section>

      {openDocContent && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="agent-expectations-title"
        >
          <div className={`${CARD_CLASS} w-full max-w-3xl`}>
            <div className="flex items-start justify-between gap-3">
              <h2
                id="agent-expectations-title"
                className="font-display text-sm font-bold text-[var(--workspace-ink)]"
              >
                {openDocContent.title}
              </h2>
              <button
                type="button"
                onClick={() => setOpenDoc(null)}
                className="rounded-lg border border-[var(--workspace-border)] px-2 py-1 text-[11px] font-semibold text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]"
              >
                Close
              </button>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              Project documentation, bundled with this Admin chunk only — hiding the admin module
              means the app never requests it.
            </p>
            <pre className="mt-3 max-h-[70vh] overflow-auto rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-3.5 text-[11px] font-mono leading-relaxed whitespace-pre-wrap break-words text-[var(--workspace-ink)]">
              {openDocContent.body}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
}
