/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd page's print preview overlay: formal pedigree, shareable card,
 * birth certificate, cage card, breeder showcase and plain HTML documents, with their toolbar controls.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Print preview overlay split verbatim from `HerdOverlaysContent.tsx` on 2027-01-01. The markup,
 * callbacks and state passed from the parent are unchanged.
 */
import { useState, type ComponentProps } from 'react';
import { lazyNamedRoute } from '@utils/lazyRoute';
import type { BreederShowcaseLayoutMode } from '../../domain/breederShowcase';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { PedigreePrintOptions } from '../../domain/syncAndExports';
import { buildEffectivePedigreePrintOptions } from '../../domain/syncAndExports';
import { isModulePanelOn } from '../../app/moduleHiderIds';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import {
  loadThermalLabelPreset,
  resolveThermalPresetOptions,
  saveThermalLabelPreset,
  type ThermalLabelPresetId,
} from '../../domain/syncAndExports/thermalLabelPresets';
import { ColorGeneticsNotice } from '../ColorGeneticsNotice';
import { HerdModalSuspenseBoundary } from './HerdModalSuspenseBoundary';
import { ThermalLabelPresetChips } from './ThermalLabelPresetChips';
import type { HerdOverlaysDeps } from './HerdOverlaysTypes';

const SHOWCASE_CHECK_LABEL = 'inline-flex items-center gap-1.5 cursor-pointer';
const SHOWCASE_CHECKBOX = 'accent-[var(--workspace-sage)]';

const PrintPreviewModal = lazyNamedRoute<ComponentProps<typeof import('../PrintPreviewModal')['PrintPreviewModal']>>(() => import('../PrintPreviewModal'), 'PrintPreviewModal', 'Print Preview');

type ShowcaseCardState = { l: (html: string) => string };

export function HerdPrintPreviewOverlay({ deps }: { deps: HerdOverlaysDeps }) {
  const [watermark, setWatermark] = useState('');
  const [card, setCard] = useState<ShowcaseCardState | undefined>();
  const localizeCard = (html: string) => (card ? card.l(html) : html);
  const [thermalLabelPreset, setThermalLabelPreset] = useState<ThermalLabelPresetId | null>(() =>
    loadThermalLabelPreset()
  );
  const qrCodesEnabled = isAppRouteEnabled('qr-codes');
  const thermalQrAllowed = qrCodesEnabled && Boolean(deps.appBaseUrl);
  const handleSelectThermalPreset = (presetId: ThermalLabelPresetId) => {
    setThermalLabelPreset(presetId);
    saveThermalLabelPreset(presetId);
    if (presetId === 'qr-barn-card' && thermalQrAllowed) {
      deps.setIncludeThermalCageCardQr(true);
    } else if (presetId !== 'qr-barn-card') {
      deps.setIncludeThermalCageCardQr(false);
    }
  };
  const handleToggleThermalQr = (next: boolean) => {
    deps.setIncludeThermalCageCardQr(next);
    if (thermalLabelPreset) {
      const presetOpts = resolveThermalPresetOptions(thermalLabelPreset, thermalQrAllowed);
      if (Boolean(presetOpts.includeQrCode) !== next) {
        setThermalLabelPreset(null);
      }
    }
  };
  if (!deps.previewDoc) return null;
  const previewDoc = deps.previewDoc;
  const {
    settings,
    birthCertOptions,
    speciesProfiles,
    speciesProfile,
    allAnimals,
    appBaseUrl,
    snapshot,
    pedigreeIncludePhotoOverride,
    showcaseHydratedPhotos,
    primaryPhotoByAnimalId,
    pedigreePrintOptions,
    pedigreeDocMode,
    shows,
    hydratedPedigreePhoto,
    onUpdateSettings,
    setPreviewDoc,
    setBirthCertOptions,
    setShowcaseOptions,
    setHydratedPedigreePhoto,
    setFamilyPortraitPhotosByAnimalId,
    showcaseOptions,
    includeThermalCageCardQr,
  } = deps;
  const resolvedPedigreeSubject = previewDoc.pedigreeSubject;
  const previewFilename = previewDoc.filename;
  const resolvedBirthCertSubject = previewDoc.birthCertSubject;
  const resolvedSubjectForPhoto = resolvedPedigreeSubject ?? resolvedBirthCertSubject;
  const shouldUseSubjectPhoto = resolvedPedigreeSubject
    ? pedigreeIncludePhotoOverride
    : resolvedBirthCertSubject
      ? birthCertOptions.includePrimaryPhoto
      : false;
  const resolvedSubjectPhoto =
    resolvedSubjectForPhoto && shouldUseSubjectPhoto
      ? (() => {
          const primaryRec = primaryPhotoByAnimalId.get(resolvedSubjectForPhoto.id);
          if (!primaryRec) return undefined;
          return (
            primaryRec.dataUrl ||
            (hydratedPedigreePhoto?.photoId === primaryRec.id
              ? hydratedPedigreePhoto.dataUrl
              : primaryRec.thumbnailDataUrl)
          );
        })()
      : undefined;
  const resolvedPedigreePhoto = resolvedPedigreeSubject ? resolvedSubjectPhoto : undefined;
  const isShareableCard =
    Boolean(resolvedPedigreeSubject) && pedigreeDocMode === 'shareable_card';
  const woolModuleVisible = isModulePanelOn('wool');
  const effectivePedigreeOptions: PedigreePrintOptions = buildEffectivePedigreePrintOptions(
    pedigreePrintOptions,
    shows,
    deps.careLogs,
    deps.woolHarvests,
    woolModuleVisible,
    deps.familyPortraitPhotosByAnimalId
  );
  const showcaseSnapshot: WorkspaceSnapshot | null = previewDoc.isShowcase
    ? {
        ...snapshot,
        animalPhotos: snapshot.animalPhotos.map((p) =>
          !p.dataUrl && showcaseHydratedPhotos[p.id]
            ? { ...p, dataUrl: showcaseHydratedPhotos[p.id] }
            : p
        ),
      }
    : null;
  const showcaseSpeciesFilter = showcaseOptions.scopeAllSpecies
    ? undefined
    : speciesProfile.name;
  return (
    <HerdModalSuspenseBoundary
      routeKey="herd-print-preview"
      label="Print Preview"
      onClose={() => {
        setPreviewDoc(null);
        setHydratedPedigreePhoto(null);
        setFamilyPortraitPhotosByAnimalId({});
      }}
    >
      <PrintPreviewModal
        title={
          isShareableCard && resolvedPedigreeSubject
            ? `Shareable Pedigree Card — ${resolvedPedigreeSubject.name}`
            : previewDoc.isShowcase
              ? `Breeder Showcase — ${showcaseSpeciesFilter || 'All Species'} For Sale`
              : previewDoc.title
        }
        filename={
          isShareableCard && resolvedPedigreeSubject
            ? deps.buildShareablePedigreeCardFileName(resolvedPedigreeSubject)
            : previewDoc.isShowcase
              ? deps.buildBreederShowcaseFileName(settings.workspaceName, showcaseSpeciesFilter)
              : previewDoc.filename
        }
        htmlContent={
          resolvedPedigreeSubject
            ? isShareableCard
              ? localizeCard(
                  deps.generateShareablePedigreeCardHtml(
                    resolvedPedigreeSubject,
                    allAnimals,
                    speciesProfiles,
                    settings,
                    settings.defaultGenerations,
                    resolvedPedigreePhoto,
                    {
                      ...effectivePedigreeOptions,
                      appBaseUrl: appBaseUrl,
                      includeQrCode: Boolean(appBaseUrl),
                      watermark,
                    }
                  )
                )
              : deps.generateFormalPedigreeHtml(
                  resolvedPedigreeSubject,
                  allAnimals,
                  speciesProfiles,
                  settings,
                  settings.defaultGenerations,
                  resolvedPedigreePhoto,
                  effectivePedigreeOptions
                )
            : resolvedBirthCertSubject
              ? deps.generatePetBirthCertificateHtml(
                  resolvedBirthCertSubject,
                  allAnimals,
                  speciesProfiles,
                  settings,
                  {
                    primaryPhotoDataUrl: resolvedSubjectPhoto,
                    companionFamilyName: birthCertOptions.companionFamilyName,
                    keepsakeMessage: birthCertOptions.keepsakeMessage,
                  }
                )
              : previewDoc.cageCardSubject
                ? (() => {
                    const presetOpts = thermalLabelPreset
                      ? resolveThermalPresetOptions(thermalLabelPreset, thermalQrAllowed)
                      : {};
                    return deps.generateThermalCageCardHtml(
                      previewDoc.cageCardSubject,
                      allAnimals,
                      speciesProfiles,
                      settings,
                      {
                        ...presetOpts,
                        includeQrCode: thermalLabelPreset
                          ? thermalQrAllowed && Boolean(presetOpts.includeQrCode)
                          : thermalQrAllowed && includeThermalCageCardQr,
                        appBaseUrl: appBaseUrl,
                      }
                    );
                  })()
                : showcaseSnapshot
                  ? localizeCard(
                      deps.generateBreederShowcaseHtml(showcaseSnapshot, {
                        speciesName: showcaseSpeciesFilter,
                        includePhotos: showcaseOptions.includePhotos,
                        preferThumbnails: deps.isConstrainedDevice,
                        includePedigreeSummary: true,
                        includeGenotypes: showcaseOptions.includeGenotypes,
                        includeContactInfo: true,
                        layoutMode: showcaseOptions.layoutMode,
                        appBaseUrl: appBaseUrl,
                        includeQrCode: Boolean(appBaseUrl),
                        woolModuleVisible,
                        watermark,
                      })
                    )
                  : previewDoc.html
        }
        includePrimaryPhoto={
          previewDoc.isPedigree
            ? pedigreeIncludePhotoOverride
            : resolvedBirthCertSubject
              ? birthCertOptions.includePrimaryPhoto
              : previewDoc.isShowcase
                ? showcaseOptions.includePhotos
                : undefined
        }
        onToggleIncludePrimaryPhoto={
          previewDoc.isPedigree
            ? deps.setPedigreeIncludePhotoOverride
            : resolvedBirthCertSubject
              ? (inc) => setBirthCertOptions((prev) => ({ ...prev, includePrimaryPhoto: inc }))
              : previewDoc.isShowcase
                ? (inc) => setShowcaseOptions((prev) => ({ ...prev, includePhotos: inc }))
                : undefined
        }
        includeCageCardQr={
          previewDoc.cageCardSubject && qrCodesEnabled
            ? thermalLabelPreset
              ? thermalQrAllowed && Boolean(resolveThermalPresetOptions(thermalLabelPreset, thermalQrAllowed).includeQrCode)
              : includeThermalCageCardQr
            : undefined
        }
        onToggleIncludeCageCardQr={
          previewDoc.cageCardSubject && qrCodesEnabled
            ? handleToggleThermalQr
            : undefined
        }
        pedigreePrintOptions={previewDoc.isPedigree ? pedigreePrintOptions : undefined}
        onChangePedigreePrintOptions={
          previewDoc.isPedigree ? deps.setPedigreePrintOptions : undefined
        }
        pedigreeDocMode={previewDoc.isPedigree ? pedigreeDocMode : undefined}
        onChangePedigreeDocMode={
          previewDoc.isPedigree ? deps.setPedigreeDocMode : undefined
        }
        mark={
          previewDoc.isShowcase || isShareableCard
            ? {
                farm: settings.workspaceName || settings.breederName || '',
                set: setWatermark,
                c: setCard,
              }
            : undefined
        }
        breederLogoDataUrl={previewDoc.isPedigree ? settings.breederLogoDataUrl : undefined}
        onUpdateBreederLogo={
          previewDoc.isPedigree && onUpdateSettings
            ? (dataUrl) => onUpdateSettings({ breederLogoDataUrl: dataUrl }, { silent: true })
            : undefined
        }
        onDownloadPdf={
          resolvedPedigreeSubject && !isShareableCard
            ? async () => {
                const { buildAndDownloadPedigreePdf } = await import('../../app/pedigreePdfActions');
                await buildAndDownloadPedigreePdf({
                  subject: resolvedPedigreeSubject,
                  allAnimals: allAnimals,
                  speciesProfiles: speciesProfiles,
                  settings: settings,
                  generations: settings.defaultGenerations,
                  printOptions: effectivePedigreeOptions,
                  primaryPhotoDataUrl: resolvedPedigreePhoto,
                  pdfFilename: `${previewFilename.replace(/\.html?$/i, '')}.pdf`,
                });
              }
            : resolvedBirthCertSubject
              ? async () => {
                  const { buildAndDownloadPetBirthCertificatePdf } =
                    await import('../../app/pedigreePdfActions');
                  await buildAndDownloadPetBirthCertificatePdf({
                    animal: resolvedBirthCertSubject,
                    allAnimals: allAnimals,
                    speciesProfiles: speciesProfiles,
                    settings: settings,
                    options: {
                      companionFamilyName:
                        resolvedBirthCertSubject.buyerName || birthCertOptions.companionFamilyName,
                      keepsakeMessage: birthCertOptions.keepsakeMessage,
                    },
                    primaryPhotoDataUrl: resolvedSubjectPhoto,
                    pdfFilename: `${previewFilename.replace(/\.html?$/i, '')}.pdf`,
                  });
                }
              : undefined
        }
        extraToolbarContent={
          resolvedBirthCertSubject ? (
            <div className="bc-opts flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={birthCertOptions.companionFamilyName}
                onChange={(e) =>
                  setBirthCertOptions((prev) => ({
                    ...prev,
                    companionFamilyName: e.target.value,
                  }))
                }
                placeholder="Companion / adopter family name (optional)"
                aria-label="Companion or adopter family name"
                className="basis-full min-h-[30px] min-w-[200px] px-2.5 py-0.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
              />
              <input
                type="text"
                value={birthCertOptions.keepsakeMessage}
                onChange={(e) =>
                  setBirthCertOptions((prev) => ({
                    ...prev,
                    keepsakeMessage: e.target.value,
                  }))
                }
                placeholder="Optional keepsake welcome note..."
                aria-label="Optional keepsake welcome note"
                className="basis-full flex-1 min-w-[200px] min-h-[30px] px-2.5 py-0.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
              />
              <span className="text-[11px] text-[var(--workspace-muted)]">
                Privacy mode: Breeder contact info &amp; pricing omitted.
              </span>
            </div>
          ) : previewDoc.isShowcase ? (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className={SHOWCASE_CHECK_LABEL}>
                <input
                  type="checkbox"
                  checked={showcaseOptions.scopeAllSpecies}
                  onChange={(e) =>
                    setShowcaseOptions((prev) => ({
                      ...prev,
                      scopeAllSpecies: e.target.checked,
                    }))
                  }
                  className={SHOWCASE_CHECKBOX}
                />
                <span>Include all species</span>
              </label>
              <label className={SHOWCASE_CHECK_LABEL}>
                <input
                  type="checkbox"
                  checked={showcaseOptions.includeGenotypes}
                  onChange={(e) =>
                    setShowcaseOptions((prev) => ({
                      ...prev,
                      includeGenotypes: e.target.checked,
                    }))
                  }
                  className={SHOWCASE_CHECKBOX}
                />
                <span>Show genotypes</span>
              </label>
              <select
                aria-label="Showcase layout mode"
                value={showcaseOptions.layoutMode}
                onChange={(e) =>
                  setShowcaseOptions((prev) => ({
                    ...prev,
                    layoutMode: e.target.value as BreederShowcaseLayoutMode,
                  }))
                }
                className="min-h-[30px] px-2.5 py-0.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
              >
                <option value="showcase_and_sheet">Showcase Cards + Stock Sheet</option>
                <option value="stock_sheet_only">Compact Stock Sheet Only</option>
              </select>
            </div>
          ) : previewDoc.cageCardSubject ? (
            <ThermalLabelPresetChips
              selectedPreset={thermalLabelPreset}
              qrAllowed={thermalQrAllowed}
              showQrPreset={qrCodesEnabled}
              onSelectPreset={handleSelectThermalPreset}
            />
          ) : undefined
        }
        headerNotice={
          previewDoc.hasGenetics || (previewDoc.isShowcase && showcaseOptions.includeGenotypes)
            ? <ColorGeneticsNotice compact />
            : undefined
        }
        onClose={() => {
          setPreviewDoc(null);
          setHydratedPedigreePhoto(null);
          setFamilyPortraitPhotosByAnimalId({});
        }}
      />
    </HerdModalSuspenseBoundary>
  );
}
