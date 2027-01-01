/**
 * PART 1 — FOR HUMANS: Column mapping section for external imports.
 * PART 2 — FOR AI / DEVELOPERS: Column mapping section for external imports.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Column-mapping preview, unresolved parent links and the device-fit caution.
 */
import { CLASSES } from '../hub/hubClasses';
import { AlertTriangle } from 'lucide-react';
import {
  evaluateWorkloadForTier,
} from '../../domain/deviceCapability';
import { ImportMappingColumns } from './ImportMappingColumns';
import type {
  ExternalImporterBindings,
} from './useExternalImporterBindings';

type ImportMappingSectionProps = Pick<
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
>;
const SEMIBOLD_INK = CLASSES.h;

export function ImportMappingSection(props: ImportMappingSectionProps) {
  const { snapshot, deviceCapabilityAssessment, baseId, csvColumnMapping, setCsvColumnMapping, createPlaceholdersForUnlinked, setCreatePlaceholdersForUnlinked, importAndOptimizePhotos, importPreset, setImportPreset, preview, previewDataIntegritySummary, handleCsvColumnSelectionChange } = props;
  return (
    <>
      <ImportMappingColumns {...props} />

      {preview && (
        <>
          {preview.unresolvedParentLinks && preview.unresolvedParentLinks.length > 0 && (
            <div
              role="region"
              aria-label="Unresolved Sire and Dam Links"
              className="p-4 rounded-xl bg-[var(--workspace-terracotta-tint)]/60 border border-[var(--workspace-terracotta)] space-y-3 text-base"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-0.5 min-w-0">
                  <div className={SEMIBOLD_INK}>
                    Unresolved Sire / Dam Links Highlighted ({preview.unresolvedParentLinks.length})
                  </div>
                  <p className={CLASSES.b}>
                    These Sire or Dam values did not match any animal row in your CSV or your
                    existing workspace herd. Check the column mapping above or choose how to handle them
                    before importing:
                  </p>
                </div>
              </div>

              <label className={`flex items-start gap-2 cursor-pointer select-none text-base ${CLASSES.R} bg-[var(--workspace-surface)]/80 px-3 py-2 rounded-lg ${CLASSES.a}`}>
                <input
                  type="checkbox"
                  checked={createPlaceholdersForUnlinked}
                  onChange={(e) => setCreatePlaceholdersForUnlinked(e.target.checked)}
                  className={`mt-0.5 ${CLASSES.t}`}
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
                className={`max-h-52 overflow-y-auto divide-y divide-[var(--workspace-border)] ${CLASSES.O} ${CLASSES.a} scrollbar-themed`}
              >
                {preview.unresolvedParentLinks.map((link, idx) => (
                  <div
                    key={`${link.entryPath}-${link.rowNumber}-${link.role}-${idx}`}
                    className={`px-3 py-2 ${CLASSES.s} text-base`}
                  >
                    <div className="min-w-0">
                      <span className={`${CLASSES.I} mr-1.5`}>
                        Row {link.rowNumber}:
                      </span>
                      <span className={SEMIBOLD_INK}>
                        {link.childName}
                      </span>
                      {link.childTattoo && (
                        <span className={`${CLASSES.I} ml-1`}>
                          ({link.childTattoo})
                        </span>
                      )}
                      <span className="mx-1.5 text-[var(--workspace-muted)]">&rarr;</span>
                      <span className="font-semibold text-[var(--workspace-terracotta)] uppercase">
                        {link.role}
                      </span>{' '}
                      <span className={`font-mono bg-[var(--workspace-canvas)] px-1.5 py-0.5 rounded ${CLASSES.a}`}>
                        {link.rawReference}
                      </span>
                    </div>
                    <span className={`px-1.5 py-0.5 rounded bg-[var(--workspace-canvas)] ${CLASSES.a} text-[10px] ${CLASSES.M} shrink-0`}>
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
              className={`p-3 rounded-xl ${CLASSES.c} text-base flex items-start gap-2.5`}
            >
              <AlertTriangle
                className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <div className={SEMIBOLD_INK}>
                  Conflict Review Notice (Import Allowed Without Data Loss)
                </div>
                <p className={CLASSES.b}>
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
                  className={`p-3.5 rounded-xl ${CLASSES.c} text-base flex items-start gap-2.5`}
                >
                  <AlertTriangle
                    className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1 min-w-0">
                    <div className={SEMIBOLD_INK}>
                      {deviceCapabilityAssessment.definition.shortLabel}: Memory Caution
                    </div>
                    <p className={CLASSES.x}>
                      {workload.guidance || deviceCapabilityAssessment.definition.cautionNotice}
                    </p>
                    {importAndOptimizePhotos &&
                      preview.stagedPhotos.length > 0 &&
                      importPreset !== 'compact' && (
                        <button
                          type="button"
                          onClick={() => setImportPreset('compact')}
                          className={`min-h-[44px] px-2.5 py-1 ${CLASSES.A} border ${CLASSES.f} ${CLASSES.P}`}
                        >
                          Switch Import Photos to Compact (960px)
                        </button>
                      )}
                  </div>
                </div>
              );
            })()}
        </>
      )}
    </>
  );
}
