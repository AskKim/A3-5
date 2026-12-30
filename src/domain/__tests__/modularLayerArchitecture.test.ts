/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Modular Layer Architecture & Alpha 3 Scaffold Tests (`src/domain/__tests__/modularLayerArchitecture.test.ts`).
 *
 * VERIFIES (the Pedigree half):
 * - The application configuration layer the app wires itself through
 * - Verification of ROADMAP.md and AGENTS.md compliance with governance requirements
 * - The boot-entry lock, the extraction inventory and the read-only config parity
 * - The iOS native storage route through `NativeBridgeStorageAdapter`
 * - The module cycle finder the gates use
 *
 * The FRAMEWORK half — the storage adapter, platform bridge and feature module contracts, the zero
 * domain-term scan, the import-direction and zero-DOM scan, and the cycle check — moved to
 * `src/engine/__tests__/frameworkArchitecture.test.ts` in P2 of
 * `handoff-v4-package-shell-and-gate-split`, because that half must pass in a tree the app is not in.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { findModuleCycles } from '../../../scripts/lib/module-cycles';
import { walkNonTestTsFiles } from '../../../scripts/lib/architecture-scan';
import { BUILD_SYNTAX_TARGETS } from '../../../scripts/buildTargets';
import type { IPlatformBridge, PlatformCapabilities } from '@engine/bridge/index';
import {
  assessGenericBrowserCompatibility,
  buildPrefixedTokenNames,
  classifyGenericDeviceCapability,
  computeCollectionSetImpact,
  createGenericExporterRegistry,
  createGenericImporterRegistry,
  createGenericOutboxOperation,
  decodeGenericP2pSignalToken,
  encodeGenericP2pSignalToken,
  evaluateGenericWorkloadForTier,
  extractPdfDocumentPages,
  getGenericHeavyZipExportGate,
  resolveSemanticThemeCssVariables,
  tryExtractGenericEncryptedEnvelopeFromZip,
  wrapGenericEncryptedZip,
} from '@engine/primitives/index';
import {
  buildQueryDeepLink,
  encodeQrMatrix,
  parseQueryDeepLinkParams,
  renderQrSvg,
} from '@engine/primitives/qrCodec';
import type { IPedigreeAppConfiguration } from '@app';
import {
  buildPedigreeRecordDeepLink,
  decodePedigreeP2pSignal,
  encodePedigreeP2pSignal,
  extractPedigreeEncryptedEnvelopeFromZip,
  renderPedigreeQrSvg,
  wrapPedigreeEncryptedZip,
} from '@app/pedigreeAppWiring';
import { ENCRYPTED_ENVELOPE_FORMAT } from '../encryptedExport';
import { BOOT_ENTRY_LOCK_CHECKSUMS } from '../bootEntryLocks';

const ROOT_DIR = process.cwd();

describe('Alpha 3 Modular Scaffold & Three-Layer Architecture Contracts', () => {
  it('validates IAppConfiguration application layer wiring interface', () => {
    const appConfig: IPedigreeAppConfiguration = {
      metadata: {
        appId: 'pedigree',
        appName: 'The Free Pedigree Project',
        appVersion: '0.1.0-alpha.3',
        description: 'Multi-species offline registry',
        copyrightNotice: 'Copyright (c) 2026',
        defaultLocale: 'en-US',
      },
      modules: [
        { id: 'csv-importer', category: 'framework', status: 'active' },
        { id: 'breeding', category: 'content', status: 'active' },
      ],
      activeSpeciesId: 'rabbit',
      supportedSpecies: ['rabbit', 'goat', 'sheep', 'cavy'],
      terminology: {
        rabbit: {
          singularAnimal: 'Rabbit',
          pluralAnimal: 'Rabbits',
          sireLabel: 'Buck',
          damLabel: 'Doe',
          offspringGroupLabel: 'Litter',
          birthEventLabel: 'Kindling',
          identificationLabel: 'Tattoo',
        },
      },
      features: [
        { featureId: 'pedigree-tree', enabled: true },
        { featureId: 'breeding-planner', enabled: true },
      ],
    };

    expect(appConfig.metadata.appVersion).toBe('0.1.0-alpha.3');
    expect(appConfig.modules.map((module) => module.id)).toEqual(['csv-importer', 'breeding']);
    expect(appConfig.terminology.rabbit.sireLabel).toBe('Buck');
    expect(appConfig.features.length).toBe(2);
  });

  it('verifies ROADMAP.md contains all required sections and governance policies', () => {
    const roadmapPath = path.join(ROOT_DIR, 'ROADMAP.md');
    expect(fs.existsSync(roadmapPath)).toBe(true);
    const content = fs.readFileSync(roadmapPath, 'utf8');

    // Milestone status
    expect(content).toContain('Alpha 2');
    expect(content).toContain('Released');
    expect(content).toContain('Alpha 3');

    // Alpha 3 active goals
    expect(content.toLowerCase()).toContain('modularity');
    expect(content.toLowerCase()).toContain('shared animal profile contract');
    expect(content.toLowerCase()).toContain('csv');
    expect(content.toLowerCase()).toContain('scaffold');

    // Branching strategy & separate apps
    expect(content).toContain('ask-kim/pedigree');
    expect(content.toLowerCase()).toContain('dedicated branch');
    expect(content.toLowerCase()).toContain('separate repositories');

    // Framework extraction
    expect(content.toLowerCase()).toContain('framework extraction');

    // Explicit guardrails against unrequested rewrites
    expect(content).toMatch(/guardrail/i);
    expect(content).toMatch(/rewrite/i);
  });

  it('verifies AGENTS.md adheres to Title Case headings and core invariants', () => {
    const agentsPath = path.join(ROOT_DIR, 'AGENTS.md');
    expect(fs.existsSync(agentsPath)).toBe(true);
    const content = fs.readFileSync(agentsPath, 'utf8');

    // Required invariant strings for improvement registry
    expect(content).toContain('Never Convert PWA Away From React');
    expect(content).toContain('The PWA Must Always Stay React');
    expect(content).toContain('NEVER recode the site in Kotlin');

    // Three layer boundary definitions
    expect(content.toLowerCase()).toContain('three-layer');
    expect(content).toContain('@engine/*');
    expect(content).toContain('@features/*');
    expect(content).toContain('@app/*');

    // iOS native bridge storage rule
    expect(content).toMatch(/iOS/i);
    expect(content.toLowerCase()).toContain('eviction');
    expect(content.toLowerCase()).toContain('native bridge');

    // Heading Title Case verification
    const headingLines = content.split('\n').filter((l) => /^#{1,4}\s/.test(l));
    expect(headingLines.length).toBeGreaterThan(5);

    // Verify acronyms are preserved uppercase in headings
    const acronymMatches = headingLines.filter((h) =>
      /PWA|SQLite|WASM|OPFS|NFC|APK|API|CSV|JSON|iOS/.test(h)
    );
    expect(acronymMatches.length).toBeGreaterThanOrEqual(2);
  });
});


describe('Pedigree-only rules that no framework test may read', () => {
  it('keeps Pedigree wording out of the shared lazy-route helper', () => {
    const lazyRouteContent = fs.readFileSync(path.join(ROOT_DIR, 'src/utils/lazyRoute.tsx'), 'utf8');
    expect(lazyRouteContent).toContain('export function configureLazyRouteDefaults');
    expect(lazyRouteContent).not.toMatch(/saved (?:offline )?herd database/i);
    expect(lazyRouteContent).not.toContain('Back to All Species');
  });

  it('keeps components, hooks, utils and storage off the concrete pedigreeBridge', () => {
    const violations: string[] = [];
    for (const dir of ['src/components', 'src/hooks', 'src/utils', 'src/storage']) {
      for (const relPath of walkNonTestTsFiles(dir)) {
        const content = fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
        if (/from\s+['"][^'"]*native\/pedigreeBridge['"]/.test(content)) {
          violations.push(`${relPath}: forbidden concrete pedigreeBridge import (use IPlatformBridge)`);
        }
      }
    }
    expect(violations).toEqual([]);
  });
});

describe('Modularity baseline: Boot-Entry Lock, Inventory Coverage & Shared Primitive Boundaries', () => {
  it('enforces immutable boot-entry SHA-256 lock checksums for src/main.tsx, src/App.tsx, and index.html', () => {
    const lockedEntries = Object.entries(BOOT_ENTRY_LOCK_CHECKSUMS);
    expect(lockedEntries.length).toBeGreaterThanOrEqual(3);
    const inventoryText = fs.readFileSync(path.join(ROOT_DIR, 'EXTRACTION_INVENTORY.md'), 'utf8');
    for (const [relPath, expectedSha256] of lockedEntries) {
      const absPath = path.join(ROOT_DIR, relPath);
      expect(fs.existsSync(absPath)).toBe(true);
      const actualSha256 = crypto
        .createHash('sha256')
        .update(fs.readFileSync(absPath))
        .digest('hex');
      expect(actualSha256, `Boot-locked file ${relPath} was modified unexpectedly`).toBe(
        expectedSha256
      );
      const escapedPath = relPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const inventoryLine = new RegExp(
        `^- \`${escapedPath}\` — SHA-256: \`([0-9a-f]{64})\`$`,
        'm'
      ).exec(inventoryText);
      const inventorySha256 = inventoryLine?.[1] ?? 'missing line';
      expect(
        inventorySha256,
        `EXTRACTION_INVENTORY.md §0.2 hash for ${relPath} must match the boot lock: expected ${expectedSha256}, received ${inventorySha256}`
      ).toBe(expectedSha256);
    }
  });

  it('verifies 100% non-test file coverage in EXTRACTION_INVENTORY.md across core, features, app, storage, and utils', () => {
    const inventoryText = fs.readFileSync(path.join(ROOT_DIR, 'EXTRACTION_INVENTORY.md'), 'utf8');
    expect(inventoryText).toContain('temporary root plan');

    const trackedDirs = [
      'packages/engine/src/engine',
      'src/domain',
      'packages/engine/src/features',
      'src/app',
      'src/storage',
      'src/utils',
    ];
    const allFiles = trackedDirs.flatMap((dir) => walkNonTestTsFiles(dir));
    expect(allFiles.length).toBeGreaterThanOrEqual(140);

    const missing: string[] = [];
    for (const relPath of allFiles) {
      // The ledger keeps its `src/engine/` and `src/features/` spelling after the extraction.
      const ledgerPath = relPath.replace(/^packages\/engine\//, '');
      const escaped = ledgerPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const taggedLineRe = new RegExp(
        `\`${escaped}\`[^\\n]*(extractable-engine|extractable-feature|extractable-ui-util|pedigree-domain)`
      );
      if (!taggedLineRe.test(inventoryText)) {
        missing.push(relPath);
      }
    }
    expect(missing).toEqual([]);
  });

  it('verifies zero /import/ references in src/ and scripts/ plus read-only config parity', () => {
    const codeFiles = [...walkNonTestTsFiles('src'), ...walkNonTestTsFiles('scripts')];
    const offending: string[] = [];
    for (const relPath of codeFiles) {
      const content = fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
      if (/from\s+['"][^'"]*\/import\/|import\(\s*['"][^'"]*\/import\//.test(content)) {
        offending.push(relPath);
      }
    }
    expect(offending).toEqual([]);

    const tsconfig = fs.readFileSync(path.join(ROOT_DIR, 'tsconfig.json'), 'utf8');
    const viteConfig = fs.readFileSync(path.join(ROOT_DIR, 'vite.config.ts'), 'utf8');
    const vitestConfig = fs.readFileSync(path.join(ROOT_DIR, 'vitest.config.ts'), 'utf8');
    expect(tsconfig).toContain('"ES2018"');
    expect(tsconfig).toContain('"import"');
    expect(viteConfig).toContain('importFolderGuardPlugin');
    expect(BUILD_SYNTAX_TARGETS).toContain('es2018');
    expect(viteConfig).toContain('BUILD_SYNTAX_TARGETS');
    expect(vitestConfig).toContain("'import/**'");
  });

  it('enforces zero circular dependencies across core, features, app, utils, and storage (including engine and hooks)', () => {
    // `verify:layers` calls the same finder before a change can land, so this cannot pass here and
    // fail there (or the other way round). It stays on this side of the split because the finder is a
    // `scripts/lib` module and the framework test must run in a copy that holds no `scripts/`.
    expect(findModuleCycles(ROOT_DIR)).toEqual([]);
  });

  it('exercises pure @engine/primitives engines and @app/pedigreeAppWiring factories cleanly', () => {
    // 1. QR matrix + SVG + deep link round-trip
    const matrix = encodeQrMatrix('https://example.org/?id=123');
    expect(matrix.size).toBeGreaterThanOrEqual(21);
    const svg = renderQrSvg('https://example.org/?id=123', { ariaLabel: 'Generic QR' });
    expect(svg).toContain('<svg');
    const url = buildQueryDeepLink('https://example.org/app#frag', [
      ['view', 'detail'],
      ['id', 'rec-42'],
    ]);
    expect(url).toBe('https://example.org/app?view=detail&id=rec-42');
    const parsedParams = parseQueryDeepLinkParams(url.split('?')[1]);
    expect(parsedParams.get('id')).toBe('rec-42');

    // 2. Semantic theme color tokens
    const tokens = buildPrefixedTokenNames('--app');
    const vars = resolveSemanticThemeCssVariables('light', undefined, { tokenNames: tokens });
    expect(vars[tokens.primary]).toMatch(/^#[0-9A-Fa-f]{6}$/);

    // 3. Generic sync outbox + P2P signal token + collection set impact
    const op = createGenericOutboxOperation({
      entityType: 'record',
      entityUuid: 'rec-1',
      deviceId: 'dev-a',
      logicalCounter: 1,
      fieldName: 'title',
      newValue: 'Sample',
    });
    expect(op.entity_type).toBe('record');
    const token = encodeGenericP2pSignalToken(
      { v: 1, type: 'offer', deviceId: 'dev-a', sdp: 'v=0', createdAtIso: '2026-11-24T00:00:00Z' },
      'CORE-P2P:'
    );
    const decoded = decodeGenericP2pSignalToken(token, 'CORE-P2P:');
    expect(decoded.deviceId).toBe('dev-a');
    const impact = computeCollectionSetImpact(['a', 'b'], ['b', 'c']);
    expect(impact).toEqual({
      incomingCount: 2,
      currentCount: 2,
      newIncomingCount: 1,
      matchedExistingCount: 1,
      currentOnlyCount: 1,
      netDelta: 0,
    });

    // 4. Generic exporter & importer registries
    const exporterReg = createGenericExporterRegistry<
      { payload: string },
      {
        readonly id: string;
        readonly name: string;
        readonly formatExtension: string;
        readonly category: string;
        readonly targetPlatform: string;
        readonly scopeMode: string;
        readonly description: string;
        readonly compatibilityNote: string;
        readonly status: 'ready';
        exportPayload: (context: { payload: string }) => {
          exporterId: string;
          filename: string;
          mimeType: string;
          content: string;
          recordCount: number;
          summary: string;
          warnings: string[];
        };
      }
    >([
      {
        id: 'json-export',
        name: 'JSON Export',
        formatExtension: '.json',
        category: 'portable',
        targetPlatform: 'Universal',
        scopeMode: 'all',
        description: 'Generic JSON export',
        compatibilityNote: 'Standard RFC 8259 JSON',
        status: 'ready',
        exportPayload: (ctx) => ({
          exporterId: 'json-export',
          filename: 'out.json',
          mimeType: 'application/json',
          content: ctx.payload,
          recordCount: 1,
          summary: 'ok',
          warnings: [],
        }),
      },
    ]);
    expect(exporterReg.run('json-export', { payload: '{}' }).filename).toBe('out.json');

    const importerReg = createGenericImporterRegistry([
      {
        id: 'txt-import',
        name: 'Text Import',
      },
    ]);
    expect(importerReg.importers.length).toBe(1);
    expect(importerReg.getById('txt-import').id).toBe('txt-import');

    // 5. Generic device capability & heavy ZIP gate
    const assessment = classifyGenericDeviceCapability({
      deviceMemoryGb: 1,
      hardwareConcurrency: 2,
      jsHeapLimitBytes: 256 * 1024 * 1024,
      usedHeapBytes: null,
      userAgent: 'Mozilla/5.0 (Linux; Android 9; Mobile) Chrome/90.0',
      maxTouchPoints: 5,
      coarsePointer: true,
      screenWidthPx: 360,
      screenHeightPx: 640,
      devicePixelRatio: 2,
    });
    expect(assessment.tier).toBe(1);
    const workload = evaluateGenericWorkloadForTier(5000, assessment);
    expect(workload.status).toBe('over_limit');
    const compat = assessGenericBrowserCompatibility(
      {
        userAgent: 'Mozilla/5.0 (Linux; Android 9; Mobile) Chrome/90.0',
        promiseSupported: true,
        indexedDbSupported: true,
        wasmSupported: false,
        moduleWorkerSupported: false,
        opfsSupported: false,
        directoryPickerSupported: false,
        persistStorageSupported: false,
        clipboardWriteSupported: false,
        webShareFilesSupported: false,
        webpEncodeSupported: false,
        createImageBitmapSupported: false,
      },
      assessment.tier
    );
    const gate = getGenericHeavyZipExportGate(assessment, compat);
    expect(gate.requiresConfirmation).toBe(true);

    // 6. Pure PDF document extractor sanity check
    const emptyPdfRes = extractPdfDocumentPages(new Uint8Array([0, 1, 2, 3]));
    expect(emptyPdfRes.ok).toBe(false);

    // 7. Encrypted ZIP wrap & extract + Pedigree app wiring
    const sampleEnvelope = {
      format: ENCRYPTED_ENVELOPE_FORMAT,
      cipher: 'AES-256-GCM' as const,
      kdf: 'PBKDF2-SHA256' as const,
      iterations: 100_000,
      saltBase64: 'c2FsdA==',
      ivBase64: 'aXY=',
      payloadKind: 'backup-json',
      originalFileName: 'backup.json',
      createdAtIso: '2026-11-24T00:00:00Z',
      ciphertextBase64: 'Y2lwaGVy',
    };
    const genericZip = wrapGenericEncryptedZip({ envelope: sampleEnvelope });
    expect(
      tryExtractGenericEncryptedEnvelopeFromZip(genericZip, {
        expectedFormat: ENCRYPTED_ENVELOPE_FORMAT,
      })?.ciphertextBase64
    ).toBe('Y2lwaGVy');

    const pedigreeZip = wrapPedigreeEncryptedZip(sampleEnvelope);
    expect(extractPedigreeEncryptedEnvelopeFromZip(pedigreeZip)?.format).toBe(
      ENCRYPTED_ENVELOPE_FORMAT
    );

    const p2pTok = encodePedigreeP2pSignal({
      v: 1,
      type: 'answer',
      deviceId: 'workspace-tablet',
      sdp: 'v=0',
      createdAtIso: '2026-11-24T00:00:00Z',
    });
    expect(decodePedigreeP2pSignal(p2pTok).deviceId).toBe('workspace-tablet');
    expect(
      buildPedigreeRecordDeepLink({
        baseUrl: 'https://askkim.github.io/Pedigree/',
        animalId: 'a-1',
        species: 'Rabbit',
      })
    ).toContain('animal=a-1');
    expect(renderPedigreeQrSvg('https://askkim.github.io/Pedigree/')).toContain(
      'The Free Pedigree Project QR code'
    );
  });

  it('routes createPedigreeDomainStorageAdapter through NativeBridgeStorageAdapter on ios-wkwebview', async () => {
    const { createPedigreeDomainStorageAdapter } = await import('@app/pedigreeAppWiring');
    const iosCaps: PlatformCapabilities = {
      shell: 'ios-wkwebview',
      hasNativeBridge: true,
      hasPersistentStorage: true,
      requiresIosStorageBridge: true,
      supportsOpfs: false,
      supportsIndexedDb: true,
      supportsWebSqlite: true,
      supportsWebWorkers: true,
      canPrintDirect: true,
      canShareBinary: true,
      canAccessFileSystem: false,
      hasHardwareBackNavigation: false,
      hasNfc: false,
    };
    const iosBridge: IPlatformBridge = {
      shellType: 'ios-wkwebview',
      async detectCapabilities() {
        return iosCaps;
      },
      getCapabilities() {
        return iosCaps;
      },
      async exportBinary() {
        return { ok: true, handledBy: 'native-ios' };
      },
      async printDocument() {
        return true;
      },
      registerBackHandler() {
        return () => {};
      },
      async invokeStorageBridge() {
        return { ok: true, data: null };
      },
      logDiagnostic() {},
    };
    const domainAdapter = createPedigreeDomainStorageAdapter({ bridge: iosBridge });
    expect(domainAdapter.engineName).toContain('native-bridge(ios-wkwebview)');
  });
});


describe('module cycle finder', () => {
  const roots: string[] = [];

  function tempRoot(): string {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'module-cycles-'));
    roots.push(root);
    return root;
  }

  function write(root: string, rel: string, body: string): void {
    const target = path.join(root, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, body);
  }

  it('reports relative and self-import cycles as readable chains', () => {
    const root = tempRoot();
    write(root, 'src/domain/a.ts', "import { b } from './b';\nexport const a = b;\n");
    write(root, 'src/domain/b.ts', "import { a } from './a';\nexport const b = a;\n");
    write(root, 'src/domain/self.ts', "import self from './self';\nexport const selfCycle = self;\n");

    expect(findModuleCycles(root, ['src/domain'])).toEqual([
      'src/domain/a.ts -> src/domain/b.ts -> src/domain/a.ts',
      'src/domain/self.ts -> src/domain/self.ts',
    ]);

    fs.rmSync(root, { recursive: true, force: true });
    roots.pop();
  });

  it('follows an alias across layers and counts a type-only import', () => {
    const root = tempRoot();
    write(root, 'src/app/page.ts', "import type { engineThing } from '@engine/thing';\nexport type Page = typeof engineThing;\n");
    write(root, 'packages/engine/src/engine/thing.ts', "import { page } from '@app/page';\nexport const engineThing = page;\n");

    const cycles = findModuleCycles(root, ['src/app', 'packages/engine/src/engine']);

    expect(cycles).toHaveLength(1);
    expect(cycles[0]).toContain('src/app/page.ts -> packages/engine/src/engine/thing.ts -> src/app/page.ts');

    fs.rmSync(root, { recursive: true, force: true });
    roots.pop();
  });

  it('resolves a folder index and ignores an import that points at nothing', () => {
    const root = tempRoot();
    write(root, 'src/domain/entry.ts', "import { helper } from './support';\nimport { gone } from './missing';\nexport const entry = helper;\n");
    write(root, 'src/domain/support/index.ts', "import { entry } from '../entry';\nexport const helper = entry;\n");
    write(root, 'src/domain/notes.test.ts', "import './entry';\n");
    write(root, 'src/domain/__tests__/inside.test.ts', "import { entry } from '../entry';\nexport const testEntry = entry;\n");
    write(root, 'src/domain/node_modules/pkg.ts', "import { entry } from '../entry';\nexport const pkg = entry;\n");
    write(root, 'src/domain/dist/bundle.ts', "import { entry } from '../entry';\nexport const bundle = entry;\n");
    write(root, 'src/domain/notes.md', '# notes');

    expect(findModuleCycles(root, ['src/domain'])).toEqual([
      'src/domain/entry.ts -> src/domain/support/index.ts -> src/domain/entry.ts',
    ]);

    fs.rmSync(root, { recursive: true, force: true });
    roots.pop();
  });
  it('answers empty for a directory the tree lacks and follows a bare alias to its index', () => {
    const root = tempRoot();
    expect(findModuleCycles(root, ['src/not-here'])).toEqual([]);

    write(root, 'packages/engine/src/engine/index.ts', "import { a } from '@features';\nexport const e = a;\n");
    write(root, 'packages/engine/src/features/index.ts', "import { e } from '@engine';\nexport const a = e;\n");

    expect(findModuleCycles(root, ['packages/engine/src/engine', 'packages/engine/src/features'])).toEqual([
      'packages/engine/src/engine/index.ts -> packages/engine/src/features/index.ts -> packages/engine/src/engine/index.ts',
    ]);

    fs.rmSync(root, { recursive: true, force: true });
    roots.pop();
  });
});
