/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks the memory-saving promises this app makes to cheap phones, so a later
 * change cannot quietly keep a full photo or a second copy of the database in memory again.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Memory budget gate (`npm run verify:memory`).
 *
 * The 2026-12-02 memory evaluation found the app's *leak* shape well managed and its *quantity*
 * unmeasured: the preflight `memory-audit` step is static, non-blocking and flags only CRIT, so a
 * full-resolution payload promoted into a snapshot thumbnail slot, a full-res tier 4-5 mirror and a
 * 15-second whole-database re-read all passed as `MEMORY: PASS`. This gate turns those three
 * decisions into assertions over the real modules, plus the startup budgets a low-RAM device pays
 * before it can do anything:
 *
 *   1. every device tier keeps a bounded, monotonically growing photo cache;
 *   2. every tier dehydrates its rolling mirror and the mirror rebuild interval never exceeds 60s;
 *   3. a snapshot thumbnail is a preview — an oversized full-resolution payload is refused;
 *   4. the lightweight SQLite readers still blank photo payload columns instead of selecting them;
 *   5. the committed chunk/precache budget stays inside a transcript-free ceiling.
 *
 * It reads committed budgets and imported policy, so it needs no build and cannot pass on prose.
 */
import fs from 'node:fs';
import path from 'node:path';
import { getPhotoCacheBudgetForTier } from '../src/hooks/workspaceStore/photoCacheBudget';
import {
  GENERIC_TIER_STORAGE_POLICIES,
  type DeviceCapabilityTierNumber,
} from '../src/engine/primitives/deviceCapabilityProfile';
import {
  MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS,
  stripPhotoDataUrlsFromSnapshot,
} from '../src/storage/photoHydration';
import { buildEmptyShellSnapshot } from '../src/domain/models';

const MIB = 1024 * 1024;
const TIERS: DeviceCapabilityTierNumber[] = [1, 2, 3, 4, 5];

/** Startup-payload ceilings. `scripts/verify-chunk-graph.ts` owns the recorded ratchet; this is the
 * outer memory ceiling a low-RAM device can still pay, so a re-record cannot raise it by accident. */
const CEILINGS = {
  bootKiB: 1_400,
  largestChunkKiB: 400,
  precacheKiB: 6_200,
};

const problems: string[] = [];

function fail(message: string): void {
  problems.push(message);
}

function readRepoFile(relativePath: string): string {
  return fs.readFileSync(path.join(process.cwd(), relativePath), 'utf8');
}

// 1. Bounded, tier-scaled photo caches.
let previousEntries = 0;
let previousBytes = 0;
for (const tier of TIERS) {
  const budget = getPhotoCacheBudgetForTier(tier);
  if (budget.maxEntries < previousEntries || budget.maxBytes < previousBytes) {
    fail(`tier ${tier} photo cache shrinks below tier ${tier - 1} (${budget.maxEntries} entries / ${budget.maxBytes} B)`);
  }
  if (budget.maxEntries > 24 || budget.maxBytes > 16 * MIB) {
    fail(`tier ${tier} photo cache is unbounded for a low-RAM device (${budget.maxEntries} entries / ${budget.maxBytes} B)`);
  }
  previousEntries = budget.maxEntries;
  previousBytes = budget.maxBytes;
}

// 2. Every mirror is a recovery copy, on every tier.
let previousInterval = Number.POSITIVE_INFINITY;
for (const tier of TIERS) {
  const policy = GENERIC_TIER_STORAGE_POLICIES[tier];
  if (!policy.dehydrateMirrorPhotos) {
    fail(`tier ${tier} keeps full-resolution photos in its rolling recovery mirror`);
  }
  if (!(policy.rollingMirrorIntervalMs > 0) || policy.rollingMirrorIntervalMs > 60_000) {
    fail(`tier ${tier} rolling-mirror interval ${policy.rollingMirrorIntervalMs}ms is not a bounded rebuild cadence`);
  }
  if (policy.rollingMirrorIntervalMs > previousInterval) {
    fail(`tier ${tier} rebuilds its mirror more often than tier ${tier - 1}, which a weaker device cannot afford`);
  }
  previousInterval = policy.rollingMirrorIntervalMs;
}

// 3. The snapshot thumbnail slot holds a preview, never a full-resolution payload.
const oversized = 'data:image/webp;base64,' + 'A'.repeat(MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS);
const smallPreview = 'data:image/webp;base64,' + 'B'.repeat(1_024);
const base = buildEmptyShellSnapshot();
const stripped = stripPhotoDataUrlsFromSnapshot({
  ...base,
  animalPhotos: [
    {
      id: 'photo-oversized',
      species: base.speciesProfiles[0]?.name ?? 'Rabbit',
      animalId: 'animal-1',
      isPrimary: true,
      sortOrder: 0,
      caption: '',
      originalFileName: 'buck.webp',
      mimeType: 'image/webp',
      width: 1024,
      height: 768,
      originalBytes: 900_000,
      storedBytes: 120_000,
      thumbnailDataUrl: '',
      dataUrl: oversized,
      _rev: 1,
      createdAt: '2026-12-02T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
    },
    {
      id: 'photo-small',
      species: base.speciesProfiles[0]?.name ?? 'Rabbit',
      animalId: 'animal-1',
      isPrimary: false,
      sortOrder: 1,
      caption: '',
      originalFileName: 'doe.webp',
      mimeType: 'image/webp',
      width: 256,
      height: 256,
      originalBytes: 12_000,
      storedBytes: 9_000,
      thumbnailDataUrl: '',
      dataUrl: smallPreview,
      _rev: 1,
      createdAt: '2026-12-02T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
    },
  ],
});
const [oversizedPhoto, smallPhoto] = stripped.animalPhotos ?? [];
if (!oversizedPhoto || !smallPhoto) {
  fail('stripPhotoDataUrlsFromSnapshot dropped a photo record');
} else {
  if (oversizedPhoto.dataUrl !== '') {
    fail('stripPhotoDataUrlsFromSnapshot retained a full-resolution dataUrl');
  }
  if (oversizedPhoto.thumbnailDataUrl !== '') {
    fail(
      `stripPhotoDataUrlsFromSnapshot promoted a ${oversized.length}-char payload into the snapshot thumbnail slot`
    );
  }
  if (smallPhoto.thumbnailDataUrl !== smallPreview) {
    fail('stripPhotoDataUrlsFromSnapshot refused a genuine small preview');
  }
}

// 4. The lightweight readers blank the payload columns instead of selecting them.
const readers = readRepoFile('src/storage/sqliteSnapshotReaders.ts');
for (const marker of ["'' AS data_url", "'' AS tag_photo_data_url", 'CASE WHEN length(thumbnail_data_url)']) {
  if (!readers.includes(marker)) {
    fail(`sqliteSnapshotReaders.ts lost its lightweight-photo marker: ${marker}`);
  }
}

// 5. Startup payload ceilings.
const chunkBudget = JSON.parse(readRepoFile('scripts/chunk-budget.json')) as {
  largestChunkKiB?: number;
  precacheKiB?: number;
  boot?: { maxKiB?: number };
};
const bootKiB = chunkBudget.boot?.maxKiB ?? Number.POSITIVE_INFINITY;
const largestChunkKiB = chunkBudget.largestChunkKiB ?? Number.POSITIVE_INFINITY;
const precacheKiB = chunkBudget.precacheKiB ?? Number.POSITIVE_INFINITY;
if (bootKiB > CEILINGS.bootKiB) {
  fail(`boot graph is ${bootKiB} KiB, over the ${CEILINGS.bootKiB} KiB memory ceiling`);
}
if (largestChunkKiB > CEILINGS.largestChunkKiB) {
  fail(`largest chunk is ${largestChunkKiB} KiB, over the ${CEILINGS.largestChunkKiB} KiB memory ceiling`);
}
if (precacheKiB > CEILINGS.precacheKiB) {
  fail(`precache is ${precacheKiB} KiB, over the ${CEILINGS.precacheKiB} KiB memory ceiling`);
}

if (problems.length > 0) {
  for (const problem of problems) console.error(`[verify:memory] FAIL — ${problem}`);
  process.exit(1);
}

const photoCacheSummary = TIERS.map((tier) => {
  const budget = getPhotoCacheBudgetForTier(tier);
  return `T${tier}=${budget.maxEntries}/${Math.round(budget.maxBytes / MIB)}MiB`;
}).join(' ');
const mirrorSummary = TIERS.map(
  (tier) => `T${tier}=${GENERIC_TIER_STORAGE_POLICIES[tier].rollingMirrorIntervalMs / 1000}s`
).join(' ');
console.log(
  `[verify:memory] PASS — photo cache ${photoCacheSummary} | mirror dehydrate all tiers, rebuild ${mirrorSummary} | snapshot thumbnail cap ${Math.round(MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS / 1024)} KiB | boot ${bootKiB} KiB, largest chunk ${largestChunkKiB} KiB, precache ${precacheKiB} KiB.`
);
