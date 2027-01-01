/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The profile identity, core facts and action bar.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section of `src/components/herd/AnimalProfileView.tsx`, moved verbatim to
 * `src/components/herd/animalProfile/AnimalProfileHeader.tsx`.
 */
import type { Dispatch, RefObject, SetStateAction } from 'react';
import { Archive, Award, Edit3, FileText, GitFork, Maximize2, Printer, Tag } from 'lucide-react';
import { isAppRouteEnabled } from '../../../app/ModuleHider';
import { formatGrandChampionNumber } from '../../../domain/grandChampionLabel';
import { getPedigreeCompletenessSummary } from '../../../domain/pedigreeCalculator';
import { buildBreederShowcaseFileName } from '../../../domain/breederShowcase';
import { generateThermalCageCardHtml } from '@askkim/qr-codes/thermalCageCard';
import {
  loadThermalLabelPreset,
  resolveThermalPresetOptions,
} from '../../../domain/syncAndExports/thermalLabelPresets';
import { computeAnimalShowSummary } from '@askkim/pedigree-shows/showResults';
import { formatLegCount } from '@askkim/pedigree-shows/showResults';
import { formatBreedVariety, formatCurrencyCents, formatReadableDate, formatSexForSpecies, formatWeight, isAnimalAvailableForSale, isAnimalArchived, isAnimalCullPending, normalizeOwnershipType, speciesAgeWarning, todayDateIso } from '../../../domain/models';
import { VetPacketButton } from '../../VetPacketButton';
import type { AnimalProfileViewDeps } from './types';
import type { ProfileCullKind } from './helpers';
import { CLASSES } from './classes';
import { BUTTON_PROPS, ICON_PROPS, inbreedingExplanationFor } from './helpers';
import { WeightRangeBadge } from './WeightRangeBadge';

export function renderAnimalProfileHeader(
  deps: AnimalProfileViewDeps,
  cullKind: ProfileCullKind,
  detailHeadingRef: RefObject<HTMLHeadingElement | null>,
  confirmFinishHardCull: boolean,
  setConfirmFinishHardCull: Dispatch<SetStateAction<boolean>>,
  setInspectPhotoRequest: Dispatch<SetStateAction<{ photoId: string; token: number } | null>>,
  activeAnimal: AnimalProfileViewDeps['activeAnimal'],
  activeAnimalShowSummary: AnimalProfileViewDeps['activeAnimalShowSummary'],
  effectiveWeightUnit: AnimalProfileViewDeps['effectiveWeightUnit'],
  setEditingAnimal: AnimalProfileViewDeps['setEditingAnimal'],
  setShowAnimalModal: AnimalProfileViewDeps['setShowAnimalModal'],
  speciesProfile: AnimalProfileViewDeps['speciesProfile'],
  store: AnimalProfileViewDeps['store']
) {
  const { primaryPhotoByAnimalId, setPreviewDoc } = deps;
  const profilePhotos = deps.photosByAnimalId.get(activeAnimal.id) || [];
  const photoDoor = deps.primaryPhotoByAnimalId.get(activeAnimal.id) ?? profilePhotos[0] ?? null;
  const ageWarning = speciesAgeWarning(activeAnimal.birthDateIso, activeAnimal.species, isAnimalArchived(activeAnimal) ? undefined : activeAnimal.status, todayDateIso());
  const showShowBreederTerms = deps.settings.showShowBreederTerms !== false;
  const factsCoi = deps.visibleCoiByAnimalId.get(activeAnimal.id);
  const factsCompleteness = factsCoi ? getPedigreeCompletenessSummary(factsCoi) : null;
  const inbreedingExplanation = inbreedingExplanationFor(activeAnimal, factsCompleteness);
  return (
    /* Identity, core facts, and cage-side print/tree actions.
        On a phone the facts come before the action buttons, so Weight, COI, registration and show
        legs clear the bottom bar; md: restores the side-by-side header and full row of facts. */
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 md:gap-4 md:items-start border-b border-[var(--workspace-border)] pb-4 sm:pb-5">
      <div className="order-1 md:col-start-1 md:row-start-1 space-y-0.5 sm:space-y-1">
        <div
          className="text-xs text-[var(--workspace-muted)] font-mono break-words"
          title={activeAnimal.tattoo || undefined}
        >
          {activeAnimal.tattoo || 'No ID'} · {activeAnimal.species} ·{' '}
          {activeAnimal.status}
          {normalizeOwnershipType(activeAnimal.ownershipType) !== 'Owned'
            ? ` · ${normalizeOwnershipType(activeAnimal.ownershipType)}`
            : ''}
          {cullKind ? ` · ${cullKind === 'Hard' ? 'Hard cull (terminal)' : 'Soft cull (to sell)'}` : ''}
          {isAnimalArchived(activeAnimal) ? ' · Archived (storage box for records)' : ''}
          {isAppRouteEnabled('cages') && activeAnimal.cageLocation
            ? ` · ${activeAnimal.cageLocation}`
            : ''}
        </div>
        <h2 ref={detailHeadingRef} tabIndex={-1} className="font-display text-2xl sm:text-3xl font-semibold focus:outline-none break-words">
          {activeAnimal.name}
        </h2>
        <p className="text-sm text-[var(--workspace-muted)]">
          {formatSexForSpecies(activeAnimal.sex, speciesProfile)}
          {formatBreedVariety(activeAnimal.breed, activeAnimal.variety)
            ? ` · ${formatBreedVariety(activeAnimal.breed, activeAnimal.variety)}`
            : ''}
          {' · Birth Date '}
          {formatReadableDate(activeAnimal.birthDateIso)}
        </p>
        {ageWarning && (
          <p role="status" className="text-xs text-[var(--workspace-terracotta)]">
            {ageWarning}
          </p>
        )}
        <p className="text-xs text-[var(--workspace-muted)] pt-0.5">
          <span className="privacy-sensitive">Breeder: {activeAnimal.breederName || 'Not recorded'}</span>
          {' · '}
          <span className="privacy-sensitive">Owner: {activeAnimal.ownerName || 'Not recorded'}</span>
        </p>
        {isAnimalAvailableForSale(activeAnimal) && (
          <p className="text-xs font-medium text-[var(--workspace-sage)] font-mono tabular-nums pt-0.5 flex flex-wrap items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 shrink-0" {...ICON_PROPS} />
            <span className="privacy-sensitive">
              Listed For Sale
              {(activeAnimal.askingPriceCents ?? 0) > 0
                ? ` · ${formatCurrencyCents(activeAnimal.askingPriceCents, deps.settings.currencyCode)}`
                : ' · Inquire for Price'}
            </span>
            {activeAnimal.saleNotes && (
              <span className="font-sans text-[var(--workspace-muted)] font-normal">
                — {activeAnimal.saleNotes}
              </span>
            )}
          </p>
        )}
        {(activeAnimal.culled ||
          activeAnimal.status === 'Sold' ||
          activeAnimal.status === 'Deceased') && (
          <p className="privacy-sensitive text-xs text-[var(--workspace-muted)] font-mono tabular-nums pt-0.5">
            {[
              cullKind
                ? `${cullKind === 'Hard' ? 'Hard cull — terminal' : 'Soft cull — to be sold'}${
                    activeAnimal.cullDateIso ? ` (${formatReadableDate(activeAnimal.cullDateIso)})` : ''
                  }${activeAnimal.cullReason ? `: ${activeAnimal.cullReason}` : ''}`
                : '',
              activeAnimal.status === 'Sold' &&
              (activeAnimal.soldDateIso ||
                (activeAnimal.salePriceCents ?? 0) > 0 ||
                activeAnimal.buyerName)
                ? `Sold${activeAnimal.soldDateIso ? ` ${formatReadableDate(activeAnimal.soldDateIso)}` : ''}${(activeAnimal.salePriceCents ?? 0) > 0 ? ` · ${formatCurrencyCents(activeAnimal.salePriceCents, deps.settings.currencyCode)}` : ''}${activeAnimal.buyerName ? ` · Buyer: ${activeAnimal.buyerName}` : ''}`
                : '',
              activeAnimal.status === 'Deceased' &&
              (activeAnimal.deceasedDateIso || activeAnimal.deathCause)
                ? `Deceased${activeAnimal.deceasedDateIso ? ` ${formatReadableDate(activeAnimal.deceasedDateIso)}` : ''}${activeAnimal.deathCause ? ` · Cause: ${activeAnimal.deathCause}` : ''}`
                : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
      </div>

      <div className="order-3 md:order-2 md:col-start-2 md:row-start-1 space-y-2 shrink-0">
        <div className={CLASSES.s}>
          {photoDoor && (
            <button
              {...BUTTON_PROPS}
              onClick={() =>
                setInspectPhotoRequest((prev) => ({
                  photoId: photoDoor.id,
                  token: (prev?.token ?? 0) + 1,
                }))
              }
              aria-label="View photo full size"
              className={CLASSES.a}
            >
              <Maximize2 className="w-3.5 h-3.5" {...ICON_PROPS} />
              View photo
            </button>
          )}
          {isAppRouteEnabled('pedigree') && (
            <button
              {...BUTTON_PROPS}
              onClick={() => deps.onOpenPedigreeForAnimal(activeAnimal.id)}
              className={CLASSES.a}
            >
              <GitFork className="w-3.5 h-3.5" {...ICON_PROPS} />
              Pedigree
            </button>
          )}
          {isAppRouteEnabled('cage-cards') && (
          <button
            {...BUTTON_PROPS}
            onClick={() => {
              const qrAllowed = isAppRouteEnabled('qr-codes') && Boolean(deps.appBaseUrl);
              const savedPreset = loadThermalLabelPreset();
              const presetOpts = savedPreset
                ? resolveThermalPresetOptions(savedPreset, qrAllowed)
                : {};
              setPreviewDoc({
                title: `Cage Card — ${activeAnimal.name}`,
                filename: `cage-card-${activeAnimal.tattoo || activeAnimal.id}.htm`,
                html: generateThermalCageCardHtml(
                  activeAnimal,
                  deps.allAnimals,
                  deps.speciesProfiles,
                  deps.settings,
                  {
                    includeQrCode: savedPreset
                      ? Boolean(presetOpts.includeQrCode)
                      : qrAllowed && deps.includeThermalCageCardQr,
                    appBaseUrl: deps.appBaseUrl,
                    ...presetOpts,
                  }
                ),
                cageCardSubject: activeAnimal,
                hasGenetics: Boolean(
                  activeAnimal.genotypeRaw || activeAnimal.genotype.length > 0
                ),
              });
            }}
            className={CLASSES.a}
          >
            <Printer className="w-3.5 h-3.5" {...ICON_PROPS} />
            Cage Card
          </button>
          )}
          {isAppRouteEnabled('pedigree') && (
          <button
            {...BUTTON_PROPS}
            onClick={() => deps.openFormalPedigreePreview(activeAnimal)}
            className={CLASSES.a}
          >
            <FileText className="w-3.5 h-3.5" {...ICON_PROPS} />
            Print or save PDF
          </button>
          )}
          {isAppRouteEnabled('pedigree') && (
          <button
            {...BUTTON_PROPS}
            onClick={() => deps.openBirthCertificatePreview(activeAnimal)}
            title="Print Birth Certificate"
            className={CLASSES.a}
          >
            <Award className={CLASSES.r} {...ICON_PROPS} />
            Birth Certificate
          </button>
          )}
          <VetPacketButton deps={deps} />
          {isAppRouteEnabled('pedigree-cards') && isAnimalAvailableForSale(activeAnimal) && (
            <button
              {...BUTTON_PROPS}
              onClick={() =>
                setPreviewDoc({
                  title: `Breeder Showcase — ${speciesProfile.name} For Sale`,
                  filename: buildBreederShowcaseFileName(
                    deps.settings.workspaceName,
                    speciesProfile.name
                  ),
                  html: '',
                  isShowcase: true,
                })
              }
              className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]/60 text-xs font-semibold hover:brightness-105 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Tag className={CLASSES.r} {...ICON_PROPS} />
              Showcase
            </button>
          )}
          {cullKind === 'Hard' && isAnimalCullPending(activeAnimal) && (
            <button
              {...BUTTON_PROPS}
              onClick={() => {
                if (!confirmFinishHardCull) {
                  setConfirmFinishHardCull(true);
                  return;
                }
                setConfirmFinishHardCull(false);
                void store.archiveAnimals([activeAnimal.id], true);
              }}
              title="Cull and archive animal"
              className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)]/60 text-xs font-semibold text-[var(--workspace-terracotta)] hover:brightness-105 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Archive className="w-3.5 h-3.5" {...ICON_PROPS} />
              {confirmFinishHardCull ? `Confirm — archive ${activeAnimal.name}?` : 'Finish hard cull'}
            </button>
          )}
          <button
            {...BUTTON_PROPS}
            onClick={() => {
              setEditingAnimal(activeAnimal);
              setShowAnimalModal(true);
            }}
            className="min-h-[44px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Edit3 className="w-3.5 h-3.5" {...ICON_PROPS} />
            Edit
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {primaryPhotoByAnimalId.has(activeAnimal.id) && (
            <label className="flex items-center gap-2 text-xs text-[var(--workspace-muted)] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(deps.settings.includePhotoOnPedigree)}
                onChange={(e) => deps.onToggleIncludePhotoOnPedigree(e.target.checked)}
              />
              <span>Print primary photo on the PDF pedigree</span>
            </label>
          )}
        </div>
      </div>

      {/* Key Facts: identity stays first, then all facts, then the record actions on a phone. */}
      <div className="order-2 md:order-3 md:col-span-2 md:row-start-2 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2 sm:gap-4 text-xs">
        <div>
        <div className={CLASSES.d}>Weight</div>
        <div className={`${CLASSES.p} break-words`}>
          {formatWeight(activeAnimal.weightGrams, effectiveWeightUnit)}
        </div>
        <WeightRangeBadge
          key={activeAnimal.id}
          b={activeAnimal.breed}
          w={activeAnimal.weightGrams}
          u={effectiveWeightUnit}
        />
      </div>
      <div>
        <div className={CLASSES.d}>
          {showShowBreederTerms ? 'Wright COI' : 'Inbreeding'}
        </div>
        {showShowBreederTerms && (
          <div className="mt-0.5">
            <div className="font-mono text-sm font-semibold tabular-nums">
              {(factsCoi?.coiPercent ?? 0).toFixed(2)}% (
              {factsCoi?.risk.label || 'Outcross'})
            </div>
            {factsCompleteness && (
              <div className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)]">
                {factsCompleteness.known3Gen}/{factsCompleteness.max3Gen} 3-gen ancestors named ({factsCompleteness.percent3Gen}%)
                {factsCompleteness.isIncompleteZeroOutcross ? ' · incomplete pedigree' : ''}
              </div>
            )}
          </div>
        )}
      </div>
      <div>
        <div className={CLASSES.d}>Registration / GC</div>
        <div className="font-mono text-sm font-semibold mt-0.5 break-words whitespace-normal">
          {activeAnimal.registrationNumber || 'Unregistered'}
          {formatGrandChampionNumber(activeAnimal.grandChampionNumber)
            ? ` · ${formatGrandChampionNumber(activeAnimal.grandChampionNumber)}`
            : ''}
        </div>
      </div>
      <div>
        <div className={CLASSES.d}>Show Legs / GC</div>
        {(() => {
          const effectiveLegs = activeAnimalShowSummary?.effectiveLegs ?? activeAnimal.legsCount;
          const primaryLegText = formatLegCount(effectiveLegs);
          const honorLabel = activeAnimalShowSummary
            ? activeAnimalShowSummary.gcProgress.statusLabel
            : '';
          return (
            <>
              <div className={CLASSES.p}>
                {primaryLegText}
              </div>
              {effectiveLegs > 0 && honorLabel && honorLabel !== primaryLegText && (
                <div className="text-[11px] font-mono text-[var(--workspace-sage)] break-words whitespace-normal">
                  {honorLabel}
                </div>
              )}
            </>
          );
        })()}
      </div>
        {/* A number with no sentence beside it reads as jargon to a first-time keeper, and a
            0% over a hole in the pedigree is not the same 0% as a 0% between two known and
            unrelated parents: saying so is the difference between a reading and a claim. */}
        <div className="col-span-full text-[11px] text-[var(--workspace-muted)]">
          {inbreedingExplanation}
        </div>
      </div>
    </div>
  );
}
