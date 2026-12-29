/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A keeper who reads "Settings → Backups & Import" walks to Settings and finds no
 * such door. This test reads every keeper-facing sentence that names a Settings section and fails when
 * the name is not a section Settings shows.
 * PART 2 — FOR AI / DEVELOPERS: the accepted names are read from the source, never copied: each
 * section's own `<h2>` span in `SECTION_FILES`, the Jump-to-Section tab labels in
 * `useSettingsViewDerived.tsx`, and the Quick Launcher labels on that screen
 * (`SettingsOverviewPanel.tsx`), because a path may go through a launcher such as `Developer`. The scan
 * then matches `Settings → <name>` and `Settings -> <name>`
 * across `src/` (tests excluded) and requires each name to equal a real label or to start with one, so
 * trailing words such as "…again to see the detected browser" are allowed. Renaming a section heading
 * moves what the test accepts; it does not break the test. A keeper sentence that names a section that
 * does not exist fails here, at the line, with the name in the message.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MODULE_STATUS } from '../../app/moduleHiderIds';
import { buildBackupInstallShortcutsLabels } from '../../components/settings-sync/settingsSyncTypes';

const ROOT = process.cwd();
const SETTINGS_DIR = path.join('src', 'components', 'settings-sync');
const SECTION_FILES = [
  'IdentitySection.tsx',
  'SpeciesStandardsSection.tsx',
  'AppearanceSection.tsx',
  'CalendarSection.tsx',
  'StorageMemorySection.tsx',
  'BackupInstallShortcutsSection.tsx',
];
const JUMP_NAV_FILE = path.join(SETTINGS_DIR, 'useSettingsViewDerived.tsx');
const LAUNCHERS_FILE = path.join(SETTINGS_DIR, 'SettingsOverviewPanel.tsx');

/** GitHub's own Settings page, never a screen in this app. */
const NOT_APP_SETTINGS = new Set(['Secrets and variables']);

const read = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const decodeHtml = (text: string): string =>
  text.replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** The heading each Settings section prints, taken from its own markup or label builder. */
function sectionNames(): string[] {
  const names: string[] = [];
  for (const file of SECTION_FILES) {
    if (file === 'BackupInstallShortcutsSection.tsx') {
      names.push(
        buildBackupInstallShortcutsLabels({
          hasBackupHub: true,
          hasSync:
            MODULE_STATUS['p2p-sync'] === 'active' || MODULE_STATUS['cloud-sync'] === 'active',
          hasInstall: true,
          hasShortcuts: true,
          hasHealth: MODULE_STATUS.healthReference === 'active',
        }).heading
      );
      continue;
    }
    const source = read(path.join(SETTINGS_DIR, file));
    const h2 = /<h2\b[\s\S]*?<\/h2>/.exec(source);
    const span = h2 ? /<span>([^<]+)<\/span>/.exec(h2[0]) : null;
    if (span?.[1]) {
      names.push(decodeHtml(span[1]));
      continue;
    }
    // Sections that render through the shared SettingsSectionFrame pass their heading as a title prop.
    const frameTitle = /<SettingsSectionFrame[\s\S]*?\btitle="([^"]+)"/.exec(source);
    if (frameTitle?.[1]) names.push(decodeHtml(frameTitle[1]));
  }
  return names;
}

/** The shorter labels in "Jump to Settings Section", which a keeper also reads as a section name. */
function jumpTabNames(): string[] {
  const names: string[] = [];
  const source = read(JUMP_NAV_FILE);
  for (const match of source.matchAll(/\bid:\s*'[a-z_]+',\s*label:\s*'([^']+)'/g)) {
    const name = decodeHtml(match[1] ?? '');
    if (name) names.push(name);
  }
  // The backup jump label is built from the same module flags as its section heading.
  if (source.includes('label: backupSectionHeading')) {
    names.push(
      buildBackupInstallShortcutsLabels({
        hasBackupHub: true,
        hasSync:
          MODULE_STATUS['p2p-sync'] === 'active' || MODULE_STATUS['cloud-sync'] === 'active',
        hasInstall: true,
        hasShortcuts: true,
        hasHealth: MODULE_STATUS.healthReference === 'active',
      }).heading
    );
  }
  return names;
}

/** The Quick Launcher and tool labels on the Settings screen, which a path may pass through. */
function launcherNames(): string[] {
  const names: string[] = [];
  for (const match of read(LAUNCHERS_FILE).matchAll(/<span>([^<]+)<\/span>/g)) {
    const name = decodeHtml(match[1] ?? '');
    if (name && name.length <= 40) names.push(name);
  }
  return names;
}

function keeperSourceFiles(): string[] {
  const out: string[] = [];
  const walk = (rel: string): void => {
    for (const entry of fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
      const child = path.join(rel, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === '__tests__') continue;
        walk(child);
        continue;
      }
      if (!/\.(ts|tsx)$/.test(entry.name) || /\.test\.(ts|tsx)$/.test(entry.name)) continue;
      out.push(child);
    }
  };
  walk('src');
  return out;
}

/** `Settings → Backups & Import`, stopping before the arrow, quote, bracket or line end that follows. */
const SETTINGS_MENTION = /Settings\s*(?:→|->)\s*([A-Z][^\n'"()]*?)\s*(?=→|->|['"()]|\n|$)/gm;

describe('keeper-facing Settings section names', () => {
  it('reads every real section name from the source', () => {
    expect(sectionNames()).toHaveLength(SECTION_FILES.length);
    expect(jumpTabNames().length).toBeGreaterThanOrEqual(6);
    expect(launcherNames().length).toBeGreaterThan(0);
  });

  it('names only sections that Settings shows', () => {
    const real = [...sectionNames(), ...jumpTabNames(), ...launcherNames()];
    const wrong: string[] = [];
    let seen = 0;

    for (const file of keeperSourceFiles()) {
      for (const match of read(file).matchAll(SETTINGS_MENTION)) {
        const name = decodeHtml(match[1] ?? '');
        if (!name || NOT_APP_SETTINGS.has(name)) continue;
        seen += 1;
        if (!real.some((label) => name === label || name.startsWith(`${label} `))) {
          wrong.push(`${file}: "Settings → ${name}" is not a section Settings shows`);
        }
      }
    }

    expect(wrong).toEqual([]);
    // A regex that stops matching would pass the check above silently; this keeps it honest.
    expect(seen).toBeGreaterThan(0);
  });

  it('pins all six restore hints to the exact words Settings -> Backup, Install & Shortcuts', () => {
    const files = [
      'src/app/pedigreeAppWiring.ts',
      'src/domain/backupArchive/archiveBuilders.ts',
      'src/domain/backupArchive/streamingZip.ts',
      'src/domain/encryptedExport.ts',
    ];
    const exact = 'Settings -> Backup, Install & Shortcuts';
    const counts = files.map((file) => read(file).split(exact).length - 1);
    expect(counts).toEqual([1, 2, 2, 1]);
    for (const file of files) {
      expect(read(file)).not.toContain('Backup, Sync, Install & Shortcuts');
    }
  });
});
