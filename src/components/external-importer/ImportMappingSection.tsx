/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: map the spreadsheet columns and check the parent links and device fit.
 * PART 2 — FOR AI / DEVELOPERS: the column mapper, the unresolved sire/dam links and the capability caution.
 */
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  FileSpreadsheet,
  RotateCcw,
} from 'lucide-react';
import {
  evaluateWorkloadForTier,
} from '../../domain/deviceCapability';
import {
  CSV_TARGET_FIELD_OPTIONS,
} from '../../domain/importers/csvColumnMapper';
import {
  isHerdRosterCsvHeaders,
} from '../../domain/csvExport';
import type {
  ExternalImporterBindings,
} from './useExternalImporterBindings';

export type ImportMappingSectionProps = Pick<
  ExternalImporterBindings,
  | 'snapshot'
  | 'deviceCapabilityAssessment'
  | 'baseId'
  | 'csvColumnMapping'
  | 'setCsvColumnMapping'
  | 'createPlaceholdersForUnlinked'
  | 'setCreatePlaceholdersForUnlinked'
  | 'importAndOptimizePhotos'
  | 'importPreset'
  | 'setImportPreset'
  | 'preview'
  | 'previewDataIntegritySummary'
  | 'handleCsvColumnSelectionChange'
  | 'handleCommit'
  | 'hasImportableRecords'
  | 'isImporting'
>;
export function ImportMappingSection(props: ImportMappingSectionProps) {
  const { snapshot, deviceCapabilityAssessment, baseId, csvColumnMapping, setCsvColumnMapping, createPlaceholdersForUnlinked, setCreatePlaceholdersForUnlinked, importAndOptimizePhotos, importPreset, setImportPreset, preview, previewDataIntegritySummary, handleCsvColumnSelectionChange, handleCommit, hasImportableRecords, isImporting } = props;
  const [showSelfExportColumns, setShowSelfExportColumns] = useState(false);
  const stagedFileKey = preview ? preview.archiveNames.join('|') : '';

  useEffect(() => {
    setShowSelfExportColumns(false);
  }, [stagedFileKey]);

  if (!preview) return null;

  return (
    <>
          {/* Interactive Spreadsheet Column-Mapping Preview (Non-HerdBoss CSV/TSV) */}
          {preview.csvTables && preview.csvTables.length > 0 && (() => {
            const totalCols = preview.csvTables.reduce((sum, t) => sum + t.columns.length, 0);
            const rebuiltCols = preview.csvTables.reduce(
              (sum, t) => sum + t.columns.filter((c) => c.rebuiltByApp).length,
              0
            );
            const unmappedCols = preview.csvTables.reduce(
              (sum, t) => sum + t.columns.filter((c) => !c.assignedField && !c.rebuiltByApp).length,
              0
            );
            const dataCols = totalCols - rebuiltCols;
            const matchedCols = dataCols - unmappedCols;
            const unmappedNames = Array.from(
              new Set(
                preview.csvTables.flatMap((t) =>
                  t.columns
                    .filter((c) => !c.assignedField && !c.rebuiltByApp)
                    .map((c) => c.header)
                )
              )
            );
            const rebuiltNames = Array.from(
              new Set(
                preview.csvTables.flatMap((t) =>
                  t.columns.filter((c) => c.rebuiltByApp).map((c) => c.header)
                )
              )
            );
            const weightHint = preview.csvTables
              .flatMap((t) => t.columns)
              .find((c) => c.assignedField === 'weight' && c.weightUnitHint);
            const hasUserOverrides = Object.keys(csvColumnMapping).length > 0;
            const isSelfExport =
              !hasUserOverrides &&
              preview.archiveNames.length === 1 &&
              preview.csvTables.length === 1 &&
              isHerdRosterCsvHeaders(preview.csvTables[0].columns.map((c) => c.header));
            const showFullColumnList = !isSelfExport || showSelfExportColumns;
            const identityOptions = CSV_TARGET_FIELD_OPTIONS.filter((o) => o.group === 'identity');
            const pedigreeOptions = CSV_TARGET_FIELD_OPTIONS.filter((o) => o.group === 'pedigree');
            const detailOptions = CSV_TARGET_FIELD_OPTIONS.filter((o) => o.group === 'details');

            return (
              <div
                role="region"
                aria-label="Spreadsheet Column Mapping"
                className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-sage)]/60 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <FileSpreadsheet
                      className="w-4 h-4 text-[var(--workspace-sage)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-0.5">
                      <div className="font-semibold text-[var(--workspace-ink)]">
                        {unmappedCols > 0
                          ? `We matched ${matchedCols} of ${totalCols} columns — map the remaining ${unmappedCols}`
                          : rebuiltCols > 0
                            ? `All ${totalCols} columns are accounted for: ${matchedCols} mapped, ${rebuiltCols} rebuilt by the app.`
                            : `All ${totalCols} columns are mapped.`}
                      </div>
                      <p className="text-[11px] text-[var(--workspace-muted)]">
                        You can change any column mapping before merging. Sample cell values are
                        shown for each header.
                      </p>
                      {(weightHint || unmappedNames.length > 0 || rebuiltNames.length > 0) && (
                        <p className="text-[11px] text-[var(--workspace-muted)]">
                          {weightHint
                            ? `Reading “${weightHint.header}” as ${
                                weightHint.weightUnitHint === 'kg'
                                  ? 'kilograms'
                                  : weightHint.weightUnitHint === 'g'
                                    ? 'grams'
                                    : 'pounds'
                              }; stored as pounds. Re-map the column to change it.`
                            : ''}
                          {unmappedNames.length > 0
                            ? `${weightHint ? ' ' : ''}Not imported: ${unmappedNames.join(', ')}.`
                            : ''}
                          {rebuiltNames.length > 0
                            ? `${weightHint || unmappedNames.length > 0 ? ' ' : ''}Rebuilt by the app: ${rebuiltNames.join(', ')}.`
                            : ''}
                        </p>
                      )}
                    </div>
                  </div>
                  {hasUserOverrides && (
                    <button
                      type="button"
                      onClick={() => setCsvColumnMapping({})}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      Reset Auto-Mapping
                    </button>
                  )}
                </div>

                {isSelfExport && (
                  <div className="p-3 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/50 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] text-[var(--workspace-ink)]">
                      <strong>This file is the app's own herd roster export.</strong> You can import
                      it in one press; the column list is still here if you want to check it.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        aria-expanded={showSelfExportColumns}
                        onClick={() => setShowSelfExportColumns((v) => !v)}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)]"
                      >
                        {showSelfExportColumns
                          ? `Hide ${totalCols} columns`
                          : `View ${totalCols} columns`}
                      </button>
                      {hasImportableRecords &&
                        preview.animals.length > 0 &&
                        preview.conflicts.length === 0 &&
                        (preview.unresolvedParentLinks?.length ?? 0) === 0 && (
                          <button
                            type="button"
                            disabled={isImporting}
                            onClick={() => {
                              void handleCommit();
                            }}
                            className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:pointer-events-none"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            {isImporting
                              ? 'Importing…'
                              : `Import ${preview.animals.length} Animal${
                                  preview.animals.length === 1 ? '' : 's'
                                } From This Export`}
                          </button>
                        )}
                    </div>
                  </div>
                )}

                {showFullColumnList && (
                <div className="space-y-3">
                  {preview.csvTables.map((table) => {
                    const tableRebuilt = table.columns.filter(
                      (c) => c.rebuiltByApp && !c.assignedField
                    ).length;
                    const tableUnmapped = table.columns.filter(
                      (c) => !c.assignedField && !c.rebuiltByApp
                    ).length;
                    const tableMapped = table.columns.filter((c) => c.assignedField).length;
                    const tableMappedSummary = [
                      `${tableMapped} mapped`,
                      ...(tableRebuilt > 0 ? [`${tableRebuilt} rebuilt by the app`] : []),
                      ...(tableUnmapped > 0 ? [`${tableUnmapped} not imported`] : []),
                    ].join(', ');
                    const sortedCols = [...table.columns].sort((a, b) => {
                      const aUnmapped = a.assignedField || a.rebuiltByApp ? 1 : 0;
                      const bUnmapped = b.assignedField || b.rebuiltByApp ? 1 : 0;
                      return aUnmapped - bUnmapped;
                    });
                    return (
                      <div
                        key={table.entryPath}
                        className="rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] overflow-hidden"
                      >
                        <div className="px-3 py-2 bg-[var(--workspace-subtle)]/40 border-b border-[var(--workspace-border)] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono font-semibold text-[var(--workspace-ink)] truncate">
                            {table.entryPath}
                          </span>
                          <span className="text-[var(--workspace-muted)]">
                            {table.rowCount} row{table.rowCount === 1 ? '' : 's'} ·{' '}
                            {table.columns.length} column{table.columns.length === 1 ? '' : 's'}:{' '}
                            {tableMappedSummary}
                          </span>
                        </div>

                        <div className="max-h-72 overflow-y-auto divide-y divide-[var(--workspace-border)] scrollbar-themed">
                          {sortedCols.map((col, colIdx) => {
                            const selectId = `${baseId}-colmap-${table.entryPath}-${colIdx}`;
                            const isMapped = Boolean(col.assignedField);
                            const isRebuilt = Boolean(col.rebuiltByApp && !isMapped);
                            return (
                              <div
                                key={`${table.entryPath}::${col.header}`}
                                className={`px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                                  !isMapped && !isRebuilt
                                    ? 'bg-[var(--workspace-terracotta-tint)]/40'
                                    : ''
                                }`}
                              >
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <label
                                      htmlFor={isRebuilt ? undefined : selectId}
                                      className="font-mono font-semibold text-[var(--workspace-ink)] truncate"
                                    >
                                      {col.header}
                                    </label>
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                        isMapped
                                          ? 'bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] border border-[var(--workspace-sage)]/40'
                                          : isRebuilt
                                            ? 'bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] border border-[var(--workspace-border)]'
                                            : 'bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] border border-[var(--workspace-terracotta)]/50'
                                      }`}
                                    >
                                      {isMapped
                                        ? col.isUserOverride
                                          ? 'Custom Map'
                                          : 'Matched'
                                        : isRebuilt
                                          ? 'Rebuilt by the app'
                                          : 'Unmapped'}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-[var(--workspace-muted)] truncate">
                                    {col.sampleValues.length > 0
                                      ? `Samples: ${col.sampleValues.join(' · ')}`
                                      : 'No sample values in rows'}
                                  </div>
                                </div>

                                {isRebuilt ? (
                                  <p className="sm:w-60 text-[11px] text-[var(--workspace-muted)]">
                                    {col.rebuiltByApp}
                                  </p>
                                ) : (
                                  <select
                                    id={selectId}
                                    value={col.assignedField}
                                    onChange={(e) =>
                                      handleCsvColumnSelectionChange(
                                        table.entryPath,
                                        col.header,
                                        col.autoMatchedField,
                                        e.target.value
                                      )
                                    }
                                    className="sm:w-60 min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium"
                                  >
                                    <option value="">-- Ignore / Do not import --</option>
                                    <optgroup label="Animal Identity">
                                      {identityOptions.map((opt) => (
                                        <option key={opt.key} value={opt.key}>
                                          {opt.label}
                                        </option>
                                      ))}
                                    </optgroup>
                                    <optgroup label="Parentage & Pedigree">
                                      {pedigreeOptions.map((opt) => (
                                        <option key={opt.key} value={opt.key}>
                                          {opt.label}
                                        </option>
                                      ))}
                                    </optgroup>
                                    <optgroup label="Weight, Registry & Details">
                                      {detailOptions.map((opt) => (
                                        <option key={opt.key} value={opt.key}>
                                          {opt.label}
                                        </option>
                                      ))}
                                    </optgroup>
                                  </select>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
                )}
              </div>
            );
          })()}

          {/* Pre-Import Highlighting for Unresolved Sire/Dam Links on Non-HerdBoss CSV Imports */}
          {preview.unresolvedParentLinks && preview.unresolvedParentLinks.length > 0 && (
            <div
              role="region"
              aria-label="Unresolved Sire and Dam Links"
              className="p-4 rounded-xl bg-[var(--workspace-terracotta-tint)]/60 border border-[var(--workspace-terracotta)] space-y-3 text-xs"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-0.5 min-w-0">
                  <div className="font-semibold text-[var(--workspace-ink)]">
                    Unresolved Sire / Dam Links Highlighted ({preview.unresolvedParentLinks.length})
                  </div>
                  <p className="text-[11px] text-[var(--workspace-muted)]">
                    These Sire or Dam values did not match any animal row in your CSV or your
                    existing workspace herd. Check the column mapping above or choose how to handle them
                    before importing:
                  </p>
                </div>
              </div>

              <label className="flex items-start gap-2 cursor-pointer select-none text-[11px] font-medium text-[var(--workspace-ink)] bg-[var(--workspace-surface)]/80 px-3 py-2 rounded-lg border border-[var(--workspace-border)]">
                <input
                  type="checkbox"
                  checked={createPlaceholdersForUnlinked}
                  onChange={(e) => setCreatePlaceholdersForUnlinked(e.target.checked)}
                  className="mt-0.5 rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                />
                <span>
                  Create placeholder ancestor records for unresolved Sire/Dam references (uncheck to
                  leave them unlinked instead of creating placeholder records)
                </span>
              </label>

              <div
                role="region"
                tabIndex={0}
                aria-label="Unresolved parent links"
                className="max-h-52 overflow-y-auto divide-y divide-[var(--workspace-border)] rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] scrollbar-themed"
              >
                {preview.unresolvedParentLinks.map((link, idx) => (
                  <div
                    key={`${link.entryPath}-${link.rowNumber}-${link.role}-${idx}`}
                    className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[var(--workspace-muted)] mr-1.5">
                        Row {link.rowNumber}:
                      </span>
                      <span className="font-semibold text-[var(--workspace-ink)]">
                        {link.childName}
                      </span>
                      {link.childTattoo && (
                        <span className="font-mono text-[var(--workspace-muted)] ml-1">
                          ({link.childTattoo})
                        </span>
                      )}
                      <span className="mx-1.5 text-[var(--workspace-muted)]">&rarr;</span>
                      <span className="font-semibold text-[var(--workspace-terracotta)] uppercase">
                        {link.role}
                      </span>{' '}
                      <span className="font-mono bg-[var(--workspace-canvas)] px-1.5 py-0.5 rounded border border-[var(--workspace-border)]">
                        {link.rawReference}
                      </span>
                    </div>
                    <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[10px] font-medium text-[var(--workspace-muted)] shrink-0">
                      {link.placeholderCreated ? 'Placeholder Ancestor' : 'Left Unlinked'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {previewDataIntegritySummary && (
            <div
              role="status"
              className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs flex items-start gap-2.5"
            >
              <AlertTriangle
                className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <div className="font-semibold text-[var(--workspace-ink)]">
                  Conflict Review Notice (Import Allowed Without Data Loss)
                </div>
                <p className="text-[11px] text-[var(--workspace-muted)]">
                  Detected{' '}
                  {[
                    previewDataIntegritySummary.dupCount > 0
                      ? `${previewDataIntegritySummary.dupCount} record(s) with duplicate ID/tattoo`
                      : '',
                    previewDataIntegritySummary.sexMismatchCount > 0
                      ? `${previewDataIntegritySummary.sexMismatchCount} record(s) with parent sex mismatch`
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' and ')}
                  . Importing will succeed and flag these profiles &amp; pedigrees for attention so
                  you can locate, review, or ignore them in Herd.
                </p>
              </div>
            </div>
          )}

          {/* Device Capability Memory Caution during Import Preview (Non-Blocking) */}
          {deviceCapabilityAssessment &&
            (() => {
              const projectedPhotos = importAndOptimizePhotos ? preview.stagedPhotos.length : 0;
              const projectedRecords =
                snapshot.animals.length +
                (snapshot.animalPhotos?.length ?? 0) +
                snapshot.breedings.length +
                snapshot.cages.length +
                snapshot.tasks.length +
                snapshot.careLogs.length +
                snapshot.shows.length +
                preview.animals.length +
                preview.breedings.length +
                projectedPhotos;
              const workload = evaluateWorkloadForTier(
                projectedRecords,
                deviceCapabilityAssessment
              );
              const showTier1Warning =
                deviceCapabilityAssessment.tier === 1 &&
                (preview.animals.length > 15 || projectedPhotos > 0);
              if (!showTier1Warning && workload.status === 'ok') return null;

              return (
                <div
                  role="note"
                  className="p-3.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs flex items-start gap-2.5"
                >
                  <AlertTriangle
                    className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1 min-w-0">
                    <div className="font-semibold text-[var(--workspace-ink)]">
                      {deviceCapabilityAssessment.definition.shortLabel}: Memory Caution
                    </div>
                    <p className="text-[11px] text-[var(--workspace-ink)]">
                      {workload.guidance || deviceCapabilityAssessment.definition.cautionNotice}
                    </p>
                    {importAndOptimizePhotos &&
                      preview.stagedPhotos.length > 0 &&
                      importPreset !== 'compact' && (
                        <button
                          type="button"
                          onClick={() => setImportPreset('compact')}
                          className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)]"
                        >
                          Switch Import Photos to Compact (960px)
                        </button>
                      )}
                  </div>
                </div>
              );
            })()}

    </>
  );
}
