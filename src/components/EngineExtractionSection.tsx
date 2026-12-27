/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The fourth panel on the Hide Module Helper page: which packages are meant to
 * leave with the reusable engine, which modules stay because they are this app's own shell or its
 * livestock screens, and the commands that decide it. Every number is counted from the module chart;
 * nothing is measured here, so a commit cannot make the panel wrong.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `EngineExtractionSection` (`@components/EngineExtractionSection`). Read-only view of
 * `@app/engineExtractionReport` — `summarizeEngineExtraction`, `describeEngineExtraction` and
 * `EXTRACTION_SURFACES`.
 *
 * It renders no controls and holds no state: there is nothing to press, copy or flip here, because
 * the two things the owner would otherwise do — editing `MODULE_STATUS` and running the gates —
 * belong to the switch list above this panel and to a terminal respectively. The extraction question
 * is a report, not a switch.
 *
 * The table's caption is its accessible name, so a suite finds it by meaning rather than position,
 * and the rows keep the report module's order.
 */

import { useSandboxModuleOverrides } from './ModuleBadgeInspectorHost';
import type {
  AdminEngineExtractionProps,
  AdminExtractionSurfaceView,
} from '../domain/adminPluginTypes';

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';

/** One counted figure, with the word that says what it counts. */
function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-[10px] uppercase tracking-wider text-[var(--workspace-muted)]">
        {label}
      </dt>
      <dd className="font-mono text-lg font-bold tabular-nums text-[var(--workspace-ink)]">
        {value}
      </dd>
    </div>
  );
}

function SurfaceRow({ surface }: { surface: AdminExtractionSurfaceView }) {
  return (
    <tr className="align-top">
      <th
        scope="row"
        className="px-3 py-2.5 font-mono text-[11px] font-semibold text-[var(--workspace-ink)] whitespace-nowrap"
      >
        {surface.path}
      </th>
      <td className="px-3 py-2.5 text-[11px] text-[var(--workspace-muted)] leading-relaxed">
        {surface.owns}
      </td>
      <td className="px-3 py-2.5 font-mono text-[11px] text-[var(--workspace-ink)] whitespace-nowrap">
        {surface.provenBy}
      </td>
    </tr>
  );
}

export function EngineExtractionSection({
  engineExtraction,
}: {
  engineExtraction: AdminEngineExtractionProps;
}) {
  const sandboxOverrides = useSandboxModuleOverrides();
  const summary = engineExtraction.summarize(sandboxOverrides);
  const sentences = engineExtraction.describe(sandboxOverrides);
  const surfaces = engineExtraction.surfaces;
  const proofGates = engineExtraction.proofGates;

  return (
    <div className="space-y-4">
      <div className={`${CARD_CLASS} space-y-3`}>
        <p className="text-xs text-[var(--workspace-muted)] max-w-3xl leading-relaxed">
          Which packages are meant to leave with the reusable engine, and which modules stay because
          they are this app's own shell or its livestock screens. Counted from the module chart when
          this panel opens — not from the files, so nothing here goes stale silently.
        </p>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label="Packages leaving" value={summary.surfaceCount} />
          <Stat label="Reusable modules" value={summary.reusableModules.length} />
          <Stat label="App-shell modules" value={summary.appShellModules.length} />
          <Stat label="Content modules" value={summary.contentModules.length} />
          <Stat label="Switched on" value={summary.activeModules} />
          <Stat label="Hidden" value={summary.hiddenModules} />
        </dl>
      </div>

      <div className={`${CARD_CLASS} space-y-2`}>
        <h3 className="text-xs font-bold text-[var(--workspace-ink)]">The split, in sentences</h3>
        <ul className="space-y-1.5 text-[11px] text-[var(--workspace-muted)] leading-relaxed">
          {sentences.map((sentence) => (
            <li key={sentence}>{sentence}</li>
          ))}
        </ul>
      </div>

      <div className={`${CARD_CLASS} overflow-x-auto p-0 sm:p-0`}>
        <table className="w-full text-left border-collapse text-xs">
          <caption className="sr-only">
            Packages meant to leave this app, with the gate that proves each boundary
          </caption>
          <thead>
            <tr className="border-b border-[var(--workspace-border)] text-[10px] uppercase tracking-wider text-[var(--workspace-muted)]">
              <th scope="col" className="px-3 py-2.5 font-semibold">
                Surface
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                What moves with it
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                Proved by
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--workspace-border)]/70">
            {surfaces.map((surface) => (
              <SurfaceRow key={surface.path} surface={surface} />
            ))}
          </tbody>
        </table>
      </div>

      <div className={`${CARD_CLASS} space-y-2`}>
        <h3 className="text-xs font-bold text-[var(--workspace-ink)]">How readiness is decided</h3>
        <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
          This panel reads code. Whether the extractable layers can stand without this app is a
          question about the tree, so these commands answer it — run them and read their output
          rather than trusting a row here.
        </p>
        <ul className="space-y-1">
          {proofGates.map((gate) => (
            <li key={gate}>
              <code className="font-mono text-[11px] text-[var(--workspace-ink)]">{gate}</code>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
