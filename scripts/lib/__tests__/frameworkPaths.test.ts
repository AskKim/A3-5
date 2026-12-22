/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: These tests prove that the one place naming the framework's three folders
 * answers correctly when the framework sits inside this repository and when an environment
 * variable points at an extracted checkout.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `scripts/lib/framework-paths.ts` (`frameworkRoot`, `frameworkDir`, `isFrameworkPath`,
 * `FRAMEWORK_DIRS`, `FRAMEWORK_ALIAS_DIRS`, `FRAMEWORK_LAYERS`) with the module under test real.
 * The only edge is `process.env.FRAMEWORK_ROOT`, which is saved and restored around every test.
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  ENGINE_DIR,
  FEATURES_DIR,
  FRAMEWORK_ALIAS_DIRS,
  FRAMEWORK_DIRS,
  FRAMEWORK_LAYERS,
  UTILS_DIR,
  frameworkDir,
  frameworkRoot,
  isFrameworkPath,
} from '../framework-paths';

describe('framework-paths', () => {
  const originalRoot = process.env.FRAMEWORK_ROOT;

  beforeEach(() => {
    delete process.env.FRAMEWORK_ROOT;
  });

  afterEach(() => {
    if (originalRoot === undefined) {
      delete process.env.FRAMEWORK_ROOT;
    } else {
      process.env.FRAMEWORK_ROOT = originalRoot;
    }
  });

  it('names the three layers in order and with the default submodule directories', () => {
    expect(FRAMEWORK_LAYERS).toEqual(['engine', 'features', 'utils']);
    expect(ENGINE_DIR).toBe('packages/engine/src/engine');
    expect(FEATURES_DIR).toBe('packages/engine/src/features');
    expect(UTILS_DIR).toBe('packages/engine/src/utils');
    expect(FRAMEWORK_DIRS).toEqual([
      'packages/engine/src/engine',
      'packages/engine/src/features',
      'packages/engine/src/utils',
    ]);
    expect(FRAMEWORK_ALIAS_DIRS).toEqual({
      '@engine': 'packages/engine/src/engine',
      '@features': 'packages/engine/src/features',
      '@utils': 'packages/engine/src/utils',
    });
  });

  it('defaults to packages/engine/ when FRAMEWORK_ROOT is unset and returns empty for . or blank', () => {
    expect(frameworkRoot()).toBe('packages/engine/');
    process.env.FRAMEWORK_ROOT = '   ';
    expect(frameworkRoot()).toBe('');
    process.env.FRAMEWORK_ROOT = '.';
    expect(frameworkRoot()).toBe('');
  });

  it('normalises a set root, adding one trailing slash and stripping a leading ./', () => {
    process.env.FRAMEWORK_ROOT = 'packages/engine';
    expect(frameworkRoot()).toBe('packages/engine/');
    process.env.FRAMEWORK_ROOT = './packages/engine/';
    expect(frameworkRoot()).toBe('packages/engine/');
    process.env.FRAMEWORK_ROOT = '  ./packages/engine  ';
    expect(frameworkRoot()).toBe('packages/engine/');
  });

  it('builds a layer directory under an explicit root and under the environment root', () => {
    expect(frameworkDir('engine', '')).toBe('src/engine');
    expect(frameworkDir('features', 'packages/engine/')).toBe('packages/engine/src/features');
    expect(frameworkDir('utils', 'packages/engine/')).toBe('packages/engine/src/utils');
    process.env.FRAMEWORK_ROOT = './packages/engine';
    expect(frameworkDir('engine')).toBe('packages/engine/src/engine');
    expect(frameworkDir('features')).toBe('packages/engine/src/features');
  });

  it('accepts paths inside the framework and rejects paths outside it', () => {
    expect(isFrameworkPath('packages/engine/src/engine/index.ts')).toBe(true);
    expect(isFrameworkPath('packages/engine/src/features/reminders/schedule.ts')).toBe(true);
    expect(isFrameworkPath('packages/engine/src/utils/format.ts')).toBe(true);
    expect(isFrameworkPath('src/domain/genetics.ts')).toBe(false);
    expect(isFrameworkPath('scripts/lib/framework-paths.ts')).toBe(false);
    expect(isFrameworkPath('packages/engine/src/engineer/index.ts')).toBe(false);
  });

  it('treats a framework directory root itself as inside and normalises backslashes', () => {
    expect(isFrameworkPath('packages/engine/src/engine')).toBe(true);
    expect(isFrameworkPath('packages/engine/src/features')).toBe(true);
    expect(isFrameworkPath('packages/engine/src/utils')).toBe(true);
    expect(isFrameworkPath('packages/engine/src/engine/')).toBe(true);
    expect(isFrameworkPath('packages\\engine\\src\\engine\\index.ts')).toBe(true);
    expect(isFrameworkPath('src\\domain\\genetics.ts')).toBe(false);
  });
});
