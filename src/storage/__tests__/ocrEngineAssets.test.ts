/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The scanner's engine assets must resolve inside this app's origin. tesseract.js keeps a
 * `cdn.jsdelivr.net` default in its own bundle, so the only thing that stops a remote load is every
 * `createWorker` call passing all three paths; this test pins that contract.
 */

import { describe, expect, it } from 'vitest';
import {
  OCR_CORE_PATH,
  OCR_ENGINE_PATHS,
  OCR_LANG_PATH,
  OCR_WORKER_PATH,
} from '../ocrEngineAssets';

describe('ocrEngineAssets', () => {
  it('resolves every engine asset inside this origin and never a CDN', () => {
    for (const path of [OCR_WORKER_PATH, OCR_CORE_PATH, OCR_LANG_PATH]) {
      expect(path).toMatch(/\/ocr(\/|$)/);
      expect(path).not.toMatch(/^[a-z][a-z0-9+.-]*:\/\//i);
      expect(path).not.toContain('jsdelivr');
    }
  });

  it('names the three files the build copies out of public/ocr', () => {
    expect(OCR_WORKER_PATH.endsWith('worker.min.js')).toBe(true);
    expect(OCR_CORE_PATH.endsWith('tesseract-core-simd-lstm.wasm.js')).toBe(true);
    expect(OCR_LANG_PATH.endsWith('/ocr')).toBe(true);
  });

  it('carries blob-URL creation off, so the worker stays a real same-origin script', () => {
    expect(OCR_ENGINE_PATHS.workerBlobURL).toBe(false);
  });

  it('exposes one object both createWorker call sites spread', () => {
    expect(OCR_ENGINE_PATHS.workerPath).toBe(OCR_WORKER_PATH);
    expect(OCR_ENGINE_PATHS.corePath).toBe(OCR_CORE_PATH);
    expect(OCR_ENGINE_PATHS.langPath).toBe(OCR_LANG_PATH);
  });
});
