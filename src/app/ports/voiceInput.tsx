/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 *
 * PART 1 — FOR HUMANS: Optional voice input for the Memo Pad. It uses the browser's own speech
 * recognition when the host has it, and hides itself when the host does not. The lazy wrapper in
 * this file also carries the Feed Run List sheet so both share one existing excluded lazy chunk.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Browser speech-recognition port and Dictate button. No cloud speech service, no bundled model,
 * no network call. `supported` comes from feature detection inside `try`; `toggle` also guards the
 * browser API with `try` so an unsupported or broken host stays quiet and does not show the button.
 */
import { useEffect, useRef, useState, type RefObject } from 'react';
import FeedRunListSheet from '@askkim/pedigree-feed/FeedRunListSheet';

export interface VoiceInputControls {
  supported: boolean;
  listening: boolean;
  toggle: () => void;
}

export function useVoiceInput(onText: (text: string) => void): VoiceInputControls {
  const [supported] = useState(() => {
    try {
      const w = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : null;
      return !!w && typeof (w.SpeechRecognition ?? w.webkitSpeechRecognition) === 'function';
    } catch {
      // Locked-down hosts may throw while checking the API; report no support.
      return false;
    }
  });
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<{ stop?: () => void } | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  useEffect(() => {
    return () => recognitionRef.current?.stop?.();
  }, []);

  const toggle = () => {
    if (listening) {
      recognitionRef.current?.stop?.();
      return;
    }
    try {
      const w = window as unknown as Record<string, unknown>;
      const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as
        | (new () => {
            continuous: boolean;
            interimResults: boolean;
            lang: string;
            onresult: ((event: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
            onerror: (() => void) | null;
            onend: (() => void) | null;
            start: () => void;
            stop?: () => void;
          })
        | undefined;
      if (typeof Ctor !== 'function') return;
      const rec = new Ctor();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';
      rec.onresult = (event) => {
        let text = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (result.isFinal) text += result[0].transcript;
        }
        text = text.replace(/\s+/g, ' ').trim();
        if (text) onTextRef.current(text);
      };
      rec.onerror = rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      // The host may refuse to start speech recognition; keep the control idle and quiet.
      setListening(false);
    }
  };

  return { supported, listening, toggle };
}

function appendToTextarea(el: HTMLTextAreaElement | null, text: string) {
  if (!el) return;
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
  if (!setter) return;
  setter.call(el, el.value ? `${el.value} ${text}` : text);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

function DictateButton({ inputRef }: { inputRef: RefObject<HTMLTextAreaElement | null> }) {
  const { supported, listening, toggle } = useVoiceInput((text) =>
    appendToTextarea(inputRef.current, text)
  );
  if (!supported) return null;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={listening}
      className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
    >
      {listening ? 'Stop dictation' : 'Dictate'}
    </button>
  );
}

type MemoLazyProps =
  | { inputRef: RefObject<HTMLTextAreaElement | null> }
  | {
      speciesName: string;
      feedBatches?: readonly unknown[];
      memoText: string;
      memoPinned: boolean;
      onClose: () => void;
    };

export default function MemoLazy(props: MemoLazyProps) {
  if ('inputRef' in props) return <DictateButton inputRef={props.inputRef} />;
  return <FeedRunListSheet {...(props as React.ComponentProps<typeof FeedRunListSheet>)} />;
}
