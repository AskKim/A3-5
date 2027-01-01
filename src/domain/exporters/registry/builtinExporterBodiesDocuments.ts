/**
 * PART 1 — FOR HUMANS: Built-in spreadsheet, pedigree document, report and calendar exporter bodies.
 * PART 2 — FOR AI / DEVELOPERS: Spreadsheet, pedigree document, report and calendar exporter bodies split from `builtinExporterBodies.ts`.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { buildHandoverPackZip } from '../../handoverPack';
import {
  buildBinderFileName,
  buildDefaultBinderOptions,
  generateSpeciesBinderHtml,
} from '../../binder';
import { buildBreederShowcaseResult } from '../../breederShowcase';
import { buildIcsCalendarForTasks } from '@askkim/pedigree-calendar/calendarExport';
import {
  buildCleanCsvExportFileName,
  exportAnimalsCsv,
  exportBreedingsCsv,
  exportTasksCsv,
} from '../../csvExport';
import {
  isSameSpecies,
  normalizeDefaultPedigreeGenerations,
  normalizePedigreeGenerationDepth,
  selectOpenTasks,
} from '../../models';
import {
  buildShareablePedigreeCardFileName,
  generateShareablePedigreeCardHtml,
} from '../../shareablePedigreeCard';
import {
  buildPdfReadyWorkspaceSnapshot,
  buildFormalPedigreeFileName,
  generateFormalPedigreeHtml,
} from '../../syncAndExports';
import type {
  ExportedArtifactPayload,
  ExporterExecutionContext,
  ExternalExporterDescriptor,
} from '../exporterTypes';
import { getLocalDateSlug } from './shared';

export function buildBuiltinExporterDocuments(
  sanitizeFileSlug: (value: string, fallback?: string, maxLength?: number) => string
): readonly ExternalExporterDescriptor[] {
  return [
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
        snapshot.animalPhotos ?? [],
        snapshot.shows ?? [],
        snapshot.careLogs ?? []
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
    // Card badge shows the format; the heading names no format this exporter cannot make.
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
      const { snapshot, animalId, generations, speciesName } = context;
      const subject =
        snapshot.animals.find((a) => a.id === animalId) ||
        (speciesName
          ? snapshot.animals.find((a) => isSameSpecies(a.species, speciesName))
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
      const { snapshot, animalId, generations, appBaseUrl, speciesName } = context;
      const subject =
        snapshot.animals.find((a) => a.id === animalId) ||
        (speciesName
          ? snapshot.animals.find((a) => isSameSpecies(a.species, speciesName))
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
        warnings: generated.warnings,
      };
    },
  },
  ];
}
