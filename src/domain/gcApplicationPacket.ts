/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the Grand Champion application packet from one animal and its legs:
 * the animal summary, one line for each of the three legs, the full-size certificate photo
 * references, and a readiness result that names every missing item in plain English.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure domain helper (WO-107 Slice A). No DOM and no React imports. Show dates are plain
 * `YYYY-MM-DD` strings read as UTC calendar days. A missing or bad field stays blank and makes the
 * packet `notReady`; a leg, judge, certificate number or photo is never invented.
 */

export interface GcApplicationAnimalInput {
  /** The animal's registered name. */
  registeredName?: string | null;
  earNumber?: string | null;
  sex?: string | null;
  variety?: string | null;
  /** Plain YYYY-MM-DD date of birth. */
  dateOfBirthIso?: string | null;
  breeder?: string | null;
}

export interface GcApplicationLegInput {
  /** Plain YYYY-MM-DD show date. */
  showDateIso?: string | null;
  judgeName?: string | null;
  certificateNumber?: string | null;
  /** Full-size certificate photo references carried for this leg. */
  certificatePhotos?: readonly (string | null | undefined)[] | null;
}

export interface GcApplicationInput {
  animal?: GcApplicationAnimalInput | null;
  /** The animal's legs, in leg-number order (slot 1 is leg 1). */
  legs?: readonly (GcApplicationLegInput | null | undefined)[] | null;
}

export interface GcApplicationSummary {
  registeredName: string;
  earNumber: string;
  sex: string;
  variety: string;
  dateOfBirth: string;
  breeder: string;
}

export interface GcApplicationLegLine {
  legNumber: number;
  /** Normalized YYYY-MM-DD UTC show date, or blank when missing or invalid. */
  showDate: string;
  judgeName: string;
  certificateNumber: string;
}

export interface GcApplicationReadiness {
  status: 'ready' | 'notReady';
  /** One plain-English line per missing item; empty only when ready. */
  missing: string[];
}

export interface GcApplicationPacket {
  summary: GcApplicationSummary;
  /** Always three leg lines, numbered 1 to 3; a missing leg keeps blank fields. */
  legs: GcApplicationLegLine[];
  /** Full-size certificate photo references for the legs that carry them. */
  certificatePhotos: string[];
  readiness: GcApplicationReadiness;
}

const REQUIRED_LEG_COUNT = 3;

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Reads a plain YYYY-MM-DD date as UTC midnight milliseconds, or null when it is not a real day. */
export function parseGcApplicationUtcDay(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1000) return null;
  const ms = Date.UTC(year, month - 1, day);
  const date = new Date(ms);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return ms;
}

function formatUtcDay(ms: number): string {
  const date = new Date(ms);
  const year = String(date.getUTCFullYear()).padStart(4, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function currentUtcDay(): string {
  return new Date().toISOString().slice(0, 10);
}

function cleanPhotos(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const photos: string[] = [];
  for (const item of value) {
    const ref = cleanText(item);
    if (ref) photos.push(ref);
  }
  return photos;
}

/**
 * Builds the Grand Champion application packet for one animal.
 *
 * `todayIso` is the UTC reference day for the "future show date" check; it defaults to the current
 * UTC day. The packet is `ready` only when the animal summary is complete, all three legs are
 * present with a real non-future show date, judge name and certificate number, and every leg has at
 * least one full-size certificate photo. Otherwise it is `notReady` with one line per missing item.
 */
export function buildGcApplicationPacket(
  input?: GcApplicationInput | null,
  todayIso?: string | null
): GcApplicationPacket {
  const safeInput = input && typeof input === 'object' ? input : {};
  const animal =
    safeInput.animal && typeof safeInput.animal === 'object' ? safeInput.animal : {};
  const rawLegs = Array.isArray(safeInput.legs) ? safeInput.legs : [];
  const todayMs = parseGcApplicationUtcDay(todayIso) ?? parseGcApplicationUtcDay(currentUtcDay());

  const summary: GcApplicationSummary = {
    registeredName: cleanText(animal.registeredName),
    earNumber: cleanText(animal.earNumber),
    sex: cleanText(animal.sex),
    variety: cleanText(animal.variety),
    dateOfBirth: cleanText(animal.dateOfBirthIso),
    breeder: cleanText(animal.breeder),
  };

  const missing: string[] = [];
  if (!summary.registeredName) missing.push('animal has no registered name');
  if (!summary.earNumber) missing.push('animal has no ear number');
  if (!summary.sex) missing.push('animal has no sex');
  if (!summary.variety) missing.push('animal has no variety');
  if (!summary.dateOfBirth) missing.push('animal has no date of birth');
  if (!summary.breeder) missing.push('animal has no breeder');

  const legs: GcApplicationLegLine[] = [];
  const certificatePhotos: string[] = [];

  for (let index = 0; index < REQUIRED_LEG_COUNT; index += 1) {
    const legNumber = index + 1;
    const leg = rawLegs[index];
    if (!leg || typeof leg !== 'object') {
      legs.push({ legNumber, showDate: '', judgeName: '', certificateNumber: '' });
      missing.push(`leg ${legNumber} is missing`);
      continue;
    }

    const legacyDateMs = parseGcApplicationUtcDay(leg.showDateIso);
    const showDate = legacyDateMs === null ? '' : formatUtcDay(legacyDateMs);
    const judgeName = cleanText(leg.judgeName);
    const certificateNumber = cleanText(leg.certificateNumber);
    const photos = cleanPhotos(leg.certificatePhotos);

    legs.push({ legNumber, showDate, judgeName, certificateNumber });

    if (legacyDateMs === null) {
      missing.push(
        cleanText(leg.showDateIso)
          ? `leg ${legNumber} show date is not a valid date`
          : `leg ${legNumber} has no show date`
      );
    } else if (todayMs !== null && legacyDateMs > todayMs) {
      missing.push(`leg ${legNumber} show date is in the future`);
    }
    if (!judgeName) missing.push(`leg ${legNumber} has no judge name`);
    if (!certificateNumber) missing.push(`leg ${legNumber} has no certificate number`);
    if (photos.length === 0) {
      missing.push(`leg ${legNumber} has no certificate photo`);
    } else {
      certificatePhotos.push(...photos);
    }
  }

  return {
    summary,
    legs,
    certificatePhotos,
    readiness: {
      status: missing.length === 0 ? 'ready' : 'notReady',
      missing,
    },
  };
}
