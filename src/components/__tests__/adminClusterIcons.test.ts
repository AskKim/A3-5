/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the Admin cluster from adding a new icon to the boot bundle.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `vendor-icons` is one shared chunk grouped from every `lucide-react` module the build uses,
 * and the entry chunk imports it, so every icon the dev-preview Admin cluster adds joins the boot
 * closure even when the screen that uses it is lazy. The 4 KiB dev-preview boot allowance is
 * fixed by the owner and spent to its edge, so an Admin-only icon pushes the deploy over 1217 KiB
 * (DEPLOY-CHUNKS-BUDGET-1). This guard fails when an Admin-cluster file imports an icon that no
 * other source file imports; use an icon the rest of the app already loads instead.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const ADMIN_CLUSTER_FILES = [
  'src/components/AdminHeaderButton.tsx',
  'src/components/AdminQuickAddButton.tsx',
  'src/components/AdminScreen.tsx',
  'src/components/AdminWorkflowsScreen.tsx',
  'src/components/HideModuleHelperPage.tsx',
  'src/components/ModuleMaintenanceSection.tsx',
  'src/components/ModuleOwnershipInventory.tsx',
  'src/components/ModuleReferenceScreen.tsx',
  'src/components/PromptsDirectoryScreen.tsx',
  'src/components/SuggestionsBacklogScreen.tsx',
  'src/components/RunPage.tsx',
  'src/components/LostAndFoundPage.tsx',
  'src/components/StorageStressPage.tsx',
  'src/components/HumanAttentionRegisterPage.tsx',
  'src/components/UiItemSwitchesSection.tsx',
] as const;

function walkSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '__tests__' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkSourceFiles(full));
    else if (/\.(?:[cm]?[tj]sx?)$/.test(entry.name) && !/\.test\.[cm]?[tj]sx?$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function lucideIconNames(file: string): string[] {
  const source = fs.readFileSync(file, 'utf8');
  const names: string[] = [];
  for (const match of source.matchAll(/import\s*(?:type\s*)?\{([^}]+)\}\s*from\s*['"]lucide-react['"]/g)) {
    for (const raw of match[1].split(',')) {
      const name = raw.trim().split(/\s+as\s+/)[0]?.trim();
      if (name && /^[A-Za-z_$][\w$]*$/.test(name)) names.push(name);
    }
  }
  return names;
}

describe('Admin cluster icon budget', () => {
  it('uses only lucide icons that another source file already loads', () => {
    const adminFiles = new Set(ADMIN_CLUSTER_FILES.map((file) => path.join(ROOT, file)));
    for (const file of adminFiles) {
      expect(fs.existsSync(file), `${path.relative(ROOT, file)} is missing`).toBe(true);
    }

    const loadedOutsideAdmin = new Set<string>();
    const loadedByAdmin = new Map<string, string[]>();
    for (const file of walkSourceFiles(path.join(ROOT, 'src'))) {
      for (const icon of lucideIconNames(file)) {
        if (adminFiles.has(file)) {
          const owners = loadedByAdmin.get(icon) ?? [];
          owners.push(path.relative(ROOT, file).split(path.sep).join('/'));
          loadedByAdmin.set(icon, owners);
        } else {
          loadedOutsideAdmin.add(icon);
        }
      }
    }

    const adminOnly = [...loadedByAdmin.entries()]
      .filter(([icon]) => !loadedOutsideAdmin.has(icon))
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([icon, owners]) => `${icon} (${owners.join(', ')})`);

    expect(adminOnly).toEqual([]);
  });
});
