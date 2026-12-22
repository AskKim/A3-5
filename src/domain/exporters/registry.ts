/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The list of available export formats, so a new one can be added without changing the screens.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Central Non-Native & Extensible External Exporter Registry (`src/domain/exporters/registry.ts`).
 *
 * Mirrors `src/domain/importers/registry.ts` so every non-native format or future external platform
 * schema (CSV spreadsheets, Printable Binders, Report DTO JSON, .ICS calendars, and future HerdBoss /
 * Kintracs / Registry CSV schemas) registers in one declarative structure with zero UI rewrite.
 *
 * The Evans XML export writes the `ExportedData` XML shape its reader reads; it sits behind the
 * hidden `evans` module, so the keeper build shows the card to nobody until a real Evans XML export
 * proves the round trip. The `.XPEDX` flat file is not read or written here.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with zero browser DOM (`window`, `document`, `File`, `Blob`) dependencies.
 */

import { buildHandoverPackZip } from '../handoverPack';
import { strToU8, zipSync } from 'fflate';
import {
  buildBinderFileName,
  buildDefaultBinderOptions,
  generateSpeciesBinderHtml,
} from '../binder';
import { buildBreederShowcaseResult } from '../breederShowcase';
import { slugifySegment as sanitizeFileSlug } from '../inputSanitization';
import { buildIcsCalendarForTasks } from '../calendarExport';
import {
  analyzeAnimalCarrierLineage,
  formatClearedProofBadge,
  getAnimalCarrierDisclosures,
} from '../carrierGenetics';
import {
  buildCleanCsvExportFileName,
  escapeCsvCell,
  exportAnimalsCsv,
  exportBreedingsCsv,
  exportTasksCsv,
  UTF8_BOM,
} from '../csvExport';
import { formatGenotypeArray } from '../geneticsEngine';
import { formatGrandChampionNumber } from '../grandChampionLabel';
import {
  Animal,
  formatSexForSpecies,
  formatWeight,
  isAnimalArchived,
  isSameSpecies,
  normalizeDefaultPedigreeGenerations,
  normalizePedigreeGenerationDepth,
  resolveSpeciesProfile,
  resolveSpeciesWeightUnit,
  selectOpenTasks,
  todayDateIso,
} from '../models';
import { buildSpeciesHerdMap } from '../pedigreeCalculator';
import {
  buildShareablePedigreeCardFileName,
  generateShareablePedigreeCardHtml,
} from '../shareablePedigreeCard';
import {
  buildPdfReadyWorkspaceSnapshot,
  buildFormalPedigreeFileName,
  generateFormalPedigreeHtml,
  buildSingleAnimalTransferJson,
} from '../syncAndExports';
import { buildEvansXml } from '../importers/evans/evansWriter';
import { buildGenericExporterCatalog,
  createGenericExporterRegistry,
} from '@engine/primitives/genericRegistries';
import type {
  ExportedArtifactPayload,
  ExporterExecutionContext,
  ExternalExporterDescriptor,
} from './exporterTypes';

function getLocalDateSlug(): string {
  // The date a keeper sees on the file is the keeper's own calendar day, the same `todayDateIso()`
  // backups and printed documents use. It was `nowIsoUtc().slice(0, 10)`, which named tomorrow's
  // file after 6 PM Central.
  return todayDateIso();
}

function buildCsvDocument(headers: readonly string[], rows: readonly (readonly unknown[])[]): string {
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return `${UTF8_BOM}${lines.join('\r\n')}`;
}

export const BUILTIN_NON_NATIVE_EXPORTERS: readonly ExternalExporterDescriptor[] = [
  {
    id: 'clean-csv',
    name: 'Herd',
    formatExtension: '.CSV',
    category: 'spreadsheet',
    targetPlatform: 'Excel / Google Sheets / LibreOffice',
    scopeMode: 'all_or_species',
    supportsSpeciesFilter: true,
    status: 'ready',
    description: 'RFC-4180 UTF-8 BOM herd roster with sire/dam names, weights, COI and carriers.',
    compatibilityNote: 'Escapes spreadsheet formula prefixes; signs and photo names survive.',
    schemaFields: ['Species', 'ID'],
    exportPayload(context: ExporterExecutionContext): ExportedArtifactPayload {
      const { snapshot, speciesName } = context;
      const scopedSpecies = speciesName?.trim() || undefined;
      const scopedAnimals = scopedSpecies
        ? snapshot.animals.filter((a) => isSameSpecies(a.species, scopedSpecies))
        : snapshot.animals;
      const filename = buildCleanCsvExportFileName(
        snapshot.settings.workspaceName,
        scopedSpecies,
        getLocalDateSlug()
      );
      const content = exportAnimalsCsv(
        snapshot.animals,
        snapshot.speciesProfiles,
        snapshot.settings,
        scopedSpecies,
        snapshot.animalPhotos ?? []
      );
      return {
        exporterId: 'clean-csv',
        filename,
        mimeType: 'text/csv;charset=utf-8',
        content,
        recordCount: scopedAnimals.length,
        summary: `Exported ${scopedAnimals.length} ${
          scopedSpecies ? `${scopedSpecies} ` : ''
        }animal record(s) to ${filename} with resolved parent names & tattoos.`,
        warnings:
          scopedAnimals.length === 0
            ? ['Header row exported cleanly, though zero animals matched the current scope.']
            : [],
      };
    },
  },
  {
    id: 'kindling-records-csv',
    name: 'Litter Records Spreadsheet',
    formatExtension: '.CSV',
    category: 'spreadsheet',
    targetPlatform: 'Excel / Google Sheets / LibreOffice',
    scopeMode: 'all_or_species',
    supportsSpeciesFilter: true,
    status: 'ready',
    description: 'One row per litter: dam, sire, dates, kit counts, status and notes.',
    compatibilityNote: 'Same RFC-4180 quoting and UTF-8 BOM as the herd roster.',
    schemaFields: ['Species', 'Sire / Dam', 'Dates'],
    exportPayload(context: ExporterExecutionContext): ExportedArtifactPayload {
      const { snapshot, speciesName } = context;
      const scopedSpecies = speciesName?.trim() || undefined;
      const litterCount = snapshot.breedings.filter(
        (b) => !scopedSpecies || isSameSpecies(b.species, scopedSpecies)
      ).length;
      if (litterCount === 0) {
        throw new Error(
          scopedSpecies
            ? `Nothing to export: no litters for ${scopedSpecies} yet.`
            : 'Nothing to export: this herd has no litters yet.'
        );
      }
      const content = exportBreedingsCsv(snapshot.breedings, scopedSpecies);
      const filename = `${sanitizeFileSlug(
        snapshot.settings.workspaceName,
        'workspace'
      )}-kindling-${getLocalDateSlug()}.csv`;
      return {
        exporterId: 'kindling-records-csv',
        filename,
        mimeType: 'text/csv;charset=utf-8',
        content,
        recordCount: litterCount,
        summary: `Exported the kindling history to ${filename}.`,
        warnings: [],
      };
    },
  },
  {
    id: 'tasks-csv',
    name: 'Task List Spreadsheet',
    formatExtension: '.CSV',
    category: 'spreadsheet',
    targetPlatform: 'Excel / Google Sheets / LibreOffice',
    scopeMode: 'all_or_species',
    supportsSpeciesFilter: true,
    status: 'ready',
    description: 'One row per task: due date, status and linked animal or breeding.',
    compatibilityNote: 'RFC-4180 and UTF-8 BOM like the herd roster; not a backup.',
    schemaFields: ['Species', 'Title & Category', 'Due Date'],
    exportPayload(context: ExporterExecutionContext): ExportedArtifactPayload {
      const { snapshot, speciesName } = context;
      const scopedSpecies = speciesName?.trim() || undefined;
      const taskCount = snapshot.tasks.filter(
        (task) => !scopedSpecies || isSameSpecies(task.species, scopedSpecies)
      ).length;
      if (taskCount === 0) {
        throw new Error(
          scopedSpecies
            ? `Nothing to export: no tasks for ${scopedSpecies} yet.`
            : 'Nothing to export: this herd has no tasks yet.'
        );
      }
      const content = exportTasksCsv(snapshot.tasks, scopedSpecies);
      const filename = `${sanitizeFileSlug(
        snapshot.settings.workspaceName,
        'workspace'
      )}-tasks-${getLocalDateSlug()}.csv`;
      return {
        exporterId: 'tasks-csv',
        filename,
        mimeType: 'text/csv;charset=utf-8',
        content,
        recordCount: taskCount,
        summary: `Exported ${taskCount} task record(s) to ${filename}.`,
        warnings: [],
      };
    },
  },
  {
    id: 'handover-pack',
    name: 'Handover Pack',
    formatExtension: '.ZIP',
    category: 'spreadsheet',
    targetPlatform: 'Any device / email / archive',
    scopeMode: 'all_or_species',
    supportsSpeciesFilter: true,
    status: 'ready',
    description: 'One download a breeder can keep or send: the herd spreadsheet, the kindling spreadsheet and a README naming each one.',
    compatibilityNote: 'Same two CSVs as the single cards, zipped; the README is plain text. Spreadsheets only: to restore your herd later, use a backup.',
    schemaFields: ['herd.csv', 'kindling.csv', 'README.txt'],
    exportPayload(context: ExporterExecutionContext): ExportedArtifactPayload {
      const { snapshot, speciesName } = context;
      const { bytes, animalCount, litterCount } = buildHandoverPackZip(snapshot, speciesName);
      const workspaceSlug = sanitizeFileSlug(snapshot.settings.workspaceName, 'workspace');
      const scopeSlug = speciesName?.trim() ? `-${sanitizeFileSlug(speciesName, 'species')}` : '';
      const filename = `${workspaceSlug}${scopeSlug}-handover-${getLocalDateSlug()}.zip`;
      return {
        exporterId: 'handover-pack',
        filename,
        mimeType: 'application/zip',
        content: '',
        binaryContent: bytes,
        recordCount: animalCount + litterCount,
        summary: `Handover pack (${filename}): ${animalCount} animals, ${litterCount} litters and a README.`,
        warnings: [],
      };
    },
  },
  {
    id: 'formal-pedigree-htm',
    // The card shows its format once, in the badge (`.HTM`), and the button names the file it writes.
    // PDF is not a file this exporter makes — the browser's print dialog makes it — so the heading
    // does not name one. `src/domain/__tests__/exporterLabelsMatchFiles.test.ts` holds that rule.
    name: 'Formal Pedigree',
    formatExtension: '.HTM',
    category: 'pedigree_document',
    targetPlatform: 'Browser / Print PDF',
    scopeMode: 'single_animal',
    supportsSpeciesFilter: true,
    status: 'ready',
    description: 'Multi-generation .HTM pedigree certificate for print and registry submission.',
    compatibilityNote: 'Embeds optional photo and Breeder Certification signature block.',
    schemaFields: ['Ancestor Matrix', 'Wright COI %'],
    exportPayload(context: ExporterExecutionContext): ExportedArtifactPayload {
      const { snapshot, animalId, generations } = context;
      const subject =
        snapshot.animals.find((a) => a.id === animalId) ||
        (context.speciesName
          ? snapshot.animals.find((a) => isSameSpecies(a.species, context.speciesName!))
          : snapshot.animals[0]);

      if (!subject) {
        throw new Error('Select an animal to export a formal .HTM pedigree.');
      }

      const depth = normalizePedigreeGenerationDepth(
        generations ?? snapshot.settings.defaultGenerations,
        3
      );

      const primaryPhoto = (snapshot.animalPhotos ?? [])
        .filter((p) => p.animalId === subject.id)
        .sort((a, b) => (a.isPrimary === b.isPrimary ? a.sortOrder - b.sortOrder : a.isPrimary ? -1 : 1))[0];

      const html = generateFormalPedigreeHtml(
        subject,
        snapshot.animals,
        snapshot.speciesProfiles,
        snapshot.settings,
        depth,
        snapshot.settings.includePhotoOnPedigree !== false
          ? primaryPhoto?.dataUrl || primaryPhoto?.thumbnailDataUrl
          : undefined,
        {
          shows: snapshot.shows,
          careLogs: snapshot.careLogs,
        }
      );

      const filename = buildFormalPedigreeFileName(subject, depth);
      return {
        exporterId: 'formal-pedigree-htm',
        filename,
        mimeType: 'text/html;charset=utf-8',
        content: html,
        recordCount: 1,
        summary: `Exported ${depth}-generation formal .HTM pedigree for ${subject.name}${
          subject.tattoo ? ` (${subject.tattoo})` : ''
        }.`,
        warnings: [],
      };
    },
  },
  {
    id: 'shareable-pedigree-card',
    name: 'Shareable Pedigree Card',
    formatExtension: '.HTML',
    category: 'pedigree_document',
    targetPlatform: 'Mobile Browser / Messaging / Buyer Packet',
    scopeMode: 'single_animal',
    supportsSpeciesFilter: true,
    status: 'ready',
    description: 'Mobile-first HTML summary card: COI, honors, 3-gen tree and optional deeper lineage.',
    compatibilityNote:
      'Zero external scripts; embeds optional portrait and logo. This .HTML file carries the pedigree.',
    schemaFields: ['Optional App Link QR (no pedigree)'],
    exportPayload(context: ExporterExecutionContext): ExportedArtifactPayload {
      const { snapshot, animalId, generations, appBaseUrl } = context;
      const subject =
        snapshot.animals.find((a) => a.id === animalId) ||
        (context.speciesName
          ? snapshot.animals.find((a) => isSameSpecies(a.species, context.speciesName!))
          : snapshot.animals[0]);

      if (!subject) {
        throw new Error('Select an animal to export a Shareable Pedigree Card.');
      }

      const depth = normalizePedigreeGenerationDepth(
        generations ?? snapshot.settings.defaultGenerations,
        3
      );

      const primaryPhoto = (snapshot.animalPhotos ?? [])
        .filter((p) => p.animalId === subject.id)
        .sort((a, b) => (a.isPrimary === b.isPrimary ? a.sortOrder - b.sortOrder : a.isPrimary ? -1 : 1))[0];

      const html = generateShareablePedigreeCardHtml(
        subject,
        snapshot.animals,
        snapshot.speciesProfiles,
        snapshot.settings,
        depth,
        snapshot.settings.includePhotoOnPedigree !== false
          ? primaryPhoto?.dataUrl || primaryPhoto?.thumbnailDataUrl
          : undefined,
        {
          shows: snapshot.shows,
          careLogs: snapshot.careLogs,
          appBaseUrl,
          includeQrCode: Boolean(appBaseUrl),
        }
      );

      const filename = buildShareablePedigreeCardFileName(subject);
      return {
        exporterId: 'shareable-pedigree-card',
        filename,
        mimeType: 'text/html;charset=utf-8',
        content: html,
        recordCount: 1,
        summary: `Exported lightweight ${depth}-gen Shareable Pedigree Card (${filename}) for ${subject.name}.`,
        warnings: [],
      };
    },
  },
  {
    id: 'breeder-showcase-html',
    name: 'Zero-Server Breeder Showcase & For-Sale Catalog',
    formatExtension: '.HTML',
    category: 'pedigree_document',
    targetPlatform: 'Static Web Hosting / Buyer Catalog / Stock Sheet',
    scopeMode: 'all_or_species',
    supportsSpeciesFilter: true,
    status: 'ready',
    description: 'Static HTML showcase and buyer sheet for For Sale animals.',
    compatibilityNote: 'No server or CDN needed; host anywhere or share offline.',
    schemaFields: ['For-Sale Filter', 'Embedded Portraits'],
    exportPayload(context: ExporterExecutionContext): ExportedArtifactPayload {
      const { snapshot, speciesName, appBaseUrl } = context;
      const scopedSpecies = speciesName?.trim() || undefined;
      const res = buildBreederShowcaseResult(snapshot, {
        speciesName: scopedSpecies,
        includePhotos: true,
        includePedigreeSummary: true,
        includeContactInfo: true,
        appBaseUrl,
        includeQrCode: Boolean(appBaseUrl),
      });

      const warnings = [...res.activeWithdrawalWarnings];
      if (res.animalCount === 0) {
        warnings.push(
          scopedSpecies
            ? `No ${scopedSpecies} records are currently marked Available For Sale — exported an empty storefront template.`
            : 'No animals are currently marked Available For Sale — exported an empty storefront template.'
        );
      }

      return {
        exporterId: 'breeder-showcase-html',
        filename: res.filename,
        mimeType: 'text/html;charset=utf-8',
        content: res.html,
        recordCount: res.animalCount,
        summary:
          res.animalCount > 0
            ? `Exported zero-server For-Sale Showcase (${res.filename}) featuring ${res.animalCount} animal${res.animalCount === 1 ? '' : 's'}${res.reservedCount > 0 ? ` (${res.reservedCount} on hold/reserved)` : ''}.`
            : `Exported Breeder Showcase template (${res.filename}) — mark animals "For Sale" in Herd to populate listings.`,
        warnings,
      };
    },
  },
  {
    id: 'binder-htm',
    name: 'Printable Binder',
    formatExtension: '.HTM',
    category: 'pedigree_document',
    targetPlatform: 'Offline Browser / Print-to-PDF Herd Book',
    scopeMode: 'species_required',
    supportsSpeciesFilter: true,
    status: 'ready',
    description: 'Per-species offline HTML reference book: herd sheets, pedigrees, breedings, shows.',
    compatibilityNote: 'Scoped to one species so terms, schedules and units stay consistent.',
    schemaFields: ['Cover & TOC', 'Animal Cards & Photos'],
    exportPayload(context: ExporterExecutionContext): ExportedArtifactPayload {
      const { snapshot, speciesName, includeArchived, generations } = context;
      const targetSpecies =
        speciesName?.trim() ||
        snapshot.settings.defaultSpecies ||
        snapshot.speciesProfiles[0]?.name ||
        'Rabbit';

      const binderGenerations = normalizeDefaultPedigreeGenerations(
        generations ?? snapshot.settings.defaultGenerations,
        3
      );
      const options = buildDefaultBinderOptions(snapshot.settings, {
        includeArchived: Boolean(includeArchived),
        generations: binderGenerations,
      });
      const html = generateSpeciesBinderHtml(snapshot, targetSpecies, options);
      const filename = buildBinderFileName(
        snapshot.settings.workspaceName,
        targetSpecies,
        getLocalDateSlug()
      );
      const speciesAnimalCount = snapshot.animals.filter((a) =>
        isSameSpecies(a.species, targetSpecies)
      ).length;

      return {
        exporterId: 'binder-htm',
        filename,
        mimeType: 'text/html;charset=utf-8',
        content: html,
        recordCount: speciesAnimalCount,
        summary: `Exported ${targetSpecies} Binder (${filename}) covering ${speciesAnimalCount} ${targetSpecies} record(s).`,
        warnings:
          speciesAnimalCount === 0
            ? [`No ${targetSpecies} animals found yet — exported an empty species binder shell.`]
            : [],
      };
    },
  },
  {
    id: 'pdf-report-dto-json',
    name: 'Normalized Species Report DTO',
    formatExtension: '.JSON',
    category: 'report_dto',
    targetPlatform: 'Custom Report Pipelines / Audit Spreadsheets / Print Tools',
    scopeMode: 'all_or_species',
    supportsSpeciesFilter: true,
    status: 'ready',
    description: 'Flat JSON report with weights, COI, carriers and sire/dam summaries.',
    compatibilityNote: 'For reports and print pipelines, not for restore.',
    schemaFields: ['workspaceName', 'Animal Rows'],
    exportPayload(context: ExporterExecutionContext): ExportedArtifactPayload {
      const { snapshot, speciesName } = context;
      const scopedSpecies = speciesName?.trim() || undefined;
      const dto = buildPdfReadyWorkspaceSnapshot(snapshot, scopedSpecies);
      const slug = scopedSpecies
        ? `workspace-report-${sanitizeFileSlug(scopedSpecies, 'species')}-${getLocalDateSlug()}.json`
        : `workspace-report-all-species-${getLocalDateSlug()}.json`;

      return {
        exporterId: 'pdf-report-dto-json',
        filename: slug,
        mimeType: 'application/json;charset=utf-8',
        content: JSON.stringify(dto, null, 2),
        recordCount: dto.totalAnimals,
        summary: `Exported ${dto.totalAnimals} normalized report DTO record(s) to ${slug}.`,
        warnings: [],
      };
    },
  },
  {
    id: 'calendar-ics',
    name: 'Tasks & Breeding Calendar',
    formatExtension: '.ICS',
    category: 'calendar',
    targetPlatform: 'Apple Calendar / Outlook / Thunderbird / Google Import',
    scopeMode: 'open_tasks',
    supportsSpeciesFilter: true,
    status: 'ready',
    description: 'RFC-5545 .ics feed of open dated tasks, due dates and reminders.',
    compatibilityNote: 'Offline export with VALARM reminders and stable UIDs.',
    schemaFields: ['VCALENDAR 2.0'],
    exportPayload(context: ExporterExecutionContext): ExportedArtifactPayload {
      const { snapshot, speciesName, appBaseUrl } = context;
      const scopedSpecies = speciesName?.trim() || undefined;
      const openTasks = selectOpenTasks(snapshot.tasks, { speciesName: scopedSpecies });

      const generated = buildIcsCalendarForTasks(
        openTasks,
        snapshot.settings.calendarSync,
        snapshot.settings.workspaceName || 'The Free Pedigree Project',
        scopedSpecies ? `${sanitizeFileSlug(scopedSpecies, 'pedigree')}-tasks` : 'all-pedigree-tasks',
        {
          animals: snapshot.animals,
          breedings: snapshot.breedings,
          speciesProfiles: snapshot.speciesProfiles,
          shows: scopedSpecies
            ? snapshot.shows.filter((s) => isSameSpecies(s.species, scopedSpecies))
            : snapshot.shows,
          appBaseUrl,
        }
      );

      if (!generated) {
        throw new Error(
          `No open tasks with valid due dates found${
            scopedSpecies ? ` for ${scopedSpecies}` : ''
          }.`
        );
      }

      return {
        exporterId: 'calendar-ics',
        filename: generated.filename,
        mimeType: 'text/calendar;charset=utf-8',
        content: generated.icsContent,
        recordCount: generated.eventCount,
        summary: `Exported ${generated.eventCount} open scheduled task(s) to ${generated.filename}.`,
        warnings: [],
      };
    },
  },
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
    compatibilityNote: 'RFC-4180 UTF-8 BOM CSV with ID, Reg #, GC #, Legs and 3-gen Reg #s.',
    schemaFields: ['ID', 'Reg #', 'Legs / GC'],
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

      // Worksheet weight is a live read of the newest remaining dated weigh-in for each animal,
      // never the stored animal field, so deleting a weigh-in cannot leave a stale number.
      const latestWeighInByAnimalId = new Map<string, { dateIso: string; weightGrams: number }>();
      for (const log of snapshot.careLogs ?? []) {
        if (!log.animalId || !(log.weightGrams > 0)) continue;
        const dateIso = log.dateIso || '';
        const prev = latestWeighInByAnimalId.get(log.animalId);
        if (!prev || dateIso >= prev.dateIso) {
          latestWeighInByAnimalId.set(log.animalId, { dateIso, weightGrams: log.weightGrams });
        }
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
        'Legs_Earned',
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
        'Breeder_Contact',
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

        const worksheetWeightGrams = latestWeighInByAnimalId.get(a.id)?.weightGrams ?? 0;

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
    name: 'Evans XML Export',
    formatExtension: '.XML',
    category: 'external_schema',
    targetPlatform: 'Evans XML export',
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
        'Rabbit';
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

export const PLANNED_EXTERNAL_SCHEMA_TARGETS: readonly ExternalExporterDescriptor[] = [];

export function buildExporterCatalog(
  additionalExporters: readonly ExternalExporterDescriptor[] = []
): ExternalExporterDescriptor[] {
  return buildGenericExporterCatalog(
    BUILTIN_NON_NATIVE_EXPORTERS,
    additionalExporters,
    PLANNED_EXTERNAL_SCHEMA_TARGETS
  );
}

export const EXTERNAL_EXPORTERS: readonly ExternalExporterDescriptor[] = buildExporterCatalog();

const DEFAULT_EXPORTER_REGISTRY = createGenericExporterRegistry<
  ExporterExecutionContext,
  ExternalExporterDescriptor
>(EXTERNAL_EXPORTERS);

export function getExternalExporterById(
  id: string,
  catalog: readonly ExternalExporterDescriptor[] = EXTERNAL_EXPORTERS
): ExternalExporterDescriptor | undefined {
  if (catalog === EXTERNAL_EXPORTERS) {
    return DEFAULT_EXPORTER_REGISTRY.getById(id);
  }
  return createGenericExporterRegistry<ExporterExecutionContext, ExternalExporterDescriptor>(
    catalog
  ).getById(id);
}

export interface ExporterPluginDescriptor {
  readonly id: string;
  readonly label: string;
  readonly extensions: readonly string[];
  readonly moduleId: string;
  readonly category: ExternalExporterDescriptor['category'];
  readonly load: () => Promise<ExternalExporterDescriptor>;
}

const EXPORTER_MODULE_IDS: Readonly<Record<string, string>> = Object.freeze({
  'clean-csv': 'csv-exporter',
  'registry-worksheet-csv': 'csv-exporter',
  'kindling-records-csv': 'csv-exporter',
  'tasks-csv': 'csv-exporter',
  'handover-pack': 'csv-exporter',
  'single-animal-transfer-file': 'csv-exporter',
  'herdboss-transfer-bundle': 'herdboss',
  'evans-xml': 'evans',
  'formal-pedigree-htm': 'pedigree-print',
  'shareable-pedigree-card': 'pedigree-cards',
  'breeder-showcase-html': 'pedigree-cards',
  'binder-htm': 'binder-export',
  'pdf-report-dto-json': 'report-dto',
  'calendar-ics': 'ics-calendar',
});

export const EXPORTER_PLUGIN_DESCRIPTORS: readonly ExporterPluginDescriptor[] =
  BUILTIN_NON_NATIVE_EXPORTERS.map((entry) => ({
    id: entry.id,
    label: entry.name,
    extensions: [entry.formatExtension],
    moduleId: EXPORTER_MODULE_IDS[entry.id] ?? 'importExport',
    category: entry.category,
    load: async () => {
      const resolved = getExternalExporterById(entry.id);
      if (!resolved) {
        throw new Error(`Exporter plugin "${entry.id}" is unavailable. Pick another export format.`);
      }
      return resolved;
    },
  }));

export function getExporterPluginDescriptorById(
  id: string
): ExporterPluginDescriptor | undefined {
  return EXPORTER_PLUGIN_DESCRIPTORS.find((entry) => entry.id === id);
}

export async function loadExternalExporterById(
  id: string
): Promise<ExternalExporterDescriptor | undefined> {
  const descriptor = getExporterPluginDescriptorById(id);
  if (descriptor) {
    return descriptor.load();
  }
  return getExternalExporterById(id);
}

export async function runExternalExporterAsync(
  id: string,
  context: ExporterExecutionContext,
  catalog: readonly ExternalExporterDescriptor[] = EXTERNAL_EXPORTERS
): Promise<ExportedArtifactPayload> {
  if (catalog === EXTERNAL_EXPORTERS) {
    const loaded = await loadExternalExporterById(id);
    if (loaded?.exportPayload) {
      return loaded.exportPayload(context);
    }
  }
  return runExternalExporter(id, context, catalog);
}

export function runExternalExporter(
  id: string,
  context: ExporterExecutionContext,
  catalog: readonly ExternalExporterDescriptor[] = EXTERNAL_EXPORTERS
): ExportedArtifactPayload {
  if (catalog === EXTERNAL_EXPORTERS) {
    return DEFAULT_EXPORTER_REGISTRY.run(id, context);
  }
  return createGenericExporterRegistry<ExporterExecutionContext, ExternalExporterDescriptor>(
    catalog
  ).run(id, context);
}
