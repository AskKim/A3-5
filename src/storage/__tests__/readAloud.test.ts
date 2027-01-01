// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Read Aloud browser wrapper: no-op without speechSynthesis, and play/pause/stop when present.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isReadAloudSupported,
  pauseReadAloud,
  playReadAloud,
  stopReadAloud,
} from '../readAloud';

const originalSynth = Object.getOwnPropertyDescriptor(window, 'speechSynthesis');

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  if (originalSynth) {
    Object.defineProperty(window, 'speechSynthesis', originalSynth);
  } else {
    delete (window as unknown as { speechSynthesis?: unknown }).speechSynthesis;
  }
});

describe('readAloud browser wrapper', () => {
  it('is a safe no-op when speechSynthesis is absent', () => {
    vi.stubGlobal('SpeechSynthesisUtterance', undefined);
    Object.defineProperty(window, 'speechSynthesis', {
      value: undefined,
      configurable: true,
      writable: true,
    });

    expect(isReadAloudSupported()).toBe(false);
    expect(playReadAloud('Feed the rabbits')).toBe(false);
    expect(pauseReadAloud()).toBe(false);
    expect(stopReadAloud()).toBe(false);
  });

  it('plays, pauses, and stops when speechSynthesis is present', () => {
    const speak = vi.fn();
    const pause = vi.fn();
    const cancel = vi.fn();
    const synth = { speak, pause, cancel } as unknown as SpeechSynthesis;
    const utterances: FakeUtterance[] = [];

    class FakeUtterance {
      text: string;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;

      constructor(text: string) {
        this.text = text;
        utterances.push(this);
      }
    }

    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    Object.defineProperty(window, 'speechSynthesis', {
      value: synth,
      configurable: true,
      writable: true,
    });

    const onStart = vi.fn();
    const onEnd = vi.fn();
    const onError = vi.fn();

    expect(isReadAloudSupported()).toBe(true);
    expect(playReadAloud('Feed the rabbits', { onStart, onEnd, onError })).toBe(true);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(speak).toHaveBeenCalledTimes(1);
    expect(speak.mock.calls[0][0]).toBe(utterances[0]);
    expect(utterances[0].text).toBe('Feed the rabbits');
    expect(onStart).not.toHaveBeenCalled();
    utterances[0].onstart?.();
    expect(onStart).toHaveBeenCalledTimes(1);

    expect(pauseReadAloud()).toBe(true);
    expect(pause).toHaveBeenCalledTimes(1);

    expect(stopReadAloud()).toBe(true);
    expect(cancel).toHaveBeenCalledTimes(2);

    utterances[0].onend?.();
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
  });
});
