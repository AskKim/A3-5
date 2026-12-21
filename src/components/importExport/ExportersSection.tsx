/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Exporters" section of the import/export hub — the scope bar and the export
 * cards for every format the registry offers. Every format it lists today is ready; the reserved-schema
 * slot only fills in when a future external schema is added.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational half of hub section 03, moved verbatim out of `src/components/ImportExportHubScreen.tsx`.
 * It owns no state: scope, pedigree depth, the archived-in-binder toggle, feedback/error text and the
 * exporter lock all come from the hub, and `handleRunExporter` runs the export there. The markup, ids
 * (`hub-section-exporters`, `${baseId}-…`), class names and handler bodies are unchanged, and
 * `getExporterCategoryIcon` moved with the grid that uses it.
 */

import {
  AlertTriangle,
  Calendar,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Layers,
  Loader2,
} from 'lucide-react';
import type {
  ExporterCategory,
  ExternalExporterDescriptor,
} from '../../domain/exporters/exporterTypes';
import {
  PLANNED_EXTERNAL_SCHEMA_TARGETS,
} from '../../domain/exporters/registry';
import { exporterButtonText } from '../../domain/exporters/exporterLabels';
import {
  isAnimalArchived,
  isSameSpecies,
  normalizePedigreeGenerationDepth,
  PedigreeGenerationDepth,
  WorkspaceSnapshot,
} from '../../domain/models';
import type { useAsyncKeyedLock } from '../../utils/useAsyncSubmitLock';

function getExporterCategoryIcon(category: ExporterCategory) {
  switch (category) {
    case 'spreadsheet':
      return FileSpreadsheet;
    case 'pedigree_document':
      return FileText;
    case 'calendar':
      return Calendar;
    case 'report_dto':
      return FileCode2;
    case 'external_schema':
      return Layers;
  }
}

interface ExportersSectionProps {
  baseId: string;
  snapshot: WorkspaceSnapshot;
  exporterSpeciesScope: string;
  setExporterSpeciesScope: (value: string) => void;
  exporterGenerations: PedigreeGenerationDepth;
  setExporterGenerations: (value: PedigreeGenerationDepth) => void;
  binderIncludeArchived: boolean;
  setBinderIncludeArchived: (value: boolean) => void;
  exporterError: string | null;
  exporterFeedback: { message: string; warnings: string[] } | null;
  exporters: ReadonlyArray<ExternalExporterDescriptor>;
  exporterActionLock: ReturnType<typeof useAsyncKeyedLock>;
  scopedExporterAnimals: WorkspaceSnapshot['animals'];
  exporterAnimalId: string;
  setExporterAnimalId: (value: string) => void;
  resolvedBinderSpecies: string;
  handleRunExporter: (descriptor: ExternalExporterDescriptor) => Promise<void>;
}

export function ExportersSection({
  baseId,
  snapshot,
  exporterSpeciesScope,
  setExporterSpeciesScope,
  exporterGenerations,
  setExporterGenerations,
  binderIncludeArchived,
  setBinderIncludeArchived,
  exporterError,
  exporterFeedback,
  exporters,
  exporterActionLock,
  scopedExporterAnimals,
  exporterAnimalId,
  setExporterAnimalId,
  resolvedBinderSpecies,
  handleRunExporter,
}: ExportersSectionProps) {
  // The scope bar is shared by every format, so a control that only one format reads is shown only
  // while that format's card is here: a hidden module must not leave a depth or binder toggle behind
  // that promises an export the hub no longer offers.
  const hasPedigreeDepth = exporters.some(
    (exp) =>
      exp.id === 'formal-pedigree-htm' ||
      exp.id === 'shareable-pedigree-card' ||
      exp.id === 'binder-htm'
  );
  const hasBinder = exporters.some((exp) => exp.id === 'binder-htm');
  return (
      <section
        id="hub-section-exporters"
        aria-labelledby={`${baseId}-exporters-heading`}
        className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--workspace-border)] pb-4">
          <div className="space-y-1">
            <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--workspace-sage)]">
              Section 03 · Open &amp; Extensible Output Registry
            </div>
            <h2 id={`${baseId}-exporters-heading`} className="font-display text-xl sm:text-2xl font-semibold">
              Exporters (Non-Native Formats)
            </h2>
            <p className="text-xs text-[var(--workspace-muted)]">
              Generate the open formats below; each card names the file it writes, and a
              switched-off module leaves this list. A spreadsheet is not a backup: photos and
              archived records travel only in the ZIP or SQLite backup. For a full copy with
              photos, use Complete Archive (.ZIP) in Backup.
            </p>
          </div>
          <FileSpreadsheet className="w-5 h-5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
        </div>

        {/* Scope Bar */}
        <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div>
            <label
              htmlFor={`${baseId}-exporter-species-scope`}
              className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
            >
              Export Species Scope
            </label>
            <select
              id={`${baseId}-exporter-species-scope`}
              value={exporterSpeciesScope}
              onChange={(e) => setExporterSpeciesScope(e.target.value)}
              className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-semibold"
            >
              <option value="">All Livestock Species ({snapshot.animals.length})</option>
              {snapshot.speciesProfiles.map((sp) => {
                const count = snapshot.animals.filter((a) => isSameSpecies(a.species, sp.name)).length;
                return (
                  <option key={sp.id} value={sp.name}>
                    {sp.name} ({count} animal{count === 1 ? '' : 's'})
                  </option>
                );
              })}
            </select>
          </div>

          {hasPedigreeDepth && (
            <div>
              <label
                htmlFor={`${baseId}-exporter-pedigree-depth`}
                className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
              >
                Pedigree Depth{hasBinder ? ' (Formal Pedigree & Binder)' : ''}
              </label>
              <select
                id={`${baseId}-exporter-pedigree-depth`}
                value={exporterGenerations}
                onChange={(e) =>
                  setExporterGenerations(normalizePedigreeGenerationDepth(Number(e.target.value), 3))
                }
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium"
              >
                <option value={3}>3 Generations (Standard 1-Page)</option>
                <option value={4}>4 Generations</option>
                <option value={5}>5 Generations (Compact)</option>
                <option value={6}>6 Generations (Dense Archival)</option>
                <option value={7}>7 Generations (Formal Pedigree)</option>
                <option value={8}>8 Generations (Full Deep Ancestry)</option>
              </select>
            </div>
          )}

          {hasBinder && (
            <div className="flex items-end">
              <label className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] flex items-center gap-2 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={binderIncludeArchived}
                  onChange={(e) => setBinderIncludeArchived(e.target.checked)}
                  className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                />
                <span>Include archived / sold in Binder</span>
              </label>
            </div>
          )}
        </div>

        {exporterError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs text-[var(--workspace-ink)] font-medium"
          >
            {exporterError}
          </div>
        )}

        {exporterFeedback && !exporterError && (
          <div
            role="status"
            aria-live="polite"
            className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs space-y-1"
          >
            <div>{exporterFeedback.message}</div>
            {exporterFeedback.warnings.map((w, idx) => (
              <div key={idx} className="text-[11px] text-[var(--workspace-muted)] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-[var(--workspace-terracotta)] shrink-0" aria-hidden="true" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {/* Active Non-Native Exporters Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {exporters.map((exp) => {
            const Icon = getExporterCategoryIcon(exp.category);
            const isBusy = exporterActionLock.isKeyLocked(exp.id);
            const isSingleAnimal = exp.scopeMode === 'single_animal';
            const isSpeciesRequired = exp.scopeMode === 'species_required';
            const disabledReason =
              isSingleAnimal && scopedExporterAnimals.length === 0
                ? 'Add or select an animal first.'
                : null;

            return (
              <article
                key={exp.id}
                className="p-4 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Icon
                        className="w-4 h-4 text-[var(--workspace-sage)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[var(--workspace-ink)]">
                          {exp.name}
                        </h3>
                        <p className="text-[11px] text-[var(--workspace-muted)]">
                          {exp.targetPlatform}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-[var(--workspace-ink)] px-2 py-0.5 rounded bg-[var(--workspace-surface)] border border-[var(--workspace-border)] shrink-0">
                      {exp.formatExtension}
                    </span>
                  </div>

                  <p className="text-xs text-[var(--workspace-muted)] leading-relaxed">
                    {exp.description}
                  </p>

                  <p className="text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                    {exp.compatibilityNote}
                  </p>

                  {exp.schemaFields && exp.schemaFields.length > 0 && (
                    <div className="text-[10px] font-mono text-[var(--workspace-muted)] pt-0.5">
                      Schema: {exp.schemaFields.join(' · ')}
                    </div>
                  )}

                  {isSingleAnimal && (
                    <div className="pt-1">
                      <label
                        htmlFor={`${baseId}-pedigree-animal-select`}
                        className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                      >
                        Subject Animal
                      </label>
                      <select
                        id={`${baseId}-pedigree-animal-select`}
                        value={exporterAnimalId}
                        onChange={(e) => setExporterAnimalId(e.target.value)}
                        disabled={scopedExporterAnimals.length === 0}
                        className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium"
                      >
                        {scopedExporterAnimals.length === 0 ? (
                          <option value="">
                            {snapshot.animals.length === 0
                              ? 'No animals yet — add one in Herd first'
                              : 'No animals in scope — change Export Species Scope above'}
                          </option>
                        ) : (
                          scopedExporterAnimals.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                              {a.tattoo ? ` (${a.tattoo})` : ''} · {a.species}
                              {isAnimalArchived(a) ? ` [${a.status}]` : ''}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5 pt-1 border-t border-[var(--workspace-border)]/70">
                  <button
                    type="button"
                    disabled={isBusy || Boolean(disabledReason)}
                    aria-busy={isBusy}
                    onClick={() => void handleRunExporter(exp)}
                    className="w-full min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--workspace-sage)]" aria-hidden="true" />
                    ) : (
                      <Download className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                    )}
                    <span>
                      {isBusy
                        ? `Exporting ${exp.name}...`
                        : exporterButtonText(
                            exp.name,
                            exp.formatExtension,
                            isSpeciesRequired
                              ? `${resolvedBinderSpecies} `
                              : exporterSpeciesScope && exp.scopeMode !== 'single_animal'
                                ? `${exporterSpeciesScope} `
                                : ''
                          )}
                    </span>
                  </button>
                  {disabledReason && (
                    <p className="text-[11px] text-[var(--workspace-muted)]">{disabledReason}</p>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Extensible External Schema Registry */}
        <div className="border-t border-[var(--workspace-border)] pt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-[var(--workspace-ink)]">
                Extensible External Schema Registry
              </h3>
              <p className="text-[11px] text-[var(--workspace-muted)]">
                Pure TypeScript descriptors in{' '}
                <code className="font-mono">src/domain/exporters/registry.ts</code> allow future
                external platform templates to drop in with zero UI rewrites.
              </p>
            </div>
            <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
              {exporters.length} active
              {PLANNED_EXTERNAL_SCHEMA_TARGETS.length > 0
                ? ` · ${PLANNED_EXTERNAL_SCHEMA_TARGETS.length} reserved schemas`
                : ' · All built-in schemas ready'}
            </span>
          </div>

          {PLANNED_EXTERNAL_SCHEMA_TARGETS.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {PLANNED_EXTERNAL_SCHEMA_TARGETS.map((target) => (
                <div
                  key={target.id}
                  className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-dashed border-[var(--workspace-border)] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--workspace-ink)]">{target.name}</span>
                    <span className="font-mono text-[10px] text-[var(--workspace-muted)]">
                      {target.formatExtension} · Registered Slot
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--workspace-muted)]">{target.description}</p>
                  {target.schemaFields && (
                    <p className="text-[10px] font-mono text-[var(--workspace-muted)]">
                      Columns: {target.schemaFields.join(' · ')}
                    </p>
                  )}
                  <p className="text-[11px] text-[var(--workspace-sage)]">{target.compatibilityNote}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
  );
}
