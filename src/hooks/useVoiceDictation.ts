/**
 * PART 1 — FOR HUMANS: Voice dictation hook.
 * PART 2 — FOR AI / DEVELOPERS: Voice dictation hook.
 */
import { useRef, useState } from 'react';
import {
  isSpeechRecognitionSupported,
  normalizeDictationTranscript,
} from '../domain/voiceDictationSupport';

export interface VoiceDictationControls {
  supported: boolean;
  dictating: boolean;
  preview: string;
  setPreview: (value: string) => void;
  status: string;
  start: () => void;
  stop: () => void;
}

export function useVoiceDictation(): VoiceDictationControls {
  const [supported] = useState(() =>
    isSpeechRecognitionSupported(typeof window !== 'undefined' ? window : null)
  );
  const [dictating, setDictating] = useState(false);
  const [preview, setPreview] = useState('');
  const [status, setStatus] = useState('');
  const recognitionRef = useRef<any>(null);

  const start = () => {
    const w =
      (typeof window !== 'undefined' ? window : null) as unknown as Record<string, unknown> | null;
    const Ctor = (w?.SpeechRecognition ?? w?.webkitSpeechRecognition) as
      | (new () => any)
      | undefined;
    if (!Ctor) {
      setStatus('Dictation is not supported in this browser.');
      return;
    }
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    let finalText = preview;
    rec.onresult = (event: any) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText = (finalText + ' ' + transcript).trim();
        else interim += transcript;
      }
      setPreview(normalizeDictationTranscript(finalText + (interim ? ' ' + interim : '')));
    };
    rec.onerror = (event: any) => {
      setStatus(`Dictation error: ${event?.error || 'unknown'}`);
      setDictating(false);
    };
    rec.onend = () => setDictating(false);
    recognitionRef.current = rec;
    try {
      rec.start();
      setDictating(true);
      setStatus('Listening... speak now.');
    } catch {
      // SpeechRecognition start may throw on unsupported browsers; report via status.
      setStatus('Could not start dictation.');
      setDictating(false);
    }
  };

  const stop = () => {
    recognitionRef.current?.stop?.();
    setDictating(false);
    setStatus('Dictation stopped. Review the text before saving.');
  };

  return { supported, dictating, preview, setPreview, status, start, stop };
}
