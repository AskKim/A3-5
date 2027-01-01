/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads text aloud with the device's own speech engine. It makes no network
 * calls and does nothing when the host has no speech engine.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Thin browser wrapper around `window.speechSynthesis`. All functions are safe no-ops when the
 * Web Speech API is absent. Nothing here calls a cloud service or writes to storage.
 */

export interface ReadAloudHandlers {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

function speechEngine(): SpeechSynthesis | null {
  if (typeof window === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') {
    return null;
  }
  const engine = window.speechSynthesis;
  return engine && typeof engine.speak === 'function' ? engine : null;
}

/** True when this host has a speech engine that can read text aloud. */
export function isReadAloudSupported(): boolean {
  return speechEngine() !== null;
}

/** Starts reading `text` aloud. Returns false when unsupported or blank. */
export function playReadAloud(text: string, handlers: ReadAloudHandlers = {}): boolean {
  const engine = speechEngine();
  const clean = text.trim();
  if (!engine || !clean) return false;
  try {
    engine.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    if (handlers.onStart) utterance.onstart = handlers.onStart;
    if (handlers.onEnd) utterance.onend = handlers.onEnd;
    if (handlers.onError) utterance.onerror = handlers.onError;
    engine.speak(utterance);
    return true;
  } catch {
    // Host speech engines can throw when blocked; keep the control's no-op promise.
    return false;
  }
}

/** Pauses the current reading. Returns false when unsupported. */
export function pauseReadAloud(): boolean {
  const engine = speechEngine();
  if (!engine) return false;
  try {
    engine.pause();
    return true;
  } catch {
    // A blocked host speech engine must not break the Pause button.
    return false;
  }
}

/** Stops and clears the current reading. Returns false when unsupported. */
export function stopReadAloud(): boolean {
  const engine = speechEngine();
  if (!engine) return false;
  try {
    engine.cancel();
    return true;
  } catch {
    // A blocked host speech engine must not break the Stop button.
    return false;
  }
}
