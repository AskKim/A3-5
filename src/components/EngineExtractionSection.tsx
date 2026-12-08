/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Engine extraction readiness list on the Hide Module Helper page. Every
 * area of the reusable framework this build carries, whether a module switch takes it off, and
 * whether that switch is live right now.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Engine extraction section (`@components/EngineExtractionSection`).
 *
 * The Hide Module Helper page owns the heading, the disclosure and the source line around this
 * list; this component renders only the body, so the page never repeats a title (the same split as
 * `ModuleMaintenanceSection`).
 *
 * It is read-only by design. The area inventory and its live switch state come from
 * `@app/engineExtractionReport`, which joins `FRAMEWORK_AREAS` to `MODULE_STATUS`; there is no
 * control here, no copy block and no writer, because hiding stays a one-word edit in
 * `src/app/moduleHiderIds.ts` and extracting the framework is a repo operation, not a page action.
 *
 * The folder-to-switch match is editorial, so the column says so and the caveat is printed above the
 * table rather than left to the reader: only the module status is measured, the pairing is not.
 */

import { useMemo } from 'react';
import {
  AREA_READINESS_LABELS,
  AREA_SWITCH_MAPPING_NOTE,
  buildEngineExtractionRows,
  FRAMEWORK_LAYER_LABELS,
  summarizeEngineExtraction,
  type AreaReadiness,
} from '../app/engineExtractionReport';

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';
const BADGE_CLASS =
  'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap';

function ReadinessBadge({ readiness }: { readiness: AreaReadiness }) {
  return (
    <span
      className={`${BADGE_CLASS} ${
        readiness === 'always-on'
          ? 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)]'
          : readiness === 'partly-hidden'
            ? 'border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-danger)]'
            : 'border-[var(--workspace-sage)] bg-[var(--workspace-subtle)] text-[var(--workspace-ink)]'
      }`}
    >
      {AREA_READINESS_LABELS[readiness]}
    </span>
  );
}

export function EngineExtractionSection() {
  const rows = useMemo(() => buildEngineExtractionRows(), []);
  const summary = useMemo(() => summarizeEngineExtraction(rows), [rows]);

  return (
    <div className="space-y-3">
      <p className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
        {summary.areas} areas · {summary.engine} engine · {summary.features} feature packs ·{' '}
        {summary.switchable} leave with a switch · {summary.alwaysOn} always on ·{' '}
        {summary.hiddenSwitches} hidden switch{summary.hiddenSwitches === 1 ? '' : 'es'}
      </p>

      <p className="max-w-2xl text-[11px] leading-relaxed text-[var(--workspace-muted)]">
        {AREA_SWITCH_MAPPING_NOTE}
      </p>

      <div className={`${CARD_CLASS} overflow-x-auto p-0`}>
        <table
          className="min-w-full border-collapse text-left text-[11px]"
          aria-label="Engine extraction readiness: framework areas and the module switch this chart matches to each one"
        >
          <thead>
            <tr className="border-b border-[var(--workspace-border)] text-[10px] uppercase tracking-wider text-[var(--workspace-muted)]">
              <th scope="col" className="px-3 py-2 font-semibold">
                Area
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Layer
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Switch (editorial)
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Readiness
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={`${row.area.layer}-${row.area.id}`}
                className="border-b border-[var(--workspace-border)] last:border-b-0 align-top"
              >
                <th scope="row" className="px-3 py-2 font-normal">
                  <span className="block font-semibold text-[var(--workspace-ink)]">
                    {row.area.title}
                  </span>
                  <span className="block font-mono text-[10px] text-[var(--workspace-muted)]">
                    {row.area.layer}/{row.area.id}
                  </span>
                  <span className="mt-1 block max-w-md leading-relaxed text-[var(--workspace-muted)]">
                    {row.area.summary}
                  </span>
                </th>
                <td className="px-3 py-2 text-[var(--workspace-muted)]">
                  {FRAMEWORK_LAYER_LABELS[row.area.layer]}
                </td>
                <td className="px-3 py-2">
                  {row.switches.length === 0 ? (
                    <span className="text-[var(--workspace-muted)]">No matched module — always ships</span>
                  ) : (
                    <ul className="space-y-1">
                      {row.switches.map((entry) => (
                        <li key={entry.id} className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] text-[var(--workspace-ink)]">
                            {entry.id}
                          </span>
                          <span className="text-[10px] text-[var(--workspace-muted)]">
                            {entry.status === 'hidden' ? 'hidden' : 'active'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
                <td className="px-3 py-2">
                  <ReadinessBadge readiness={row.readiness} />
                  <span className="mt-1 block max-w-xs leading-relaxed text-[var(--workspace-muted)]">
                    {row.note}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={`${CARD_CLASS} space-y-1.5`}>
        <h3 className="text-xs font-bold text-[var(--workspace-ink)]">What this is not</h3>
        <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
          Not a switch and not an extraction button: it reads the framework inventory and the live{' '}
          <span className="font-mono">MODULE_STATUS</span> word and writes nothing. It also does not
          measure coupling: the area copy and the switch matches are editorial judgement, and the
          one measured thing is each module’s live status word. A module still leaves by flipping
          one word in <span className="font-mono">src/app/moduleHiderIds.ts</span>; moving the
          framework into its own package is a repo change, reviewed as code.
        </p>
      </div>
    </div>
  );
}
