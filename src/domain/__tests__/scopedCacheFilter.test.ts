/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import {
  isServiceWorkerInScope,
  partitionCachesForDeployment,
} from '../scopedCacheFilter';

describe('scopedCacheFilter', () => {
  it('matches /Pedigree/ caches and never /Pedigree-dev/ on the same origin', () => {
    const result = partitionCachesForDeployment(
      [
        'workbox-precache-v2-https://askkim.github.io/Pedigree/',
        'workbox-precache-v2-https://askkim.github.io/Pedigree-dev/',
        'diagnostics-chunks',
      ],
      '/Pedigree/'
    );

    expect(result).toEqual({
      matching: ['workbox-precache-v2-https://askkim.github.io/Pedigree/'],
      skipped: [
        'workbox-precache-v2-https://askkim.github.io/Pedigree-dev/',
        'diagnostics-chunks',
      ],
    });
  });

  it('matches /A3-5/ caches and never /A3-50/ on the same origin', () => {
    const result = partitionCachesForDeployment(
      [
        'workbox-precache-v2-https://askkim.github.io/A3-5/',
        'workbox-precache-v2-https://askkim.github.io/A3-50/',
        'workbox-precache-v2-https://askkim.github.io/',
        'ocr-engine',
      ],
      '/A3-5/'
    );

    expect(result.matching).toEqual([
      'workbox-precache-v2-https://askkim.github.io/A3-5/',
    ]);
    expect(result.skipped).toEqual([
      'workbox-precache-v2-https://askkim.github.io/A3-50/',
      'workbox-precache-v2-https://askkim.github.io/',
      'ocr-engine',
    ]);
  });

  it('keeps root, sibling and origin boundaries apart', () => {
    const root = partitionCachesForDeployment(
      [
        'workbox-precache-v2-https://askkim.github.io/',
        'workbox-precache-v2-https://askkim.github.io/A3-5/',
        'workbox-precache-v2',
        'keeper-runtime-precache',
        'pedigree-manual-offline',
      ],
      'https://askkim.github.io/'
    );
    expect(root.matching).toEqual([
      'workbox-precache-v2-https://askkim.github.io/',
      'workbox-precache-v2',
      'keeper-runtime-precache',
    ]);
    expect(root.skipped).toEqual([
      'workbox-precache-v2-https://askkim.github.io/A3-5/',
      'pedigree-manual-offline',
    ]);

    const otherOrigin = partitionCachesForDeployment(
      ['workbox-precache-v2-https://other.example/A3-5/'],
      'https://askkim.github.io/A3-5/'
    );
    expect(otherOrigin).toEqual({
      matching: [],
      skipped: ['workbox-precache-v2-https://other.example/A3-5/'],
    });
  });

  it('leaves every cache alone when the prefix is missing or unusable', () => {
    const names = [
      'workbox-precache-v2-https://askkim.github.io/A3-5/',
      'diagnostics-chunks',
    ];
    expect(partitionCachesForDeployment(names, '')).toEqual({
      matching: [],
      skipped: names,
    });
    expect(partitionCachesForDeployment(names, '/')).toEqual({
      matching: [],
      skipped: names,
    });
  });

  it('checks service-worker scope with an exact origin and path boundary', () => {
    expect(
      isServiceWorkerInScope(
        'https://askkim.github.io/Pedigree/',
        'https://askkim.github.io/Pedigree/'
      )
    ).toBe(true);
    expect(
      isServiceWorkerInScope(
        'https://askkim.github.io/Pedigree/sub/',
        'https://askkim.github.io/Pedigree/'
      )
    ).toBe(true);
    expect(
      isServiceWorkerInScope(
        'https://askkim.github.io/Pedigree-dev/',
        'https://askkim.github.io/Pedigree/'
      )
    ).toBe(false);
    expect(
      isServiceWorkerInScope(
        'https://askkim.github.io/A3-50/',
        'https://askkim.github.io/A3-5/'
      )
    ).toBe(false);
    expect(
      isServiceWorkerInScope(
        'https://other.example/A3-5/',
        'https://askkim.github.io/A3-5/'
      )
    ).toBe(false);
    expect(
      isServiceWorkerInScope(
        'https://askkim.github.io/A3-5/',
        'https://askkim.github.io/'
      )
    ).toBe(false);
    expect(isServiceWorkerInScope('not a url', 'https://askkim.github.io/A3-5/')).toBe(false);
  });
});
