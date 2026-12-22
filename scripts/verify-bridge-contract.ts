/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks that the Android wrapper bridge contract page and both sides of the
 *   bridge (the Kotlin host and the TypeScript page adapter) name the same methods and envelopes.
 * PART 2 — FOR AI / DEVELOPERS:
 *   Static gate for `android-wrapper/BRIDGE_CONTRACT.md`. It compares the contract against
 *   `src/native/pedigreeBridge.ts`, the Kotlin `MainActivity.kt` dispatch and reply types,
 *   `wrapper.properties` (bridge object name), and the `requiredFrames` list in
 *   `scripts/verify-android.ts` (the shared `BRIDGE_CONFORMANCE_SPEC` check). It also checks the
 *   desktop/iOS/Apple wrapper folders stay marked contract stubs with no dead import from app or
 *   engine code. Run with `npx tsx scripts/verify-bridge-contract.ts`.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

const failures: string[] = [];
const passes: string[] = [];

function read(relPath: string): string | null {
  try {
    return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  } catch {
    // Absence is the answer: a missing file is reported by the check that needs it.
    return null;
  }
}

function check(label: string, probe: () => string | null): void {
  const failure = probe();
  if (failure) failures.push(`${label} — ${failure}`);
  else passes.push(label);
}

function parseProperties(text: string): Record<string, string> {
  const props: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('!')) continue;
    const index = trimmed.indexOf('=');
    if (index <= 0) continue;
    props[trimmed.slice(0, index).trim()] = trimmed.slice(index + 1).trim();
  }
  return props;
}

function unique(values: string[]): string[] {
  return [...new Set(values)].sort();
}

function mentionsToken(content: string, token: string): boolean {
  return content.includes('`' + token + '`') || content.includes(token);
}

const CONTRACT = 'android-wrapper/BRIDGE_CONTRACT.md';
const BRIDGE_TS = 'src/native/pedigreeBridge.ts';
const MAIN_ACTIVITY = 'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt';
const VB = 'scripts/verify-android.ts';
const WRAPPER_PROPERTIES = 'android-wrapper/wrapper.properties';

check('Bridge contract file exists with the two standalone rules', () => {
  const contract = read(CONTRACT);
  if (contract === null) return `missing ${CONTRACT}`;
  if (!/Standalone rules/i.test(contract)) return `${CONTRACT} must have a "Standalone rules" section`;
  if (!/window\.<bridgeObject>/i.test(contract) || !/JSON envelope/i.test(contract)) {
    return `${CONTRACT} must state that transport is plain window.<bridgeObject> messaging with a JSON envelope`;
  }
  if (!/subset it names/i.test(contract)) {
    return `${CONTRACT} must state that a host app may implement only the subset it names`;
  }
  return null;
});

check('Bridge object name agrees across properties, contract, Kotlin and TypeScript', () => {
  const propsText = read(WRAPPER_PROPERTIES);
  const contract = read(CONTRACT);
  const kotlin = read(MAIN_ACTIVITY);
  const bridgeTs = read(BRIDGE_TS);
  if (propsText === null) return `missing ${WRAPPER_PROPERTIES}`;
  if (contract === null) return `missing ${CONTRACT}`;
  if (kotlin === null) return `missing ${MAIN_ACTIVITY}`;
  if (bridgeTs === null) return `missing ${BRIDGE_TS}`;
  const name = parseProperties(propsText)['pedigree.wrapper.bridgeObjectName'];
  if (!name) return 'pedigree.wrapper.bridgeObjectName is not set';
  if (!contract.includes(`window.${name}`) && !contract.includes('window.<bridgeObject>')) {
    return `${CONTRACT} must name window.${name}`;
  }
  if (!kotlin.includes('BuildConfig.BRIDGE_OBJECT_NAME')) {
    return 'MainActivity.kt must take the bridge object name from BuildConfig.BRIDGE_OBJECT_NAME';
  }
  if (!bridgeTs.includes(`win.${name}`)) return `${BRIDGE_TS} never references window.${name}`;
  return null;
});

check('Contract names every public page bridge method', () => {
  const contract = read(CONTRACT);
  const bridgeTs = read(BRIDGE_TS);
  if (contract === null) return `missing ${CONTRACT}`;
  if (bridgeTs === null) return `missing ${BRIDGE_TS}`;
  const methods = unique(
    [...bridgeTs.matchAll(/^\s+public\s+(?:async\s+)?([A-Za-z0-9_]+)\s*\(/gm)].map((m) => m[1])
  );
  if (methods.length === 0) return `no public methods found in ${BRIDGE_TS}`;
  const missing = methods.filter((method) => !contract.includes(method));
  if (missing.length > 0) return `${CONTRACT} is missing page methods: ${missing.join(', ')}`;
  if (!bridgeTs.includes('async invokeStorageBridge(operation)')) {
    return `${BRIDGE_TS} no longer exposes invokeStorageBridge`;
  }
  if (!contract.includes('invokeStorageBridge')) {
    return `${CONTRACT} must name invokeStorageBridge (IStorageAdapter routing)`;
  }
  return null;
});

check('Contract names every Kotlin request and reply envelope the page also names', () => {
  const contract = read(CONTRACT);
  const kotlin = read(MAIN_ACTIVITY);
  const bridgeTs = read(BRIDGE_TS);
  if (contract === null) return `missing ${CONTRACT}`;
  if (kotlin === null) return `missing ${MAIN_ACTIVITY}`;
  if (bridgeTs === null) return `missing ${BRIDGE_TS}`;

  const requestTypes = unique([...kotlin.matchAll(/"([A-Z][A-Z0-9_]+)"\s*->/g)].map((m) => m[1]));
  if (requestTypes.length === 0) return `no request dispatch types found in ${MAIN_ACTIVITY}`;
  const missingRequests = requestTypes.filter((type) => !mentionsToken(contract, type));
  if (missingRequests.length > 0) {
    return `${CONTRACT} is missing Kotlin request types: ${missingRequests.join(', ')}`;
  }
  const tsOnly = requestTypes.filter((type) => !bridgeTs.includes(`'${type}'`));
  if (tsOnly.length > 0) {
    return `Kotlin request types missing from ${BRIDGE_TS}: ${tsOnly.join(', ')}`;
  }

  const kotlinFiles = fs
    .readdirSync(path.join(ROOT, 'android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper'))
    .filter((name) => name.endsWith('.kt'));
  const replyTypes = unique(
    kotlinFiles.flatMap((name) => {
      const source = read(
        `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/${name}`
      );
      if (source === null) return [];
      return [...source.matchAll(/put\("type",\s*"([A-Z][A-Z0-9_]+)"\)/g)].map((m) => m[1]);
    })
  );
  if (replyTypes.length === 0) return 'no Kotlin reply envelope types found';
  const missingReplies = replyTypes.filter((type) => !mentionsToken(contract, type));
  if (missingReplies.length > 0) {
    return `${CONTRACT} is missing Kotlin reply types: ${missingReplies.join(', ')}`;
  }
  const missingFromTs = replyTypes.filter((type) => !bridgeTs.includes(`'${type}'`));
  if (missingFromTs.length > 0) {
    return `Kotlin reply types missing from ${BRIDGE_TS}: ${missingFromTs.join(', ')}`;
  }
  return null;
});

check('Contract names every frame verify-android pins in the shared conformance spec', () => {
  const contract = read(CONTRACT);
  const verifyAndroid = read(VB);
  if (contract === null) return `missing ${CONTRACT}`;
  if (verifyAndroid === null) return `missing ${VB}`;
  const block = verifyAndroid.match(/const requiredFrames\s*=\s*\[([\s\S]*?)\];/);
  if (!block) return `${VB} must keep its requiredFrames list for the bridge conformance spec`;
  const required = [...block[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  if (required.length === 0) return `${VB} requiredFrames list is empty`;
  const missing = required.filter((name) => !contract.includes(name));
  if (missing.length > 0) {
    return `${CONTRACT} must name the frames ${VB} pins: ${missing.join(', ')}`;
  }
  const specPath = verifyAndroid.match(/const BRIDGE_CONFORMANCE_SPEC\s*=\s*`([^`]+)`/)?.[1];
  if (!specPath) return `${VB} must keep its BRIDGE_CONFORMANCE_SPEC path`;
  return null;
});

check('Desktop, iOS and Apple wrappers stay status-marked contract stubs with no dead import', () => {
  for (const folder of ['desktop-wrapper', 'ios-wrapper', 'apple-wrapper']) {
    const contract = read(`${folder}/BRIDGE_CONTRACT.md`);
    if (contract === null) return `missing ${folder}/BRIDGE_CONTRACT.md`;
    if (!/^>\s+\*\*Status:\*\*/m.test(contract)) {
      return `${folder}/BRIDGE_CONTRACT.md must start with a Status line that states its placeholder/separate role`;
    }
    const readme = read(`${folder}/README.md`);
    if (readme === null) return `missing ${folder}/README.md`;
  }

  const importNeedles = ['desktop-wrapper/', 'ios-wrapper/', 'apple-wrapper/'];
  const roots = ['src', 'packages/engine/src'];
  for (const root of roots) {
    const stack = [path.join(ROOT, root)];
    while (stack.length > 0) {
      const current = stack.pop()!;
      if (!fs.existsSync(current)) continue;
      for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
        const full = path.join(current, entry.name);
        if (entry.isDirectory()) {
          stack.push(full);
          continue;
        }
        if (!/\.(ts|tsx|js|jsx)$/.test(entry.name)) continue;
        const text = fs.readFileSync(full, 'utf8');
        for (const needle of importNeedles) {
          const pattern = new RegExp(`(?:from\\s+|import\\s*\\()\\s*['\"][^'\"]*${needle}`);
          if (pattern.test(text)) {
            return `${path.relative(ROOT, full)} imports ${needle}; wrapper folders are not imported by app or engine code`;
          }
        }
      }
    }
  }
  return null;
});

if (failures.length > 0) {
  console.error(`[verify-bridge-contract] FAIL — ${failures.length} bridge contract check(s) failed:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(`[verify-bridge-contract] PASS — ${passes.length} bridge contract checks passed.`);
