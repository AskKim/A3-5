/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Hidden-build boundary proof for the shared Module Badge inspector.
 *
 * `ModuleBadgeInspector` is rendered by staying routes and panels, so it must not import app,
 * storage or hook code itself. Its host wrapper is the only module that reads the module registry
 * and safe local storage, and it does not reach into Admin host data.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

function sourceFiles(directory: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(path.join(ROOT, directory), { withFileTypes: true })) {
    const relative = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
      out.push(...sourceFiles(relative));
      continue;
    }
    if (/\.(ts|tsx)$/.test(entry.name)) out.push(relative);
  }
  return out;
}

function importersOf(specifier: string): string[] {
  return sourceFiles('src')
    .filter((file) => fs.readFileSync(path.join(ROOT, file), 'utf8').includes(specifier))
    .sort();
}

function importedFrom(specifier: string): string[] {
  const needles = [`from '${specifier}'`, `from "${specifier}"`];
  return sourceFiles('src')
    .filter((file) => {
      const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
      return needles.some((needle) => source.includes(needle));
    })
    .sort();
}

describe('module badge inspector keeps app imports behind its host wrapper', () => {
  it('the inspector component imports no app, storage or hook module', () => {
    const source = fs.readFileSync(
      path.join(ROOT, 'src/components/ModuleBadgeInspector.tsx'),
      'utf8'
    );
    expect(source).not.toMatch(/from ['"](?:\.\.\/)+(?:app|storage|hooks)\//);
    expect(source).not.toContain('getSafeLocalStorage');
  });

  it('only the host wrapper imports the inspector and it supplies the app data', () => {
    expect(importedFrom('./ModuleBadgeInspector')).toEqual([
      path.normalize('src/components/ModuleBadgeInspectorHost.tsx'),
    ]);
    expect(importedFrom('../app/moduleHiderIds')).toContain(
      path.normalize('src/components/ModuleBadgeInspectorHost.tsx')
    );
    expect(importedFrom('../app/ports/storageProbes')).toContain(
      path.normalize('src/components/ModuleBadgeInspectorHost.tsx')
    );

    const hostSource = fs.readFileSync(
      path.join(ROOT, 'src/components/ModuleBadgeInspectorHost.tsx'),
      'utf8'
    );
    expect(hostSource).not.toContain('adminViewHost');
    expect(hostSource).not.toContain('adminData');
    expect(hostSource).not.toMatch(/from ['"]\.\.\/app\/(?:admin|backupNowAction|installerBuilds)/);
  });

  it('staying screens consume the bound host API', () => {
    const consumers = [
      'src/components/CalendarIntegrationModals.tsx',
      'src/components/EngineExtractionSection.tsx',
      'src/components/HealthReferencePanel.tsx',
      'src/components/MobileBottomNavEnhanced.tsx',
      'src/components/ModuleMaintenanceSection.tsx',
      'src/components/ModuleOwned.tsx',
      'src/components/PrimaryNavEnhanced.tsx',
      'src/components/PrintPreviewModal.tsx',
      'src/components/QuickJumpHost.tsx',
      'src/components/UnifiedBackupVaultPanel.tsx',
      'src/components/calendarImport/CalendarImportSectionsBody.tsx',
      'src/components/pedigreeOcr/PedigreeOcrScannerPanelPart1.tsx',
      'src/components/reportsScreen/useReportsScreen.ts',
      'src/components/routes/index.tsx',
    ].map((file) => path.normalize(file));
    expect(
      [...importedFrom('./ModuleBadgeInspectorHost'), ...importedFrom('../ModuleBadgeInspectorHost')].sort()
    ).toEqual(consumers);
  });
});
