/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pure helpers for the Dictate button on barn notes. They clean up
 * dictated text, join it with an existing note, count words, and do safe UTC date math.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript helper (`src/domain/voiceDictationSupport.ts`). Zero DOM or React imports.
 * Deterministic calculations, empty-state safety, and pure `YYYY-MM-DD` UTC date math.
 */

export const VOICE_DICTATION_MAX_CHARS = 4000;
export const DICTATION_MAX_CHARS = VOICE_DICTATION_MAX_CHARS;
export const MAX_DICTATION_CHARS = VOICE_DICTATION_MAX_CHARS;

export interface VoiceDictationValidation {
  readonly ok: boolean;
  readonly message: string;
}

export interface VoiceDictationSupportResult {
  readonly transcript: string;
  readonly wordCount: number;
  readonly charCount: number;
  readonly valid: boolean;
  readonly message: string;
}

function asText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value instanceof Date) return value.toISOString();
  try {
    return String(value);
  } catch {
    // String() can throw on exotic objects; fall back to empty.
    return '';
  }
}

export function normalizeDictationTranscript(raw: unknown): string {
  return asText(raw).replace(/\s+/g, ' ').trim();
}

export function normalizeTranscript(raw: unknown): string {
  return normalizeDictationTranscript(raw);
}

export function cleanDictationTranscript(raw: unknown): string {
  return normalizeDictationTranscript(raw);
}

export function cleanTranscript(raw: unknown): string {
  return normalizeDictationTranscript(raw);
}

export function trimDictationTranscript(raw: unknown): string {
  return normalizeDictationTranscript(raw);
}

export function sanitizeDictationTranscript(raw: unknown): string {
  return normalizeDictationTranscript(raw);
}

export function collapseDictationWhitespace(raw: unknown): string {
  return normalizeDictationTranscript(raw);
}

export function normalizeVoiceDictationTranscript(raw: unknown): string {
  return normalizeDictationTranscript(raw);
}

export function mergeDictatedText(existing: unknown, dictated: unknown): string {
  const left = normalizeDictationTranscript(existing);
  const right = normalizeDictationTranscript(dictated);
  if (!left) return right;
  if (!right) return left;
  if (left === right) return left;
  if (left.endsWith(right)) return left;
  return `${left} ${right}`.trim();
}

export function mergeDictation(existing: unknown, dictated: unknown): string {
  return mergeDictatedText(existing, dictated);
}

export function mergeTranscript(existing: unknown, dictated: unknown): string {
  return mergeDictatedText(existing, dictated);
}

export function appendDictatedText(existing: unknown, dictated: unknown): string {
  return mergeDictatedText(existing, dictated);
}

export function appendDictation(existing: unknown, dictated: unknown): string {
  return mergeDictatedText(existing, dictated);
}

export function appendTranscript(existing: unknown, dictated: unknown): string {
  return mergeDictatedText(existing, dictated);
}

export function combineDictationText(existing: unknown, dictated: unknown): string {
  return mergeDictatedText(existing, dictated);
}

export function combineTranscripts(existing: unknown, dictated: unknown): string {
  return mergeDictatedText(existing, dictated);
}

export function dictationWordCount(text: unknown): number {
  const normalized = normalizeDictationTranscript(text);
  if (!normalized) return 0;
  return normalized.split(' ').length;
}

export function countDictationWords(text: unknown): number {
  return dictationWordCount(text);
}

export function wordCount(text: unknown): number {
  return dictationWordCount(text);
}

export function dictationCharCount(text: unknown): number {
  return normalizeDictationTranscript(text).length;
}

export function charCount(text: unknown): number {
  return dictationCharCount(text);
}

export function validateDictationTranscript(
  text: unknown,
  maxLength: number = VOICE_DICTATION_MAX_CHARS
): VoiceDictationValidation {
  const normalized = normalizeDictationTranscript(text);
  if (!normalized) {
    return { ok: false, message: 'No speech captured yet.' };
  }
  const safeMax = Number.isFinite(maxLength) && maxLength > 0 ? Math.floor(maxLength) : VOICE_DICTATION_MAX_CHARS;
  if (normalized.length > safeMax) {
    return { ok: false, message: `Dictation is too long (max ${safeMax} characters).` };
  }
  return { ok: true, message: '' };
}

export function validateTranscript(
  text: unknown,
  maxLength: number = VOICE_DICTATION_MAX_CHARS
): VoiceDictationValidation {
  return validateDictationTranscript(text, maxLength);
}

export function isDictationTranscriptValid(
  text: unknown,
  maxLength: number = VOICE_DICTATION_MAX_CHARS
): boolean {
  return validateDictationTranscript(text, maxLength).ok;
}

export function dictationPreview(text: unknown): string {
  return normalizeDictationTranscript(text);
}

export function voiceDictationPreview(text: unknown): string {
  return normalizeDictationTranscript(text);
}

export function previewDictation(text: unknown): string {
  return normalizeDictationTranscript(text);
}

export function previewTranscript(text: unknown): string {
  return normalizeDictationTranscript(text);
}

export function isSpeechRecognitionSupported(api: unknown): boolean {
  if (!api) return false;
  if (typeof api === 'function') return true;
  if (typeof api !== 'object') return false;
  const candidate = api as Record<string, unknown>;
  return (
    typeof candidate.SpeechRecognition === 'function' ||
    typeof candidate.webkitSpeechRecognition === 'function'
  );
}

export function isVoiceDictationSupported(api: unknown): boolean {
  return isSpeechRecognitionSupported(api);
}

export function supportsVoiceDictation(api: unknown): boolean {
  return isSpeechRecognitionSupported(api);
}

export function supportsDictation(api: unknown): boolean {
  return isSpeechRecognitionSupported(api);
}

export function isDictationSupported(api: unknown): boolean {
  return isSpeechRecognitionSupported(api);
}

export function isDictationAvailable(api: unknown): boolean {
  return isSpeechRecognitionSupported(api);
}

export function voiceDictationSupported(api: unknown): boolean {
  return isSpeechRecognitionSupported(api);
}

export function isValidDictationDateIso(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const [year, month, day] = trimmed.split('-').map((part) => Number(part));
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

export function toUtcDateIso(value?: unknown): string {
  if (isValidDictationDateIso(value)) return String(value).trim();
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '';
    const year = value.getUTCFullYear();
    const month = String(value.getUTCMonth() + 1).padStart(2, '0');
    const day = String(value.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return '';
    return toUtcDateIso(new Date(value));
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) return toUtcDateIso(new Date(parsed));
  }
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const day = String(now.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function utcDateIso(value?: unknown): string {
  return toUtcDateIso(value);
}

export function dictationDateIso(value?: unknown): string {
  return toUtcDateIso(value);
}

export function voiceDictationDateIso(value?: unknown): string {
  return toUtcDateIso(value);
}

export function dictationEntryDateIso(value?: unknown): string {
  return toUtcDateIso(value);
}

export function addDaysToDictationDateIso(iso: unknown, days: unknown): string {
  if (!isValidDictationDateIso(iso)) return '';
  const [year, month, day] = String(iso).trim().split('-').map((part) => Number(part));
  const offset = Number(days);
  const safeOffset = Number.isFinite(offset) ? Math.trunc(offset) : 0;
  const date = new Date(Date.UTC(year, month - 1, day + safeOffset));
  if (Number.isNaN(date.getTime())) return '';
  return toUtcDateIso(date);
}

export function addDaysIsoDictation(iso: unknown, days: unknown): string {
  return addDaysToDictationDateIso(iso, days);
}

export function dictationDatePlusDays(iso: unknown, days: unknown): string {
  return addDaysToDictationDateIso(iso, days);
}

export function evaluateVoiceDictation(input: unknown): VoiceDictationSupportResult {
  const transcript = normalizeDictationTranscript(
    typeof input === 'object' && input !== null
      ? (input as Record<string, unknown>).transcript ??
          (input as Record<string, unknown>).text ??
          (input as Record<string, unknown>).value ??
          ''
      : input
  );
  const validation = validateDictationTranscript(transcript);
  return {
    transcript,
    wordCount: dictationWordCount(transcript),
    charCount: dictationCharCount(transcript),
    valid: validation.ok,
    message: validation.message,
  };
}

export function voiceDictationSupport(input: unknown): VoiceDictationSupportResult {
  return evaluateVoiceDictation(input);
}

export function analyzeDictation(input: unknown): VoiceDictationSupportResult {
  return evaluateVoiceDictation(input);
}

// Common aliases for the whole result.
export const voiceDictation = evaluateVoiceDictation;
export const dictationSupport = evaluateVoiceDictation;
