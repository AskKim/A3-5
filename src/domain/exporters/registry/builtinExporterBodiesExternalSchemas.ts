/**
 * PART 1 — FOR HUMANS: Built-in external-schema exporter bodies.
 * PART 2 — FOR AI / DEVELOPERS: HerdBoss, animal transfer, registry worksheet and Evans XML exporter bodies split from `builtinExporterBodies.ts`.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { strToU8, zipSync } from 'fflate';
import {
  analyzeAnimalCarrierLineage,
  formatClearedProofBadge,
  getAnimalCarrierDisclosures,
} from '../../carrierGenetics';
import { formatGenotypeArray } from '../../geneticsEngine';
import { formatGrandChampionNumber } from '../../grandChampionLabel';
import {
  Animal,
  formatSexForSpecies,
  formatWeight,
  isAnimalArchived,
  isSameSpecies,
  latestWeighInWeightGrams,
  resolveSpeciesProfile,
  resolveSpeciesWeightUnit,
} from '../../models';
import { buildSpeciesHerdMap } from '../../pedigreeCalculator';
import { buildSingleAnimalTransferJson } from '../../syncAndExports';
import { buildEvansXml } from '../../importers/evans/evansWriter';
import type {
  ExportedArtifactPayload,
  ExporterExecutionContext,
  ExternalExporterDescriptor,
} from '../exporterTypes';
import { getLocalDateSlug, buildCsvDocument } from './shared';

export function buildBuiltinExporterExternalSchemas(
  sanitizeFileSlug: (value: string, fallback?: string, maxLength?: number) => string
): readonly ExternalExporterDescriptor[] {
  return [
  {
    id: 'herdboss-transfer-bundle',
    name: 'HerdBoss Transfer Tables',
    formatExtension: '.ZIP',
    category: 'external_schema',
    targetPlatform: 'HerdBoss / Relational Herd CSV Archive',
    scopeMode: 'all_or_species',
    supportsSpeciesFilter: true,
    status: 'ready',
    description: 'Relational 4-table .ZIP (animals, breedings, weights, pedigree links).',
    compatibilityNote: 'Sanitized CSVs that re-import through the Section 2 HerdBoss importer.',
    schemaFields: ['animals.csv'],
    exportPayload(context: ExporterExecutionContext): ExportedArtifactPayload {
      const { snapshot, speciesName } = context;
      const scopedSpecies = speciesName?.trim() || undefined;

      const animalById = new Map<string, Animal>();
      for (const a of snapshot.animals) {
        if (a.id) animalById.set(a.id, a);
      }

      const scopedAnimals = (
        scopedSpecies
          ? snapshot.animals.filter((a) => isSameSpecies(a.species, scopedSpecies))
          : snapshot.animals
      )
        .slice()
        .sort((a, b) => a.species.localeCompare(b.species) || a.name.localeCompare(b.name));

      const animalHeaders = [
        'Animal_ID',
        'Species',
        'Primary_Tag',
        'Tattoo',
        'Name',
        'Breed',
        'Variety',
        'Sex',
        'Birth_Date',
        'Status',
        'Sire_ID',
        'Sire',
        'Dam_ID',
        'Dam',
        'Weight',
        'Weight_Unit',
        'Genotype',
        'Rufus_Level',
        'Registration_Number',
        'Grand_Champion_Number',
        'Legs_Count',
        'Group_Location',
        'Breeder_Name',
        'Owner_Name',
        'Sold_Date',
        'Death_Date',
        'Notes',
      ];
      const animalRows = scopedAnimals.map((a) => {
        const sire = a.sireId ? animalById.get(a.sireId) : undefined;
        const dam = a.damId ? animalById.get(a.damId) : undefined;
        return [
          a.id,
          a.species,
          a.tattoo || a.id,
          a.tattoo,
          a.name,
          a.breed,
          a.variety,
          a.sex,
          a.birthDateIso,
          a.status,
          sire?.id || a.sireId || '',
          sire?.name || '',
          dam?.id || a.damId || '',
          dam?.name || '',
          a.weightGrams > 0 ? String(a.weightGrams) : '',
          a.weightGrams > 0 ? 'g' : '',
          a.genotypeRaw || formatGenotypeArray(a.genotype),
          a.rufusLevel || '',
          a.registrationNumber,
          formatGrandChampionNumber(a.grandChampionNumber),
          a.legsCount,
          a.cageLocation,
          a.breederName,
          a.ownerName,
          a.soldDateIso || '',
          a.deceasedDateIso || '',
          a.notes,
        ];
      });
      const animalsCsv = buildCsvDocument(animalHeaders, animalRows);

      const scopedBreedings = snapshot.breedings.filter(
        (b) => !scopedSpecies || isSameSpecies(b.species, scopedSpecies)
      );
      const breedingHeaders = [
        'Breeding_ID',
        'Species',
        'Sire_ID',
        'Sire',
        'Dam_ID',
        'Dam',
        'Bred_Date',
        'Expected_Due_Date',
        'Actual_Birth_Date',
        'Status',
        'Live_Count',
        'Stillborn_Count',
        'Weaned_Count',
        'Notes',
      ];
      const breedingRows = scopedBreedings.map((b) => {
        const sire = b.sireId ? animalById.get(b.sireId) : undefined;
        const dam = b.damId ? animalById.get(b.damId) : undefined;
        return [
          b.id,
          b.species,
          b.sireId,
          sire?.name || b.sireName,
          b.damId,
          dam?.name || b.damName,
          b.bredDateIso,
          b.expectedDueDateIso,
          b.actualBirthDateIso,
          b.status,
          b.liveCount,
          b.stillbornCount,
          b.weanedCount,
          b.notes,
        ];
      });
      const breedingsCsv = buildCsvDocument(breedingHeaders, breedingRows);

      const weightLogs = snapshot.careLogs.filter(
        (l) =>
          (l.type === 'Weight Check' || l.weightGrams > 0) &&
          (!scopedSpecies || isSameSpecies(l.species, scopedSpecies))
      );
      const weightHeaders = [
        'Species',
        'Animal_ID',
        'Primary_Tag',
        'Name',
        'Weigh_Date',
        'Weight',
        'Weight_Unit',
        'Stage',
        'Notes',
      ];
      const weightRows = weightLogs.map((l) => {
        const animal = animalById.get(l.animalId);
        return [
          l.species,
          l.animalId,
          animal?.tattoo || l.animalId,
          animal?.name || '',
          l.dateIso,
          l.weightGrams > 0 ? String(l.weightGrams) : '',
          l.weightGrams > 0 ? 'g' : '',
          l.title || 'Weight Check',
          l.notes,
        ];
      });
      const weightsCsv = buildCsvDocument(weightHeaders, weightRows);

      const pedigreeHeaders = [
        'Species',
        'Animal_ID',
        'Primary_Tag',
        'Name',
        'Sire_ID',
        'Sire_Tag',
        'Sire_Name',
        'Dam_ID',
        'Dam_Tag',
        'Dam_Name',
        'Paternal_Grandsire',
        'Paternal_Granddam',
        'Maternal_Grandsire',
        'Maternal_Granddam',
      ];
      const pedigreeRows = scopedAnimals
        .filter((a) => Boolean(a.sireId || a.damId))
        .map((a) => {
          const sire = a.sireId ? animalById.get(a.sireId) : undefined;
          const dam = a.damId ? animalById.get(a.damId) : undefined;
          const pgs = sire?.sireId ? animalById.get(sire.sireId) : undefined;
          const pgd = sire?.damId ? animalById.get(sire.damId) : undefined;
          const mgs = dam?.sireId ? animalById.get(dam.sireId) : undefined;
          const mgd = dam?.damId ? animalById.get(dam.damId) : undefined;
          return [
            a.species,
            a.id,
            a.tattoo || a.id,
            a.name,
            sire?.id || a.sireId || '',
            sire?.tattoo || '',
            sire?.name || '',
            dam?.id || a.damId || '',
            dam?.tattoo || '',
            dam?.name || '',
            pgs?.name || pgs?.tattoo || '',
            pgd?.name || pgd?.tattoo || '',
            mgs?.name || mgs?.tattoo || '',
            mgd?.name || mgd?.tattoo || '',
          ];
        });
      const pedigreeLinksCsv = buildCsvDocument(pedigreeHeaders, pedigreeRows);

      const zipBytes = zipSync(
        {
          'animals.csv': strToU8(animalsCsv),
          'breedings.csv': strToU8(breedingsCsv),
          'weights.csv': strToU8(weightsCsv),
          'pedigree_links.csv': strToU8(pedigreeLinksCsv),
        },
        { level: 6 }
      );

      const workspaceSlug = sanitizeFileSlug(snapshot.settings.workspaceName, 'pedigree');
      const scopeSlug = scopedSpecies ? `-${sanitizeFileSlug(scopedSpecies, 'species')}` : '';
      const filename = `${workspaceSlug}${scopeSlug}-herdboss-transfer-${getLocalDateSlug()}.zip`;
      const totalRecords = scopedAnimals.length + scopedBreedings.length + weightLogs.length;

      return {
        exporterId: 'herdboss-transfer-bundle',
        filename,
        mimeType: 'application/zip',
        content: '',
        binaryContent: zipBytes,
        recordCount: totalRecords,
        summary: `Exported HerdBoss 4-table .ZIP file (${filename}): ${scopedAnimals.length} animals, ${scopedBreedings.length} breedings, ${weightLogs.length} weight logs, and ${pedigreeRows.length} pedigree link rows.`,
        warnings:
          scopedAnimals.length === 0
            ? ['Archive built cleanly with headers only because zero animals matched the active scope.']
            : [],
      };
    },
  },
  {
    id: 'single-animal-transfer-file',
    name: 'Animal Transfer File',
    formatExtension: '.JSON',
    category: 'external_schema',
    targetPlatform: 'Email / OS share sheet',
    scopeMode: 'single_animal',
    supportsSpeciesFilter: true,
    status: 'ready',
    description: 'One animal: record, ARBA number, pedigree links, photos, tasks, care.',
    compatibilityNote: 'Opens with Merge (.JSON).',
    exportPayload(context: ExporterExecutionContext): ExportedArtifactPayload {
      const { snapshot, animalId } = context;
      const subject = snapshot.animals.find((a) => a.id === animalId);
      if (!subject) throw new Error('Select an animal to export a single-animal transfer file.');
      const filename = `${sanitizeFileSlug(snapshot.settings.workspaceName, 'pedigree')}-${sanitizeFileSlug(subject.tattoo || subject.name || subject.id, 'animal')}-transfer-${getLocalDateSlug()}.json`;
      return {
        exporterId: 'single-animal-transfer-file',
        filename,
        mimeType: 'application/json;charset=utf-8',
        content: buildSingleAnimalTransferJson(snapshot, subject.id),
        recordCount: 1,
        summary: `Prepared the animal transfer file (${filename}) for ${subject.name}.`,
        warnings: [],
      };
    },
  },
  {
    id: 'registry-worksheet-csv',
    name: 'Breed Registry & Show Worksheets',
    formatExtension: '.CSV',
    category: 'external_schema',
    targetPlatform: 'ARBA / ADGA / Custom Registry Forms',
    scopeMode: 'species_required',
    supportsSpeciesFilter: true,
    status: 'ready',
    description: 'Per-species worksheet for registration forms and show entries.',
    compatibilityNote: 'RFC-4180 UTF-8 BOM CSV with ID, Reg #, GC #, Show Legs and 3-gen Reg #s.',
    schemaFields: ['ID', 'Reg #', 'Show Legs / GC'],
    exportPayload(context: ExporterExecutionContext): ExportedArtifactPayload {
      const { snapshot, speciesName } = context;
      const targetSpecies =
        speciesName?.trim() ||
        snapshot.settings.defaultSpecies ||
        snapshot.speciesProfiles[0]?.name ||
        'Rabbit';

      const sp = resolveSpeciesProfile(targetSpecies, snapshot.speciesProfiles);
      const unit = resolveSpeciesWeightUnit(sp, snapshot.settings);
      const herdMap = buildSpeciesHerdMap(snapshot.animals, targetSpecies);

      const animalById = new Map<string, Animal>();
      for (const a of snapshot.animals) {
        if (a.id) animalById.set(a.id, a);
      }

      const scopedAnimals = snapshot.animals
        .filter((a) => isSameSpecies(a.species, targetSpecies))
        .slice()
        .sort((a, b) => {
          const archDiff = (isAnimalArchived(a) ? 1 : 0) - (isAnimalArchived(b) ? 1 : 0);
          if (archDiff !== 0) return archDiff;
          return a.name.localeCompare(b.name) || a.tattoo.localeCompare(b.tattoo);
        });

      const formatAncestorSummary = (anc: Animal | undefined): string => {
        if (!anc) return '';
        const parts: string[] = [];
        if (anc.name) parts.push(anc.name);
        if (anc.tattoo) parts.push(`Ear: ${anc.tattoo}`);
        if (anc.registrationNumber) parts.push(`Reg: ${anc.registrationNumber}`);
        return parts.join(' | ');
      };

      const headers = [
        'Species',
        'Ear_Tattoo',
        'Name',
        'Breed',
        'Variety',
        'Sex',
        'Birth_Date',
        'Weight',
        'Registration_No',
        'Grand_Champion_No',
        'Show_Legs',
        'Sire_Name',
        'Sire_Tattoo',
        'Sire_Reg_No',
        'Dam_Name',
        'Dam_Tattoo',
        'Dam_Reg_No',
        'Gen3_Pat_Grandsire',
        'Gen3_Pat_Granddam',
        'Gen3_Mat_Grandsire',
        'Gen3_Mat_Granddam',
        'Genotype',
        'Carrier_Disclosures',
        'Breeder',
        'Owner_Name',
        'Status',
      ];

      const rows = scopedAnimals.map((a) => {
        const sire = a.sireId ? animalById.get(a.sireId) : undefined;
        const dam = a.damId ? animalById.get(a.damId) : undefined;
        const pgs = sire?.sireId ? animalById.get(sire.sireId) : undefined;
        const pgd = sire?.damId ? animalById.get(sire.damId) : undefined;
        const mgs = dam?.sireId ? animalById.get(dam.sireId) : undefined;
        const mgd = dam?.damId ? animalById.get(dam.damId) : undefined;

        const carriers = getAnimalCarrierDisclosures(a);
        const lineage = analyzeAnimalCarrierLineage(a, herdMap);
        const carrierNotes = [
          ...carriers.confirmed.map((t) => `Confirmed: ${t}`),
          ...carriers.suspected.map((t) => `Suspected: ${t}`),
          ...carriers.cleared.map((c) => `Cleared: ${c.trait} (${formatClearedProofBadge(c)})`),
          ...lineage.lineagePotential.map(
            (l) => `Lineage Potential: ${l.trait} (${l.viaBranches.join('/')})`
          ),
        ].join('; ');

        const breederContact = [
          a.breederName || snapshot.settings.breederName || '',
          snapshot.settings.workspaceName || '',
        ]
          .filter(Boolean)
          .join(' — ');

        // Read the newest remaining weigh-in so a deleted weigh-in cannot leave a stale weight.
        const worksheetWeightGrams = latestWeighInWeightGrams(snapshot.careLogs || [], a.id);

        return [
          a.species,
          a.tattoo,
          a.name,
          a.breed,
          a.variety,
          formatSexForSpecies(a.sex, sp),
          a.birthDateIso,
          worksheetWeightGrams > 0 ? formatWeight(worksheetWeightGrams, unit) : '',
          a.registrationNumber,
          formatGrandChampionNumber(a.grandChampionNumber),
          a.legsCount,
          sire?.name || '',
          sire?.tattoo || '',
          sire?.registrationNumber || '',
          dam?.name || '',
          dam?.tattoo || '',
          dam?.registrationNumber || '',
          formatAncestorSummary(pgs),
          formatAncestorSummary(pgd),
          formatAncestorSummary(mgs),
          formatAncestorSummary(mgd),
          a.genotypeRaw || formatGenotypeArray(a.genotype),
          carrierNotes,
          breederContact,
          a.ownerName,
          a.status,
        ];
      });

      const content = buildCsvDocument(headers, rows);
      const workspaceSlug = sanitizeFileSlug(snapshot.settings.workspaceName, 'pedigree');
      const spSlug = sanitizeFileSlug(targetSpecies, 'species');
      const filename = `${workspaceSlug}-${spSlug}-registry-worksheet-${getLocalDateSlug()}.csv`;

      return {
        exporterId: 'registry-worksheet-csv',
        filename,
        mimeType: 'text/csv;charset=utf-8',
        content,
        recordCount: scopedAnimals.length,
        summary: `Exported ${scopedAnimals.length} ${targetSpecies} registration/show worksheet row(s) to ${filename}.`,
        warnings:
          scopedAnimals.length === 0
            ? [`Zero ${targetSpecies} records found — exported header template only.`]
            : [],
      };
    },
  },
  {
    id: 'evans-xml',
    name: 'Evans XML export',
    formatExtension: '.XML',
    category: 'external_schema',
    targetPlatform: 'ExportedData XML',
    scopeMode: 'species_required',
    supportsSpeciesFilter: true,
    status: 'ready',
    description: 'Writes the ExportedData XML shape the Evans XML import reads, one species per file.',
    compatibilityNote: 'Animals only: the other eight sections are written empty. Re-imports through the Evans XML export entry.',
    schemaFields: ['ExportedData', 'Header', 'Animals'],
    exportPayload(context: ExporterExecutionContext): ExportedArtifactPayload {
      const { snapshot, speciesName } = context;
      const targetSpecies =
        speciesName?.trim() ||
        snapshot.settings.defaultSpecies ||
        snapshot.speciesProfiles[0]?.name ||
        '';
      if (!targetSpecies) {
        throw new Error('Choose a species before exporting Evans XML. This workspace has no species yet.');
      }
      const scopedAnimals = snapshot.animals.filter(
        (a) => !a.deletedAtIso && isSameSpecies(a.species, targetSpecies)
      );
      const content = buildEvansXml(snapshot, { speciesName: targetSpecies });
      const workspaceSlug = sanitizeFileSlug(snapshot.settings.workspaceName, 'pedigree');
      const spSlug = sanitizeFileSlug(targetSpecies, 'species');
      const filename = `${workspaceSlug}-${spSlug}-evans-${getLocalDateSlug()}.xml`;

      return {
        exporterId: 'evans-xml',
        filename,
        mimeType: 'application/xml;charset=utf-8',
        content,
        recordCount: scopedAnimals.length,
        summary: `Exported ${scopedAnimals.length} ${targetSpecies} animal record(s) to ${filename} in the Evans XML shape.`,
        warnings:
          scopedAnimals.length === 0
            ? [`Zero ${targetSpecies} records found — exported an empty Evans XML file.`]
            : [],
      };
    },
  },
  ];
}
