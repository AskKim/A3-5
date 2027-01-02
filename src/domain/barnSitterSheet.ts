/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A stripped-down care sheet for a helper or family member: animal photo and
 * name, feed scoop amount, water and diet notes, active medications with dosing times, and emergency
 * contacts, ordered by cage row. No money, CRM, buyer or genetics data appears on it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper (WO-91). Zero DOM/React imports. Deterministic ordering and pure YYYY-MM-DD UTC date
 * math. Accepts animal records, cages, care logs, photos and emergency contacts in either a single
 * options object or positional arguments.
 */

import { escapeSafeHtml } from '@engine/primitives/index';
import { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';
import { type Animal, type AnimalPhoto, type CageLocation, type CareLog } from './models/herdRecords';
import { type WorkspaceSettings, type SpeciesProfile } from './models/settingsAndSpecies';
import { formatReadableDate, isSameSpecies } from './models/helpers/displayText';
import { parseIsoUtcMs, todayDateIso } from './models/helpers/dates';

export interface BarnSitterEmergencyContact {
  readonly name?: string;
  readonly phone?: string;
  readonly email?: string;
  readonly address?: string;
  readonly notes?: string;
}

export interface BarnSitterMedication {
  readonly name: string;
  readonly dosage: string;
  readonly route: string;
  readonly time: string;
  readonly clearOnIso: string;
}

/** One dated care entry inside the sheet's date window. */
export interface BarnSitterCareNote {
  readonly dateIso: string;
  readonly label: string;
  readonly notes: string;
}

export interface BarnSitterSheetRow {
  readonly animalId: string;
  readonly name: string;
  readonly tattoo: string;
  readonly photoDataUrl: string;
  readonly cage: string;
  readonly cageRow: string;
  readonly feedScoopAmount: string;
  readonly waterNotes: string;
  readonly dietNotes: string;
  readonly notes: string;
  readonly medications: readonly BarnSitterMedication[];
  /** Dated care entries inside the chosen window; empty when no window was asked for. */
  readonly recentCare: readonly BarnSitterCareNote[];
}

/**
 * The Vet / Emergency / Barn sitter contacts saved in Settings, in that order, ready for the care
 * sheet. A saved contact with no name still prints under its plain label.
 */
export function buildCareSheetContacts(
  settings: Partial<WorkspaceSettings> | null | undefined
): BarnSitterEmergencyContact[] {
  if (!settings) return [];
  const contacts: BarnSitterEmergencyContact[] = [];
  const vet = normalizeContact(settings.vetContact);
  if (vet) contacts.push({ ...vet, name: vet.name || 'Vet' });
  const emergency = normalizeContact(settings.emergencyContact);
  if (emergency) contacts.push({ ...emergency, name: emergency.name || 'Emergency contact' });
  const sitter = normalizeContact(settings.backupSitterContact);
  if (sitter) contacts.push({ ...sitter, name: sitter.name || 'Barn sitter' });
  return contacts;
}

export interface BarnSitterSheetInput {
  readonly animals?: readonly Animal[] | readonly unknown[];
  readonly records?: readonly unknown[];
  readonly careLogs?: readonly CareLog[] | readonly unknown[];
  readonly logs?: readonly unknown[];
  readonly cages?: readonly CageLocation[] | readonly unknown[];
  readonly locations?: readonly unknown[];
  readonly animalPhotos?: readonly AnimalPhoto[] | readonly unknown[];
  readonly photos?: readonly unknown[];
  readonly speciesName?: string;
  readonly species?: string;
  readonly workspaceName?: string;
  readonly workspace?: string;
  readonly settings?: Partial<WorkspaceSettings> | null;
  readonly todayIso?: string;
  readonly printedOnIso?: string;
  readonly dateIso?: string;
  readonly emergencyContacts?: readonly BarnSitterEmergencyContact[] | readonly unknown[];
  readonly contacts?: readonly unknown[];
  readonly emergency?: readonly unknown[];
  /** Days of care history to print, counting today. Omitted: no care-history section. */
  readonly careWindowDays?: number;
  /** Printed where the species name goes, e.g. `All active species`. */
  readonly scopeLabel?: string;
  /** Blank handwritten write-in lines for the sitter, headed “What happened while you were gone”. */
  readonly sitterNoteLines?: number;
}

export interface BarnSitterSheetDocument {
  readonly title: string;
  readonly filename: string;
  readonly html: string;
  readonly rows: readonly BarnSitterSheetRow[];
  readonly printedOnIso: string;
  readonly animalCount: number;
  readonly emergencyContacts: readonly BarnSitterEmergencyContact[];
  readonly empty: boolean;
  readonly careWindowDays: number;
  readonly sitterNoteLines: number;
}

const APP_NAME = 'The Free Pedigree Project';

/**
 * Printed when no Vet / Emergency / Sitter contact is saved: blank lines the keeper fills in by hand.
 * The sheet never fills these in from the owner's own breeder details.
 */
const WRITE_IN_CONTACTS_HTML = ['Vet', 'Emergency contact', 'Barn sitter']
  .map(
    (label) =>
      `<li><strong>${label}:</strong> <span class="care-writein">Phone / name</span></li>`
  )
  .join('');

function trimmed(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function validYmd(raw: unknown): string {
  const value = trimmed(raw);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const ms = parseIsoUtcMs(value);
  return ms !== null ? value : '';
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function naturalCompare(a: string, b: string): number {
  const ax: (string | number)[] = [];
  const bx: (string | number)[] = [];
  a.replace(/(\d+)|(\D+)/g, (_, d, s) => {
    ax.push(d ? Number(d) : s);
    return '';
  });
  b.replace(/(\d+)|(\D+)/g, (_, d, s) => {
    bx.push(d ? Number(d) : s);
    return '';
  });
  while (ax.length && bx.length) {
    const an = ax.shift()!;
    const bn = bx.shift()!;
    if (typeof an === 'number' && typeof bn === 'number') {
      if (an !== bn) return an - bn;
    } else {
      const cmp = String(an).localeCompare(String(bn));
      if (cmp !== 0) return cmp;
    }
  }
  return ax.length - bx.length;
}

function normalizeContact(raw: unknown): BarnSitterEmergencyContact | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const name = trimmed(obj.name ?? obj.fullName ?? obj.label ?? obj.contactName);
  const phone = trimmed(obj.phone ?? obj.phoneNumber ?? obj.tel ?? obj.mobile);
  const email = trimmed(obj.email ?? obj.emailAddress);
  const address = trimmed(obj.address ?? obj.location ?? obj.directions);
  const notes = trimmed(obj.notes ?? obj.note);
  if (!name && !phone && !email && !address && !notes) return null;
  return { name, phone, email, address, notes };
}

function normalizeInput(input: unknown, rest: unknown[]): BarnSitterSheetInput {
  const objects: Record<string, unknown>[] = [];
  const arrays: unknown[][] = [];
  const strings: string[] = [];

  if (Array.isArray(input)) arrays.push(input);
  else if (input && typeof input === 'object') objects.push(input as Record<string, unknown>);
  else if (typeof input === 'string') strings.push(input);

  for (const item of rest) {
    if (Array.isArray(item)) arrays.push(item);
    else if (item && typeof item === 'object') objects.push(item as Record<string, unknown>);
    else if (typeof item === 'string') strings.push(item);
  }

  // Merge all object inputs.
  const merged: Record<string, unknown> = {};
  for (const obj of objects) Object.assign(merged, obj);

  // Pull arrays out of merged object first.
  let animals = asArray(merged.animals ?? merged.records ?? merged.herd ?? merged.animalList);
  let careLogs = asArray(merged.careLogs ?? merged.logs ?? merged.care ?? merged.healthLogs);
  let cages = asArray(merged.cages ?? merged.locations ?? merged.pens ?? merged.housing);
  let photos = asArray(merged.animalPhotos ?? merged.photos ?? merged.pictures);
  let contacts = asArray(
    merged.emergencyContacts ?? merged.contacts ?? merged.emergency ?? merged.emergencyContactList
  );

  // Classify loose arrays.
  for (const arr of arrays) {
    if (arr.length === 0) continue;
    const first = arr[0];
    if (first && typeof first === 'object' && !Array.isArray(first)) {
      const f = first as Record<string, unknown>;
      if ('capacity' in f && ('label' in f || 'section' in f)) {
        if (cages.length === 0) cages = arr;
        continue;
      }
      if ('animalId' in f || 'medicationName' in f || 'medication' in f || 'dosage' in f) {
        if (careLogs.length === 0) careLogs = arr;
        continue;
      }
      if ('isPrimary' in f && ('dataUrl' in f || 'thumbnailDataUrl' in f)) {
        if (photos.length === 0) photos = arr;
        continue;
      }
      if ('phone' in f || 'email' in f || 'address' in f || 'contactName' in f) {
        if (contacts.length === 0) contacts = arr;
        continue;
      }
      if ('id' in f && ('species' in f || 'name' in f || 'tattoo' in f)) {
        if (animals.length === 0) animals = arr;
        continue;
      }
    }
  }

  const settings =
    (merged.settings && typeof merged.settings === 'object' && !Array.isArray(merged.settings)
      ? (merged.settings as Partial<WorkspaceSettings>)
      : null) || null;

  const speciesName = trimmed(merged.speciesName ?? merged.species) || '';
  const workspaceName =
    trimmed(merged.workspaceName ?? merged.workspace) ||
    trimmed(settings?.workspaceName) ||
    '';

  const printedOnIsoCandidate =
    merged.printedOnIso ?? merged.todayIso ?? merged.dateIso ?? strings[0];
  const printedOnIso = validYmd(printedOnIsoCandidate) || todayDateIso();

  // Emergency contacts from the optional Settings contacts if none supplied (T4-00). The owner's
  // own breeder details are never copied onto the sheet as an emergency vet.
  if (contacts.length === 0 && settings) {
    const fromSettings = buildCareSheetContacts(settings);
    if (fromSettings.length > 0) contacts = fromSettings;
  }

  return {
    animals,
    careLogs,
    cages,
    animalPhotos: photos,
    speciesName: speciesName || undefined,
    workspaceName: workspaceName || undefined,
    printedOnIso,
    emergencyContacts: contacts,
    settings,
    careWindowDays: wholeNumber(merged.careWindowDays),
    scopeLabel: trimmed(merged.scopeLabel) || undefined,
    sitterNoteLines: wholeNumber(merged.sitterNoteLines),
  };
}

/** A count of days or blank lines: a positive whole number, else 0. */
function wholeNumber(raw: unknown): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.floor(value);
}

/** The first day inside the window, counting today, as YYYY-MM-DD (UTC date math). */
function windowStartIso(days: number, todayIso: string): string {
  const todayMs = parseIsoUtcMs(todayIso);
  if (todayMs === null) return todayIso;
  const startMs = todayMs - (days - 1) * 24 * 60 * 60 * 1000;
  return new Date(startMs).toISOString().slice(0, 10);
}

/** Dated care entries for one animal inside the window, newest first. */
function recentCareForAnimal(
  logs: unknown[],
  animalId: string,
  windowDays: number,
  windowStartDaysIso: string
): BarnSitterCareNote[] {
  if (windowDays <= 0) return [];
  const out: BarnSitterCareNote[] = [];
  for (const raw of logs) {
    if (!raw || typeof raw !== 'object') continue;
    const o = raw as Record<string, unknown>;
    if (trimmed(o.animalId) !== animalId) continue;
    if (o.deletedAtIso) continue;
    const dateIso = validYmd(o.dateIso);
    if (!dateIso || dateIso < windowStartDaysIso) continue;
    const notes = trimmed(o.notes);
    const label = trimmed(o.title) || trimmed(o.type) || 'Care';
    out.push({ dateIso, label, notes });
  }
  out.sort((a, b) =>
    a.dateIso === b.dateIso ? a.label.localeCompare(b.label) : b.dateIso.localeCompare(a.dateIso)
  );
  return out;
}

function photoForAnimal(photos: unknown[], animalId: string): string {
  const matches = photos.filter((p) => {
    if (!p || typeof p !== 'object') return false;
    const o = p as Record<string, unknown>;
    return trimmed(o.animalId) === animalId;
  });
  const primary =
    matches.find((p) => (p as Record<string, unknown>).isPrimary === true) || matches[0];
  if (!primary || typeof primary !== 'object') return '';
  const o = primary as Record<string, unknown>;
  return trimmed(o.dataUrl) || trimmed(o.thumbnailDataUrl) || trimmed(o.photoDataUrl) || trimmed(o.url);
}

function cageForAnimal(cages: unknown[], animal: Animal): CageLocation | null {
  const label = trimmed(animal.cageLocation);
  if (!label) return null;
  const found = cages.find((c) => {
    if (!c || typeof c !== 'object') return false;
    const o = c as Record<string, unknown>;
    return trimmed(o.label) === label || trimmed(o.id) === label;
  });
  return (found as CageLocation) || null;
}

function activeMedicationsForAnimal(logs: unknown[], animalId: string): BarnSitterMedication[] {
  const out: BarnSitterMedication[] = [];
  for (const raw of logs) {
    if (!raw || typeof raw !== 'object') continue;
    const o = raw as Record<string, unknown>;
    if (trimmed(o.animalId) !== animalId) continue;
    if (o.deletedAtIso) continue;
    const archived = o.archived === true;
    if (archived) continue;
    const name = trimmed(o.medicationName ?? o.medication ?? o.drug ?? o.title);
    const hasMed =
      name !== '' ||
      o.withdrawalDays !== undefined ||
      trimmed(o.withdrawalClearDateIso) !== '' ||
      trimmed(o.dosage) !== '' ||
      trimmed(o.dose) !== '';
    if (!hasMed) continue;
    // Only include logs that look like medication records or explicitly active meds.
    const type = trimmed(o.type).toLowerCase();
    const explicitActive = o.activeMedication === true || o.active === true;
    const isMedType = type === '' || type.includes('med') || type.includes('health') || type.includes('vet');
    if (!isMedType && !explicitActive && !name) continue;

    const clearOn = validYmd(o.withdrawalClearDateIso ?? o.clearDateIso ?? o.clearOnIso);
    // Skip expired withdrawal holds when a clear date is present and before today.
    if (clearOn) {
      const today = todayDateIso();
      if (clearOn < today) continue;
    }

    out.push({
      name: name || 'Medication',
      dosage: trimmed(o.dosage ?? o.dose ?? o.amount),
      route: trimmed(o.administrationRoute ?? o.route ?? o.method),
      time: trimmed(
        o.dosingTime ?? o.doseTime ?? o.time ?? o.schedule ?? o.frequency ?? o.times
      ),
      clearOnIso: clearOn,
    });
  }

  // Animal-level medications array support.
  return out;
}

function animalLevelMedications(animal: Animal): BarnSitterMedication[] {
  const raw = (animal as unknown as Record<string, unknown>).medications;
  if (!Array.isArray(raw)) return [];
  const out: BarnSitterMedication[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    out.push({
      name: trimmed(o.name ?? o.medicationName ?? o.medication) || 'Medication',
      dosage: trimmed(o.dosage ?? o.dose ?? o.amount),
      route: trimmed(o.administrationRoute ?? o.route ?? o.method),
      time: trimmed(o.dosingTime ?? o.time ?? o.schedule ?? o.frequency),
      clearOnIso: validYmd(o.clearOnIso ?? o.withdrawalClearDateIso),
    });
  }
  return out;
}

function buildRows(normalized: BarnSitterSheetInput): BarnSitterSheetRow[] {
  const animals = asArray(normalized.animals) as Animal[];
  const careLogs = asArray(normalized.careLogs);
  const cages = asArray(normalized.cages);
  const photos = asArray(normalized.animalPhotos);
  const speciesName = trimmed(normalized.speciesName);
  const windowDays = wholeNumber(normalized.careWindowDays);
  const windowStart =
    windowDays > 0 ? windowStartIso(windowDays, normalized.printedOnIso || todayDateIso()) : '';

  const scopedAnimals = speciesName
    ? animals.filter((a) => a && isSameSpecies((a as Animal).species, speciesName))
    : animals;

  const rows = scopedAnimals
    .filter((a) => a && typeof a === 'object')
    .map((animalRaw) => {
      const animal = animalRaw as Animal;
      const cage = cageForAnimal(cages, animal);
      const meds = [
        ...activeMedicationsForAnimal(careLogs, animal.id),
        ...animalLevelMedications(animal),
      ];
      // de-dupe by name+time
      const seen = new Set<string>();
      const uniqueMeds = meds.filter((m) => {
        const key = `${m.name.toLowerCase()}|${m.time.toLowerCase()}|${m.dosage.toLowerCase()}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

      const feedScoopAmount =
        trimmed((animal as unknown as Record<string, unknown>).feedScoopAmount) ||
        trimmed((animal as unknown as Record<string, unknown>).feedAmount) ||
        trimmed((animal as unknown as Record<string, unknown>).ration) ||
        trimmed((animal as unknown as Record<string, unknown>).dailyRationNote) ||
        trimmed(cage?.dailyRationNote) ||
        '';

      const waterNotes =
        trimmed((animal as unknown as Record<string, unknown>).waterNotes) ||
        trimmed((animal as unknown as Record<string, unknown>).waterNote) ||
        trimmed((animal as unknown as Record<string, unknown>).water) ||
        '';

      const dietNotes =
        trimmed((animal as unknown as Record<string, unknown>).dietNotes) ||
        trimmed((animal as unknown as Record<string, unknown>).dietNote) ||
        trimmed((animal as unknown as Record<string, unknown>).diet) ||
        trimmed((animal as unknown as Record<string, unknown>).feedNotes) ||
        '';

      const notes = trimmed(animal.notes);

      return {
        animalId: animal.id,
        name: (animal.name || '').trim() || 'Unnamed animal',
        tattoo: (animal.tattoo || '').trim(),
        photoDataUrl: photoForAnimal(photos, animal.id),
        cage: trimmed(animal.cageLocation) || trimmed(cage?.label) || '',
        cageRow:
          trimmed(cage?.section) ||
          trimmed((cage as unknown as Record<string, unknown>)?.row) ||
          '',
        feedScoopAmount,
        waterNotes,
        dietNotes,
        notes,
        medications: uniqueMeds,
        recentCare: recentCareForAnimal(careLogs, animal.id, windowDays, windowStart),
      };
    });

  // Order by cage row then cage label then animal name.
  rows.sort((a, b) => {
    const rowCmp = naturalCompare(a.cageRow || a.cage, b.cageRow || b.cage);
    if (rowCmp !== 0) return rowCmp;
    const cageCmp = naturalCompare(a.cage, b.cage);
    if (cageCmp !== 0) return cageCmp;
    return a.name.localeCompare(b.name) || a.animalId.localeCompare(b.animalId);
  });

  return rows;
}

function escape(value: unknown): string {
  return escapeSafeHtml(String(value ?? ''));
}

function renderRow(row: BarnSitterSheetRow): string {
  const medsHtml =
    row.medications.length > 0
      ? row.medications
          .map((m) => {
            const parts = [m.name];
            if (m.dosage) parts.push(`dose: ${m.dosage}`);
            if (m.route) parts.push(`route: ${m.route}`);
            if (m.time) parts.push(`time: ${m.time}`);
            if (m.clearOnIso) parts.push(`clear on ${escape(formatReadableDate(m.clearOnIso))}`);
            return `<li>${escape(parts.join(' · '))}</li>`;
          })
          .join('')
      : '<li>None recorded</li>';

  const careHtml =
    row.recentCare.length > 0
      ? `<div class="care-recent">
        <div class="care-meds-label">Recent care</div>
        <ul>${row.recentCare
          .map(
            (n) =>
              `<li>${escape(formatReadableDate(n.dateIso))} · ${escape(n.label)}${n.notes ? ` · ${escape(n.notes)}` : ''}</li>`
          )
          .join('')}</ul>
      </div>`
      : '';

  const photoHtml = row.photoDataUrl
    ? `<img src="${escape(row.photoDataUrl)}" alt="${escape(row.name)} photo" class="care-photo" />`
    : `<div class="care-photo care-photo-empty" aria-hidden="true">No photo</div>`;

  return `<article class="care-card" data-animal-id="${escape(row.animalId)}">
    <div class="care-photo-wrap">${photoHtml}</div>
    <div class="care-body">
      <h3 class="care-name">${escape(row.name)}${row.tattoo ? ` <span class="care-tattoo">(${escape(row.tattoo)})</span>` : ''}</h3>
      <p class="care-cage">Cage/row: ${escape(row.cage || 'Unassigned')}${row.cageRow ? ` · ${escape(row.cageRow)}` : ''}</p>
      <dl class="care-fields">
        <div><dt>Feed scoop amount</dt><dd>${escape(row.feedScoopAmount || 'Not recorded')}</dd></div>
        <div><dt>Water notes</dt><dd>${escape(row.waterNotes || 'Not recorded')}</dd></div>
        <div><dt>Diet notes</dt><dd>${escape(row.dietNotes || 'Not recorded')}</dd></div>
        ${row.notes ? `<div><dt>Care notes</dt><dd>${escape(row.notes)}</dd></div>` : ''}
      </dl>
      <div class="care-meds">
        <div class="care-meds-label">Active medications &amp; dosing times</div>
        <ul>${medsHtml}</ul>
      </div>
      ${careHtml}
    </div>
  </article>`;
}

function buildDocument(normalized: BarnSitterSheetInput): BarnSitterSheetDocument {
  const printedOnIso = normalized.printedOnIso || todayDateIso();
  const speciesName =
    trimmed(normalized.scopeLabel) || trimmed(normalized.speciesName) || 'Species';
  const careWindowDays = wholeNumber(normalized.careWindowDays);
  const sitterNoteLines = wholeNumber(normalized.sitterNoteLines);
  const workspaceName =
    trimmed(normalized.workspaceName) || trimmed(normalized.settings?.workspaceName) || APP_NAME;
  const appName = APP_NAME;
  const rows = buildRows(normalized);
  const contacts = asArray(normalized.emergencyContacts)
    .map(normalizeContact)
    .filter((c): c is BarnSitterEmergencyContact => Boolean(c));

  const printedLabel = formatReadableDate(printedOnIso);
  const contactsHtml =
    contacts.length > 0
      ? contacts
          .map(
            (c) => `<li>
            ${c.name ? `<strong>${escape(c.name)}</strong>` : ''}
            ${c.phone ? ` · Phone: ${escape(c.phone)}` : ''}
            ${c.email ? ` · Email: ${escape(c.email)}` : ''}
            ${c.address ? ` · ${escape(c.address)}` : ''}
            ${c.notes ? ` · ${escape(c.notes)}` : ''}
          </li>`
          )
          .join('')
      : WRITE_IN_CONTACTS_HTML;

  const sitterNotesHtml =
    sitterNoteLines > 0
      ? `<section class="care-sitter-notes">
      <h2>What happened while you were gone</h2>
      ${Array.from({ length: sitterNoteLines }, () => '<div class="care-note-line"></div>').join('\n      ')}
    </section>`
      : '';

  const bodyCards =
    rows.length > 0
      ? rows.map(renderRow).join('\n')
      : '<p class="care-empty">No animals on this care sheet.</p>';

  const html = renderHtmlDocument({
    title: escape(`${speciesName} Caregiver Sheet - ${workspaceName}`),
    styles: `
  @page { size: letter portrait; margin: 10mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #000000; }
  body { margin: 0; padding: 0; font-family: Helvetica, Arial, sans-serif; }
  .care-sheet { width: 740px; max-width: 100%; margin: 0 auto; background: #ffffff; color: #000000; }
  .care-header { border-bottom: 2px solid #000000; padding-bottom: 6px; margin-bottom: 10px; }
  .care-title { font-size: 20px; font-weight: bold; margin: 0; }
  .care-sub { font-size: 12px; margin: 2px 0 0; }
  .care-card { display: flex; gap: 12px; border: 1px solid #000000; border-radius: 8px; padding: 10px; margin-bottom: 10px; break-inside: avoid; page-break-inside: avoid; }
  .care-photo-wrap { flex: 0 0 96px; }
  .care-photo { width: 96px; height: 96px; object-fit: cover; border: 1px solid #000000; border-radius: 6px; }
  .care-photo-empty { display: flex; align-items: center; justify-content: center; width: 96px; height: 96px; border: 1px dashed #555555; border-radius: 6px; font-size: 11px; color: #555555; }
  .care-body { flex: 1; min-width: 0; }
  .care-name { font-size: 16px; font-weight: bold; margin: 0 0 2px; }
  .care-tattoo { font-family: 'Courier New', monospace; font-size: 12px; font-weight: normal; }
  .care-cage { font-size: 12px; margin: 0 0 6px; }
  .care-fields { margin: 0 0 6px; }
  .care-fields div { display: flex; gap: 6px; font-size: 12px; margin-bottom: 2px; }
  .care-fields dt { font-weight: bold; min-width: 120px; }
  .care-fields dd { margin: 0; }
  .care-meds-label { font-size: 12px; font-weight: bold; margin-bottom: 2px; }
  .care-meds ul { margin: 0 0 4px 18px; padding: 0; font-size: 12px; }
  .care-contacts { border-top: 1px solid #000000; margin-top: 10px; padding-top: 6px; }
  .care-contacts h2 { font-size: 14px; margin: 0 0 4px; }
  .care-contacts ul { margin: 0; padding-left: 18px; font-size: 12px; }
  .care-recent ul { margin: 0 0 4px 18px; padding: 0; font-size: 12px; }
  .care-sitter-notes { border-top: 1px solid #000000; margin-top: 10px; padding-top: 6px; break-inside: avoid; page-break-inside: avoid; }
  .care-sitter-notes h2 { font-size: 14px; margin: 0 0 6px; }
  .care-note-line { border-bottom: 1px solid #000000; height: 18px; margin-bottom: 8px; }
  .care-writein { display: inline-block; min-width: 190px; border-bottom: 1px solid #000000; height: 14px; }
  .care-empty { font-size: 14px; font-weight: bold; border: 2px solid #000000; padding: 12px; }
  .care-footer { border-top: 1px solid #000000; margin-top: 10px; padding-top: 4px; font-size: 9.5px; }
`,
    metaTags: defaultHtmlMetaTags({
      orientation: 'portrait',
      extra: ['<meta name="workspace-print-fit" content="one-page" />'],
    }),
    body: `<main class="care-sheet">
    <header class="care-header">
      <h1 class="care-title">${escape(workspaceName)} — Caregiver Sheet</h1>
      <p class="care-sub">${escape(speciesName)} · Printed ${escape(printedLabel)} · ${rows.length} animal${rows.length === 1 ? '' : 's'}</p>
    </header>
    ${bodyCards}
    ${sitterNotesHtml}
    <section class="care-contacts">
      <h2>Emergency contacts</h2>
      <ul>${contactsHtml}</ul>
    </section>
    <footer class="care-footer">Printed from ${escape(appName)} on ${escape(printedLabel)}. Care information only.</footer>
  </main>`,
  });

  return {
    title: `${speciesName} Caregiver Sheet`,
    filename: `${workspaceName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'workspace'}-${speciesName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'species'}-caregiver-sheet-${printedOnIso}.htm`,
    html,
    rows,
    printedOnIso,
    animalCount: rows.length,
    emergencyContacts: contacts,
    empty: rows.length === 0,
    careWindowDays,
    sitterNoteLines,
  };
}

// Input may be (animals, ...) or an options object.
export function buildBarnSitterSheetRows(input: unknown, ...rest: unknown[]): BarnSitterSheetRow[] {
  const normalized = normalizeInput(input, rest);
  return buildRows(normalized);
}

export function buildBarnSitterSheetHtml(input: unknown, ...rest: unknown[]): BarnSitterSheetDocument {
  const normalized = normalizeInput(input, rest);
  return buildDocument(normalized);
}

// Aliases for compatibility with alternate naming.
export const buildBarnSitterCareSheetRows = buildBarnSitterSheetRows;
export const buildBarnSitterCareSheetHtml = buildBarnSitterSheetHtml;
export const buildCaregiverSheetRows = buildBarnSitterSheetRows;
export const buildCaregiverSheetHtml = buildBarnSitterSheetHtml;
export const buildBarnSitterSheet = buildBarnSitterSheetHtml;
export const buildBarnSitterCareSheet = buildBarnSitterSheetHtml;
export const buildCaregiverSheet = buildBarnSitterSheetHtml;
export const buildBarnSitterSheetPrintHtml = buildBarnSitterSheetHtml;
export const buildBarnSitterCareSheetPrintHtml = buildBarnSitterSheetHtml;
export const buildCaregiverSheetPrintHtml = buildBarnSitterSheetHtml;
export const buildBarnSitterSheetDocument = buildBarnSitterSheetHtml;

export { buildBarnSitterSheetRows as buildBarnSitterRows };
export { buildBarnSitterSheetHtml as buildBarnSitterHtml };
