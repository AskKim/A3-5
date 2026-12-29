/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Tools on other sites panel: the hand-back warning and the outside links.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)).
 */

import { CARD_CLASS, CLS_1, CLS_3 } from './classNames';
import type { OutsideTool } from './outsideTools';

interface OutsideToolsPanelProps {
  readonly outsideTools: { readonly notice: string; readonly tools: readonly OutsideTool[] };
}

export function OutsideToolsPanel({ outsideTools }: OutsideToolsPanelProps) {
  return (
    <section className={`${CARD_CLASS} space-y-2`} aria-labelledby="storage-stress-sites-title">
      <h2
        id="storage-stress-sites-title"
        className={CLS_1}
      >
        Tools on other sites
      </h2>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
        Not ours. Each one opens in a new tab, and this page never runs their code.
      </p>
      <p className="rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] p-3 text-[11px] font-semibold leading-relaxed text-[var(--workspace-ink)]">
        Hand-back warning: {outsideTools.notice ||
          'Clear any data a tool leaves on this device before the phone goes back to its owner.'}
      </p>
      {outsideTools.tools.length === 0 ? (
        <p className={CLS_3}>The list of outside tools is not included in this build.</p>
      ) : (
      <ul className="space-y-2">
        {outsideTools.tools.map((tool) => (
          <li
            key={tool.id}
            className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3"
          >
            <a
              href={tool.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-[var(--workspace-ink)] underline underline-offset-2"
            >
              {tool.name} ↗
            </a>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--workspace-muted)]">
              {tool.does} {tool.tidiesUp}
            </p>
          </li>
        ))}
      </ul>
      )}
    </section>
  );
}
