/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds a one-page Veterinary Visit Packet from records the app already
 * holds: signalment, age, body condition score, up to six recent weights, every active medication
 * withdrawal (even when the log is older than 14 days) and the last 14 days of care notes. Missing
 * fields print "Not recorded". All user text is escaped before it reaches the print HTML.
 * PART 2 — FOR AI / DEVELOPERS: Pure string builder and safe HTML renderer
 * (`src/domain/vetVisitPacket.ts`), no DOM or network calls. Calendar math uses the shared
 * `Date.UTC` helpers in `models`; active holds reuse `resolveCareLogWithdrawalClearDateIso`.
 */

import { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';
import { resolveCareLogWithdrawalClearDateIso } from './alerts';
import { SLUG_NON_ALNUM_PATTERN, escapeSafeHtml } from './inputSanitization';
import {
  diffCalendarDaysIso,
  formatReadableDate,
  formatWeight,
  parseIsoUtcMs,
  todayDateIso,
  type Animal,
  type CareLog,
} from './models';

const NOT_RECORDED = 'Not recorded';
const CARE_WINDOW_DAYS = 14;
const MAX_RECENT_WEIGHTS = 6;

export interface VetVisitPacketSignalment {
  readonly animalId: string;
  readonly name: string;
  readonly tattoo: string;
  readonly species: string;
  readonly breedVariety: string;
  readonly sex: string;
  readonly birthDateIso: string;
  readonly birthDate: string;
  readonly age: string;
  readonly weight: string;
  readonly bodyConditionScore: string;
  readonly breeder: string;
  readonly owner: string;
  readonly status: string;
}

export interface VetVisitPacketWeight {
  readonly id: string;
  readonly dateIso: string;
  readonly date: string;
  readonly weightGrams: number;
  readonly weight: string;
  readonly notes: string;
}

export interface VetVisitPacketWithdrawal {
  readonly id: string;
  readonly dateIso: string;
  readonly date: string;
  readonly medication: string;
  readonly dosage: string;
  readonly route: string;
  readonly clearDateIso: string;
  readonly clearDate: string;
  readonly daysRemaining: number;
}

export interface VetVisitPacketCareNote {
  readonly id: string;
  readonly dateIso: string;
  readonly date: string;
  readonly type: string;
  readonly title: string;
  readonly summary: string;
  readonly notes: string;
}

export interface VetVisitPacket {
  readonly generatedDateIso: string;
  readonly generatedDate: string;
  readonly signalment: VetVisitPacketSignalment;
  readonly recentWeights: readonly VetVisitPacketWeight[];
  readonly activeWithdrawals: readonly VetVisitPacketWithdrawal[];
  readonly careNotes: readonly VetVisitPacketCareNote[];
  /** Alias of `careNotes` for callers that name the 14-day section by its window. */
  readonly recentCare: readonly VetVisitPacketCareNote[];
}

function clean(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function recorded(value: unknown): string {
  const text = clean(value);
  return text || NOT_RECORDED;
}

function weightLabel(grams: number): string {
  return Number.isFinite(grams) && grams > 0 ? formatWeight(grams, 'lbs') : NOT_RECORDED;
}

function dateLabel(iso: string): string {
  return parseIsoUtcMs(iso) !== null ? formatReadableDate(iso) : NOT_RECORDED;
}

function formatAge(birthDateIso: string, todayIso: string): string {
  const days = diffCalendarDaysIso(birthDateIso, todayIso);
  if (days === null || days < 0) return NOT_RECORDED;
  if (days < 31) return `${days} day${days === 1 ? '' : 's'}`;
  const [by, bm, bd] = birthDateIso.split('-').map(Number);
  const [ty, tm, td] = todayIso.split('-').map(Number);
  let years = ty - by;
  let months = tm - bm;
  if (td < bd) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years > 0) {
    return `${years} yr${years === 1 ? '' : 's'}${months > 0 ? ` ${months} mo` : ''}`;
  }
  if (months > 0) return `${months} mo`;
  return `${days} day${days === 1 ? '' : 's'}`;
}

function medicationName(log: CareLog): string {
  const med = clean(log.medicationName);
  if (med) return med;
  const title = clean(log.title);
  return title && title !== 'Health / Vet' ? title : 'Medication';
}

function bcsText(log: Pick<CareLog, 'bodyConditionScore' | 'bodyConditionScale'>): string {
  const score = log.bodyConditionScore;
  if (typeof score !== 'number' || !Number.isFinite(score) || score <= 0) return NOT_RECORDED;
  const scale = log.bodyConditionScale === 9 ? 9 : 5;
  return `${score} / ${scale}`;
}

function careSummary(log: CareLog): string {
  const parts: string[] = [];
  if (log.type === 'Health / Vet') {
    parts.push(medicationName(log));
    const dosage = clean(log.dosage);
    if (dosage) parts.push(dosage);
    const route = clean(log.administrationRoute);
    if (route) parts.push(`via ${route}`);
  } else if (log.type === 'Weight Check' && log.weightGrams > 0) {
    parts.push(weightLabel(log.weightGrams));
  } else if (log.type === 'Health Score / BCS') {
    parts.push(`BCS ${bcsText(log)}`);
  } else {
    const title = clean(log.title);
    if (title) parts.push(title);
  }
  return parts.join(' · ') || NOT_RECORDED;
}

function belongsToAnimal(log: CareLog, animalId: string): boolean {
  return !animalId || !log.animalId || log.animalId === animalId;
}

function compareDateDesc(a: { dateIso: string; id: string }, b: { dateIso: string; id: string }): number {
  return (b.dateIso || '').localeCompare(a.dateIso || '') || (a.id || '').localeCompare(b.id || '');
}

/**
 * Builds the structured Veterinary Visit Packet for one animal as of `todayIso` (UTC calendar
 * date math). Missing values stay `Not recorded`; no weight, dose or date is invented.
 */
export function buildVetVisitPacket(
  animal: Animal,
  weights: readonly CareLog[] = [],
  careEntries: readonly CareLog[] = [],
  todayIso: string = todayDateIso()
): VetVisitPacket {
  const requestedToday = clean(todayIso);
  const today = parseIsoUtcMs(requestedToday) !== null ? requestedToday : todayDateIso();
  const animalId = clean(animal.id);
  const logs = (Array.isArray(careEntries) ? careEntries : []).filter(
    (log): log is CareLog => Boolean(log) && belongsToAnimal(log, animalId)
  );

  const weightSource = (Array.isArray(weights) ? weights : []).filter(
    (log): log is CareLog => Boolean(log) && belongsToAnimal(log, animalId)
  );
  const weightLogs = (weightSource.length > 0 ? weightSource : logs)
    .filter((log) => Number.isFinite(log.weightGrams) && log.weightGrams > 0 && parseIsoUtcMs(log.dateIso) !== null)
    .sort(compareDateDesc);
  const recentWeights: VetVisitPacketWeight[] = weightLogs
    .slice(0, MAX_RECENT_WEIGHTS)
    .map((log) => ({
      id: clean(log.id),
      dateIso: clean(log.dateIso),
      date: dateLabel(clean(log.dateIso)),
      weightGrams: log.weightGrams,
      weight: weightLabel(log.weightGrams),
      notes: recorded(log.notes),
    }));

  const activeWithdrawals: VetVisitPacketWithdrawal[] = logs
    .map((log) => {
      const clearDateIso = resolveCareLogWithdrawalClearDateIso(log);
      const daysRemaining = clearDateIso ? diffCalendarDaysIso(today, clearDateIso) : null;
      if (!clearDateIso || daysRemaining === null || daysRemaining <= 0) return null;
      return {
        id: clean(log.id),
        dateIso: clean(log.dateIso),
        date: dateLabel(clean(log.dateIso)),
        medication: medicationName(log),
        dosage: recorded(log.dosage),
        route: recorded(log.administrationRoute),
        clearDateIso,
        clearDate: dateLabel(clearDateIso),
        daysRemaining,
      };
    })
    .filter((entry): entry is VetVisitPacketWithdrawal => entry !== null)
    .sort(
      (a, b) =>
        a.clearDateIso.localeCompare(b.clearDateIso) ||
        (b.dateIso || '').localeCompare(a.dateIso || '') ||
        a.id.localeCompare(b.id)
    );

  const careNotes: VetVisitPacketCareNote[] = logs
    .filter((log) => {
      const ageDays = diffCalendarDaysIso(clean(log.dateIso), today);
      return ageDays !== null && ageDays >= 0 && ageDays < CARE_WINDOW_DAYS;
    })
    .sort(compareDateDesc)
    .map((log) => ({
      id: clean(log.id),
      dateIso: clean(log.dateIso),
      date: dateLabel(clean(log.dateIso)),
      type: recorded(log.type),
      title: recorded(log.title),
      summary: careSummary(log),
      notes: recorded(log.notes),
    }));

  const bcsSource = logs
    .filter(
      (log) =>
        log.type === 'Health Score / BCS' &&
        typeof log.bodyConditionScore === 'number' &&
        Number.isFinite(log.bodyConditionScore) &&
        log.bodyConditionScore > 0 &&
        parseIsoUtcMs(clean(log.dateIso)) !== null
    )
    .sort(compareDateDesc)[0];

  const birthDateIso = clean(animal.birthDateIso);
  const breedVariety = [clean(animal.breed), clean(animal.variety)].filter(Boolean).join(' / ');
  const latestWeightGrams =
    weightLogs.length > 0 ? weightLogs[0].weightGrams : animal.weightGrams;

  const signalment: VetVisitPacketSignalment = {
    animalId: recorded(animal.id),
    name: recorded(animal.name),
    tattoo: recorded(animal.tattoo),
    species: recorded(animal.species),
    breedVariety: breedVariety || NOT_RECORDED,
    sex: recorded(animal.sex),
    birthDateIso: parseIsoUtcMs(birthDateIso) !== null ? birthDateIso : '',
    birthDate: dateLabel(birthDateIso),
    age: parseIsoUtcMs(birthDateIso) !== null ? formatAge(birthDateIso, today) : NOT_RECORDED,
    weight: weightLabel(latestWeightGrams),
    bodyConditionScore: bcsSource ? bcsText(bcsSource) : NOT_RECORDED,
    breeder: recorded(animal.breederName),
    owner: recorded(animal.ownerName),
    status: recorded(animal.status),
  };

  return {
    generatedDateIso: today,
    generatedDate: dateLabel(today),
    signalment,
    recentWeights,
    activeWithdrawals,
    careNotes,
    recentCare: careNotes,
  };
}

/** Safe printable file name for one animal's Veterinary Visit Packet. */
export function buildVetVisitPacketFileName(animal: Animal): string {
  const raw = (clean(animal.tattoo) || clean(animal.name) || clean(animal.id) || 'animal')
    .toLowerCase()
    .replace(SLUG_NON_ALNUM_PATTERN, '-')
    .replace(/^-+|-+$/g, '');
  return `vet-visit-packet-${raw || 'animal'}.htm`;
}

/**
 * Renders the one-page grayscale-safe Veterinary Visit Packet HTML. Every field and note is escaped.
 */
export function renderVetVisitPacketHtml(
  packet: VetVisitPacket,
  options?: { workspaceName?: string }
): string {
  const e = escapeSafeHtml;
  const s = packet.signalment;
  const workspace = clean(options?.workspaceName);

  const signalmentRows: Array<[string, string]> = [
    ['Name', s.name],
    ['ID / Tattoo', s.tattoo],
    ['Species', s.species],
    ['Breed / Variety', s.breedVariety],
    ['Sex', s.sex],
    ['Birth Date', s.birthDate],
    ['Age', s.age],
    ['Weight', s.weight],
    ['Body Condition Score', s.bodyConditionScore],
    ['Breeder', s.breeder],
    ['Owner', s.owner],
    ['Status', s.status],
  ];

  const weightsHtml =
    packet.recentWeights.length === 0
      ? `<p class="empty">${NOT_RECORDED}</p>`
      : `<table>
        <thead><tr><th scope="col">Date</th><th scope="col">Weight</th><th scope="col">Notes</th></tr></thead>
        <tbody>${packet.recentWeights
          .map(
            (row) =>
              `<tr><td>${e(row.date)}</td><td>${e(row.weight)}</td><td>${e(row.notes)}</td></tr>`
          )
          .join('')}</tbody>
      </table>`;

  const withdrawalsHtml =
    packet.activeWithdrawals.length === 0
      ? `<p class="empty">None active as of ${e(packet.generatedDate)}.</p>`
      : `<table>
        <thead><tr><th scope="col">Log Date</th><th scope="col">Medication</th><th scope="col">Dosage</th><th scope="col">Route</th><th scope="col">Clears</th><th scope="col">Days Left</th></tr></thead>
        <tbody>${packet.activeWithdrawals
          .map(
            (row) =>
              `<tr><td>${e(row.date)}</td><td>${e(row.medication)}</td><td>${e(row.dosage)}</td><td>${e(row.route)}</td><td><strong>${e(row.clearDate)}</strong></td><td>${row.daysRemaining}</td></tr>`
          )
          .join('')}</tbody>
      </table>`;

  const careHtml =
    packet.careNotes.length === 0
      ? `<p class="empty">${NOT_RECORDED}</p>`
      : `<table>
        <thead><tr><th scope="col">Date</th><th scope="col">Type</th><th scope="col">Treatment / Detail</th><th scope="col">Notes</th></tr></thead>
        <tbody>${packet.careNotes
          .map(
            (row) =>
              `<tr><td>${e(row.date)}</td><td>${e(row.type)}</td><td>${e(row.summary)}</td><td>${e(row.notes)}</td></tr>`
          )
          .join('')}</tbody>
      </table>`;

  return renderHtmlDocument({
    title: `Vet Visit Packet - ${e(s.name)}`,
    styles: `
  @page { size: letter portrait; margin: 0.45in; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #000000; }
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; margin: 0; padding: 0; font-size: 10.5px; line-height: 1.32; }
  .sheet { max-width: 7.6in; margin: 0 auto; }
  header { border-bottom: 2px solid #000000; padding-bottom: 5px; margin-bottom: 7px; }
  h1 { font-size: 18px; line-height: 1.15; margin: 0; }
  h2 { font-size: 11.5px; line-height: 1.2; margin: 9px 0 4px 0; padding-bottom: 2px; border-bottom: 1px solid #555555; text-transform: uppercase; letter-spacing: 0.03em; }
  .meta { font-size: 9.5px; margin: 3px 0 0 0; color: #222222; }
  table { width: 100%; border-collapse: collapse; margin: 0 0 2px 0; }
  th, td { border: 1px solid #777777; padding: 3px 5px; text-align: left; vertical-align: top; }
  th { background: #f0f0f0; font-weight: bold; }
  th[scope="row"] { width: 22%; background: #f7f7f7; }
  .signalment { display: grid; grid-template-columns: 1fr 1fr; gap: 0 8px; }
  .signalment table { margin: 0; }
  .empty { margin: 0 0 2px 0; padding: 4px 6px; border: 1px dashed #777777; }
  .notes-box { min-height: 1.1in; border: 1px solid #333333; margin-top: 3px; background: #ffffff; }
  .footer { margin-top: 7px; font-size: 8.5px; color: #333333; }
  .avoid-break { break-inside: avoid; page-break-inside: avoid; }
  @media print { body { print-color-adjust: economy; -webkit-print-color-adjust: economy; } }
`,
    body: `
  <main class="sheet">
    <header>
      <h1>Vet Visit Packet — ${e(s.name)}</h1>
      <p class="meta">${workspace ? `<strong>${e(workspace)}</strong> &middot; ` : ''}Prepared ${e(packet.generatedDate)} &middot; Offline summary from stored records</p>
    </header>

    <section class="avoid-break" aria-labelledby="signalment-heading">
      <h2 id="signalment-heading">Signalment</h2>
      <div class="signalment">
        <table>
          <tbody>${signalmentRows
            .slice(0, 6)
            .map(
              ([label, value]) =>
                `<tr><th scope="row">${e(label)}</th><td>${e(value)}</td></tr>`
            )
            .join('')}</tbody>
        </table>
        <table>
          <tbody>${signalmentRows
            .slice(6)
            .map(
              ([label, value]) =>
                `<tr><th scope="row">${e(label)}</th><td>${e(value)}</td></tr>`
            )
            .join('')}</tbody>
        </table>
      </div>
    </section>

    <section class="avoid-break" aria-labelledby="weights-heading">
      <h2 id="weights-heading">Recent Weights (Up to 6)</h2>
      ${weightsHtml}
    </section>

    <section class="avoid-break" aria-labelledby="withdrawals-heading">
      <h2 id="withdrawals-heading">Active Medication Withdrawals</h2>
      ${withdrawalsHtml}
    </section>

    <section class="avoid-break" aria-labelledby="care-heading">
      <h2 id="care-heading">Care Notes — Last 14 Days</h2>
      ${careHtml}
    </section>

    <section class="avoid-break" aria-labelledby="owner-notes-heading">
      <h2 id="owner-notes-heading">Owner Notes for the Vet</h2>
      <div class="notes-box"></div>
    </section>

    <p class="footer">Generated on this device from stored records. Blank fields mean no record was entered.</p>
  </main>
`,
    metaTags: defaultHtmlMetaTags({ viewport: '1.0', preserveAccentInk: true }),
  });
}
