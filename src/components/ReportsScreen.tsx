/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The reports for one species, built from the records you already have.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Interactive Per-Species Reports Screen (`ReportsScreen`).
 *
 * Strictly scoped to livestock species added in `snapshot.speciesProfiles`.
 * Supports live catalog search, category & audience filtering (`All`, `Male`,
 * `Female`, `Non-Adult Male`, `Non-Adult Female`), optional date windows,
 * interactive tabular previews, animal deep-links, UTF-8 CSV download, and
 * white-paper PDF printing via `PrintPreviewModal`.
 */

import { useMemo } from 'react';
import { isModulePanelOn } from '@app/ModuleHider';
import { RotateCcw } from 'lucide-react';
import { PrintPreviewModal } from './PrintPreviewModal';
import { REPORT_AUDIENCE_FILTERS, ReportAudienceFilter } from '../domain/reportGenerators';
import { ReportsDirectory } from './reportsScreen/ReportsDirectory';
import { buildLossTrendSummary } from '../domain/lossTrendSummary';
import { buildBarnSitterSheetHtml, buildFullBinderPack } from '../domain/models';
import { buildBlankIntakeSheetHtml } from '../domain/blankIntakeSheet';
import { isSameSpecies } from '../domain/models/helpers/displayText';
import { ReportsPreview } from './reportsScreen/ReportsPreview';
import { NoSpeciesReports } from './reportsScreen/EmptyStates';
import { useReportsScreen } from './reportsScreen/useReportsScreen';
import type { ReportsScreenProps } from './reportsScreen/shared';
import type { WorkspaceSettings } from '../domain/models';

/** One labeled contact line: filled details when set, a blank write-in line when not. */
function careContactLine(
  label: string,
  contact:
    | {
        name?: string;
        phone?: string;
        email?: string;
        address?: string;
        notes?: string;
      }
    | undefined
) {
  const name = (contact?.name || '').trim();
  const phone = (contact?.phone || '').trim();
  const email = (contact?.email || '').trim();
  const address = (contact?.address || '').trim();
  const notes = (contact?.notes || '').trim();
  if (!name && !phone && !email && !address && !notes) {
    return {
      name: label,
      notes: 'Phone: ____________________   Email: ____________________',
    };
  }
  return {
    name: name ? `${label}: ${name}` : label,
    phone: phone || undefined,
    email: email || undefined,
    address: address || undefined,
    notes: notes || undefined,
  };
}

/** Separate Owner, Vet, Emergency Contact and Backup Sitter lines for the care sheet. */
function buildCareSheetContacts(settings: WorkspaceSettings) {
  return [
    careContactLine('Owner', {
      name: settings.breederName,
      phone: settings.breederPhone,
      email: settings.breederEmail,
      address: settings.breederAddress,
    }),
    careContactLine('Vet', settings.vetContact),
    careContactLine('Emergency Contact', settings.emergencyContact),
    careContactLine('Backup Sitter', settings.backupSitterContact),
  ];
}

export function ReportsScreen(props: ReportsScreenProps) {
  const state = useReportsScreen(props);
  // T3-08a: a hidden module leaves no card, label or pen data behind in Reports.
  const cagesOn = isModulePanelOn('cages');
  const binderOn = isModulePanelOn('binder');

  const lossSummary = useMemo(() => {
    if (!props.snapshot || !state.selectedSpeciesProfile) return null;
    const animals = props.snapshot.animals.filter(
      (a) =>
        isSameSpecies(a.species, state.selectedSpeciesProfile!.name) &&
        (a.status === 'Deceased' ||
          a.culled === true ||
          Boolean(a.deceasedDateIso?.trim()) ||
          Boolean(a.cullReason?.trim()) ||
          Boolean(a.deathCause?.trim()) ||
          Boolean(a.cullDateIso?.trim()))
    );
    return buildLossTrendSummary(animals, state.selectedSpeciesProfile);
  }, [props.snapshot, state.selectedSpeciesProfile]);

  return (
    <div className="space-y-4">
      {/* Screen Header & Added Species Switcher */}
      <header className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div className="space-y-1">
            <h1
              id="page-title"
              className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-balance"
            >
              Reports
            </h1>
            <p className="text-base text-[var(--workspace-muted)]">
              {state.selectedSpeciesProfile ? (
                <>
                  <span>{state.selectedSpeciesProfile.name} Only</span>
                  <span aria-hidden="true"> &middot; </span>
                  <span className="font-mono tabular-nums">{state.catalogEntries.length}</span>{' '}
                  <span>reports</span>
                  <span aria-hidden="true"> &middot; </span>
                  <span>Unit: {state.weightUnitShortLabel}</span>
                </>
              ) : (
                <>No species added yet &middot; Add a species in Settings to run reports</>
              )}
            </p>
          </div>

          {state.speciesProfiles.length > 0 && (
            <div
              aria-label="Added Species Reports Filter"
              className="flex flex-wrap items-center gap-1.5"
            >
              {state.speciesProfiles.map((sp) => {
                const isSelected = state.selectedSpeciesProfile?.name === sp.name;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => state.handleSelectSpecies(sp.name)}
                    aria-pressed={isSelected}
                    className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-[var(--workspace-sage)]'
                        : 'bg-[var(--workspace-surface)] text-[var(--workspace-ink)] border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
                    }`}
                  >
                    {sp.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Caregiver sheet export (care only) */}
        {state.selectedSpeciesProfile && (
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                const speciesName = state.selectedSpeciesProfile!.name;
                const doc = buildBarnSitterSheetHtml({
                  animals: props.snapshot.animals.filter((a) =>
                    isSameSpecies(a.species, speciesName)
                  ),
                  careLogs: props.snapshot.careLogs,
                  cages: cagesOn ? props.snapshot.cages : [],
                  animalPhotos: props.snapshot.animalPhotos,
                  speciesName,
                  workspaceName: props.snapshot.settings.workspaceName,
                  emergencyContacts: buildCareSheetContacts(props.snapshot.settings),
                });
                state.setPrintPreview({
                  title: doc.title,
                  filename: doc.filename,
                  html: doc.html,
                });
              }}
              className="min-h-[44px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5"
            >
              Print Care Sheet
            </button>
            <button
              type="button"
              onClick={() => {
                const speciesName = state.selectedSpeciesProfile!.name;
                const doc = buildBlankIntakeSheetHtml({
                  speciesName,
                  workspaceName: props.snapshot.settings.workspaceName,
                  printedOnIso: undefined,
                  count: 1,
                });
                state.setPrintPreview({
                  title: doc.title,
                  filename: doc.filename,
                  html: doc.html,
                });
              }}
              className="min-h-[44px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5"
            >
              Print Blank Intake Sheet
            </button>
            {binderOn && (
              <button
                type="button"
                onClick={() => {
                  const speciesName = state.selectedSpeciesProfile!.name;
                  const doc = buildFullBinderPack({
                    animals: props.snapshot.animals,
                    careLogs: props.snapshot.careLogs,
                    cages: cagesOn ? props.snapshot.cages : [],
                    speciesName,
                    workspaceName: props.snapshot.settings.workspaceName,
                    settings: props.snapshot.settings,
                  });
                  state.setPrintPreview({
                    title: doc.title,
                    filename: doc.filename,
                    html: doc.html,
                  });
                }}
                className="min-h-[44px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5"
              >
                Build Full Binder
              </button>
            )}
          </div>
        )}

        {/* Global Audience, Category & Date Range Filter Strip */}
        {state.selectedSpeciesProfile && (
          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-3 flex flex-wrap items-end gap-2.5 rpt-f">
            <div className="flex-1 min-w-[180px]">
              <label
                htmlFor="report-audience-filter"
                className="block text-base font-medium text-[var(--workspace-muted)] mb-1"
              >
                Sex &amp; Age Filter
              </label>
              <select
                id="report-audience-filter"
                value={state.audienceFilter}
                onChange={(e) => state.setAudienceFilter(e.target.value as ReportAudienceFilter)}
                className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium"
              >
                {REPORT_AUDIENCE_FILTERS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[150px]">
              <label
                htmlFor="report-category-filter"
                className="block text-base font-medium text-[var(--workspace-muted)] mb-1"
              >
                Category
              </label>
              <select
                id="report-category-filter"
                value={state.selectedCategory}
                onChange={(e) => state.setSelectedCategory(e.target.value)}
                className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium"
              >
                {state.categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[140px]">
              <label
                htmlFor="report-date-from"
                className="block text-base font-medium text-[var(--workspace-muted)] mb-1"
              >
                From Date
              </label>
              <input
                id="report-date-from"
                type="date"
                value={state.dateFromIso}
                onChange={(e) => state.setDateFromIso(e.target.value)}
                className="w-full min-h-[44px] px-2.5 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono"
              />
            </div>

            <div className="min-w-[140px]">
              <label
                htmlFor="report-date-to"
                className="block text-base font-medium text-[var(--workspace-muted)] mb-1"
              >
                To Date
              </label>
              <input
                id="report-date-to"
                type="date"
                value={state.dateToIso}
                onChange={(e) => state.setDateToIso(e.target.value)}
                className="w-full min-h-[44px] px-2.5 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono"
              />
            </div>

            {state.hasActiveFilters && (
              <button
                type="button"
                onClick={state.handleResetFilters}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>
        )}

        {state.isInvertedDateRange && (
          <div
            role="status"
            className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-base flex flex-wrap items-center justify-between gap-2"
          >
            <span>
              <strong>From Date</strong> (<span className="font-mono">{state.dateFromIso}</span>) is after{' '}
              <strong>To Date</strong> (<span className="font-mono">{state.dateToIso}</span>), so no dated
              records can match.
            </span>
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <button
                type="button"
                onClick={state.handleSwapDates}
                className="min-h-[44px] px-3 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-semibold hover:bg-[var(--workspace-subtle)]"
              >
                Swap Dates
              </button>
              <button
                type="button"
                onClick={() => {
                  state.setDateFromIso('');
                  state.setDateToIso('');
                }}
                className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]"
              >
                Clear
              </button>
            </div>
          </div>
        )}
      </header>

      {state.csvError && (
        <div
          id="report-csv-error"
          role="alert"
          className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-base flex flex-wrap items-center justify-between gap-2"
        >
          <span className="font-medium">{state.csvError}</span>
          <button
            type="button"
            onClick={() => state.setCsvError(null)}
            className="min-h-[44px] px-3 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-semibold hover:bg-[var(--workspace-subtle)]"
          >
            Dismiss
          </button>
        </div>
      )}

      {state.selectedSpeciesProfile && (
        <section
          aria-label="Cause of loss and morbidity trend summary"
          className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-3"
        >
          <h2 className="text-sm font-bold text-[var(--workspace-ink)]">
            Cause of loss &amp; morbidity trend
          </h2>
          {lossSummary && lossSummary.isEmpty ? (
            <p role="status" aria-live="polite" className="text-xs text-[var(--workspace-muted)]">
              No loss records for {state.selectedSpeciesProfile.name} yet.
            </p>
          ) : (
            lossSummary && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <div className="font-semibold text-[var(--workspace-muted)] mb-1">By tag</div>
                  <ul className="space-y-0.5">
                    {lossSummary.byTag.map((x) => (
                      <li key={x.label} className="flex justify-between gap-2">
                        <span>{x.label}</span>
                        <span className="font-mono tabular-nums">{x.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-[var(--workspace-muted)] mb-1">By season</div>
                  <ul className="space-y-0.5">
                    {lossSummary.bySeason.map((x) => (
                      <li key={x.label} className="flex justify-between gap-2">
                        <span>{x.label}</span>
                        <span className="font-mono tabular-nums">{x.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-[var(--workspace-muted)] mb-1">By age group</div>
                  <ul className="space-y-0.5">
                    {lossSummary.byAgeGroup.map((x) => (
                      <li key={x.label} className="flex justify-between gap-2">
                        <span>{x.label}</span>
                        <span className="font-mono tabular-nums">{x.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-[var(--workspace-muted)] mb-1">By cage zone</div>
                  <ul className="space-y-0.5">
                    {lossSummary.byCageZone.map((x) => (
                      <li key={x.label} className="flex justify-between gap-2">
                        <span>{x.label}</span>
                        <span className="font-mono tabular-nums">{x.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )
          )}
        </section>
      )}

      {/* Main Split Workspace (Desktop) / Switchable Catalog <-> Preview (Mobile) */}
      {state.selectedSpeciesProfile && state.activeReport ? (
        <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-4 items-start">
          {/* Left Column: Searchable Report Directory */}
          <ReportsDirectory state={state} />

          {/* Right Column: Live Report Table & Export Toolbar */}
          <ReportsPreview state={state} />
        </div>
      ) : (
        <NoSpeciesReports />
      )}

      {state.printPreview && (
        <PrintPreviewModal
          title={state.printPreview.title}
          filename={state.printPreview.filename}
          htmlContent={state.printPreview.html}
          onClose={() => state.setPrintPreview(null)}
        />
      )}
    </div>
  );
}
