/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The module chart: every module this build registers, what hiding it actually removes, and which suite drives it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Module Reference Screen (`ModuleReferenceScreen`).
 *
 * The read-only module chart: the app's registry (`@app/ModuleHider`) joined to the human copy in
 * `@app/adminModuleReference`, grouped framework-then-content, each row showing the module's
 * registration state, what hiding it removes, and the suite that drives it.
 *
 * - `buildAdminModuleChart()` is the single join between registry and copy, and the compiler
 *   enforces that both sides agree on ids.
 * - The "what hiding removes / what it leaves alone" block is rendered from
 *   `MODULE_HIDER_BEHAVIOUR`, so the page cannot disagree with the README about whether hiding is
 *   a surface switch or a code switch.
 * - The quick-jump bar scrolls to either group in place rather than filtering, so the two lists
 *   stay comparable and the summary line keeps counting the whole registry.
 * - This is only the chart. The live switch list (`ModuleMaintenanceSection`) is a sibling on the
 *   Hide Module Helper page, not a child of this screen: one copy of it exists, in
 *   `HideModuleHelperPage`, which is why nothing here imports it.
 *
 * It is deliberately not a control panel: the Module Hider stays a one-word edit in
 * `src/app/moduleHiderIds.ts`, which is what the release flow reviews. This screen must never write.
 */
import { ArrowUpRight, FileCode2, Layers, ShieldCheck } from 'lucide-react';
import { useMemo } from 'react';
import type {
  AdminHiderHelperProps,
  AdminModuleChartRowView,
  AdminModuleCheckAuthor,
  AdminModuleEvidence,
  AdminModuleHideEffect,
} from '../domain/adminPluginTypes';

const SHARED_CLASS_1 = 'min-h-[36px] px-3 py-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5';
const SHARED_CLASS_2 = 'font-display text-xs font-bold uppercase tracking-wider text-[var(--workspace-muted)]';
const SHARED_CLASS_3 = 'space-y-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]';
const SHARED_CLASS_4 = 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]';
const SHARED_CLASS_5 = 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)]';
const SHARED_CLASS_6 = 'text-xs font-bold text-[var(--workspace-ink)]';
const SHARED_CLASS_7 = 'text-[11px] leading-relaxed text-[var(--workspace-muted)] max-w-3xl';
const SHARED_CLASS_8 = 'text-xs leading-relaxed text-[var(--workspace-muted)] max-w-3xl';
const SHARED_CLASS_9 = 'font-semibold text-[var(--workspace-ink)]';

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';

/** Section ids the quick-jump bar targets; also the scroll anchors. */
const FRAMEWORK_SECTION_ID = 'module-reference-framework';
const ADMIN_FRAMEWORK_SECTION_ID = 'module-reference-admin-framework';
const CONTENT_SECTION_ID = 'module-reference-content';
const NOT_HIDEABLE_SECTION_ID = 'module-reference-not-hideable';

const BADGE_CLASS =
  'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap';

/**
 * Scrolls a group into view. Guarded because jsdom (and any reduced-motion host that stubs it)
 * may not implement `scrollIntoView`; the jump is an affordance, never the only way to a group.
 */
function jumpToSection(sectionId: string): void {
  document.getElementById(sectionId)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
}

function HideEffectBadge({
  row,
  labels,
}: {
  row: AdminModuleChartRowView;
  labels: Readonly<Record<AdminModuleHideEffect, string>>;
}) {
  const tone =
    row.hideEffect === 'screen' || row.hideEffect === 'controls'
      ? SHARED_CLASS_4
      : row.hideEffect === 'launcher'
      ? SHARED_CLASS_5
      : 'border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-danger)]';
  return <span className={`${BADGE_CLASS} ${tone}`}>{labels[row.hideEffect]}</span>;
}

function EvidenceBadge({
  row,
  labels,
}: {
  row: AdminModuleChartRowView;
  labels: Readonly<Record<AdminModuleEvidence, string>>;
}) {
  const tone =
    row.evidence === 'tested'
      ? 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)]'
      : 'border-[var(--workspace-warning,#b45309)] bg-[var(--workspace-canvas)] text-[var(--workspace-ink)]';
  return <span className={`${BADGE_CLASS} ${tone}`}>{labels[row.evidence]}</span>;
}

function CheckCell({
  row,
  labels,
}: {
  row: AdminModuleChartRowView;
  labels: Readonly<Record<AdminModuleCheckAuthor, string>>;
}) {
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
                ? SHARED_CLASS_4
                : SHARED_CLASS_5
            }`}
          >
            {labels[check.by]}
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

/**
 * The modules this one mounts, reads records from, or hands data to, as mono chips.
 *
 * The data is `MODULE_TALKS_TO` (`src/app/moduleCrosstalk.ts`), read from real imports and wiring
 * constants; an empty row is honest and renders as an em dash rather than a guess.
 */
function TalksToCell({ neighbours }: { neighbours: readonly string[] }) {
  if (neighbours.length === 0) {
    return <span className="text-[11px] text-[var(--workspace-muted)]">—</span>;
  }
  return (
    <div className="flex flex-wrap gap-1 max-w-[16rem]">
      {neighbours.map((neighbour) => (
        <span
          key={neighbour}
          className="inline-flex items-center rounded border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--workspace-ink)] whitespace-nowrap"
        >
          {neighbour}
        </span>
      ))}
    </div>
  );
}

function StateBadge({ row }: { row: AdminModuleChartRowView }) {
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

function ModuleTable({
  caption,
  rows,
  modules,
}: {
  caption: string;
  rows: readonly AdminModuleChartRowView[];
  modules: AdminHiderHelperProps['modules'];
}) {
  return (
    <div
      role="region"
      tabIndex={0}
      aria-label={`${caption} table`}
      className="hider-table-wrap overflow-x-auto rounded-2xl border border-[var(--workspace-border)]"
    >
      <table className="hider-ref-table w-full border-collapse text-left align-top">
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
              Talks to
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
              <th scope="row" data-label="Module" className="px-3 py-3 font-normal">
                <div className="font-semibold text-[var(--workspace-ink)] text-xs">{row.title}</div>
                <div className="font-mono text-[10px] text-[var(--workspace-muted)]">{row.id}</div>
              </th>
              <td data-label="What it does" className="px-3 py-3">
                <p className="text-[11px] leading-relaxed text-[var(--workspace-ink)] max-w-md">
                  {row.summary}
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-[var(--workspace-muted)]">
                  {row.hideNote}
                </p>
              </td>
              <td data-label="Hiding it" className="px-3 py-3">
                <HideEffectBadge row={row} labels={modules.hideEffectLabels} />
              </td>
              <td data-label="Talks to" className="px-3 py-3">
                <TalksToCell neighbours={modules.talksToFor(row.id)} />
              </td>
              <td data-label="Tests" className="px-3 py-3">
                <EvidenceBadge row={row} labels={modules.evidenceLabels} />
                {row.suite && (
                  <div className="mt-1 font-mono text-[10px] text-[var(--workspace-muted)] break-all max-w-[14rem]">
                    {row.suite.replace(/^src\/(components|domain|app)\/__tests__\//, '')}
                  </div>
                )}
              </td>
              <td data-label="Checked by" className="px-3 py-3">
                <CheckCell row={row} labels={modules.checkLabels} />
              </td>
              <td data-label="State" className="px-3 py-3">
                <StateBadge row={row} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ModuleReferenceScreen({
  hiderHelper,
}: {
  hiderHelper: AdminHiderHelperProps;
}) {
  const { modules } = hiderHelper;
  const rows = useMemo(
    () =>
      modules.chartRows.map((row) => ({
        ...row,
        status: modules.effectiveStatusFor(row.id),
      })),
    [modules]
  );
  const summary = useMemo(() => modules.summarizeChart(rows), [modules, rows]);
  // Admin's own screens are framework modules, but they are not plumbing the shell ships: they
  // travel with the Admin switch (`MODULE_OWNERS`), so they are charted under the framework table
  // rather than inside it. A module whose switch reads nowhere cannot be hidden at all, so it is
  // charted on its own beneath the content table instead of being offered as if it were switchable —
  // and that group is only drawn while one such module exists, so an empty group is never offered.
  const adminFrameworkRows = useMemo(
    () =>
      rows.filter(
        (row) =>
          row.category === 'framework' &&
          modules.ownerFor(row.id) === 'admin' &&
          row.hideEffect !== 'none'
      ),
    [modules, rows]
  );
  const frameworkRows = useMemo(
    () =>
      rows.filter(
        (row) =>
          row.category === 'framework' &&
          modules.ownerFor(row.id) !== 'admin' &&
          row.hideEffect !== 'none'
      ),
    [modules, rows]
  );
  const notHideableRows = useMemo(() => rows.filter((row) => row.hideEffect === 'none'), [rows]);
  const contentRows = useMemo(
    () => rows.filter((row) => row.category === 'content' && row.hideEffect !== 'none'),
    [rows]
  );

  return (
    <>
      <nav aria-label="Jump to a module group" className="flex flex-wrap items-center gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--workspace-muted)]">
          Jump to
        </span>
        <button
          type="button"
          aria-controls={FRAMEWORK_SECTION_ID}
          onClick={() => jumpToSection(FRAMEWORK_SECTION_ID)}
          className={SHARED_CLASS_1}
        >
          <FileCode2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Framework modules ({frameworkRows.length})</span>
          <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-controls={ADMIN_FRAMEWORK_SECTION_ID}
          onClick={() => jumpToSection(ADMIN_FRAMEWORK_SECTION_ID)}
          className={SHARED_CLASS_1}
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Travels with Admin ({adminFrameworkRows.length})</span>
          <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-controls={CONTENT_SECTION_ID}
          onClick={() => jumpToSection(CONTENT_SECTION_ID)}
          className={SHARED_CLASS_1}
        >
          <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Content modules ({contentRows.length})</span>
          <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
        </button>
        {notHideableRows.length > 0 && (
          <button
            type="button"
            aria-controls={NOT_HIDEABLE_SECTION_ID}
            onClick={() => jumpToSection(NOT_HIDEABLE_SECTION_ID)}
            className={SHARED_CLASS_1}
          >
            <FileCode2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Not hideable ({notHideableRows.length})</span>
            <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
          </button>
        )}
        <p className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)] sm:ml-auto">
          {summary.framework} framework · {summary.content} content · {summary.hidden} hidden ·{' '}
          {summary.inert} with no effect · {summary.aiChecked} AI-checked ·{' '}
          {summary.humanChecked} person-checked
        </p>
      </nav>

      <section className="space-y-3" aria-labelledby="module-reference-how-title">
        <h2
          id="module-reference-how-title"
          className="font-display text-sm font-bold text-[var(--workspace-ink)]"
        >
          How hiding works
        </h2>
        <p className={SHARED_CLASS_8}>
          Read straight from the Module Hider. A module is taken off the app by setting it to{' '}
          <span className="font-mono">status: 'hidden'</span> in{' '}
          <span className="font-mono">src/app/moduleHiderIds.ts</span>; this chart tells you what
          that edit would actually remove. Hiding is a build switch as well as a surface switch: the
          next release build leaves a hidden screen’s module out of the bundle and out of the
          precache list, so the code cannot be served or held offline.{' '}
          <span className="font-mono">npm run dev</span> still serves it, because the build plugin
          is build-only — the change lands at the next build.
        </p>

        <p className={SHARED_CLASS_8}>
          The two brackets name what the switch does, not how the code could be split later.{' '}
          <span className={SHARED_CLASS_9}>Framework modules</span> are
          this build’s own plumbing — the import/export families, backup, sync, OCR and the Admin
          cluster — and{' '}
          <span className={SHARED_CLASS_9}>Content modules</span> are the
          keeper-facing screens and feature packs. Hiding one moves it out of the next build; it
          never extracts, moves or rewrites a module, and this chart is the switchboard reference,
          not an extraction report.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className={`${CARD_CLASS} space-y-1.5`}>
            <h3 className={SHARED_CLASS_6}>Hiding removes</h3>
            <ul className={SHARED_CLASS_3}>
              {modules.hiderBehaviour.hides.map((line) => (
                <li key={line} className="flex gap-1.5">
                  <span aria-hidden="true">·</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className={`${CARD_CLASS} space-y-1.5`}>
            <h3 className={SHARED_CLASS_6}>Hiding leaves alone</h3>
            <ul className={SHARED_CLASS_3}>
              {modules.hiderBehaviour.keeps.map((line) => (
                <li key={line} className="flex gap-1.5">
                  <span aria-hidden="true">·</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className={`${CARD_CLASS} space-y-1.5`}>
          <h3 className={SHARED_CLASS_6}>Chart legend</h3>
          <ul className={SHARED_CLASS_3}>
            {modules.chartLegend.map((line) => (
              <li key={line} className="flex gap-1.5">
                <span aria-hidden="true">·</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id={FRAMEWORK_SECTION_ID} className="space-y-2 scroll-mt-4">
        <h2 className={SHARED_CLASS_2}>
          Framework modules ({frameworkRows.length})
        </h2>
        <ModuleTable
          caption="Framework modules: plumbing the shell ships"
          rows={frameworkRows}
          modules={modules}
        />
      </section>

      <section id={ADMIN_FRAMEWORK_SECTION_ID} className="space-y-2 scroll-mt-4">
        <h2 className={SHARED_CLASS_2}>
          Travels with Admin ({adminFrameworkRows.length})
        </h2>
        <p className={SHARED_CLASS_7}>
          Framework modules whose switch follows Admin's (`MODULE_OWNERS`): hiding Admin takes these
          with it, whatever their own status says.
        </p>
        <ModuleTable
          caption="Travels with Admin: framework modules that leave when Admin does"
          rows={adminFrameworkRows}
          modules={modules}
        />
      </section>

      <section id={CONTENT_SECTION_ID} className="space-y-2 scroll-mt-4">
        <h2 className={SHARED_CLASS_2}>
          Content modules ({contentRows.length})
        </h2>
        <ModuleTable
          caption="Content modules: screens and feature packs"
          rows={contentRows}
          modules={modules}
        />
      </section>

      {notHideableRows.length > 0 && (
        <section id={NOT_HIDEABLE_SECTION_ID} className="space-y-2 scroll-mt-4">
          <h2 className={SHARED_CLASS_2}>
            Not hideable ({notHideableRows.length})
          </h2>
          <p className={SHARED_CLASS_7}>
            Registered modules nothing reads the switch for, so there is no hiding to offer. They
            are listed here rather than in the groups above, which are all switchable.
          </p>
          <ModuleTable
            caption="Not hideable: modules whose switch changes nothing"
            rows={notHideableRows}
            modules={modules}
          />
        </section>
      )}
    </>
  );
}
