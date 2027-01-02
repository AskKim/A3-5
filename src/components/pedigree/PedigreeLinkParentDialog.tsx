/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The accessible assign-parent dialog — candidate list, archived toggle, search, inline create form and the dialog footer.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Interactive 3- to 8-Generation Pedigree Tree Explorer (`Pedigree`).
 *
 * Strictly scoped to `activeData.speciesProfile.name`. Features:
 * - 3/4/5/6/7/8-gen depth selector
 * - Native two-finger pinch-to-zoom (`touch-action: none`) + pan & +/- zoom controls (25%–200%)
 * - Active-first parent linking with optional "Include Archived" toggle
 * - Optional primary animal photo embedding in exported formal `.HTM` / PDF pedigrees
 */

import {
  Search,
} from 'lucide-react';

import {
  cleanWorkspacePersonName,
  collectSampleManagedAnimalIds,
  Animal,
  doesAnimalNeedAttention,
  getSpeciesIdentifierLabels,
  getSpeciesParentLabels,
  isAnimalArchived,
  resolveSpeciesWeightUnit,
} from '../../domain/models';

import {
  buildShareablePedigreeCardFileName,
  generateShareablePedigreeCardHtml,
} from '../../domain/shareablePedigreeCard';

import {
  generateFormalPedigreeHtml,
  PedigreePrintOptions,
  buildEffectivePedigreePrintOptions,
} from '../../domain/syncAndExports';

import { isModulePanelOn } from '../../app/moduleHiderIds';

import { type ComponentProps, Suspense } from 'react';
import { InlineChunkBoundary, retryableLazyNamedRoute } from '@utils/lazyRoute';
import { LazyPrintPreviewModal } from './../LazyPrintPreviewModal';

const AnimalEditorModal = retryableLazyNamedRoute<
  ComponentProps<typeof import('./../AnimalEditorModal')['AnimalEditorModal']>
>(() => import('./../AnimalEditorModal'), 'AnimalEditorModal', 'Animal editor');
import { DialogShell } from './../DialogShell';
import { SampleParentWarning } from './../SampleParentWarning';
import { useTodayDateIso } from '../../hooks/useTodayDateIso';

import type { PedigreeScreenModel } from './pedigreeTypes';

/**
 * PART 2 — FOR AI / DEVELOPERS: the accessible assign-parent dialog — candidate list, archived toggle, search, inline create form and the dialog footer. Moved verbatim from `PedigreeScreen`; every value it
 * reads arrives through the Pick below, so the markup and its class names are unchanged.
 */
type PedigreeLinkParentDialogProps = Pick<
  PedigreeScreenModel,
  | 'allAnimals'
  | 'animals'
  | 'archivedLinkCount'
  | 'cages'
  | 'careLogs'
  | 'creatingParentSlot'
  | 'familyPortraitPhotosByAnimalId'
  | 'generations'
  | 'herdById'
  | 'hydratedSubjectPhoto'
  | 'includeArchivedInLink'
  | 'lazyAncestorsById'
  | 'linkSearchQuery'
  | 'linkingDialogRef'
  | 'linkingSlot'
  | 'onSaveAnimal'
  | 'onUpdateBreederLogo'
  | 'pedigreeDocMode'
  | 'pedigreePrintOptions'
  | 'printIncludePhoto'
  | 'setCreatingParentSlot'
  | 'setFamilyPortraitPhotosByAnimalId'
  | 'setHydratedSubjectPhoto'
  | 'setIncludeArchivedInLink'
  | 'setLinkSearchQuery'
  | 'setLinkingSlot'
  | 'setPedigreeDocMode'
  | 'setPedigreePrintOptions'
  | 'setPrintIncludePhoto'
  | 'setShowPrintModal'
  | 'settings'
  | 'showPrintModal'
  | 'shows'
  | 'speciesProfile'
  | 'speciesProfiles'
  | 'subject'
  | 'subjectPrimaryPhoto'
  | 'visibleLinkCandidates'
  | 'woolHarvests'
>;

export function PedigreeLinkParentDialog(props: PedigreeLinkParentDialogProps) {
  useTodayDateIso();
  const { allAnimals, animals, archivedLinkCount, cages, careLogs, creatingParentSlot, familyPortraitPhotosByAnimalId, generations, herdById, hydratedSubjectPhoto, includeArchivedInLink, lazyAncestorsById, linkSearchQuery, linkingDialogRef, linkingSlot, onSaveAnimal, onUpdateBreederLogo, pedigreeDocMode, pedigreePrintOptions, printIncludePhoto, setCreatingParentSlot, setFamilyPortraitPhotosByAnimalId, setHydratedSubjectPhoto, setIncludeArchivedInLink, setLinkSearchQuery, setLinkingSlot, setPedigreeDocMode, setPedigreePrintOptions, setPrintIncludePhoto, setShowPrintModal, settings, showPrintModal, shows, speciesProfile, speciesProfiles, subject, subjectPrimaryPhoto, visibleLinkCandidates, woolHarvests } = props;
  const parentLabels = getSpeciesParentLabels(speciesProfile);
  const sampleManagedIds = collectSampleManagedAnimalIds(allAnimals);
  const childIsSample = linkingSlot ? sampleManagedIds.has(linkingSlot.childAnimalId) : false;
  const hasSampleCandidate = visibleLinkCandidates.some((cand) => sampleManagedIds.has(cand.id));
  return (
    <>
      {/* Link Existing or Create New Parent Modal */}
      {linkingSlot && (
        <DialogShell
          dialogRef={linkingDialogRef}
          ariaLabel="Assign Parent"
          className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/55 backdrop-blur-xs flex items-center justify-center"
        >
          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-md p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold">
              Assign{' '}
              {linkingSlot.expectedSex === 'Male' ? parentLabels.sire : parentLabels.dam}
            </h3>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--workspace-muted)]">
              <span>Showing {speciesProfile.name} candidates (active by default)</span>
              {archivedLinkCount > 0 && (
                <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--workspace-ink)] font-medium">
                  <input
                    type="checkbox"
                    checked={includeArchivedInLink}
                    onChange={(e) => {
                      setIncludeArchivedInLink(e.target.checked);
                      if (!e.target.checked) setLinkSearchQuery('');
                    }}
                  />
                  <span>Include Archived ({archivedLinkCount})</span>
                </label>
              )}
            </div>

            {includeArchivedInLink && (
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[var(--workspace-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search parents"
                  autoFocus
                  placeholder={`Search ${speciesProfile.name} parents by name, ${getSpeciesIdentifierLabels(speciesProfile.name).shortLabel.toLowerCase()}, or breed...`}
                  value={linkSearchQuery}
                  onChange={(e) => setLinkSearchQuery(e.target.value)}
                  className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--workspace-sage)]"
                />
              </div>
            )}

            {!childIsSample && hasSampleCandidate && <SampleParentWarning />}

            {visibleLinkCandidates.length === 0 ? (
              <p className="text-sm text-[var(--workspace-muted)]">
                {includeArchivedInLink && linkSearchQuery.trim()
                  ? `No matching ${speciesProfile.name.toLowerCase()} candidates for "${linkSearchQuery.trim()}". Check the spelling, or create a new parent below.`
                  : `No ${includeArchivedInLink ? '' : 'active '}${speciesProfile.name.toLowerCase()} candidates available. ${
                      archivedLinkCount > 0 && !includeArchivedInLink
                        ? 'Toggle Include Archived above or create a new parent below.'
                        : 'Create a new parent record below.'
                    }`}
              </p>
            ) : (
              <div className="max-h-56 overflow-y-auto divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl scrollbar-themed">
                {visibleLinkCandidates.map((cand) => (
                  <button
                    key={cand.id}
                    type="button"
                    onClick={() => {
                      const child = herdById.get(linkingSlot.childAnimalId);
                      if (child) {
                        const asSire = linkingSlot.expectedSex === 'Male';
                        onSaveAnimal({
                          ...child,
                          sireId: asSire ? cand.id : child.sireId,
                          damId: !asSire ? cand.id : child.damId,
                        });
                      }
                      setLinkingSlot(null);
                    }}
                    className="w-full text-left px-3.5 py-2.5 text-xs hover:bg-[var(--workspace-subtle)] flex justify-between gap-2"
                  >
                    <span className="font-medium truncate">
                      {cand.name}
                      {sampleManagedIds.has(cand.id) ? ' [Sample]' : ''}
                      {isAnimalArchived(cand) ? ' [Archived]' : ''}
                      {doesAnimalNeedAttention(cand) ? ' [Needs Attention]' : ''}
                    </span>
                    <span className="font-mono text-[var(--workspace-muted)] shrink-0">
                      {cand.tattoo}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => {
                  setCreatingParentSlot(linkingSlot);
                  setLinkingSlot(null);
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
              >
                + Create &amp; Link New{' '}
                {linkingSlot.expectedSex === 'Male'
                  ? speciesProfile.maleLabel
                  : speciesProfile.femaleLabel}
              </button>
              <button
                type="button"
                onClick={() => setLinkingSlot(null)}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-[var(--workspace-border)] text-xs font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        </DialogShell>
      )}

      {creatingParentSlot && (
        <InlineChunkBoundary label="the animal editor">
          <Suspense fallback={null}>
            <AnimalEditorModal
              initialAnimal={null}
              speciesProfile={speciesProfile}
              speciesAnimals={animals}
              speciesCages={cages}
              preferredUnit={resolveSpeciesWeightUnit(speciesProfile, settings)}
              currencyCode={settings.currencyCode}
              optimizationPresetId={settings.imageOptimizationPreset}
              defaultBreederName={settings.breederName}
              defaultOwnerName={cleanWorkspacePersonName(settings.workspaceName)}
              forcedSex={creatingParentSlot.expectedSex}
              onSave={(draft, pendingPhotos) =>
                onSaveAnimal(
                  draft,
                  {
                    childId: creatingParentSlot.childAnimalId,
                    asSire: creatingParentSlot.expectedSex === 'Male',
                  },
                  pendingPhotos
                )
              }
              onClose={() => setCreatingParentSlot(null)}
            />
          </Suspense>
        </InlineChunkBoundary>
      )}

      {showPrintModal && (() => {
        const mergedPrintAnimals = Array.from(
          new Map<string, Animal>([
            ...Array.from(lazyAncestorsById.entries()),
            ...allAnimals.map((a): [string, Animal] => [a.id, a]),
          ]).values()
        );
        const resolvedSubjectPhotoForPrint = printIncludePhoto
          ? subjectPrimaryPhoto?.dataUrl ||
              (hydratedSubjectPhoto &&
              hydratedSubjectPhoto.photoId === subjectPrimaryPhoto?.id
                ? hydratedSubjectPhoto.dataUrl
                : subjectPrimaryPhoto?.thumbnailDataUrl)
          : undefined;
        const appBaseUrl =
          typeof window !== 'undefined'
            ? `${window.location.origin}${window.location.pathname}`
            : undefined;
        const isShareableCard = pedigreeDocMode === 'shareable_card';
        const woolModuleVisible = isModulePanelOn('wool');
        const effectivePrintOptions: PedigreePrintOptions = buildEffectivePedigreePrintOptions(
          pedigreePrintOptions,
          shows,
          careLogs,
          woolHarvests,
          woolModuleVisible,
          familyPortraitPhotosByAnimalId
        );
        return (
          <LazyPrintPreviewModal
            title={
              isShareableCard
                ? `Shareable Pedigree Card — ${subject.name}`
                : `${generations}-Generation Pedigree — ${subject.name}`
            }
            filename={
              isShareableCard
                ? buildShareablePedigreeCardFileName(subject)
                : `pedigree-${subject.tattoo || subject.id}-${generations}gen.htm`
            }
            htmlContent={
              isShareableCard
                ? generateShareablePedigreeCardHtml(
                    subject,
                    mergedPrintAnimals,
                    speciesProfiles,
                    settings,
                    generations,
                    resolvedSubjectPhotoForPrint,
                    {
                      ...effectivePrintOptions,
                      appBaseUrl,
                      includeQrCode: Boolean(appBaseUrl),
                    }
                  )
                : generateFormalPedigreeHtml(
                    subject,
                    mergedPrintAnimals,
                    speciesProfiles,
                    settings,
                    generations,
                    resolvedSubjectPhotoForPrint,
                    effectivePrintOptions
                  )
            }
            includePrimaryPhoto={printIncludePhoto}
            onToggleIncludePrimaryPhoto={setPrintIncludePhoto}
            pedigreePrintOptions={pedigreePrintOptions}
            onChangePedigreePrintOptions={setPedigreePrintOptions}
            pedigreeDocMode={pedigreeDocMode}
            onChangePedigreeDocMode={setPedigreeDocMode}
            breederLogoDataUrl={settings.breederLogoDataUrl}
            onUpdateBreederLogo={onUpdateBreederLogo}
            onDownloadPdf={
              isShareableCard
                ? undefined
                : async () => {
                    const { buildAndDownloadPedigreePdf } = await import('../../app/pedigreePdfActions');
                    await buildAndDownloadPedigreePdf({
                      subject,
                      allAnimals: mergedPrintAnimals,
                      speciesProfiles,
                      settings,
                      generations,
                      printOptions: effectivePrintOptions,
                      primaryPhotoDataUrl: resolvedSubjectPhotoForPrint,
                      pdfFilename: `pedigree-${subject.tattoo || subject.id}-${generations}gen.pdf`,
                    });
                  }
            }
            onClose={() => {
              setShowPrintModal(false);
              setHydratedSubjectPhoto(null);
              setFamilyPortraitPhotosByAnimalId({});
            }}
          />
        );
      })()}

    </>
  );
}
