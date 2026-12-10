/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import { getStorageNamespacePrefix, scopeStorageKey } from '../storageNamespace';

describe('app storageNamespace', () => {
  it('keeps / and /Pedigree/ unprefixed while isolating other subpath deployments', () => {
    expect(getStorageNamespacePrefix('/')).toBe('');
    expect(getStorageNamespacePrefix('/Pedigree/')).toBe('');
    expect(getStorageNamespacePrefix('/pedigree/')).toBe('');
    expect(getStorageNamespacePrefix('/A3-5/')).toBe('a3-5__');
    expect(getStorageNamespacePrefix('/Dogfood-Barn/')).toBe('dogfood-barn__');

    expect(scopeStorageKey('pedigree_local_db', '/Pedigree/')).toBe('pedigree_local_db');
    expect(scopeStorageKey('pedigree_local_db', '/A3-5/')).toBe('a3-5__pedigree_local_db');
    expect(scopeStorageKey('pedigree.priorUseSentinel.v1', '/Dogfood-Barn/')).toBe(
      'dogfood-barn__pedigree.priorUseSentinel.v1'
    );
  });
});
