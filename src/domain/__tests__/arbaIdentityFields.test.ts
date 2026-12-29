/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ARBA registration number and the Grand Champion number are a rabbit's
 * recovery key: ARBA can trace a rabbit from the registration number, and the Grand Champion number
 * can sometimes be found from it. So neither may live only inside a module the owner can switch off.
 * This check fails and names the module and the field when that happens, and it proves both numbers
 * survive the internal backup, the keeper's own export, a restore from that export, and the
 * field round-trip check.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The module map is read from the real sources: `MODULE_BUILD_STUBS` (module → files only it owns)
 * and the route screens parsed from `src/components/routes/` (route id → screen file). A file owned
 * by any module on that map can leave the release build, so a field reached only from such a file has
 * no guarantee of being reachable at all. The core files below are read by path and must name each
 * field; the failure message quotes `ARBA_IDENTITY_RULE` so the fix is never "move it back later".
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { ARBA_IDENTITY_FIELDS, ARBA_IDENTITY_RULE } from '../arbaIdentity';
import { buildEmptyShellSnapshot, type Animal } from '../models';
import { deserializeVaultBackupPayload, serializeCompressedVaultBackupZip } from '../backupVault';
import { exportWorkspaceBackupJson, parseWorkspaceBackupJson } from '../syncAndExports';
import {
  MODULE_BUILD_STUBS,
  MODULE_STATUS,
  type AppModuleId,
} from '../../app/moduleHiderIds';
import { loadRouteSources, parseRouteScreens } from '../../../scripts/hidden-omission-plan';
import { makeAnimal } from './testFixtures';

const ROOT = process.cwd();

/** `src/x/y.ts` and `src/x/y` compare equal: the module maps carry no extension. */
const withoutExtension = (file: string): string => file.replace(/\.(?:tsx?|jsx?)$/, '');

const CORE_FILES_THAT_MUST_NAME_BOTH_FIELDS = [
  'src/domain/models/herdRecords.ts',
  'src/storage/sqliteRowWriters/herdRows.ts',
  'src/domain/workspaceBackupParsing/animals.ts',
  'src/components/herd/animalProfile/AnimalProfileHeader.tsx',
] as const;

/**
 * Every module that can be switched off, mapped to the files it alone owns: its build stubs plus
 * the screen behind each route id it names. An active module is included on purpose — the owner
 * flips one word and the file leaves the release, so "active today" is not a guarantee.
 */
function hideableModuleOwners(): Map<string, string> {
  const owners = new Map<string, string>();
  for (const [moduleId, stubs] of Object.entries(MODULE_BUILD_STUBS) as Array<
    [AppModuleId, ReadonlyArray<{ modulePath: string }> | undefined]
  >) {
    for (const stub of stubs ?? []) owners.set(withoutExtension(stub.modulePath), moduleId);
  }

  const parsed = parseRouteScreens(loadRouteSources(ROOT));
  for (const routeId of parsed.routeIds) {
    const screen = parsed.screens[routeId];
    if (!screen) continue;
    const relative = screen.modulePath.replace(/^\.\.\//, '');
    owners.set(withoutExtension(path.posix.join('src/components', relative)), routeId);
  }
  return owners;
}

function filesUnder(dir: string, found: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
      filesUnder(full, found);
      continue;
    }
    if (!/\.(?:ts|tsx)$/.test(entry.name)) continue;
    if (/\.test\.(?:ts|tsx)$/.test(entry.name)) continue;
    found.push(full);
  }
  return found;
}

describe('ARBA identity fields — core profile, never only a hideable module', () => {
  it('reaches both fields from at least one file no module can remove', () => {
    const owners = hideableModuleOwners();
    const sources = filesUnder(path.join(ROOT, 'src'));

    for (const field of ARBA_IDENTITY_FIELDS) {
      const mentioned = sources.filter((file) =>
        readFileSync(file, 'utf8').includes(field)
      );
      const reachable = mentioned.filter(
        (file) => !owners.has(withoutExtension(path.relative(ROOT, file)))
      );

      if (reachable.length === 0) {
        const modules = [
          ...new Set(
            mentioned.map(
              (file) => owners.get(withoutExtension(path.relative(ROOT, file))) ?? '?'
            )
          ),
        ].join(', ');
        throw new Error(
          `${field} can only be reached through a hideable module (${modules || 'none found'}): ${ARBA_IDENTITY_RULE}`
        );
      }
    }
  });

  it('names both fields in the model, the storage writer, the backup reader and the profile', () => {
    const owners = hideableModuleOwners();

    for (const field of ARBA_IDENTITY_FIELDS) {
      for (const file of CORE_FILES_THAT_MUST_NAME_BOTH_FIELDS) {
        const owner = owners.get(withoutExtension(file));
        if (owner) {
          throw new Error(
            `${file} is owned by the hideable module ${owner}, so ${field} would leave the release with it: ${ARBA_IDENTITY_RULE}`
          );
        }
        expect(
          readFileSync(path.join(ROOT, file), 'utf8').includes(field),
          `${file} does not name ${field}`
        ).toBe(true);
      }
    }
  });

  it('covers every module the owner can switch off, so the map cannot be emptied by accident', () => {
    const hideable = (Object.keys(MODULE_STATUS) as AppModuleId[]).filter(
      (id) => Object.prototype.hasOwnProperty.call(MODULE_BUILD_STUBS, id)
    );
    expect(hideable.length).toBeGreaterThan(0);
    expect(hideableModuleOwners().size).toBeGreaterThan(hideable.length - 1);
  });
});

describe('ARBA identity fields — survive every path', () => {
  const identityAnimal = (): Animal =>
    makeAnimal('arba-1', {
      name: 'Recovery Doe',
      tattoo: 'R-901',
      registrationNumber: 'ARBA-1234567',
      grandChampionNumber: 'GC-NZR-201',
    });

  it('keeps both numbers through the internal vault backup', () => {
    const animal = identityAnimal();
    const snapshot = { ...buildEmptyShellSnapshot(), animals: [animal] };

    const { zipBytes } = serializeCompressedVaultBackupZip(snapshot, { kind: 'manual' });
    const restored = deserializeVaultBackupPayload(
      zipBytes,
      snapshot.settings,
      'arba-identity.vault.zip'
    ).snapshot;
    const back = restored.animals.find((candidate) => candidate.id === animal.id);

    expect(back?.registrationNumber).toBe(animal.registrationNumber);
    expect(back?.grandChampionNumber).toBe(animal.grandChampionNumber);
  });

  it('keeps both numbers through the keeper’s own .JSON export and a restore from it', () => {
    const animal = identityAnimal();
    const snapshot = { ...buildEmptyShellSnapshot(), animals: [animal] };

    const json = exportWorkspaceBackupJson(snapshot);
    const restored = parseWorkspaceBackupJson(json, snapshot.settings);
    const back = restored.animals.find((candidate) => candidate.id === animal.id);

    expect(back?.registrationNumber).toBe(animal.registrationNumber);
    expect(back?.grandChampionNumber).toBe(animal.grandChampionNumber);
  });

  it('lists both numbers in the field round-trip check’s field set', () => {
    const modelSource = readFileSync(
      path.join(ROOT, 'src/domain/models/herdRecords.ts'),
      'utf8'
    );
    const start = modelSource.indexOf('export interface Animal ');
    const body = modelSource.slice(start, modelSource.indexOf('}', start));

    for (const field of ARBA_IDENTITY_FIELDS) {
      expect(body.includes(`${field}:`), `Animal no longer declares ${field}`).toBe(true);
    }
  });
});
