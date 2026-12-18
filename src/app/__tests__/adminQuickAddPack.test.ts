/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks the quick-add photo pack parser and the one-download device cache.
 * PART 2 — FOR AI / DEVELOPERS: Uses a tiny in-memory Cache API stand-in so no browser is needed.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ADMIN_QUICK_ADD_PACK_FILENAME,
  cacheAdminQuickAddPackText,
  parseAdminQuickAddPack,
  readCachedAdminQuickAddPack,
  type QuickAddPackCache,
} from '../adminQuickAddPack';

function makeCache(): QuickAddPackCache & { entries: Map<string, string> } {
  const entries = new Map<string, string>();
  return {
    entries,
    async match(key) {
      const body = entries.get(key);
      return body === undefined ? undefined : new Response(body, { status: 200 });
    },
    async put(key, response) {
      entries.set(key, await response.text());
    },
  };
}

const VALID_PACK = JSON.stringify({
  version: 1,
  photos: [
    {
      id: 'pool-1',
      fileName: 'pool-1.jpg',
      mimeType: 'image/jpeg',
      width: 320,
      height: 240,
      originalBytes: 100,
      storedBytes: 100,
      thumbnailDataUrl: 'data:image/jpeg;base64,thumb',
      dataUrl: 'data:image/jpeg;base64,full',
    },
  ],
});

describe('admin quick-add photo pack', () => {
  it('names the public pack file and parses a valid pack', () => {
    expect(ADMIN_QUICK_ADD_PACK_FILENAME).toBe('admin-quick-add-pack.json');
    const parsed = parseAdminQuickAddPack(JSON.parse(VALID_PACK));
    expect(parsed?.photos).toHaveLength(1);
    expect(parsed?.photos[0]?.id).toBe('pool-1');
  });

  it('refuses a malformed pack instead of trusting broken images', () => {
    expect(parseAdminQuickAddPack(null)).toBeNull();
    expect(parseAdminQuickAddPack({ version: 1, photos: [{ id: 'bad', dataUrl: 'nope' }] })).toBeNull();
    expect(
      parseAdminQuickAddPack({
        version: 1,
        photos: [
          {
            id: 'pool-1',
            fileName: 'pool-1.jpg',
            mimeType: 'image/jpeg',
            width: 0,
            height: 10,
            dataUrl: 'data:image/jpeg;base64,full',
          },
        ],
      })
    ).toBeNull();
  });

  it('stores the pack once and reads it back from the device cache', async () => {
    const cache = makeCache();
    expect(await readCachedAdminQuickAddPack(cache)).toBeNull();

    const cached = await cacheAdminQuickAddPackText(VALID_PACK, cache);
    expect(cached?.photos).toHaveLength(1);
    expect(cache.entries.size).toBe(1);

    const read = await readCachedAdminQuickAddPack(cache);
    expect(read?.photos[0]?.id).toBe('pool-1');
  });

  it('rejects invalid text without poisoning the cache', async () => {
    const cache = makeCache();
    expect(await cacheAdminQuickAddPackText('{not json', cache)).toBeNull();
    expect(cache.entries.size).toBe(0);
  });

  it('ships a valid varied public pack with four photos', () => {
    const raw = fs.readFileSync(path.join(process.cwd(), 'public', 'admin-quick-add-pack.json'), 'utf8');
    const parsed = parseAdminQuickAddPack(JSON.parse(raw));
    expect(parsed?.photos).toHaveLength(4);
    expect(new Set(parsed?.photos.map((photo) => `${photo.width}x${photo.height}`)).size).toBe(4);
    expect(parsed?.photos.every((photo) => photo.dataUrl.startsWith('data:image/jpeg;base64,'))).toBe(true);
  });
});
