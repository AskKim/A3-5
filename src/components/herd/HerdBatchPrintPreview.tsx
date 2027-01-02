/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The batch-print preview for several animals at once — the sheet that shows
 * what will come out of the printer before anything is printed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Batch-print preview extracted verbatim from `HerdScreen.tsx` on 2026-12-02, together with the three
 * memos that build its HTML and page count. The memo bodies and the preview markup are unchanged; the
 * screen still owns the selection and the photo cache and passes them under the same names the code
 * already used. `onClose` is the screen's reset callback.
 */
import { useMemo, useState } from 'react';
import type { Animal, SpeciesProfile, WorkspaceSettings } from '../../domain/models';
import {
  type BatchPrintOptions,
  buildBatchPrintFileName,
  computeBatchPrintPageCount,
  generateBatchPrintHtml,
  getBatchPrintLayoutSpec,
} from '../../domain/batchPrint';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { LazyPrintPreviewModal } from '../LazyPrintPreviewModal';
import { HerdModalSuspenseBoundary } from './HerdModalSuspenseBoundary';
import { Tabs } from '../print-preview/BinderOptionsPanel';

interface HerdBatchPrintPreviewProps {
  batchPrintSubjects: Animal[] | null;
  batchPrintOptions: BatchPrintOptions;
  setBatchPrintOptions: (options: BatchPrintOptions) => void;
  batchHydratedPhotos: Record<string, string>;
  batchPhotoHydrating: boolean;
  primaryPhotoByAnimalId: Map<string, { id: string; dataUrl?: string; thumbnailDataUrl?: string }>;
  allAnimals: Animal[];
  speciesProfiles: SpeciesProfile[];
  settings: WorkspaceSettings;
  speciesProfile: SpeciesProfile;
  appBaseUrl: string;
  onClose: () => void;
}

export function HerdBatchPrintPreview({
  batchPrintSubjects,
  batchPrintOptions,
  setBatchPrintOptions,
  batchHydratedPhotos,
  batchPhotoHydrating,
  primaryPhotoByAnimalId,
  allAnimals,
  speciesProfiles,
  settings,
  speciesProfile,
  appBaseUrl,
  onClose,
}: HerdBatchPrintPreviewProps) {
  const [dividerHtml, setDividerHtml] = useState('');
  const batchPhotoDataUrlByAnimalId = useMemo<Record<string, string> | undefined>(() => {
    if (!batchPrintSubjects || !batchPrintOptions.includePhotos) return undefined;
    const map: Record<string, string> = {};
    for (const animal of batchPrintSubjects) {
      const primary = primaryPhotoByAnimalId.get(animal.id);
      if (!primary) continue;
      const src =
        primary.dataUrl || batchHydratedPhotos[primary.id] || primary.thumbnailDataUrl || '';
      if (src) {
        map[animal.id] = src;
      }
    }
    return map;
  }, [
    batchPrintSubjects,
    batchPrintOptions.includePhotos,
    primaryPhotoByAnimalId,
    batchHydratedPhotos,
  ]);

  const batchPrintHtml = useMemo(() => {
    if (!batchPrintSubjects || batchPrintSubjects.length === 0) return '';
    return generateBatchPrintHtml({
      subjects: batchPrintSubjects,
      allAnimals,
      speciesProfiles,
      settings,
      speciesName: speciesProfile.name,
      options: batchPrintOptions,
      photoDataUrlByAnimalId: batchPhotoDataUrlByAnimalId,
      appBaseUrl,
    });
  }, [
    batchPrintSubjects,
    allAnimals,
    speciesProfiles,
    settings,
    speciesProfile.name,
    batchPrintOptions,
    batchPhotoDataUrlByAnimalId,
    appBaseUrl,
  ]);

  const batchPrintPageCount = useMemo(
    () =>
      batchPrintSubjects
        ? computeBatchPrintPageCount(batchPrintSubjects.length, batchPrintOptions)
        : 0,
    [batchPrintSubjects, batchPrintOptions]
  );

  if (!batchPrintSubjects || batchPrintSubjects.length === 0) return null;

  return (
    <HerdModalSuspenseBoundary
      routeKey="herd-batch-print-preview"
      label="Batch Print Preview"
      onClose={onClose}
    >
      <LazyPrintPreviewModal
        title={`Batch Print — ${getBatchPrintLayoutSpec(batchPrintOptions.layout).label} (${batchPrintSubjects.length} ${speciesProfile.name})`}
        filename={buildBatchPrintFileName(
          settings.workspaceName,
          speciesProfile.name,
          batchPrintOptions.layout,
          batchPrintSubjects.length
        )}
        htmlContent={dividerHtml || batchPrintHtml}
        batchPrintOptions={batchPrintOptions}
        onChangeBatchPrintOptions={setBatchPrintOptions}
        batchAnimalCount={batchPrintSubjects.length}
        batchPageCount={batchPrintPageCount}
        batchPhotoHydrating={batchPhotoHydrating}
        extraToolbarContent={
          <Tabs
            animals={batchPrintSubjects}
            base={batchPrintHtml}
            onHtml={setDividerHtml}
            cagesEnabled={isAppRouteEnabled('cages')}
          />
        }
        onClose={onClose}
      />
    </HerdModalSuspenseBoundary>
  );
}
