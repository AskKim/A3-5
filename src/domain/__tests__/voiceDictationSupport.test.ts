import { describe, expect, it } from 'vitest';
import {
  dictationStateLabel,
  hasDictationText,
  isSpeechRecognitionSupported,
  mergeDictatedText,
  normalizeDictationTranscript,
} from '../voiceDictationSupport';

describe('voiceDictationSupport', () => {
  it('detects speech recognition support', () => {
    expect(isSpeechRecognitionSupported({ SpeechRecognition: function () {} })).toBe(true);
    expect(isSpeechRecognitionSupported({ webkitSpeechRecognition: function () {} })).toBe(true);
    expect(isSpeechRecognitionSupported({})).toBe(false);
    expect(isSpeechRecognitionSupported(null)).toBe(false);
  });

  it('normalizes a transcript', () => {
    expect(normalizeDictationTranscript('  hello   world  ')).toBe('hello world');
    expect(normalizeDictationTranscript('')).toBe('');
  });

  it('returns empty for invalid transcript input', () => {
    expect(normalizeDictationTranscript(null)).toBe('');
    expect(normalizeDictationTranscript(undefined)).toBe('');
    expect(normalizeDictationTranscript({})).toBe('');
  });

  it('merges a transcript into existing text', () => {
    expect(mergeDictatedText('note one', 'note two')).toBe('note one note two');
  });

  it('replaces empty existing text with the transcript', () => {
    expect(mergeDictatedText('', 'hello')).toBe('hello');
    expect(mergeDictatedText('   ', 'hello')).toBe('hello');
  });

  it('keeps existing text when the transcript is empty', () => {
    expect(mergeDictatedText('existing', '')).toBe('existing');
    expect(mergeDictatedText('existing', '   ')).toBe('existing');
  });

  it('handles both empty', () => {
    expect(mergeDictatedText('', '')).toBe('');
  });

  it('guards empty and sparse text', () => {
    expect(hasDictationText('  hello  ')).toBe(true);
    expect(hasDictationText('')).toBe(false);
    expect(hasDictationText('   ')).toBe(false);
    expect(hasDictationText(null)).toBe(false);
  });

  it('labels the dictation state', () => {
    expect(dictationStateLabel(true, '')).toBe('Listening... speak now.');
    expect(dictationStateLabel(false, 'draft')).toBe('Dictation stopped. Review the text before saving.');
    expect(dictationStateLabel(false, '')).toBe('Ready to dictate.');
  });
});
