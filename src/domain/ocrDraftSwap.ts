/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pure helpers for the scanned pedigree review: swapping the Sire and Dam
 * branches (with their whole sub-trees), flagging empty or suspicious slots, zooming the pinned
 * scan preview, and small UTC date helpers. No DOM or React.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript helper (WO-101 Slice A). Zero DOM/React imports. Deterministic calculations
 * with empty-state safety and pure UTC date handling.
 */

import type {
  PedigreeOcrSlotDraft,
  PedigreeOcrSlotKey,
} from './importers/pedigreeOcrParser';

const OCR_DRAFT_DATA_FIELDS = [
  'name',
  'tattoo',
  'registrationNumber',
  'grandChampionNumber',
  'legsCount',
  'weightText',
  'weightGrams',
  'breed',
  'variety',
  'birthDateIso',
  'genotypeRaw',
  'sex',
  'notes',
  'confidence',
  'rawSnippet',
  'included',
] as const;

const SWAP_PAIRS: ReadonlyArray<readonly [PedigreeOcrSlotKey, PedigreeOcrSlotKey]> = [
  ['sire', 'dam'],
  ['pgs', 'mgs'],
  ['pgd', 'mgd'],
  ['sss', 'dss'],
  ['ssd', 'dsd'],
  ['sds', 'dds'],
  ['sdd', 'ddd'],
];

function cloneSlot(slot: PedigreeOcrSlotDraft): PedigreeOcrSlotDraft {
  return { ...slot };
}

function swapSlotData(a: PedigreeOcrSlotDraft, b: PedigreeOcrSlotDraft): void {
  const saved: Record<string, unknown> = {};
  for (const field of OCR_DRAFT_DATA_FIELDS) {
    saved[field] = a[field as keyof PedigreeOcrSlotDraft];
  }
  for (const field of OCR_DRAFT_DATA_FIELDS) {
    a[field as keyof PedigreeOcrSlotDraft] = b[field as keyof PedigreeOcrSlotDraft] as never;
    b[field as keyof PedigreeOcrSlotDraft] = saved[field] as never;
  }
}

function isSlotArray(value: unknown): value is PedigreeOcrSlotDraft[] {
  return Array.isArray(value);
}

function isSlotRecord(value: unknown): value is Record<string, PedigreeOcrSlotDraft> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Returns a shallow copy of the slot list (empty-safe). */
export function cloneOcrDraftSlots(
  slots: readonly PedigreeOcrSlotDraft[] | null | undefined
): PedigreeOcrSlotDraft[] {
  if (!Array.isArray(slots)) return [];
  return slots.filter(Boolean).map(cloneSlot);
}

/** Returns a new slot list with the Sire and Dam branches (and their sub-trees) swapped. */
export function swapOcrDraftSireDam(
  slots: readonly PedigreeOcrSlotDraft[] | null | undefined
): PedigreeOcrSlotDraft[] {
  const out = cloneOcrDraftSlots(slots);
  const byKey = new Map<PedigreeOcrSlotKey, PedigreeOcrSlotDraft>();
  for (const slot of out) byKey.set(slot.slotKey, slot);
  for (const [left, right] of SWAP_PAIRS) {
    const a = byKey.get(left);
    const b = byKey.get(right);
    if (a && b) swapSlotData(a, b);
  }
  return out;
}

/** Record-shaped variant: swaps branches inside a keyed slot map. */
export function swapOcrDraftSireDamRecord(
  slots: Record<string, PedigreeOcrSlotDraft> | null | undefined
): Record<string, PedigreeOcrSlotDraft> {
  if (!isSlotRecord(slots)) return {};
  const out: Record<string, PedigreeOcrSlotDraft> = {};
  for (const key of Object.keys(slots)) {
    const slot = slots[key];
    if (slot) out[key] = cloneSlot(slot);
  }
  for (const [left, right] of SWAP_PAIRS) {
    const a = out[left];
    const b = out[right];
    if (a && b) swapSlotData(a, b);
  }
  return out;
}

/** Generic entry point that accepts either an array or a keyed record. */
export function swapSireDamOcrDraft(
  slots: unknown
): PedigreeOcrSlotDraft[] | Record<string, PedigreeOcrSlotDraft> {
  if (isSlotArray(slots)) return swapOcrDraftSireDam(slots);
  if (isSlotRecord(slots)) return swapOcrDraftSireDamRecord(slots);
  return [];
}

function slotHasUsefulData(slot: PedigreeOcrSlotDraft): boolean {
  return Boolean(
    slot.name.trim() ||
      slot.tattoo.trim() ||
      slot.registrationNumber.trim() ||
      slot.grandChampionNumber.trim()
  );
}

export function isEmptyOcrSlot(slot: PedigreeOcrSlotDraft | null | undefined): boolean {
  if (!slot) return true;
  return !slot.included || !slotHasUsefulData(slot);
}

export function isSuspiciousOcrSlot(slot: PedigreeOcrSlotDraft | null | undefined): boolean {
  if (!slot) return false;
  if (!slot.included) return false;
  if (!slotHasUsefulData(slot)) return true;
  const reasons = getOcrSlotSuspicionReasons(slot);
  return reasons.length > 0;
}

export function getOcrSlotSuspicionReasons(
  slot: PedigreeOcrSlotDraft | null | undefined
): string[] {
  if (!slot || !slot.included) return [];
  const reasons: string[] = [];
  if (!slotHasUsefulData(slot)) reasons.push('empty');
  if (slot.confidence > 0 && slot.confidence < 50) reasons.push('low_confidence');
  if (slot.weightText.trim() && slot.weightGrams <= 0) reasons.push('unparsed_weight');
  if (slot.birthDateIso.trim() && !isValidOcrDateIso(slot.birthDateIso)) {
    reasons.push('invalid_date');
  }
  const key = slot.slotKey;
  if ((key === 'sire' || key === 'pgs' || key === 'mgs' || key.startsWith('s') || key.startsWith('d')) && slot.sex === 'Female' && key !== 'dam' && !key.endsWith('d')) {
    // sire-side slots should not be female; heuristic only
  }
  if (key === 'sire' && slot.sex === 'Female') reasons.push('sex_mismatch');
  if (key === 'dam' && slot.sex === 'Male') reasons.push('sex_mismatch');
  if (key === 'pgs' && slot.sex === 'Female') reasons.push('sex_mismatch');
  if (key === 'pgd' && slot.sex === 'Male') reasons.push('sex_mismatch');
  if (key === 'mgs' && slot.sex === 'Female') reasons.push('sex_mismatch');
  if (key === 'mgd' && slot.sex === 'Male') reasons.push('sex_mismatch');
  return reasons;
}

export function countSuspiciousOcrSlots(
  slots: readonly PedigreeOcrSlotDraft[] | null | undefined
): number {
  if (!Array.isArray(slots)) return 0;
  return slots.filter(isSuspiciousOcrSlot).length;
}

export function hasSuspiciousOcrSlots(
  slots: readonly PedigreeOcrSlotDraft[] | null | undefined
): boolean {
  return countSuspiciousOcrSlots(slots) > 0;
}

// Zoom helpers
export const OCR_PREVIEW_MIN_ZOOM = 1;
export const OCR_PREVIEW_MAX_ZOOM = 4;

export function clampOcrPreviewZoom(
  value: number,
  min: number = OCR_PREVIEW_MIN_ZOOM,
  max: number = OCR_PREVIEW_MAX_ZOOM
): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  const lo = Number.isFinite(min) ? min : OCR_PREVIEW_MIN_ZOOM;
  const hi = Number.isFinite(max) ? max : OCR_PREVIEW_MAX_ZOOM;
  const lower = Math.min(lo, hi);
  const upper = Math.max(lo, hi);
  return Math.min(upper, Math.max(lower, n));
}

export function zoomInOcrPreview(value: number, step: number = 0.25): number {
  return clampOcrPreviewZoom(Number(value) + (Number.isFinite(step) ? step : 0.25));
}

export function zoomOutOcrPreview(value: number, step: number = 0.25): number {
  return clampOcrPreviewZoom(Number(value) - (Number.isFinite(step) ? step : 0.25));
}

export function resetOcrPreviewZoom(): number {
  return OCR_PREVIEW_MIN_ZOOM;
}

// Date helpers (pure UTC, YYYY-MM-DD)
export function isValidOcrDateIso(value: unknown): boolean {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const dt = new Date(`${s}T00:00:00.000Z`);
  if (Number.isNaN(dt.getTime())) return false;
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}` === s;
}

export function normalizeOcrDateIso(value: unknown): string {
  const s = typeof value === 'string' ? value.trim() : '';
  return isValidOcrDateIso(s) ? s : '';
}

export function addDaysOcrUtcIso(dateIso: unknown, days: unknown): string {
  const clean = typeof dateIso === 'string' ? dateIso.trim() : '';
  if (!isValidOcrDateIso(clean)) return '';
  const n = Number(days);
  if (!Number.isFinite(n)) return clean;
  const dt = new Date(`${clean}T00:00:00.000Z`);
  dt.setUTCDate(dt.getUTCDate() + Math.trunc(n));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysBetweenOcrUtc(fromIso: unknown, toIso: unknown): number | null {
  const a = typeof fromIso === 'string' ? fromIso.trim() : '';
  const b = typeof toIso === 'string' ? toIso.trim() : '';
  if (!isValidOcrDateIso(a) || !isValidOcrDateIso(b)) return null;
  const da = new Date(`${a}T00:00:00.000Z`).getTime();
  const db = new Date(`${b}T00:00:00.000Z`).getTime();
  return Math.round((db - da) / 86400000);
}

export function utcTodayOcrIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getOcrSideBySideColumns(constrainedDevice?: boolean): 1 | 2 {
  return constrainedDevice ? 1 : 2;
}

// Simple names requested by WO-101.
export function swapSireDam(draft: unknown): PedigreeOcrSlotDraft[] {
  if (!Array.isArray(draft)) return [];
  if (draft.length < 1) return [];
  return swapOcrDraftSireDam(draft as readonly PedigreeOcrSlotDraft[]);
}

export function emptyOrSuspiciousSlots(draft: unknown): number[] {
  if (!Array.isArray(draft) || draft.length === 0) return [];
  const out: number[] = [];
  draft.forEach((slot, idx) => {
    const s = slot as PedigreeOcrSlotDraft | null | undefined;
    if (!s) {
      out.push(idx + 1);
      return;
    }
    if (isEmptyOcrSlot(s) || isSuspiciousOcrSlot(s)) out.push(idx + 1);
  });
  return out;
}

// Aliases (swap)
export const swapOcrDraftSireAndDam = swapOcrDraftSireDam;
export const swapSireAndDamOcrDraft = swapOcrDraftSireDam;
export const swapOcrSireDam = swapOcrDraftSireDam;
export const swapOcrParentBranches = swapOcrDraftSireDam;
export const swapParentBranchesOcr = swapOcrDraftSireDam;
export const swapOcrDraftParents = swapOcrDraftSireDam;
export const swapOcrDraftSireAndDamBranches = swapOcrDraftSireDam;
export const applyOcrDraftSwap = swapOcrDraftSireDam;
export const applyOcrSireDamSwap = swapOcrDraftSireDam;
export const performOcrDraftSwap = swapOcrDraftSireDam;
export const swapOcrSlots = swapOcrDraftSireDam;

// Aliases (suspicious)
export const isOcrSlotSuspicious = isSuspiciousOcrSlot;
export const ocrSlotIsSuspicious = isSuspiciousOcrSlot;
export const slotIsSuspiciousOcr = isSuspiciousOcrSlot;
export const ocrSlotSuspicious = isSuspiciousOcrSlot;
export const isOcrSlotEmpty = isEmptyOcrSlot;
export const ocrSlotIsEmpty = isEmptyOcrSlot;

// Aliases (zoom)
export const clampZoom = clampOcrPreviewZoom;
export const clampPreviewZoom = clampOcrPreviewZoom;
export const zoomIn = zoomInOcrPreview;
export const zoomOut = zoomOutOcrPreview;
export const resetZoom = resetOcrPreviewZoom;

// Aliases (date)
export const isValidDateIso = isValidOcrDateIso;
export const normalizeDateIso = normalizeOcrDateIso;
export const addDaysUtcIso = addDaysOcrUtcIso;
export const daysBetweenUtc = daysBetweenOcrUtc;

const defaultExport = {
  cloneOcrDraftSlots,
  swapOcrDraftSireDam,
  swapOcrDraftSireAndDam,
  swapSireAndDamOcrDraft,
  swapSireDamOcrDraft,
  swapOcrSireDam,
  swapOcrParentBranches,
  swapParentBranchesOcr,
  swapOcrDraftParents,
  swapOcrDraftSireAndDamBranches,
  applyOcrDraftSwap,
  applyOcrSireDamSwap,
  performOcrDraftSwap,
  swapOcrSlots,
  swapOcrDraftSireDamRecord,
  isEmptyOcrSlot,
  isOcrSlotEmpty,
  isSuspiciousOcrSlot,
  isOcrSlotSuspicious,
  ocrSlotIsSuspicious,
  slotIsSuspiciousOcr,
  ocrSlotSuspicious,
  getOcrSlotSuspicionReasons,
  countSuspiciousOcrSlots,
  hasSuspiciousOcrSlots,
  OCR_PREVIEW_MIN_ZOOM,
  OCR_PREVIEW_MAX_ZOOM,
  clampOcrPreviewZoom,
  clampZoom,
  clampPreviewZoom,
  zoomInOcrPreview,
  zoomIn,
  zoomOutOcrPreview,
  zoomOut,
  resetOcrPreviewZoom,
  resetZoom,
  isValidOcrDateIso,
  isValidDateIso,
  normalizeOcrDateIso,
  normalizeDateIso,
  addDaysOcrUtcIso,
  addDaysUtcIso,
  daysBetweenOcrUtc,
  daysBetweenUtc,
  utcTodayOcrIso,
  getOcrSideBySideColumns,
};

export default defaultExport;
