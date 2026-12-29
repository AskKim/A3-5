/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Hide Module Helper page: one entry point that answers both halves of module hiding — the chart of every module and what hiding it removes, plus the live list, the badge switch and the copyable MODULE_STATUS block.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Hide Module Helper Page (`HideModuleHelperPage`).
 *
 * The Admin room's only module surface. Clicking "Hide Module Helper" on Admin opens this page
 * instead of staying on Admin, so there is exactly one place that shows modules and one heading.
 *
 * - `ModuleReferenceScreen` supplies the chart: the registry joined to its human copy, grouped
 *   framework-then-content, with what hiding each module removes and the suite that drives it.
 * - `ModuleMaintenanceSection` supplies the working half: the live `MODULE_STATUS` list with the
 *   active/hidden filters, the Show Module Badges toggle and the copyable block the owner pastes
 *   over `src/app/moduleHiderIds.ts` to flip one word.
 * - `EngineExtractionSection` supplies the readiness report: which packages are meant to leave with
 *   the reusable engine, which modules stay, and the gates that decide it. It answers what hiding
 *   cannot — hiding changes what ships, not where a package lives.
 *
 * Both are read-only with respect to records. The page never writes; the switch is still one word
 * in `moduleHiderIds.ts`, reviewed as code at release.
 *
 * This page is the `hider-helper` route, registered in `components/routes/hider-helper.tsx` and sharing the
 * `admin` module's visibility. `onBackToAdmin` is supplied by that route so "Back to Admin"
 * navigates; when the page is rendered on its own (a test, or a future embedding) the control falls
 * back to the scroll anchor it used while it was a placeholder.
 *
 * This file deliberately does not duplicate either child's markup, copy or headings — that was the
 * redundancy being removed.
 *
 * Each half is its own disclosure and the four are independent: closing the chart leaves the switch
 * list open, so two can be compared side by side, or one parked while another is worked. All start
 * **closed**, so the four headings are visible at once and the page reads as four things that can be
 * opened — nothing is remembered across visits.
 */

import { ArrowLeft, ChevronDown, Layers } from 'lucide-react';
import { routeHrefFor } from '../domain/routePaths';
import { useState } from 'react';
import type { AdminHiderHelperProps } from '../domain/adminPluginTypes';
import { ModuleReferenceScreen } from './ModuleReferenceScreen';
import { ModuleMaintenanceSection } from './ModuleMaintenanceSection';
import { UiItemSwitchesSection } from './UiItemSwitchesSection';
import { EngineExtractionSection } from './EngineExtractionSection';

/**
 * The heading of one collapsible half. The button *is* the heading text, so the section keeps its
 * `h2` for the document outline while the heading itself is the control.
 */
function SectionHeading({
  id,
  bodyId,
  open,
  onToggle,
  label,
}: {
  id: string;
  bodyId: string;
  open: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <h2
      id={id}
      className="font-display text-base sm:text-lg font-bold text-[var(--workspace-ink)]"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={onToggle}
        className="w-full inline-flex items-center justify-between gap-3 rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-4 py-3 text-left shadow-sm hover:bg-[var(--workspace-subtle)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] transition-colors"
      >
        <span className="min-w-0">{label}</span>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-[var(--workspace-sage)] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>
    </h2>
  );
}

export function HideModuleHelperPage({
  onBackToAdmin,
  hiderHelper,
}: {
  onBackToAdmin?: () => void;
  hiderHelper: AdminHiderHelperProps;
}) {
  const [chartOpen, setChartOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [itemsOpen, setItemsOpen] = useState(false);
  const [extractionOpen, setExtractionOpen] = useState(false);

  return (
    <section className="space-y-5" aria-labelledby="page-title">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
            <h1
              id="page-title"
              className="font-display text-xl font-bold text-[var(--workspace-ink)]"
            >
              Hide Module Helper
            </h1>
          </div>
          <p className="text-xs text-[var(--workspace-muted)] max-w-2xl leading-relaxed">
            Everything in this build about turning modules off: the chart of what hiding each module
            actually removes, the live list with the switch you edit, and tracked one-off UI item
            switches — plus what is ready to leave with the engine.
          </p>
        </div>
        <a
          href={routeHrefFor('admin', import.meta.env.BASE_URL)}
          onClick={(event) => {
            if (!onBackToAdmin) return;
            event.preventDefault();
            onBackToAdmin();
          }}
          className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Back to Admin</span>
        </a>
      </header>

      <section className="space-y-3" aria-labelledby="module-chart-title">
        <SectionHeading
          id="module-chart-title"
          bodyId="module-chart-body"
          open={chartOpen}
          onToggle={() => setChartOpen((open) => !open)}
          label="Module reference"
        />
        <p className="text-[11px] font-mono text-[var(--workspace-muted)] px-1">
          Source: hide-module · src/app/adminModuleReference.ts &amp; src/app/moduleHiderIds.ts
        </p>
        <div id="module-chart-body" hidden={!chartOpen}>
          <ModuleReferenceScreen hiderHelper={hiderHelper} />
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="module-maintenance-title">
        <SectionHeading
          id="module-maintenance-title"
          bodyId="module-maintenance-body"
          open={switchOpen}
          onToggle={() => setSwitchOpen((open) => !open)}
          label="The switch"
        />
        <p className="text-[11px] font-mono text-[var(--workspace-muted)] px-1">
          Source: hide-module · src/app/moduleHiderIds.ts (MODULE_STATUS)
        </p>
        <div id="module-maintenance-body" hidden={!switchOpen}>
          <ModuleMaintenanceSection hiderHelper={hiderHelper} />
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="ui-item-switches-title">
        <SectionHeading
          id="ui-item-switches-title"
          bodyId="ui-item-switches-body"
          open={itemsOpen}
          onToggle={() => setItemsOpen((open) => !open)}
          label="UI item switches"
        />
        <p className="text-[11px] font-mono text-[var(--workspace-muted)] px-1">
          Source: src/app/uiItemSwitches.ts (UI_ITEM_SWITCHES)
        </p>
        <div id="ui-item-switches-body" hidden={!itemsOpen}>
          <UiItemSwitchesSection hiderHelper={hiderHelper} />
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="engine-extraction-title">
        <SectionHeading
          id="engine-extraction-title"
          bodyId="engine-extraction-body"
          open={extractionOpen}
          onToggle={() => setExtractionOpen((open) => !open)}
          label="Engine extraction readiness"
        />
        <p className="text-[11px] font-mono text-[var(--workspace-muted)] px-1">
          Source: src/app/engineExtractionReport.ts (@engine &amp; @features surfaces)
        </p>
        <div id="engine-extraction-body" hidden={!extractionOpen}>
          <EngineExtractionSection engineExtraction={hiderHelper.engineExtraction} />
        </div>
      </section>
    </section>
  );
}
