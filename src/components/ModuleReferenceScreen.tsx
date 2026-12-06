/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The module unit's own page. A straight answer to "what is in this build, and what happens if I switch it off before a release?", with a jump straight to either half of the list.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Module Reference Screen (`ModuleReferenceScreen`).
 *
 * The read-only module chart, given its own route so the Admin page stays a list of tools. Reached
 * from the Admin tool list and owned by the same `admin` module (`MODULE_OWNERS`), so hiding the
 * owner's toolkit takes this page with the rest of the cluster.
 *
 * - `buildAdminModuleChart()` joins the app's registry (`@app/ModuleHider`) to the copy in
 *   `@app/adminModuleReference`, grouped framework-then-content, and shows each module's
 *   registration state, what hiding it actually removes, and the suite that drives it.
 * - The "what hiding removes / what it leaves alone" block is rendered from
 *   `MODULE_HIDER_BEHAVIOUR`, so the page cannot disagree with the README about whether hiding is
 *   a surface switch or a code switch.
 * - The quick-jump bar scrolls to either group in place rather than filtering, so the two lists
 *   stay comparable and the summary line keeps counting the whole registry.
 *
 * It is deliberately not a control panel: the Module Hider stays a one-word edit in
 * `src/app/moduleHiderIds.ts`, which is what the release flow reviews. This screen must never write.
 */

import { ArrowLeft, ArrowUpRight, FileCode2, Layers, ShieldCheck } from 'lucide-react';
import React, { useMemo } from 'react';
import {
  buildAdminModuleChart,
  MODULE_CHART_LEGEND,
  MODULE_CHECK_LABELS,
  MODULE_EVIDENCE_LABELS,
  MODULE_HIDER_BEHAVIOUR,
  MODULE_HIDE_EFFECT_LABELS,
  summarizeAdminModuleChart,
  type AdminModuleRow,
} from '../app/adminModuleReference';

interface ModuleReferenceScreenProps {
  onBackToAdmin: () => void;
}

/** Section ids the quick-jump bar targets; also the scroll anchors. */
const FRAMEWORK_SECTION_ID = 'module-reference-framework';
const CONTENT_SECTION_ID = 'module-reference-content';

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';
const BADGE_CLASS =
  'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap';

/**
 * Scrolls a group into view. Guarded because jsdom (and any reduced-motion host that stubs it)
 * may not implement `scrollIntoView`; the jump is an affordance, never the only way to a group.
 */
function jumpToSection(sectionId: string): void {
  document.getElementById(sectionId)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
}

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

function CheckCell({ row }: { row: AdminModuleRow }) {
  if (!row.checks?.length) {
    return <span className="text-[10px] text-[var(--workspace-muted)]">Suite only</span>;
  }
  return (
    <div className="space-y-1.5">
      {row.checks.map((check) => (
        <div key={`${check.by}-${check.who}-${check.on}`}>
          <span
            className={`${BADGE_CLASS} ${
              check.by === 'ai'
                ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]'
                : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)]'
            }`}
          >
            {MODULE_CHECK_LABELS[check.by]}
          </span>
          <div className="mt-0.5 text-[10px] text-[var(--workspace-muted)]">
            {check.who} · {check.on}
          </div>
          <p className="text-[10px] leading-relaxed text-[var(--workspace-muted)] max-w-[14rem]">
            {check.what}
          </p>
        </div>
      ))}
    </div>
  );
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
      <table className="w-full min-w-[900px] border-collapse text-left align-top">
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
              Checked by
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
                <CheckCell row={row} />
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

export function ModuleReferenceScreen({ onBackToAdmin }: ModuleReferenceScreenProps) {
  const rows = useMemo(() => buildAdminModuleChart(), []);
  const summary = useMemo(() => summarizeAdminModuleChart(rows), [rows]);
  const frameworkRows = useMemo(() => rows.filter((row) => row.category === 'framework'), [rows]);
  const contentRows = useMemo(() => rows.filter((row) => row.category === 'content'), [rows]);

  return (
    <section className="space-y-5" aria-labelledby="module-reference-title">
      <header className={`${CARD_CLASS} flex flex-wrap items-start justify-between gap-3`}>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
            <h1
              id="module-reference-title"
              className="font-display text-xl font-bold text-[var(--workspace-ink)]"
            >
              Module reference
            </h1>
          </div>
          <p className="text-xs text-[var(--workspace-muted)] max-w-2xl leading-relaxed">
            Every module this build registers, in two groups: the framework plumbing the shell ships
            and the content screens and feature packs you can switch off. An Admin tool, owned by the{' '}
            <span className="font-mono">admin</span> module, so hiding Admin takes this page too.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToAdmin}
          className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Back to Admin</span>
        </button>
      </header>

      <nav
        aria-label="Jump to a module group"
        className={`${CARD_CLASS} flex flex-wrap items-center gap-2`}
      >
        <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--workspace-muted)]">
          Jump to
        </span>
        <button
          type="button"
          aria-controls={FRAMEWORK_SECTION_ID}
          onClick={() => jumpToSection(FRAMEWORK_SECTION_ID)}
          className="min-h-[36px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <FileCode2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Framework modules ({frameworkRows.length})</span>
          <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-controls={CONTENT_SECTION_ID}
          onClick={() => jumpToSection(CONTENT_SECTION_ID)}
          className="min-h-[36px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Content modules ({contentRows.length})</span>
          <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
        </button>
        <p className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)] sm:ml-auto">
          {summary.framework} framework · {summary.content} content · {summary.hidden} hidden ·{' '}
          {summary.inert} with no effect · {summary.aiChecked} AI-checked ·{' '}
          {summary.humanChecked} person-checked
        </p>
      </nav>

      <section className="space-y-3" aria-labelledby="module-reference-how-title">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="module-reference-how-title"
            className="font-display text-sm font-bold text-[var(--workspace-ink)]"
          >
            How hiding works
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-[var(--workspace-muted)] max-w-3xl">
          Read straight from the Module Hider. A module is taken off the app by setting it to{' '}
          <span className="font-mono">status: 'hidden'</span> in{' '}
          <span className="font-mono">src/app/moduleHiderIds.ts</span>; this chart tells you what
          that edit would actually remove. Hiding is a build switch as well as a surface switch: the
          next release build leaves a hidden screen’s module out of the bundle and out of the
          precache list, so the code cannot be served or held offline. <span className="font-mono">npm run dev</span>{' '}
          still serves it, because the build plugin is build-only — the change lands at the next
          build.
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

        <div className={`${CARD_CLASS} space-y-1.5`}>
          <h3 className="text-xs font-bold text-[var(--workspace-ink)]">Chart legend</h3>
          <ul className="space-y-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
            {MODULE_CHART_LEGEND.map((line) => (
              <li key={line} className="flex gap-1.5">
                <span aria-hidden="true">·</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id={FRAMEWORK_SECTION_ID} className="space-y-2 scroll-mt-4">
        <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--workspace-muted)]">
          Framework modules ({frameworkRows.length})
        </h2>
        <ModuleTable caption="Framework modules: plumbing the shell ships" rows={frameworkRows} />
      </section>

      <section id={CONTENT_SECTION_ID} className="space-y-2 scroll-mt-4">
        <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--workspace-muted)]">
          Content modules ({contentRows.length})
        </h2>
        <ModuleTable caption="Content modules: screens and feature packs" rows={contentRows} />
      </section>
    </section>
  );
}
