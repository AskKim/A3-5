/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the one written map of this whole project, and can tell you the moment it has gone out of date.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Knowledge-base generator and freshness gate (`npm run knowledge:write` / `npm run verify:knowledge-base`).
 *
 * `KNOWLEDGE_BASE.md` is a short link tree: a reader opens it, sees eleven links in reading order,
 * and opens the chapter they need. The prose lives in `docs/knowledge/*.md`, one chapter per subject,
 * hand-written and reviewed; the facts that drift on their own — the dependency list, the route
 * table, the SQLite table list, the npm script inventory, the gate chain, the module split, the
 * newest ledger entries, the large-file table, the file-size table and the repository footprint —
 * are generated from the live tree and spliced into the chapters at `<!-- KB:GENERATED:NAME -->`
 * markers.
 *
 * Why a gate and not a wiki: a knowledge base written by hand is wrong within a week. The `--check`
 * mode re-renders the index and chapters in memory and fails when `KNOWLEDGE_BASE.md` or a chapter's
 * generated block differs, so any change that adds a dependency, a route, a table, a script or a
 * module fails `verify:gates` until the document is regenerated. Two further checks make the
 * *content* keep up rather than only the counts: every declared dependency and every SQLite table
 * must have a written purpose in the maps below, so a new one fails with the row it needs, and every
 * chapter listed here must exist and carry both audience halves.
 *
 * The book is deliberately prose-plus-tables rather than a module dump: `MODULES.md` already lists
 * every source file, and duplicating it here would be a second thing to keep in sync for no reader.
 *
 * A count a chapter writes in prose is not re-rendered, so `PROSE_COUNTS` pins each one to a live
 * measurement and the render fails naming the file, the stated number and the measured one.
 *
 * Flags:
 *   --write  Regenerate KNOWLEDGE_BASE.md on disk
 *   --check  Fail when the document is stale, a chapter is missing, or a purpose is missing
 */

import fs from 'node:fs';
import path from 'node:path';
import { ENGINE_DIR, FEATURES_DIR, frameworkRoot, UTILS_DIR } from './lib/framework-paths';
import { readManifest } from './hidden-payload-manifest.ts';
import { MODULE_STATUS } from '../src/app/moduleHiderIds';
import { DEEP_LINKABLE_ROUTE_NAMES } from '../src/domain/deepLinkRoutes';
import { buildModuleCatalog } from '../src/domain/moduleCatalog';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUTPUT = path.join(ROOT, 'KNOWLEDGE_BASE.md');

/** Chapters in reading order; the render concatenates them under one title and TOC. */
const CHAPTERS = [
  'docs/knowledge/01-system-overview.md',
  'docs/knowledge/02-frontend.md',
  'docs/knowledge/03-data-and-storage.md',
  'docs/knowledge/04-domain-engines.md',
  'docs/knowledge/05-engine-features-app.md',
  'docs/knowledge/06-platform-build-release.md',
  'docs/knowledge/07-engineering-system.md',
  'docs/knowledge/08-history-and-hard-lessons.md',
  'docs/knowledge/09-evaluation-and-review.md',
  'docs/knowledge/10-live-and-dev-repositories.md',
] as const;

/**
 * What each runtime and development package is for, and where it is allowed to be used. A dependency
 * without a row fails the gate: the point of the table is that adding one is a decision someone wrote
 * down, not something the lockfile carried in.
 */
const DEPENDENCY_PURPOSE: Readonly<Record<string, string>> = {
  '@askkim/offline-pwa-engine': 'Standalone React-free offline PWA engine (`@engine/*`, `@features/*`, and optional `./react/*` hooks) published on npm.',
  '@askkim/pedigree-host': 'Shared host domain models, sanitization, alerts, genetics helpers, `DialogShell`, and web file actions for the 24 extracted `@askkim/*` plugin packages, pinned exact on npm.',
  '@askkim/pedigree-admin': 'Extracted `admin` cluster plugin package (`AdminScreen`, Prompts, Suggestions, Hide Module Helper, Workflows, Storage Stress), pinned exact on npm.',
  '@askkim/health-reference': 'Extracted route-less `healthReference` plugin package (vet PDF folder pointer, health wikis, backup reminder), pinned exact on npm.',
  '@askkim/binder': 'Extracted route-less `binder` plugin package (printable binder options, divider tabs, ink-saver controls), pinned exact on npm.',
  '@askkim/qr-codes': 'Extracted route-less `qr-codes` plugin package (QR scanner modal, deep-link parser, thermal barn card), pinned exact on npm.',
  '@askkim/youth-4h-books': 'Extracted route-less `youth-4h-books` plugin package (4-H youth project book contract and helpers), pinned exact on npm.',
  '@askkim/youth-ffa-books': 'Extracted route-less `youth-ffa-books` plugin package (FFA youth project book contract and helpers), pinned exact on npm.',
  '@askkim/wool': 'Extracted route-less `wool` plugin package (wool/fiber harvest panel and IAGARB scorecard), pinned exact on npm.',
  '@askkim/cages': 'Extracted route-less `cages` plugin package (facility pen board, occupant chips, new-cage form, cage editor field), pinned exact on npm.',
  '@askkim/care-log': 'Extracted Care Log plugin package (Care Log entry/view logic, Withdrawal Hold Poster, and Veterinary Visit Packet), pinned exact on npm.',
  '@askkim/pwa-diagnostics': 'Extracted generic PWA diagnostics, recovery, storage forecast, scoped cache reset, rescue bundle, safe mode, capability matrix, and photo pruner plugin package, pinned exact on npm.',
  '@askkim/pwa-import-export': 'Extracted generic React import/export hub hooks, backup/restore action types, directory sync hooks, and reusable hub sections plugin package, pinned exact on npm.',
  '@askkim/pedigree-crm': 'Extracted `crm` plugin package (Client CRM, waitlist, reservations, sales ledger, breeder contacts), pinned exact on npm.',
  '@askkim/pedigree-judge': 'Extracted `judge` plugin package (self-contained Judge Notebook: assignments, bids, contracts, clubs, expenses, mileage), pinned exact on npm.',
  '@askkim/pedigree-journal': 'Extracted `journal` plugin package (dated Personal Journal entries per species, distinct from `@askkim/care-log`), pinned exact on npm.',
  '@askkim/pedigree-charts': 'Extracted Pedigree Charts plugin package (`linebreeding-map` overlay and `descendants` poster), pinned exact on npm.',
  '@askkim/pedigree-shows': 'Extracted `shows` plugin package (shows management, show results editor, show documents, transfer card), pinned exact on npm.',
  '@askkim/pedigree-elegs': 'Extracted `e-legs` plugin package (Earned Legs screen, Herd Leg Entry button, filter helpers), pinned exact on npm.',
  '@askkim/pedigree-feed': 'Extracted `feed` plugin package (feed inventory, allocations, biosecurity, recall exposure, manufacturer directory), pinned exact on npm.',
  '@askkim/pedigree-economics': 'Extracted `economics` plugin package (economics ledger, P&L summaries, feed cost rollups, margin analysis), pinned exact on npm.',
  '@askkim/pedigree-genetics': 'Extracted `genetics` plugin package (Genetics Lab, Coat Explorer, Pairing Matrix, carrier filters, mounted genetics panels), pinned exact on npm.',
  '@askkim/pedigree-growth': 'Extracted `growth` plugin package (Growth & Survival Lab, target curve charts, survival analytics), pinned exact on npm.',
  '@askkim/pedigree-reports': 'Extracted `reports` plugin package (reports directory, preview tables, report catalog, report generators), pinned exact on npm.',
  '@askkim/pedigree-calendar': 'Extracted `calendar` plugin package (calendar month grid, day panel, multi-species agenda, calendar export builders), pinned exact on npm.',
  '@askkim/pedigree-evans': 'Extracted `evans` plugin package (Evans ExportedData XML reader, preview, importer, and writer; stays hidden on MODULE_KEEP_OFF), pinned exact on npm.',
  '@askkim/pedigree-herdboss': 'Extracted `herdboss` plugin package (HerdBoss table reader, normalizer, secondary/photo importer, and run state; stays hidden on MODULE_KEEP_OFF), pinned exact on npm.',
  '@askkim/pedigree-bench': 'Extracted `bench` plugin package (working bench route, queue cards, quick-add modal, treatment preset chips, session helpers), pinned exact on npm.',
  '@askkim/pedigree-cage-cards': 'Extracted `cage-cards` plugin package (4x2 thermal cage/hutch/pen cards, label presets, 8-up batch print sheets), pinned exact on npm.',
  '@askkim/pedigree-cards': 'Extracted `pedigree-cards` plugin package (shareable pedigree cards, breeder showcase/for-sale catalog, photo watermarking), pinned exact on npm.',
  '@askkim/pedigree-docs': 'Extracted `documentation` content pack (pedigree/species guide catalog and drafted placeholder docs for `@askkim/pwa-docs`), pinned exact on npm.',
  '@askkim/pedigree-memo': 'Extracted `memo` plugin package (species memo pad route, pinned dashboard card, memo templates, store actions), pinned exact on npm.',
  '@askkim/pedigree-ownership': 'Extracted `ownership` plugin package (sole, co-owned, leased, and stud-service attribution logic and editor section), pinned exact on npm.',
  '@askkim/pedigree-sample-data': 'Extracted `sample-data` plugin package (sample herd datasets, inline placeholder photo, UI notices, test fixture builders), pinned exact on npm.',
  '@askkim/pedigree-tasks': 'Extracted `tasks` plugin package (species task list route, hub task block, print helpers, CSV import, snooze/zone filters, seasonal task packs), pinned exact on npm.',
  '@askkim/pwa-cloud-sync': 'Generic `cloud-sync` PWA plugin package (Drive AppFolder / OneDrive AppRoot sync, delta chunking, rolling backups, quota circuit breaker), pinned exact on npm.',
  '@askkim/pwa-docs': 'Generic `pwa-docs` PWA plugin package (reusable in-app help documentation modal viewer shell), pinned exact on npm.',
  '@askkim/pwa-p2p-sync': 'Generic `p2p-sync` PWA plugin package (zero-server WebRTC DataChannel and local LAN delta-exchange sync protocol and UI), pinned exact on npm.',
  '@tailwindcss/vite': 'Tailwind CSS v4 as a Vite plugin: the utility classes every screen uses, with no PostCSS config to maintain.',
  '@vitejs/plugin-react': 'JSX transform and the React refresh runtime for `npm run dev`; production builds use the same transform.',
  oxlint: 'Fast JS/TS/React linter (`npm run lint:code`, `.oxlintrc.json`) compatible with TypeScript 7.0.2 without requiring the TS compiler JS parser API.',
  fflate: 'ZIP compression and extraction in the browser: backup archives, external import bundles and the support bundle (also inside the archive worker).',
  'lucide-react': 'The icon set used by the shell and every screen; dev builds rewrite barrel imports to per-icon ESM to keep the preview light.',
  react: 'The UI runtime. The web app is React and must stay React (AGENTS.md §2).',
  'react-dom': 'React rendering into the DOM, imported as `react-dom/client` at the boot entry.',
  'sql.js': 'SQLite compiled to WebAssembly: the live relational store, executed in the page and persisted as raw `.sqlite` bytes.',
  '@sqlite.org/sqlite-wasm': 'SQLite compiled to WebAssembly with the OPFS SAH-pool VFS: the S1 pool driver, loaded only through `await import()` inside its capability-probe branch; the wasm binary is served from `public/sqlite-wasm/`, never a CDN.',
  'tesseract.js': 'The OCR engine for paper pedigrees and feed tags. It is loaded lazily from same-origin files in `public/ocr/`, never from a CDN (IMP-387).',
  vite: 'Dev server and production bundler (Rolldown-backed in Vite 8), with the custom plugins in `vite.config.ts`.',
  'workbox-precaching': 'Precache of the built shell from `self.__WB_MANIFEST`, plus outdated-cache cleanup.',
  'workbox-routing': 'Runtime route registration for the navigation fallback and the two cache-first routes.',
  '@testing-library/dom': 'DOM queries for the component test suite.',
  '@testing-library/react': 'Renders real components under Vitest/jsdom.',
  '@types/node': 'Node types for the build config and the `scripts/` gates.',
  '@types/react': 'React type definitions.',
  '@types/react-dom': 'React DOM type definitions.',
  '@types/sql.js': 'Type definitions for the `sql.js` WASM API.',
  '@vitest/coverage-v8': 'V8 coverage provider behind `verify:coverage` and the coverage floors.',
  'es-check': 'Checks built eager chunks against the ES2018 syntax floor (`npm run verify:syntax-floor`), so a dependency cannot slip modern syntax past the build target.',
  'fake-indexeddb': 'An in-memory IndexedDB implementation so adapter and restore tests run in Node.',
  jsdom: 'The DOM environment the component and hook suites run in.',
  playwright: 'Headless Chromium for `verify:reflow-browser`, the build-only layout sweep.',
  tailwindcss: 'The Tailwind v4 engine loaded by the Vite plugin; not imported by app code.',
  tsx: 'Runs the TypeScript gates and generators under `scripts/` without a separate build step.',
  typescript: 'The typechecker behind `npm run lint`, `verify:engine` and the isolated extraction rehearsal.',
  'vite-plugin-pwa': 'PWA manifest, service-worker packaging (`injectManifest`) and precache injection.',
  vitest: 'The test runner for the suite under `src/**/__tests__`.',
};

/** What each SQLite table holds. A schema table with no row fails the gate. */
const TABLE_PURPOSE: Readonly<Record<string, string>> = {
  workspace_settings: 'The single settings row: barn name, theme, units, startup route, calendar and reminder preferences.',
  species_profiles: 'One row per species: gestation/weaning/rebreeding offsets, milestone templates, breed overrides and naming defaults.',
  animals: 'Herd records: identity, identifiers, sex/status, lineage ids, genotype, weights, ownership and sale fields.',
  animal_photos: 'Photo bytes and thumbnails per animal, including the archived/offloaded marker.',
  cages: 'Housing units (hutch, cage, pen, stall, pasture, colony) with capacity, row/position and feed settings.',
  breedings: 'Pairings and their dates, outcome counts, COI at pairing time and post-birth recalculation state.',
  workspace_tasks: 'Chores: category, priority, due date, linked animal/breeding and completion state.',
  care_logs: 'Per-animal care, health, weight and show-leg entries, including medications and withdrawal windows.',
  shows: 'Show events with date, sanctioning body, entry deadline and per-animal results payloads.',
  feed_batches: 'Feed inventory lots: brand, lot number, quantity, expiry and biosecurity purge window.',
  feed_allocations: 'Feed drawdowns against a batch, targeted at a cage, litter, animal or the barn generally.',
  ledger_entries: 'Economics ledger: income and expense rows with category, amount, date and 4-H/FFA book linkage.',
  processing_logs: 'Meat and pelt processing records: live/hanging weights, yields, pelt grade and status.',
  youth_project_books: '4-H/FFA project books: project identity, feed logs, expenses and show participation.',
  client_contacts: 'Client CRM contacts: buyer details, preferences, species scope and notes.',
  waitlist_entries: 'Buyer waitlist rows, matched against upcoming litters and reservations.',
  animal_reservations: 'Reservations and deposits tying a contact to a specific animal.',
  wool_harvests: 'Fiber harvests with weight, staple length, method and the IAGARB scorecard.',
  mileage_logs: 'Mileage trips for the tax report: date, purpose, distance and rate.',
  journal_entries: 'The private, date-organised per-species journal with tags and ratings.',
  judge_clubs: "The judge's notebook: clubs, contacts and sanctioning bodies.",
  judge_assignments: 'Judging engagements: show, date, ring, fee and status.',
  judge_expenses: 'Judging-related expenses, attached to an assignment.',
};

const TOKEN = /<!-- KB:GENERATED:([A-Z_]+) -->/g;

function read(relative: string): string {
  return fs.readFileSync(path.join(ROOT, relative), 'utf8');
}

function readIfExists(relative: string): string {
  const absolute = path.join(ROOT, relative);
  return fs.existsSync(absolute) ? fs.readFileSync(absolute, 'utf8') : '';
}

function walk(dir: string, out: string[] = [], includeTests = false): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules') continue;
      if (entry.name === '__tests__' && !includeTests) continue;
      walk(full, out, includeTests);
    } else {
      out.push(path.relative(ROOT, full).split(path.sep).join('/'));
    }
  }
  return out;
}

interface PackageJson {
  version: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  overrides?: Record<string, unknown>;
  scripts: Record<string, string>;
}

const pkg = JSON.parse(read('package.json')) as PackageJson;

/** Files that mention a package as a module specifier, so a reader can see the real reach of a dependency. */
function importCount(name: string): number {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`['"]${escaped}(?:/[^'"]*)?['"]`);
  const files = [
    ...walk(path.join(ROOT, 'src')),
    ...walk(path.join(ROOT, 'scripts')),
    'vite.config.ts',
    'index.html',
  ].filter((file) => /\.(?:[cm]?[jt]sx?|css|html)$/.test(file));
  return files.filter((file) => pattern.test(readIfExists(file))).length;
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function generatedInventory(): string {
  const files = walk(path.join(ROOT, 'src'), [], true).filter((file) => /\.(?:ts|tsx|css)$/.test(file));
  const testFiles = files.filter((file) => /\.(?:test|spec)\.tsx?$/.test(file));
  const sourceFiles = files.filter(
    (file) => !file.includes('/__tests__/') && !/\.(?:test|spec)\.tsx?$/.test(file)
  );
  const lines = sourceFiles.reduce((total, file) => total + read(file).split('\n').length, 0);
  const testLines = testFiles.reduce((total, file) => total + read(file).split('\n').length, 0);

  // The module split counts the same full list `MODULES.md` does; `Source files` and `Tests` stay `src/` only.
  const catalog = buildModuleCatalog(moduleSourcePaths());

  const byLayer = new Map<string, { files: number; loc: number }>();
  for (const file of sourceFiles) {
    const layer = file.split('/')[1] ?? '(root)';
    const current = byLayer.get(layer) ?? { files: 0, loc: 0 };
    current.files += 1;
    current.loc += read(file).split('\n').length;
    byLayer.set(layer, current);
  }

  const rows = [...byLayer.entries()]
    .sort((a, b) => b[1].loc - a[1].loc)
    .map(([layer, stats]) => `| \`src/${layer === '(root)' ? '' : `${layer}/`}\` | ${stats.files} | ${stats.loc.toLocaleString('en-US')} |`)
    .join('\n');

  return [
    `- **Version:** \`${pkg.version}\` (check \`public/version.json\`, \`src/domain/upgradeGate.ts\` and the Gradle \`versionName\` agree).`,
    `- **Source files:** ${sourceFiles.length} TypeScript/TSX/CSS files, ${lines.toLocaleString('en-US')} lines.`,
    `- **Tests:** ${testFiles.length} test files, ${testLines.toLocaleString('en-US')} lines, run by Vitest.`,
    `- **Module split:** ${catalog.totalModules} non-test modules — ${catalog.nonContentCount} reusable framework modules (engine, features, reusable utils) and ${catalog.contentSpecificCount} content-specific modules.`,
    `- **npm scripts:** ${Object.keys(pkg.scripts).length} declared in \`package.json\`.`,
    '',
    '| Layer | Files | Lines |',
    '| --- | --- | --- |',
    rows,
  ].join('\n');
}

interface RouteRow {
  id: string;
  label: string;
  module: string;
  lines: number;
  deepLink: boolean;
  status: string;
}

function routeRows(): RouteRow[] {
  const table = read('src/components/routes/index.tsx');
  const block = /export const ROUTES = \{([\s\S]*?)\} as const satisfies/.exec(table)?.[1] ?? '';
  const ids = [...block.matchAll(/^\s{2}(\w+):/gm)].map((match) => match[1]);
  const deepLinks = new Set<string>(DEEP_LINKABLE_ROUTE_NAMES);
  const statuses = MODULE_STATUS as unknown as Readonly<Record<string, string>>;
  return ids.map((id) => {
    const file = `src/components/routes/${id}.tsx`;
    const text = readIfExists(file);
    const label = /label:\s*(['"])(.*?)\1/.exec(text)?.[2] ?? id;
    return {
      id,
      label,
      module: file,
      lines: text ? text.split('\n').length : 0,
      deepLink: deepLinks.has(id),
      // home / settings / development are shell routes, not hideable modules.
      status: statuses[id] ?? 'shell',
    };
  });
}

function generatedRoutes(): string {
  const rows = routeRows();
  const deepLinkCount = rows.filter((row) => row.deepLink).length;
  return [
    `The table below is generated from \`src/components/routes/index.tsx\` (the ids), each route module's \`label\`, \`src/domain/deepLinkRoutes.ts\` and \`MODULE_STATUS\`. ${rows.length} routes exist; ${deepLinkCount} accept an outside \`?route=\` link.`,
    '',
    'A route that is not deep-linkable is reachable by in-app navigation only: a `?route=` for it (or for an id that does not exist) resolves to the dashboard. A `hidden` module loses its route, navigation item, shortcut and deep link together, and the build stops emitting its screen module.',
    '',
    '| Route id | Page title | Deep link | Module | Route module | Lines |',
    '| --- | --- | --- | --- | --- | --- |',
    ...rows.map(
      (row) =>
        `| \`${row.id}\` | ${escapeCell(row.label)} | ${row.deepLink ? 'yes' : 'no'} | ${row.status} | \`${row.module}\` | ${row.lines} |`
    ),
  ].join('\n');
}

function generatedSchema(): string {
  const schema = read('src/storage/sqliteSchema.ts');
  const names = [...schema.matchAll(/CREATE TABLE IF NOT EXISTS ([a-z_]+)/g)].map((match) => match[1]);
  const missing = names.filter((name) => !TABLE_PURPOSE[name]);
  if (missing.length > 0) {
    throw new Error(
      `SQLite table(s) with no purpose in scripts/knowledge-base.ts TABLE_PURPOSE: ${missing.join(', ')}`
    );
  }
  return [
    `${names.length} tables are created by \`PEDIGREE_SQLITE_SCHEMA\` in \`src/storage/sqliteSchema.ts\`. The same DDL runs in the browser (sql.js), Android SQLite and the Apple/desktop native containers, so a column added here is a cross-platform migration.`,
    '',
    '| Table | What it holds |',
    '| --- | --- |',
    ...names.map((name) => `| \`${name}\` | ${escapeCell(TABLE_PURPOSE[name])} |`),
  ].join('\n');
}

function generatedDependencies(): string {
  const runtime = Object.entries(pkg.dependencies ?? {});
  const dev = Object.entries(pkg.devDependencies ?? {});
  const missing = [...runtime, ...dev]
    .map(([name]) => name)
    .filter((name) => !DEPENDENCY_PURPOSE[name]);
  if (missing.length > 0) {
    throw new Error(
      `Package(s) with no purpose in scripts/knowledge-base.ts DEPENDENCY_PURPOSE: ${missing.join(', ')}`
    );
  }

  const row = ([name, version]: [string, string]): string =>
    `| \`${name}\` | \`${version}\` | ${importCount(name)} | ${escapeCell(DEPENDENCY_PURPOSE[name])} |`;

  return [
    `Every package in \`package.json\` is listed below with the reason it is there and the number of source files that name it. The install is \`npm ci\` from the committed lockfile; \`.npmrc\` sets \`legacy-peer-deps=true\`, \`audit=false\` and \`fund=false\`. The \`workbox-build\` override pins its \`glob\` dependency.`,
    '',
    `### Runtime dependencies (${runtime.length})`,
    '',
    '| Package | Declared | Files naming it | Why it is here |',
    '| --- | --- | --- | --- |',
    ...runtime.map(row),
    '',
    `### Development dependencies (${dev.length})`,
    '',
    '| Package | Declared | Files naming it | Why it is here |',
    '| --- | --- | --- | --- |',
    ...dev.map(row),
    '',
    '`tesseract.js` shows a low file count because the app does not import its bundle directly: the engine is served from `public/ocr/` and reached through `src/storage/ocrEngineAssets.ts`, while the package remains the source of those files and the type surface for the parser.',
    '',
    ...hiddenPayloadBlock(),
  ].join('\n');
}

/**
 * The vendored files a hidden module owns, as the manifest records them.
 *
 * These never appear in the dependency table above because they do not come from `node_modules`: they
 * are copied from `public/` into `dist/` and deleted again when their module is hidden. Rendering the
 * hashes here is what makes the exception readable — what ships, how big, whose switch removes it.
 */
function hiddenPayloadBlock(): string[] {
  const files = Object.entries(readManifest(ROOT)?.files ?? {}).sort(([a], [b]) => a.localeCompare(b));
  if (files.length === 0) return [];
  return [
    `### Vendored payloads owned by a hidden module (${files.length})`,
    '',
    '`MODULE_BUILD_PAYLOADS` names the `public/` folder each hidden module owns; the build deletes that folder from `dist/` while the module is off, so it never enters the bundle or npm\'s dependency review. The bytes and their origin are still reviewable: `scripts/hidden-payload-manifest.json` records each file\'s owner, upstream package and version, size and SHA-256, and `verify:module-hidability` fails when the tree, the manifest, the `PAYLOAD_UPSTREAM` table or `THIRD_PARTY_NOTICES.md` disagree.',
    '',
    '| File | Upstream | Owner module | Bytes | SHA-256 |',
    '| --- | --- | --- | --- | --- |',
    ...files.map(
      ([file, entry]) =>
        `| \`${file}\` | ${entry.package} ${entry.version} | \`${entry.module}\` | ${entry.bytes} | \`${entry.sha256.slice(0, 16)}…\` |`
    ),
  ];
}

function generatedScripts(): string {
  const names = Object.keys(pkg.scripts);
  const families: { title: string; test: (name: string) => boolean }[] = [
    { title: 'Verification gates', test: (name) => /^(verify|audit):/.test(name) },
    { title: 'Generators and registries', test: (name) => /^(regen|list|knowledge|relock|sites):/.test(name) },
    { title: 'Plans, handoffs and release context', test: (name) => /^(plans|handoff|pre-merge|preflight|rules)/.test(name) },
    { title: 'App lifecycle', test: (name) => /^(dev|build|preview|clean|lint|test|prepare|indexnow|owner:queue)$/.test(name) },
    { title: 'Coverage shards', test: (name) => /^coverage:/.test(name) },
  ];
  const assigned = new Set<string>();
  const blocks = families.map((family) => {
    const members = names.filter((name) => family.test(name) && !assigned.has(name));
    members.forEach((name) => assigned.add(name));
    return [
      `**${family.title} (${members.length})**`,
      '',
      '| Script | Command |',
      '| --- | --- |',
      ...members.map(
        (name) => `| \`npm run ${name}\` | \`${escapeCell(pkg.scripts[name].slice(0, 220))}\` |`
      ),
    ].join('\n');
  });
  const rest = names.filter((name) => !assigned.has(name));
  if (rest.length > 0) {
    blocks.push(
      [
        `**Other (${rest.length})**`,
        '',
        '| Script | Command |',
        '| --- | --- |',
        ...rest.map((name) => `| \`npm run ${name}\` | \`${escapeCell(pkg.scripts[name])}\` |`),
      ].join('\n')
    );
  }
  return [`${names.length} npm scripts are declared. \`scripts/README.md\` explains what each gate fails on; this table exists so a reader can see the shape without opening the package file.`, '', ...blocks].join('\n\n');
}

function generatedGates(): string {
  // `verify:gates` is the parallel runner now, so its list lives in `scripts/gates.json`; the chain
  // regex stays as the fallback for a checkout that predates the file.
  const listPath = path.join(ROOT, 'scripts', 'gates.json');
  const listed: unknown = fs.existsSync(listPath) ? JSON.parse(fs.readFileSync(listPath, 'utf8')) : null;
  const names = Array.isArray(listed)
    ? listed
        .filter((entry): entry is string => typeof entry === 'string')
        .map((entry) => entry.trim().split(/\s+/)[0])
        .filter((entry) => entry !== '')
    : [...(pkg.scripts['verify:gates'] ?? '').matchAll(/npm run ([\w:.-]+)/g)].map((match) => match[1]);
  const unique = [...new Set(names)];
  return [
    `\`npm run verify\` is two halves so each fits a five-minute shell: \`verify:gates\` (fast, no build output) and \`verify:coverage\` (the whole suite under the coverage floors). Neither half alone is a full pass. \`verify:gates\` currently runs ${unique.length} commands:`,
    '',
    unique.map((gate) => `- \`npm run ${gate}\``).join('\n'),
    '',
    'Build-dependent gates deliberately sit outside that chain because they read `dist/`: `npm run build`, `verify:chunks`, `verify:hidden-omission`, `verify:reflow-browser`, `verify:indexability` and the subpath `verify:site-identity` run. CI runs the same list as separate steps; `verify:sweep-parity` fails when the local chain, CI and the full-sweep table disagree.',
  ].join('\n');
}

function generatedLedgerRecent(): string {
  const decisions = loadDecisions();
  const recent = decisions
    .slice()
    .sort((left, right) => left.decidedOn.localeCompare(right.decidedOn))
    .slice(-12)
    .reverse();
  return [
    `\`docs/decisions/decisions.json\` holds ${decisions.length} settled decisions, each a \`soft\`, \`rule\` or \`gated\` row; a \`gated\` row names the npm gate that fails when the decision is undone. The newest twelve by decision date:`,
    '',
    '| Date | Decision |',
    '| --- | --- |',
    ...recent.map((entry) => `| ${entry.decidedOn} | ${escapeCell(entry.decision)} |`),
    '',
    'A full list is `docs/decisions/decisions.json`, checked by `npm run verify:decisions`; the prose record behind the four original architecture decisions stays in `docs/decisions/0001…0004-*.md`.',
  ].join('\n');
}

/** True for the non-test source files `scripts/list-modules.ts` counts. */
function isModuleSource(relativePath: string): boolean {
  return /\.(?:ts|tsx|css)$/.test(relativePath) && !/\.test\.tsx?$/.test(relativePath);
}

/** Repository-relative path as `MODULES.md` names it: the framework root prefix is dropped. */
function normalizeFrameworkPath(relativePath: string): string {
  const base = frameworkRoot();
  return base && relativePath.startsWith(base) ? relativePath.slice(base.length) : relativePath;
}

/**
 * The full non-test module list `scripts/list-modules.ts` walks: `src/` (no `__tests__/`) plus the
 * engine, features and utils trees, every path normalised the way `MODULES.md` names it. The
 * repository footprint keeps `src/` only; the module split uses this list so it matches `MODULES.md`.
 */
function moduleSourcePaths(): string[] {
  const collect = (dir: string, out: string[] = []): string[] => {
    if (!fs.existsSync(dir)) return out;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === '__tests__') continue;
        collect(full, out);
      } else if (isModuleSource(entry.name)) {
        const relativePath = path.relative(ROOT, full).split(path.sep).join('/');
        out.push(normalizeFrameworkPath(relativePath));
      }
    }
    return out;
  };
  return Array.from(
    new Set([
      ...collect(path.join(ROOT, 'src')),
      ...[ENGINE_DIR, FEATURES_DIR, UTILS_DIR].flatMap((dir) => collect(path.join(ROOT, dir))),
    ])
  );
}

function generatedModuleSplit(): string {
  // Same list `list-modules.ts` walks (`src` plus engine, features and utils), so the split matches MODULES.md.
  const catalog = buildModuleCatalog(moduleSourcePaths());
  const row = (label: string, count: number, share: string): string => `| ${label} | ${count} | ${share} |`;
  const percent = (count: number): string => `${((count / catalog.totalModules) * 100).toFixed(1)}%`;
  return [
    `Generated from the live tree with the same classifier as \`MODULES.md\` (\`src/domain/moduleCatalog.ts\`). \`MODULES.md\` remains the file-by-file index; this is the shape.`,
    '',
    '| Group | Modules | Share |',
    '| --- | --- | --- |',
    row('Engine foundation (`' + ENGINE_DIR + '/`)', catalog.nonContentModules.filter((m) => m.subCategory === 'engine-foundation').length, percent(catalog.nonContentModules.filter((m) => m.subCategory === 'engine-foundation').length)),
    row('Non-content features (`' + FEATURES_DIR + '/`)', catalog.nonContentModules.filter((m) => m.subCategory === 'non-content-feature').length, percent(catalog.nonContentModules.filter((m) => m.subCategory === 'non-content-feature').length)),
    row('Reusable utilities (`' + UTILS_DIR + '/`)', catalog.nonContentModules.filter((m) => m.subCategory === 'reusable-utility').length, percent(catalog.nonContentModules.filter((m) => m.subCategory === 'reusable-utility').length)),
    row('Domain engines (`src/domain/`)', catalog.contentSpecificModules.filter((m) => m.subCategory === 'domain-engine').length, percent(catalog.contentSpecificModules.filter((m) => m.subCategory === 'domain-engine').length)),
    row('App composition (`src/app/`)', catalog.contentSpecificModules.filter((m) => m.subCategory === 'app-wiring').length, percent(catalog.contentSpecificModules.filter((m) => m.subCategory === 'app-wiring').length)),
    row('Storage adapters (`src/storage/`)', catalog.contentSpecificModules.filter((m) => m.subCategory === 'storage-adapter').length, percent(catalog.contentSpecificModules.filter((m) => m.subCategory === 'storage-adapter').length)),
    row('Native bridge (`src/native/`)', catalog.contentSpecificModules.filter((m) => m.subCategory === 'native-wrapper').length, percent(catalog.contentSpecificModules.filter((m) => m.subCategory === 'native-wrapper').length)),
    row('State hooks (`src/hooks/`)', catalog.contentSpecificModules.filter((m) => m.subCategory === 'state-hook').length, percent(catalog.contentSpecificModules.filter((m) => m.subCategory === 'state-hook').length)),
    row('UI screens (`src/components/`)', catalog.contentSpecificModules.filter((m) => m.subCategory === 'ui-component').length, percent(catalog.contentSpecificModules.filter((m) => m.subCategory === 'ui-component').length)),
    row('Root entry & styles (`src/`)', catalog.contentSpecificModules.filter((m) => m.subCategory === 'app-entry').length, percent(catalog.contentSpecificModules.filter((m) => m.subCategory === 'app-entry').length)),
    row('**Total**', catalog.totalModules, '100%'),
  ].join('\n');
}

interface DecisionRow {
  id: string;
  decidedOn: string;
  decision: string;
}

/** The settled decisions, read from the checked-in ledger; a broken file renders as empty. */
function loadDecisions(): DecisionRow[] {
  try {
    const parsed = JSON.parse(readIfExists('docs/decisions/decisions.json')) as { decisions?: DecisionRow[] };
    return Array.isArray(parsed.decisions)
      ? parsed.decisions.filter(
          (row) =>
            typeof row?.decidedOn === 'string' &&
            typeof row?.decision === 'string' &&
            typeof row?.id === 'string'
        )
      : [];
  } catch {
    // A checked-in JSON file: a parse failure must not stop the knowledge render, and
    // `npm run verify:decisions` is the gate that reports it.
    return [];
  }
}

function countEntries(): number {
  return loadDecisions().length;
}

/**
 * Numbers a chapter writes in prose, and the measurement each one claims.
 *
 * Everything in a `KB:GENERATED` block is re-rendered from the tree, so it cannot go stale quietly.
 * A count written into the surrounding prose is different: nothing re-derives it, so it drifts and
 * every reader trusts it because the document itself passes its freshness gate. Each row here pins
 * one of those claims to a live measurement; keep it a short list of counts a reader acts on.
 */
interface ProseCount {
  file: string;
  label: string;
  pattern: RegExp;
  measure: () => number;
}

const PROSE_COUNTS: readonly ProseCount[] = [
  {
    file: 'docs/knowledge/02-frontend.md',
    label: 'src/hooks/workspaceStore/ code modules',
    pattern: /(\d+) modules under `src\/hooks\/workspaceStore\//,
    measure: () =>
      walk(path.join(ROOT, 'src', 'hooks', 'workspaceStore')).filter(
        (file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file)
      ).length,
  },
];

function auditProseCounts(): void {
  const problems: string[] = [];
  for (const claim of PROSE_COUNTS) {
    const stated = Number(claim.pattern.exec(readIfExists(claim.file))?.[1] ?? NaN);
    const measured = claim.measure();
    if (Number.isNaN(stated)) {
      problems.push(`${claim.file} no longer states "${claim.label}" in the gated form the claim expects`);
    } else if (stated !== measured) {
      problems.push(
        `${claim.file} says "${claim.label}" is ${stated}; the tree measures ${measured} — update the chapter, then regenerate`
      );
    }
  }
  if (problems.length > 0) {
    throw new Error(`Knowledge-base prose counts are stale:\n- ${problems.join('\n- ')}`);
  }
}

/** The large files a reader should skip unless the job needs them, with the live size of each. */
const LARGE_FILE_ROWS: readonly { path: string; advice: string; noSize?: boolean }[] = [
  { path: 'EXTRACTION_INVENTORY.md', advice: 'grep the file path you care about' },
  { path: 'MODULES.md', advice: '`npm run list:modules`' },
  // Its size changes each time this block is rendered, so the row gives no byte count.
  { path: 'KNOWLEDGE_BASE.md', advice: 'open the chapter you need from the link tree; the prose lives in `docs/knowledge/01-system-overview.md` onward', noSize: true },
  { path: 'docs/decisions/decisions.json', advice: 'grep the decision id you need; `docs/decisions/INDEX.md` lists the ids — measure it, never open the whole file' },
  { path: 'HUMAN_QUEUE.md', advice: '`npm run owner:queue`' },
  { path: 'docs/agent/team/wire/chats.md', advice: 'read the newest lines only (`tail -n 40 docs/agent/team/wire/chats.md`), never the whole file' },
  { path: 'docs/agent/team/wire/bea.md', advice: 'read the newest lines only (`tail -n 40 docs/agent/team/wire/bea.md`), never the whole author file' },
  { path: 'docs/agent/team/wire/bo.md', advice: 'read the newest lines only (`tail -n 40 docs/agent/team/wire/bo.md`), never the whole author file' },
  { path: 'docs/agent/team/wire/casey.md', advice: 'read the newest lines only (`tail -n 40 docs/agent/team/wire/casey.md`), never the whole author file' },
  { path: 'docs/agent/team/wire/dana.md', advice: 'read the newest lines only (`tail -n 40 docs/agent/team/wire/dana.md`), never the whole author file' },
  { path: 'docs/agent/team/wire/frank.md', advice: 'read the newest lines only (`tail -n 40 docs/agent/team/wire/frank.md`), never the whole author file' },
  { path: 'docs/agent/team/wire/jamie.md', advice: 'read the newest lines only (`tail -n 40 docs/agent/team/wire/jamie.md`), never the whole author file' },
  { path: 'docs/agent/team/wire/nora.md', advice: 'read the newest lines only (`tail -n 40 docs/agent/team/wire/nora.md`), never the whole author file' },
  { path: 'docs/agent/team/wire/terry.md', advice: 'read the newest lines only (`tail -n 40 docs/agent/team/wire/terry.md`), never the whole author file' },
  { path: 'docs/agent/rules/COVERAGE.md', advice: '`rg` it for one test or area — never read the whole page' },
  { path: 'docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md', advice: '`rg` it for the finding or surface you care about' },
  { path: 'docs/agent/rules/PLATFORM_RULES_FINDINGS.md', advice: '`rg` it for one platform or finding' },
  { path: 'src/components/README.md', advice: '`rg` it for the component name' },
  { path: 'src/domain/README.md', advice: '`rg` it for the module name' },
  { path: 'scripts/README.md', advice: '`rg` it for the script or npm name' },
  { path: 'scripts/SCRIPT_GATE_MAP.md', advice: '`rg` it for the gate name' },
  { path: 'src/app/adminDocs/team/LANDED.md', advice: '`rg` it for the landing or topic you need' },
];

function generatedLargeFiles(): string {
  const rows = LARGE_FILE_ROWS.filter((row) => fs.existsSync(path.join(ROOT, row.path))).map((row) => {
    const bytes = row.noSize ? '—' : fs.statSync(path.join(ROOT, row.path)).size.toLocaleString('en-US');
    return `| \`${row.path}\` | ${bytes} | ${row.advice} |`;
  });
  return [
    'These files are large or generated. Read the smallest part you need, with the command beside it, instead of opening the whole file.',
    '',
    '| File | Bytes | Ask it this way instead |',
    '| --- | --- | --- |',
    ...rows,
  ].join('\n');
}

function knowledgeChapterAndRuleFiles(): string[] {
  const rulesDir = path.join(ROOT, 'docs', 'agent', 'rules');
  const ruleFiles = fs
    .readdirSync(rulesDir)
    .filter((name) => name.endsWith('.md'))
    .sort()
    .map((name) => `docs/agent/rules/${name}`);
  return [...CHAPTERS, ...ruleFiles];
}

/** Live byte sizes of every knowledge chapter and every rule file, read from the tree. */
function generatedFileSizes(sizes?: ReadonlyMap<string, number>): string {
  const rows = knowledgeChapterAndRuleFiles().map((relative) => {
    const bytes = sizes?.get(relative) ?? fs.statSync(path.join(ROOT, relative)).size;
    return `| \`${relative}\` | ${bytes.toLocaleString('en-US')} |`;
  });
  return [
    'These are the live byte sizes of every knowledge chapter and every rule file in `docs/agent/rules/`, read from the tree.',
    '',
    '| File | Bytes |',
    '| --- | --- |',
    ...rows,
  ].join('\n');
}

const GENERATORS: Readonly<Record<string, () => string>> = {
  INVENTORY: generatedInventory,
  ROUTES: generatedRoutes,
  SCHEMA: generatedSchema,
  DEPENDENCIES: generatedDependencies,
  SCRIPTS: generatedScripts,
  GATES: generatedGates,
  LEDGER_RECENT: generatedLedgerRecent,
  MODULE_SPLIT: generatedModuleSplit,
  LARGE_FILES: generatedLargeFiles,
  FILE_SIZES: () => generatedFileSizes(),
};

/** Chapter title, used for the table of contents; the chapter's own `##` heading. */
function chapterHeading(text: string, relative: string): string {
  const heading = /^## (.+)$/m.exec(text)?.[1]?.trim();
  if (!heading) throw new Error(`${relative} has no "## " chapter heading`);
  return heading;
}

const READING_MAP_PATH = 'docs/agent/rules/AGENT_READING_MAP.md';
const READING_MAP_DESCRIPTION = 'which rules bind, where to start, and what to skip';
const CLOSE_TOKEN = (name: string): string => `<!-- /KB:GENERATED:${name} -->`;

/** Replace each generated marker's block with fresh output, keeping the marker for the next run. */
function spliceChapter(relative: string, text: string, sizes?: ReadonlyMap<string, number>): string {
  const tokens = [...text.matchAll(/<!-- KB:GENERATED:([A-Z_]+) -->/g)];
  if (tokens.length === 0) return text;
  let out = '';
  let cursor = 0;
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    const name = token[1];
    const start = token.index ?? 0;
    const openEnd = start + token[0].length;
    const nextStart = index + 1 < tokens.length ? (tokens[index + 1].index ?? text.length) : text.length;
    let generated: string;
    if (name === 'FILE_SIZES') {
      generated = generatedFileSizes(sizes);
    } else {
      const generator = GENERATORS[name];
      if (!generator) throw new Error(`Unknown knowledge-base token <!-- KB:GENERATED:${name} --> in ${relative}`);
      generated = generator();
    }
    const closing = CLOSE_TOKEN(name);
    const region = text.slice(openEnd, nextStart);
    const closeIndex = region.indexOf(closing);
    out += text.slice(cursor, openEnd);
    out += `\n\n${generated}\n\n${closing}`;
    cursor = closeIndex >= 0 ? openEnd + closeIndex + closing.length : openEnd;
  }
  out += text.slice(cursor);
  return out;
}

interface KnowledgeOutputs {
  index: string;
  chapters: Map<string, string>;
  headings: Map<string, string>;
}

function renderOutputs(): KnowledgeOutputs {
  const problems: string[] = [];
  const raw = new Map<string, string>();
  const headings = new Map<string, string>();
  for (const relative of CHAPTERS) {
    const text = readIfExists(relative);
    if (!text) {
      problems.push(`${relative} is missing — every chapter listed in scripts/knowledge-base.ts must exist`);
      continue;
    }
    const part1 = text.search(/^#{2,3} PART 1 — FOR HUMANS\b/m);
    const part2 = text.search(/^#{2,3} PART 2 — FOR AI \/ DEVELOPERS\b/m);
    if (part1 === -1 || part2 === -1) {
      problems.push(`${relative} must carry both "PART 1 — FOR HUMANS" and "PART 2 — FOR AI / DEVELOPERS" headings`);
    } else if (part1 > part2) {
      problems.push(`${relative} puts Part 2 above Part 1`);
    }
    raw.set(relative, text);
    headings.set(relative, chapterHeading(text, relative));
  }
  if (problems.length > 0) {
    throw new Error(`Knowledge-base chapters are invalid:\n- ${problems.join('\n- ')}`);
  }

  const chapters = new Map<string, string>();
  const fileSizeChapters: string[] = [];
  for (const relative of CHAPTERS) {
    if (raw.get(relative)!.includes('KB:GENERATED:FILE_SIZES')) fileSizeChapters.push(relative);
    else chapters.set(relative, spliceChapter(relative, raw.get(relative)!));
  }

  if (fileSizeChapters.length > 0) {
    const sizes = new Map<string, number>(CHAPTERS.map((relative) => [
      relative,
      chapters.has(relative) ? Buffer.byteLength(chapters.get(relative)!, 'utf8') : fs.statSync(path.join(ROOT, relative)).size,
    ]));
    for (let pass = 0; pass < 20; pass += 1) {
      let stable = true;
      for (const relative of fileSizeChapters) {
        const text = spliceChapter(relative, raw.get(relative)!, sizes);
        const measured = Buffer.byteLength(text, 'utf8');
        if (chapters.get(relative) !== text) {
          chapters.set(relative, text);
          stable = false;
        }
        if (sizes.get(relative) !== measured) {
          sizes.set(relative, measured);
          stable = false;
        }
      }
      if (stable) {
        auditCitedPaths([...chapters.values()].join('\n'));
        auditProseCounts();
        return { index: renderIndex(headings), chapters, headings };
      }
    }
    throw new Error('the FILE_SIZES block did not settle; check for a size that changes on every write');
  }

  for (const relative of CHAPTERS) {
    if (!chapters.has(relative)) chapters.set(relative, spliceChapter(relative, raw.get(relative)!));
  }
  const rendered = [...chapters.values()].join('\n');
  const leftOver = rendered.match(TOKEN);
  if (leftOver) throw new Error(`Unresolved knowledge-base token(s): ${leftOver.join(', ')}`);
  auditCitedPaths(rendered);
  auditProseCounts();
  return { index: renderIndex(headings), chapters, headings };
}

function renderIndex(headings: ReadonlyMap<string, string>): string {
  const toc = CHAPTERS.map((relative) => `- [${headings.get(relative)}](${relative})`);
  toc.push(`- [Agent reading map](${READING_MAP_PATH}) — ${READING_MAP_DESCRIPTION}.`);
  return [
    '# The Free Pedigree Project — Knowledge Base',
    '',
    '<!-- GENERATED FILE: do not edit by hand. The prose lives in docs/knowledge/*.md and the facts are read from the tree. Regenerate with `npm run knowledge:write`; `npm run verify:knowledge-base` fails when this file is stale. -->',
    '',
    'This file is the index of the knowledge base: the prose lives in `docs/knowledge/*.md`, and each link below opens one chapter in reading order.',
    '',
    '## Contents',
    '',
    ...toc,
    '',
  ].join('\n');
}

/**
 * Backticked repo paths the map promises exist.
 *
 * A chapter that cites `src/foo.ts` is a claim about this tree. Without this, a rename leaves the map
 * pointing at a file nobody has, and a reader (or an assistant) trusts the dead path because the render
 * is fresh. Globs, placeholders and elided paths are skipped: they cannot name one file to check.
 */
/**
 * Cited paths that are allowed to be absent, each with the reason (the gate prints it).
 * Keep this list tiny: a path a reader can act on should exist, and an exception is a claim too.
 */
const CITED_PATH_EXCEPTIONS: Readonly<Record<string, string>> = {
  'sites/public': 'a gitignored staging folder the Pages workflow creates, not a tracked file',
};
const CITED_PATH_PATTERN = /`((?:src|scripts|docs|public|prompts|android-wrapper|sites)\/[A-Za-z0-9_./-]+)`/g;
const CITED_PATH_EXTENSIONS = ['', '.ts', '.tsx', '.json', '.md', '.css'];
function auditCitedPaths(text: string): void {
  const missing = new Set<string>();
  for (const match of text.matchAll(CITED_PATH_PATTERN)) {
    const cited = match[1].replace(/\/+$/, '');
    if (cited.includes('*') || cited.includes('\u2026') || cited in CITED_PATH_EXCEPTIONS) continue;
    const fwBase = frameworkRoot();
    const existsHere = CITED_PATH_EXTENSIONS.some(
      (extension) =>
        fs.existsSync(path.join(ROOT, cited) + extension) ||
        (fwBase !== '' && fs.existsSync(path.join(ROOT, fwBase, cited) + extension))
    );
    if (!existsHere) {
      missing.add(cited);
    }
  }
  if (missing.size > 0) {
    throw new Error(
      `the map cites ${missing.size} path(s) that no longer exist — fix the chapter(s), then regenerate:\n- ${[...missing]
        .sort()
        .join('\n- ')}`
    );
  }
}

/**
 * Why the file is stale, in the terms an agent can act on. The generic "a dependency, route, table,
 * script, module count or chapter changed" used to send a ledger-only drift looking for a code change,
 * so the ledger count and the changed generated blocks are named first.
 */
function staleReason(onDisk: string): string {
  const missing = CHAPTERS.filter((relative) => !onDisk.includes(`(${relative})`));
  if (missing.length > 0) return `the contents list no longer links ${missing.join(', ')}`;
  return 'the rendered link tree differs (a chapter heading, link or the header changed)';
}

function main(): void {
  const writeMode = process.argv.includes('--write');
  let outputs: KnowledgeOutputs;
  try {
    outputs = renderOutputs();
  } catch (error) {
    console.error(`[knowledge-base] FAIL — ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }

  if (writeMode) {
    if (process.env.A35_BASELINE_WRITE !== '1') {
      console.error('[knowledge-base] FAIL — baseline was not rewritten: --write requires A35_BASELINE_WRITE=1 set by hand in your shell. No npm script sets it, so a gate cannot rewrite its own baseline.');
      process.exit(1);
    }
    for (const relative of CHAPTERS) {
      const expected = outputs.chapters.get(relative)!;
      if (readIfExists(relative) !== expected) fs.writeFileSync(path.join(ROOT, relative), expected, 'utf8');
    }
    fs.writeFileSync(OUTPUT, outputs.index, 'utf8');
    console.log(
      `[knowledge-base] Wrote KNOWLEDGE_BASE.md (${CHAPTERS.length + 1} links, ${countEntries()} decisions) and refreshed ${CHAPTERS.length} chapters.`
    );
    return;
  }

  const changedChapters = CHAPTERS.filter((relative) => readIfExists(relative) !== outputs.chapters.get(relative));
  if (changedChapters.length > 0) {
    console.error(
      `[knowledge-base] FAIL — the generated blocks or chapter render in ${changedChapters.join(', ')} are out of date with the code. Run \`npm run knowledge:write\` and commit the result.`
    );
    process.exit(1);
  }
  if (!fs.existsSync(OUTPUT)) {
    console.error('[knowledge-base] FAIL — KNOWLEDGE_BASE.md does not exist. Run `npm run knowledge:write`.');
    process.exit(1);
  }
  const onDisk = fs.readFileSync(OUTPUT, 'utf8');
  if (onDisk !== outputs.index) {
    console.error(`[knowledge-base] FAIL — KNOWLEDGE_BASE.md is out of date with the code: ${staleReason(onDisk)}. Run \`npm run knowledge:write\` and commit the result.`);
    process.exit(1);
  }

  console.log(
    `[knowledge-base] PASS — ${CHAPTERS.length} chapters, ${Object.keys(pkg.dependencies ?? {}).length + Object.keys(pkg.devDependencies ?? {}).length} dependencies, ${routeRows().length} routes and ${countEntries()} decisions rendered and synced.`
  );
}

main();
