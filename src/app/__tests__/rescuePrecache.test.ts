/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stops the build config from dropping Admin or Developer out of the offline
 * copy. Kim ruled on 2026-12-17 that Admin and Developer have to be reachable offline, so the
 * rescue screens stay in the precache while the unrelated hidden modules stay out.
 * PART 2 — FOR AI / DEVELOPERS: Reads `vite.config.ts` and `scripts/chunk-budget.json` as text, so it
 * needs no build and fails on the exact exclusion list that caused ADMIN-DEV-BULLETPROOF-1.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../../..');

function readRepoFile(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

/** The same comment-stripping string reader `verify-hidden-omission.ts` uses on the PWA glob. */
function configList(config: string, key: string): string[] {
  const match = new RegExp(`${key}:\\s*\\[([^\\]]*)\\]`).exec(config);
  if (!match) return [];
  const withoutComments = match[1]
    .split('\n')
    .map((line) => line.replace(/\/\/.*$/, ''))
    .join('\n');
  return [...withoutComments.matchAll(/['"]([^'"]+)['"]/g)].map((entry) => entry[1]);
}

const RESCUE_EXCLUSIONS = [
  'assets/AdminScreen-*',
  'assets/AdminWorkflowsScreen-*',
  'assets/HideModuleHelperPage-*',
  'assets/SuggestionsBacklogScreen-*',
  'assets/PromptsDirectoryScreen-*',
  'assets/DevelopmentRouteView-*',
];

describe('ADMIN-DEV-BULLETPROOF-1 rescue precache list', () => {
  const config = readRepoFile('vite.config.ts');

  it('keeps every Admin cluster chunk and Developer out of globIgnores (Kim 2026-12-17)', () => {
    const ignores = configList(config, 'globIgnores');
    expect(ignores).not.toHaveLength(0);
    for (const exclusion of RESCUE_EXCLUSIONS) {
      expect(ignores).not.toContain(exclusion);
    }
  });

  it('still excludes the unrelated hidden and non-app files', () => {
    const ignores = configList(config, 'globIgnores');
    for (const kept of [
      'screenshots/**',
      'social-card.png',
      'desktop-sandbox-chooser.html',
      'desktop-sandbox-chooser.js',
      'robots.txt',
      'llms.txt',
      'splash/**',
      'ocr/**',
    ]) {
      expect(ignores).toContain(kept);
    }
  });

  it('precaches the offline-readable static pages (OFFLINE-STATIC-PAGES-2026-12-26)', () => {
    const ignores = configList(config, 'globIgnores');
    for (const cached of [
      'privacy.html',
      'THIRD_PARTY_NOTICES.txt',
      'desktop-print.html',
      'desktop-print.js',
    ]) {
      expect(ignores).not.toContain(cached);
    }
  });

  it('keeps the backup archive chunk in the precache because the shared archive worker imports it offline (PRECACHE-DEDUP-1)', () => {
    const ignores = configList(config, 'globIgnores');
    expect(ignores).not.toContain('assets/backupArchive-*.js');
    // The owner's offline-rescue ruling holds these two, so they stay in the precache.
    expect(ignores).not.toContain('assets/sql-wasm-*.wasm');
    expect(ignores).not.toContain('assets/DevelopmentRouteView-*.js');
  });

  it('still matches every .js chunk for precaching, so the rescue chunks are included', () => {
    expect(configList(config, 'globPatterns')).toContain('**/*.{js,css,html,txt,ico,png,svg,wasm,woff,woff2}');
  });

  it('records Kim’s ruling in both precache ceiling reasons', () => {
    const budget = JSON.parse(readRepoFile('scripts/chunk-budget.json')) as {
      precacheEntriesReason?: string;
      precacheKiBReason?: string;
      devPreview?: { precacheEntriesReason?: string; reason?: string };
    };
    const text = [
      budget.precacheEntriesReason,
      budget.precacheKiBReason,
      budget.devPreview?.precacheEntriesReason,
      budget.devPreview?.reason,
    ].join('\n');
    expect(text).toMatch(/Kim/);
    expect(text).toMatch(/2026-12-17/);
    expect(text).toMatch(/ADMIN-DEV-BULLETPROOF-1/);
  });

  it('records Bea’s Back Up Now ruling in both precache ceiling reasons', () => {
    const budget = JSON.parse(readRepoFile('scripts/chunk-budget.json')) as {
      precacheEntriesReason?: string;
      precacheKiBReason?: string;
      devPreview?: { precacheEntriesReason?: string; reason?: string };
    };
    const keeperText = [budget.precacheEntriesReason, budget.precacheKiBReason].join('\n');
    const devText = [budget.devPreview?.precacheEntriesReason, budget.devPreview?.reason].join('\n');
    for (const text of [keeperText, devText]) {
      expect(text).toMatch(/BACKUP-NOW-1/);
      expect(text).toMatch(/Bea/);
      expect(text).toMatch(/2026-12-17/);
      expect(text).toMatch(/Back Up Now/);
    }
  });
});
