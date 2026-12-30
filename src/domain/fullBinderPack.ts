/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One click builds the whole herd binder: cover sheet, table of
 * contents, active roster, active withdrawal holds, cage layout, and optional 3-gen
 * pedigrees, in a single printable document.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper (WO-92). Zero DOM/React imports. Deterministic ordering and pure
 * YYYY-MM-DD UTC date math. Accepts animal records, cages, care logs, settings and
 * options in either a single options object, a WorkspaceSnapshot, or positional args.
 */

import { escapeSafeHtml } from '@engine/primitives/index';
import { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';
import { type Animal, type AnimalPhoto, type CageLocation, type CareLog } from './models/herdRecords';
import { type WorkspaceSettings, type SpeciesProfile } from './models/settingsAndSpecies';
import { type WorkspaceSnapshot } from './models/ledgerAndModules';
import { formatReadableDate, isSameSpecies } from './models/helpers/displayText';
import { parseIsoUtcMs, todayDateIso } from './models/helpers/dates';
import { isAnimalInHerd, isAnimalArchived } from './models/helpers/animalStatusQueries';

export interface FullBinderPackEmergencyContact {
  readonly name?: string;
  readonly phone?: string;
  readonly email?: string;
  readonly address?: string;
  readonly notes?: string;
}

export interface FullBinderPackRosterRow {
  readonly animalId: string;
  readonly name: string;
  readonly tattoo: string;
  readonly sex: string;
  readonly birthDateIso: string;
  readonly status: string;
  readonly cage: string;
}

export interface FullBinderPackWithdrawalRow {
  readonly animalId: string;
  readonly animalName: string;
  readonly tattoo: string;
  readonly medication: string;
  readonly dosage: string;
  readonly route: string;
  readonly clearOnIso: string;
  readonly daysRemaining: number;
}

export interface FullBinderPackCageRow {
  readonly label: string;
  readonly section: string;
  readonly capacity: number;
  readonly occupants: number;
  readonly notes: string;
}

export interface FullBinderPackPedigreeRow {
  readonly animalId: string;
  readonly animalName: string;
  readonly text: string;
}

export interface FullBinderPackInput {
  readonly animals?: readonly unknown[];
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
  readonly snapshot?: WorkspaceSnapshot | null;
  readonly todayIso?: string;
  readonly printedOnIso?: string;
  readonly dateIso?: string;
  readonly includePedigrees?: boolean;
  readonly include3GenPedigrees?: boolean;
  readonly pedigrees?: boolean;
  readonly generations?: number;
  readonly farmName?: string;
  readonly emergencyContacts?: readonly FullBinderPackEmergencyContact[] | readonly unknown[];
  readonly contacts?: readonly unknown[];
}

export interface FullBinderPackDocument {
  readonly title: string;
  readonly filename: string;
  readonly html: string;
  readonly empty: boolean;
  readonly animalCount: number;
  readonly activeAnimalCount: number;
  readonly printedOnIso: string;
  readonly farmName: string;
  readonly speciesName: string;
  readonly rows: readonly FullBinderPackRosterRow[];
  readonly roster: readonly FullBinderPackRosterRow[];
  readonly activeAnimals: readonly FullBinderPackRosterRow[];
  readonly animals: readonly FullBinderPackRosterRow[];
  readonly withdrawals: readonly FullBinderPackWithdrawalRow[];
  readonly activeWithdrawals: readonly FullBinderPackWithdrawalRow[];
  readonly cages: readonly FullBinderPackCageRow[];
  readonly cageLayout: readonly FullBinderPackCageRow[];
  readonly pedigrees: readonly FullBinderPackPedigreeRow[];
  readonly threeGenPedigrees: readonly FullBinderPackPedigreeRow[];
  readonly includePedigrees: boolean;
  readonly sections: readonly string[];
  readonly tableOfContents: readonly string[];
  readonly toc: readonly string[];
}

const APP_NAME = 'The Free Pedigree Project';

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

function normalizeContact(raw: unknown): FullBinderPackEmergencyContact | null {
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

type Normalized = {
  animals: unknown[];
  careLogs: unknown[];
  cages: unknown[];
  animalPhotos: unknown[];
  speciesName?: string;
  workspaceName?: string;
  printedOnIso: string;
  emergencyContacts: unknown[];
  settings: Partial<WorkspaceSettings> | null;
  farmName?: string;
  includePedigrees: boolean;
};

function normalizeInput(input: unknown, rest: unknown[]): Normalized {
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

  const merged: Record<string, unknown> = {};
  for (const obj of objects) Object.assign(merged, obj);

  let snapshot: WorkspaceSnapshot | null = null;
  if (merged.snapshot && typeof merged.snapshot === 'object' && !Array.isArray(merged.snapshot)) {
    snapshot = merged.snapshot as WorkspaceSnapshot;
  } else if (
    merged.settings &&
    typeof merged.settings === 'object' &&
    'speciesProfiles' in (merged as Record<string, unknown>)
  ) {
    snapshot = merged as unknown as WorkspaceSnapshot;
  }

  let animals = asArray(merged.animals ?? merged.records ?? merged.herd ?? merged.animalList);
  let careLogs = asArray(merged.careLogs ?? merged.logs ?? merged.care ?? merged.healthLogs);
  let cages = asArray(merged.cages ?? merged.locations ?? merged.pens ?? merged.housing);
  let photos = asArray(merged.animalPhotos ?? merged.photos ?? merged.pictures);
  let contacts = asArray(
    merged.emergencyContacts ?? merged.contacts ?? merged.emergency ?? merged.emergencyContactList
  );

  if (snapshot) {
    if (animals.length === 0) animals = asArray(snapshot.animals);
    if (careLogs.length === 0) careLogs = asArray(snapshot.careLogs);
    if (cages.length === 0) cages = asArray(snapshot.cages);
    if (photos.length === 0) photos = asArray(snapshot.animalPhotos);
  }

  for (const arr of arrays) {
    if (arr.length === 0) continue;
    const first = arr[0];
    if (first && typeof first === 'object' && !Array.isArray(first)) {
      const f = first as Record<string, unknown>;
      if ('capacity' in f && ('label' in f || 'section' in f)) {
        if (cages.length === 0) cages = arr;
        continue;
      }
      if ('animalId' in f || 'medicationName' in f || 'medication' in f || 'dosage' in f || 'withdrawalClearDateIso' in f) {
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
      : snapshot?.settings ?? null) || null;

  const speciesName =
    trimmed(merged.speciesName ?? merged.species) ||
    trimmed(snapshot?.settings?.defaultSpecies) ||
    '';

  const workspaceName =
    trimmed(merged.workspaceName ?? merged.workspace) ||
    trimmed(settings?.workspaceName) ||
    trimmed(snapshot?.settings?.workspaceName) ||
    '';

  const farmName =
    trimmed(merged.farmName) ||
    trimmed(settings?.workspaceName) ||
    workspaceName ||
    '';

  const printedOnIsoCandidate =
    merged.printedOnIso ?? merged.todayIso ?? merged.dateIso ?? strings[0];
  const printedOnIso = validYmd(printedOnIsoCandidate) || todayDateIso();

  if (contacts.length === 0 && settings) {
    const c = normalizeContact({
      name: settings.breederName,
      phone: settings.breederPhone,
      email: settings.breederEmail,
      address: settings.breederAddress,
    });
    if (c) contacts = [c];
  }

  const includePedigrees =
    merged.includePedigrees === true ||
    merged.include3GenPedigrees === true ||
    merged.pedigrees === true ||
    (typeof merged.generations === 'number' && merged.generations >= 3) ||
    (merged.includePedigrees === undefined &&
      merged.include3GenPedigrees === undefined &&
      merged.pedigrees === undefined &&
      merged.generations === undefined);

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
    farmName: farmName || undefined,
    includePedigrees,
  };
}

function isHerbAnimal(a: unknown): a is Animal {
  return Boolean(a && typeof a === 'object' && 'id' in (a as object) && 'species' in (a as object));
}

function animalName(a: Animal): string {
  return (a.name || '').trim() || (a.tattoo || '').trim() || 'Unnamed animal';
}

function buildRosterRows(normalized: Normalized): FullBinderPackRosterRow[] {
  const animals = asArray(normalized.animals) as Animal[];
  const cages = asArray(normalized.cages);
  const speciesName = trimmed(normalized.speciesName);
  const scoped = speciesName
    ? animals.filter((a) => a && isSameSpecies((a as Animal).species, speciesName))
    : animals;
  const rows = scoped
    .filter((a) => a && typeof a === 'object' && isHerbAnimal(a) && isAnimalInHerd(a))
    .map((animal) => {
      const cageLabel = trimmed(animal.cageLocation) || '';
      const cage = cages.find((c) => {
        if (!c || typeof c !== 'object') return false;
        const o = c as Record<string, unknown>;
        return trimmed(o.label) === cageLabel || trimmed(o.id) === cageLabel;
      }) as CageLocation | undefined;
      return {
        animalId: animal.id,
        name: animalName(animal),
        tattoo: (animal.tattoo || '').trim() || '—',
        sex: animal.sex || 'Unknown',
        birthDateIso: (animal.birthDateIso || '').trim() || '—',
        status: animal.archived ? 'Archived' : animal.status || 'Active',
        cage: cageLabel || trimmed(cage?.label) || 'Unassigned',
      };
    });
  rows.sort((a, b) => a.name.localeCompare(b.name) || a.animalId.localeCompare(b.animalId));
  return rows;
}

function buildWithdrawalRows(normalized: Normalized): FullBinderPackWithdrawalRow[] {
  const animals = asArray(normalized.animals) as Animal[];
  const careLogs = asArray(normalized.careLogs);
  const speciesName = trimmed(normalized.speciesName);
  const scopedAnimals = speciesName
    ? animals.filter((a) => a && isSameSpecies((a as Animal).species, speciesName))
    : animals;
  const byId = new Map(scopedAnimals.map((a) => [a.id, a]));
  const today = normalized.printedOnIso || todayDateIso();
  const out: FullBinderPackWithdrawalRow[] = [];
  for (const raw of careLogs) {
    if (!raw || typeof raw !== 'object') continue;
    const o = raw as Record<string, unknown>;
    if (o.deletedAtIso) continue;
    if (o.archived === true) continue;
    const animalId = trimmed(o.animalId);
    const animal = byId.get(animalId);
    if (!animal || isAnimalArchived(animal)) continue;
    const name = trimmed(o.medicationName ?? o.medication ?? o.drug ?? o.title);
    const hasMed =
      name !== '' ||
      o.withdrawalDays !== undefined ||
      trimmed(o.withdrawalClearDateIso) !== '' ||
      trimmed(o.dosage) !== '' ||
      trimmed(o.dose) !== '';
    if (!hasMed) continue;
    const clearOn = validYmd(o.withdrawalClearDateIso ?? o.clearDateIso ?? o.clearOnIso);
    if (clearOn && clearOn < today) continue;
    const clearDate = clearOn || '';
    let daysRemaining = 0;
    if (clearDate) {
      const ms = parseIsoUtcMs(clearDate);
      const tms = parseIsoUtcMs(today);
      if (ms !== null && tms !== null) {
        daysRemaining = Math.max(0, Math.round((ms - tms) / 86400000));
      }
    }
    out.push({
      animalId,
      animalName: animalName(animal),
      tattoo: (animal.tattoo || '').trim() || '—',
      medication: name || 'Medication',
      dosage: trimmed(o.dosage ?? o.dose ?? o.amount),
      route: trimmed(o.administrationRoute ?? o.route ?? o.method),
      clearOnIso: clearDate || '—',
      daysRemaining,
    });
  }
  const seen = new Set<string>();
  const unique = out.filter((r) => {
    const key = `${r.animalId}|${r.medication.toLowerCase()}|${r.clearOnIso}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  unique.sort((a, b) => a.animalName.localeCompare(b.animalName) || a.medication.localeCompare(b.medication));
  return unique;
}

function buildCageRows(normalized: Normalized): FullBinderPackCageRow[] {
  const animals = asArray(normalized.animals) as Animal[];
  const cages = asArray(normalized.cages) as CageLocation[];
  const speciesName = trimmed(normalized.speciesName);
  const scopedAnimals = speciesName
    ? animals.filter((a) => a && isSameSpecies((a as Animal).species, speciesName))
    : animals;
  const active = scopedAnimals.filter((a) => a && isAnimalInHerd(a));
  const rows = cages
    .filter((c) => !speciesName || isSameSpecies((c as CageLocation).species, speciesName))
    .map((c) => {
      const label = trimmed(c.label);
      const occupants = active.filter((a) => trimmed((a as Animal).cageLocation) === label).length;
      return {
        label: label || 'Unlabeled',
        section: trimmed(c.section) || '',
        capacity: Number.isFinite(c.capacity) ? c.capacity : 0,
        occupants,
        notes: trimmed(c.notes),
      };
    });
  rows.sort((a, b) => naturalCompare(a.label, b.label) || a.label.localeCompare(b.label));
  return rows;
}

function buildPedigreeRows(normalized: Normalized): FullBinderPackPedigreeRow[] {
  const animals = asArray(normalized.animals) as Animal[];
  const speciesName = trimmed(normalized.speciesName);
  const scoped = speciesName
    ? animals.filter((a) => a && isSameSpecies((a as Animal).species, speciesName))
    : animals;
  const byId = new Map(scoped.map((a) => [a.id, a]));
  const active = scoped.filter((a) => a && isAnimalInHerd(a));
  const out: FullBinderPackPedigreeRow[] = [];
  for (const animal of active) {
    const sire = animal.sireId ? byId.get(animal.sireId) : undefined;
    const dam = animal.damId ? byId.get(animal.damId) : undefined;
    const paternalGrandSire = sire?.sireId ? byId.get(sire.sireId) : undefined;
    const paternalGrandDam = sire?.damId ? byId.get(sire.damId) : undefined;
    const maternalGrandSire = dam?.sireId ? byId.get(dam.sireId) : undefined;
    const maternalGrandDam = dam?.damId ? byId.get(dam.damId) : undefined;
    const fmt = (a?: Animal) => (a ? animalName(a) : '—');
    const text = [
      `Subject: ${animalName(animal)}`,
      `Sire: ${fmt(sire)}`,
      `  Paternal grandsire: ${fmt(paternalGrandSire)}`,
      `  Paternal granddam: ${fmt(paternalGrandDam)}`,
      `Dam: ${fmt(dam)}`,
      `  Maternal grandsire: ${fmt(maternalGrandSire)}`,
      `  Maternal granddam: ${fmt(maternalGrandDam)}`,
    ].join('\n');
    out.push({ animalId: animal.id, animalName: animalName(animal), text });
  }
  out.sort((a, b) => a.animalName.localeCompare(b.animalName));
  return out;
}

function escape(value: unknown): string {
  return escapeSafeHtml(String(value ?? ''));
}

function renderDocument(normalized: Normalized): FullBinderPackDocument {
  const printedOnIso = normalized.printedOnIso || todayDateIso();
  const printedLabel = formatReadableDate(printedOnIso);
  const settings = normalized.settings || null;
  const workspaceName =
    trimmed(normalized.workspaceName) ||
    trimmed(settings?.workspaceName) ||
    APP_NAME;
  const speciesName = trimmed(normalized.speciesName) || 'Species';
  const farmName =
    trimmed(normalized.farmName) ||
    trimmed(settings?.workspaceName) ||
    workspaceName;
  const includePedigrees = normalized.includePedigrees !== false;

  const roster = buildRosterRows(normalized);
  const withdrawals = buildWithdrawalRows(normalized);
  const cages = buildCageRows(normalized);
  const pedigrees = includePedigrees ? buildPedigreeRows(normalized) : [];

  const sections: string[] = [
    'Cover Sheet',
    'Table of Contents',
    'Active Herd Roster',
    'Active Withdrawal Summary',
    'Cage Layout',
  ];
  if (includePedigrees) sections.push('3-Generation Pedigrees');

  const empty = roster.length === 0 && withdrawals.length === 0 && cages.length === 0;

  const rosterHtml =
    roster.length > 0
      ? `<table class="fb-table"><thead><tr><th>Name</th><th>Tattoo</th><th>Sex</th><th>Birth</th><th>Cage</th></tr></thead><tbody>${roster
          .map(
            (r) =>
              `<tr><td>${escape(r.name)}</td><td>${escape(r.tattoo)}</td><td>${escape(r.sex)}</td><td>${escape(r.birthDateIso)}</td><td>${escape(r.cage)}</td></tr>`
          )
          .join('')}</tbody></table>`
      : '<p class="fb-empty">No active animals.</p>';

  const withdrawalsHtml =
    withdrawals.length > 0
      ? `<table class="fb-table"><thead><tr><th>Animal</th><th>Medication</th><th>Dosage</th><th>Route</th><th>Clears</th><th>Days</th></tr></thead><tbody>${withdrawals
          .map(
            (w) =>
              `<tr><td>${escape(w.animalName)} (${escape(w.tattoo)})</td><td>${escape(w.medication)}</td><td>${escape(w.dosage || 'Not recorded')}</td><td>${escape(w.route || 'Not recorded')}</td><td>${escape(w.clearOnIso)}</td><td>${escape(w.daysRemaining)}</td></tr>`
          )
          .join('')}</tbody></table>`
      : '<p class="fb-empty">No active withdrawal holds.</p>';

  const cagesHtml =
    cages.length > 0
      ? `<table class="fb-table"><thead><tr><th>Cage</th><th>Section</th><th>Capacity</th><th>Occupants</th><th>Notes</th></tr></thead><tbody>${cages
          .map(
            (c) =>
              `<tr><td>${escape(c.label)}</td><td>${escape(c.section || '—')}</td><td>${escape(c.capacity)}</td><td>${escape(c.occupants)}</td><td>${escape(c.notes || '—')}</td></tr>`
          )
          .join('')}</tbody></table>`
      : '<p class="fb-empty">No cages recorded.</p>';

  const pedigreesHtml = includePedigrees
    ? pedigrees
        .map(
          (p) =>
            `<article class="fb-ped"><h3>${escape(p.animalName)}</h3><pre>${escape(p.text)}</pre></article>`
        )
        .join('\n')
    : '';

  const tocHtml = `<ol class="fb-toc">${sections
    .map((s) => `<li>${escape(s)}</li>`)
    .join('')}</ol>`;

  const body = `
  <main class="fb-pack">
    <header class="fb-cover">
      <h1 class="fb-farm">${escape(farmName)}</h1>
      <p class="fb-date">Herd Binder — Printed ${escape(printedLabel)}</p>
      <p class="fb-sub">${escape(speciesName)} · ${roster.length} active animal${roster.length === 1 ? '' : 's'} · ${withdrawals.length} active withdrawal hold${withdrawals.length === 1 ? '' : 's'}</p>
    </header>

    <section class="fb-section" aria-labelledby="fb-toc-heading">
      <h2 id="fb-toc-heading">Table of Contents</h2>
      ${tocHtml}
    </section>

    <section class="fb-section" aria-labelledby="fb-roster-heading">
      <h2 id="fb-roster-heading">Active Herd Roster</h2>
      ${rosterHtml}
    </section>

    <section class="fb-section" aria-labelledby="fb-withdrawal-heading">
      <h2 id="fb-withdrawal-heading">Active Withdrawal Summary</h2>
      ${withdrawalsHtml}
    </section>

    <section class="fb-section" aria-labelledby="fb-cage-heading">
      <h2 id="fb-cage-heading">Cage Layout</h2>
      ${cagesHtml}
    </section>

    ${
      includePedigrees
        ? `<section class="fb-section" aria-labelledby="fb-ped-heading">
      <h2 id="fb-ped-heading">3-Generation Pedigrees</h2>
      ${pedigreesHtml || '<p class="fb-empty">No active animals.</p>'}
    </section>`
        : ''
    }
  </main>`;

  const html = renderHtmlDocument({
    title: escape(`${farmName} - ${speciesName} Full Herd Binder`),
    styles: `
  @page { size: letter portrait; margin: 10mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #000000; }
  body { margin: 0; padding: 0; font-family: Helvetica, Arial, sans-serif; }
  .fb-pack { width: 760px; max-width: 100%; margin: 0 auto; background: #ffffff; color: #000000; }
  .fb-cover { border-bottom: 2px solid #000000; padding-bottom: 8px; margin-bottom: 12px; }
  .fb-farm { font-size: 22px; font-weight: bold; margin: 0; }
  .fb-date { font-size: 14px; margin: 2px 0 0; }
  .fb-sub { font-size: 12px; margin: 2px 0 0; }
  .fb-section { margin: 12px 0; break-inside: avoid; page-break-inside: avoid; }
  .fb-section h2 { font-size: 16px; font-weight: bold; border-bottom: 1px solid #000000; padding-bottom: 2px; margin: 0 0 6px; }
  .fb-toc { margin: 0 0 4px 20px; padding: 0; font-size: 12px; }
  .fb-table { width: 100%; border-collapse: collapse; font-size: 11px; }
  .fb-table th, .fb-table td { border: 1px solid #000000; padding: 3px 5px; text-align: left; }
  .fb-table th { background: #f0f0f0; font-weight: bold; }
  .fb-empty { font-size: 12px; font-style: italic; }
  .fb-ped { border: 1px solid #000000; border-radius: 6px; padding: 6px; margin-bottom: 8px; break-inside: avoid; }
  .fb-ped h3 { font-size: 13px; margin: 0 0 4px; }
  .fb-ped pre { font-size: 10px; margin: 0; white-space: pre-wrap; font-family: 'Courier New', monospace; }
  .fb-footer { border-top: 1px solid #000000; margin-top: 10px; padding-top: 4px; font-size: 9.5px; }
`,
    metaTags: defaultHtmlMetaTags({ orientation: 'portrait' }),
    body: `${body}
  <footer class="fb-footer">Printed from ${escape(APP_NAME)} on ${escape(printedLabel)}. Full herd binder.</footer>`,
  });

  const filename = `${(farmName || 'pedigree').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'pedigree'}-${(speciesName || 'species').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'species'}-full-binder-${printedOnIso}.htm`;

  return {
    title: `${speciesName} Full Herd Binder`,
    filename,
    html,
    empty,
    animalCount: roster.length,
    activeAnimalCount: roster.length,
    printedOnIso,
    farmName,
    speciesName,
    rows: roster,
    roster,
    activeAnimals: roster,
    animals: roster,
    withdrawals,
    activeWithdrawals: withdrawals,
    cages,
    cageLayout: cages,
    pedigrees,
    threeGenPedigrees: pedigrees,
    includePedigrees,
    sections,
    tableOfContents: sections,
    toc: sections,
  };
}

export function buildFullBinderPack(input: unknown, ...rest: unknown[]): FullBinderPackDocument {
  const normalized = normalizeInput(input, rest);
  return renderDocument(normalized);
}

export function buildFullBinderPackRows(input: unknown, ...rest: unknown[]): FullBinderPackRosterRow[] {
  const normalized = normalizeInput(input, rest);
  return buildRosterRows(normalized);
}

export function buildFullBinderPackWithdrawals(
  input: unknown,
  ...rest: unknown[]
): FullBinderPackWithdrawalRow[] {
  const normalized = normalizeInput(input, rest);
  return buildWithdrawalRows(normalized);
}

export function buildFullBinderPackCages(input: unknown, ...rest: unknown[]): FullBinderPackCageRow[] {
  const normalized = normalizeInput(input, rest);
  return buildCageRows(normalized);
}

export function buildFullBinderPackPedigrees(
  input: unknown,
  ...rest: unknown[]
): FullBinderPackPedigreeRow[] {
  const normalized = normalizeInput(input, rest);
  return buildPedigreeRows(normalized);
}

export function renderFullBinderPackHtml(input: unknown, ...rest: unknown[]): string {
  const normalized = normalizeInput(input, rest);
  return renderDocument(normalized).html;
}

// Aliases
export const buildFullBinderPackHtml = buildFullBinderPack;
export const buildFullBinderPackDocument = buildFullBinderPack;
export const buildFullBinder = buildFullBinderPack;
export const buildFullBinderHtml = buildFullBinderPack;
export const buildFullBinderDocument = buildFullBinderPack;

export const buildFullHerdBinderPack = buildFullBinderPack;
export const buildFullHerdBinderPackHtml = buildFullBinderPack;
export const buildFullHerdBinderPackDocument = buildFullBinderPack;
export const buildFullHerdBinder = buildFullBinderPack;
export const buildFullHerdBinderHtml = buildFullBinderPack;

export const buildCompleteHerdBinderPack = buildFullBinderPack;
export const buildCompleteHerdBinderPackHtml = buildFullBinderPack;
export const buildCompleteBinderPack = buildFullBinderPack;
export const buildCompleteBinderPackHtml = buildFullBinderPack;

export const buildHerdBinderPack = buildFullBinderPack;
export const buildHerdBinderPackHtml = buildFullBinderPack;
export const buildBinderPack = buildFullBinderPack;
export const buildBinderPackHtml = buildFullBinderPack;

export const buildFullBinderPackPrintHtml = buildFullBinderPack;
export const renderFullBinderPack = renderFullBinderPackHtml;

export const buildFullBinderRows = buildFullBinderPackRows;
export const buildFullBinderPackRoster = buildFullBinderPackRows;
export const buildFullBinderRoster = buildFullBinderPackRows;

export { buildFullBinderPack as buildFullBinderPackResult };
export { buildFullBinderPackRows as buildFullBinderRosterRows };
