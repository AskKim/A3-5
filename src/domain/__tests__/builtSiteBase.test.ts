/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Post-build gates must verify the base a build actually used, not the one
 * `package.json#homepage` names, or a copy moved to the domain root reports false failures.
 */

import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { resolveBuiltBase } from '../../../scripts/siteIdentity';

const roots: string[] = [];

function distWithCanonical(canonical: string | null): string {
  const root = mkdtempSync(path.join(tmpdir(), 'built-base-'));
  roots.push(root);
  const dist = path.join(root, 'dist');
  mkdirSync(dist, { recursive: true });
  const link = canonical === null ? '' : `<link rel="canonical" href="${canonical}" />`;
  writeFileSync(path.join(dist, 'index.html'), `<html><head>${link}</head><body></body></html>`);
  return dist;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('resolveBuiltBase', () => {
  it('reads a subpath deployment base out of the built canonical', () => {
    expect(resolveBuiltBase(distWithCanonical('https://askkim.github.io/A3-5/'))).toBe('/A3-5/');
  });

  it('reads a domain-root deployment as "/" rather than falling back to the homepage path', () => {
    expect(resolveBuiltBase(distWithCanonical('https://a3-5.example/'))).toBe('/');
  });

  it('accepts a canonical written with href before rel', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'built-base-'));
    roots.push(root);
    mkdirSync(path.join(root, 'dist'), { recursive: true });
    writeFileSync(
      path.join(root, 'dist', 'index.html'),
      '<link href="https://example.test/live/" rel="canonical">'
    );
    expect(resolveBuiltBase(path.join(root, 'dist'))).toBe('/live/');
  });

  it('returns undefined when the build carries no canonical, so callers can fall back', () => {
    expect(resolveBuiltBase(distWithCanonical(null))).toBeUndefined();
  });

  it('returns undefined when there is no build at all', () => {
    expect(resolveBuiltBase(path.join(tmpdir(), 'built-base-absent', 'dist'))).toBeUndefined();
  });
});
