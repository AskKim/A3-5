/**
 * PART 1 — FOR HUMANS: Pure helpers for voice dictation.
 * PART 2 — FOR AI / DEVELOPERS: Pure helpers for voice dictation.
 */
// Pure helpers for voice dictation of barn notes. No DOM or React imports.

export function isSpeechRecognitionSupported(win: unknown): boolean {
  if (win === null || win === undefined) return false;
  const w = win as Record<string, unknown>;
  return typeof w.SpeechRecognition === 'function' || typeof w.webkitSpeechRecognition === 'function';
}

export function normalizeDictationTranscript(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  if (typeof raw === 'string') return raw.replace(/\s+/g, ' ').trim();
  if (typeof raw === 'number' || typeof raw === 'boolean') return String(raw).replace(/\s+/g, ' ').trim();
  return '';
}

export function mergeDictatedText(existing: unknown, transcript: unknown): string {
  const base = normalizeDictationTranscript(existing);
  const next = normalizeDictationTranscript(transcript);
  if (!base) return next;
  if (!next) return base;
  return `${base} ${next}`;
}

export function hasDictationText(value: unknown): boolean {
  return normalizeDictationTranscript(value).length > 0;
}

export function dictationStateLabel(dictating: boolean, preview: unknown): string {
  if (dictating) return 'Listening... speak now.';
  if (hasDictationText(preview)) return 'Dictation stopped. Review the text before saving.';
  return 'Ready to dictate.';
}
