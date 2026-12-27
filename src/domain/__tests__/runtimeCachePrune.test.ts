import { describe, expect, it } from 'vitest';
import {
  parseRuntimeCacheManifest,
  planRuntimeCachePrune,
  runtimeCacheEntryName,
  type RuntimeCacheManifest,
} from '../runtimeCachePrune';

const HASH_A = 'a'.repeat(64);
const HASH_B = 'b'.repeat(64);

const manifest: RuntimeCacheManifest = {
  version: 1,
  caches: {
    'diagnostics-chunks': {
      'assets/improvement-registry-aaa.js': null,
      'assets/rationales-aaa.js': null,
    },
    'on-demand-chunks': {
      'assets/DevelopmentRouteView-aaa.js': null,
    },
    'ocr-engine': {
      'ocr/worker.min.js': HASH_A,
    },
  },
};

describe('runtime cache prune', () => {
  it('keeps an unchanged hashed name and drops a changed one', () => {
    const plan = planRuntimeCachePrune(
      'diagnostics-chunks',
      [
        { name: 'assets/improvement-registry-aaa.js' },
        { name: 'assets/improvement-registry-old.js' },
      ],
      manifest
    );

    expect(plan.deleteAll).toBe(false);
    expect(plan.keep).toEqual(['assets/improvement-registry-aaa.js']);
    expect(plan.remove).toEqual(['assets/improvement-registry-old.js']);
  });

  it('keeps a stable OCR name only when the cached content hash matches', () => {
    const matching = planRuntimeCachePrune(
      'ocr-engine',
      [{ name: 'ocr/worker.min.js', contentHash: HASH_A }],
      manifest
    );
    expect(matching.keep).toEqual(['ocr/worker.min.js']);

    const changed = planRuntimeCachePrune(
      'ocr-engine',
      [{ name: 'ocr/worker.min.js', contentHash: HASH_B }],
      manifest
    );
    expect(changed.remove).toEqual(['ocr/worker.min.js']);

    const unhashed = planRuntimeCachePrune(
      'ocr-engine',
      [{ name: 'ocr/worker.min.js', contentHash: null }],
      manifest
    );
    expect(unhashed.remove).toEqual(['ocr/worker.min.js']);
  });

  it('falls back to a full delete when the list is missing or unreadable', () => {
    expect(planRuntimeCachePrune('ocr-engine', [{ name: 'ocr/worker.min.js' }], null).deleteAll).toBe(
      true
    );
    expect(parseRuntimeCacheManifest(null)).toBeNull();
    expect(parseRuntimeCacheManifest('')).toBeNull();
    expect(parseRuntimeCacheManifest('not json')).toBeNull();
    expect(parseRuntimeCacheManifest('{"version":1,"caches":{}}')).toBeNull();
    expect(parseRuntimeCacheManifest('{"version":1,"caches":{"ocr-engine":[]}}')).toBeNull();
    expect(
      parseRuntimeCacheManifest(
        JSON.stringify({
          version: 1,
          caches: {
            'diagnostics-chunks': {},
            'on-demand-chunks': {},
            'ocr-engine': { 'ocr/worker.min.js': 'not-a-hash' },
          },
        })
      )
    ).toBeNull();
  });

  it('parses a valid list and turns cached URLs into scope-relative names', () => {
    expect(parseRuntimeCacheManifest(JSON.stringify(manifest))).toEqual(manifest);
    expect(
      runtimeCacheEntryName(
        'https://example.test/A3-5/assets/DevelopmentRouteView-aaa.js',
        'https://example.test/A3-5/'
      )
    ).toBe('assets/DevelopmentRouteView-aaa.js');
    expect(
      runtimeCacheEntryName('https://cdn.example/assets/x.js', 'https://example.test/A3-5/')
    ).toBeNull();
    expect(
      runtimeCacheEntryName('https://example.test/other/x.js', 'https://example.test/A3-5/')
    ).toBeNull();
  });
});
