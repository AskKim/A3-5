import { describe, expect, it } from 'vitest';
import * as v from '../voiceDictationSupport';

describe('voiceDictationSupport', () => {
  it('normalizes dictated text', () => {
    expect(v.normalizeDictationTranscript('  hello   world  \n new  line ')).toBe('hello world new line');
    expect(v.normalizeTranscript(null)).toBe('');
    expect(v.normalizeTranscript(undefined)).toBe('');
    expect(v.normalizeTranscript(42)).toBe('42');
  });

  it('merges dictated text with existing notes', () => {
    expect(v.mergeDictatedText('existing note', 'dictated words')).toBe('existing note dictated words');
    expect(v.appendDictatedText('', 'dictated')).toBe('dictated');
    expect(v.appendDictatedText('note', '')).toBe('note');
    expect(v.mergeDictatedText('note', 'note')).toBe('note');
  });

  it('counts words and chars', () => {
    expect(v.dictationWordCount('one two three')).toBe(3);
    expect(v.dictationWordCount('')).toBe(0);
    expect(v.dictationCharCount('abc')).toBe(3);
    expect(v.charCount(null)).toBe(0);
  });

  it('validates transcripts', () => {
    expect(v.validateDictationTranscript('hello').ok).toBe(true);
    expect(v.validateDictationTranscript('').ok).toBe(false);
    expect(v.validateDictationTranscript('a'.repeat(4001)).ok).toBe(false);
    expect(v.isDictationTranscriptValid('hi')).toBe(true);
  });

  it('detects speech recognition support', () => {
    expect(v.isSpeechRecognitionSupported(null)).toBe(false);
    expect(v.isSpeechRecognitionSupported({})).toBe(false);
    expect(v.isSpeechRecognitionSupported({ SpeechRecognition: function () {} })).toBe(true);
    expect(v.isSpeechRecognitionSupported({ webkitSpeechRecognition: function () {} })).toBe(true);
    expect(v.isSpeechRecognitionSupported(function () {})).toBe(true);
    expect(v.supportsVoiceDictation({ SpeechRecognition: function () {} })).toBe(true);
  });

  it('handles empty and sparse records', () => {
    const result = v.evaluateVoiceDictation(null);
    expect(result.transcript).toBe('');
    expect(result.wordCount).toBe(0);
    expect(result.valid).toBe(false);
    expect(v.evaluateVoiceDictation({})).toMatchObject({ transcript: '', valid: false });
    expect(v.evaluateVoiceDictation({ text: '  spaced  out  ' })).toMatchObject({
      transcript: 'spaced out',
      wordCount: 2,
      valid: true,
    });
  });

  it('boundary values', () => {
    const max = 'a'.repeat(v.VOICE_DICTATION_MAX_CHARS);
    expect(v.validateDictationTranscript(max).ok).toBe(true);
    expect(v.validateDictationTranscript(max + 'a').ok).toBe(false);
    expect(v.dictationWordCount('a'.repeat(1000))).toBe(1);
  });

  it('invalid input does not throw', () => {
    expect(() => v.normalizeDictationTranscript({ foo: 'bar' })).not.toThrow();
    expect(() => v.mergeDictatedText(123, [1, 2])).not.toThrow();
    expect(() => v.toUtcDateIso('not-a-date')).not.toThrow();
    expect(() => v.addDaysToDictationDateIso('2026-01-01', 'abc')).not.toThrow();
  });

  it('date math is pure UTC', () => {
    expect(v.isValidDictationDateIso('2026-12-31')).toBe(true);
    expect(v.isValidDictationDateIso('2026-13-01')).toBe(false);
    expect(v.isValidDictationDateIso('not')).toBe(false);
    expect(v.toUtcDateIso('2026-01-02T23:00:00Z')).toBe('2026-01-02');
    expect(v.addDaysToDictationDateIso('2026-12-30', 2)).toBe('2027-01-01');
    expect(v.addDaysToDictationDateIso('2026-12-30', -1)).toBe('2026-12-29');
    expect(v.addDaysToDictationDateIso('bad', 1)).toBe('');
    expect(v.dictationDateIso(new Date(Date.UTC(2026, 0, 5)))).toBe('2026-01-05');
  });
});
