/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Parser coverage for the build-time half of the Module Hider. The plugin reads the route modules
 * in `src/components/routes/` instead of keeping a second route→screen table, so these tests are
 * what makes a new screen fail loudly rather than becoming silently un-omittable.
 */

import { describe, expect, it } from 'vitest';
import {
  hiddenContentModulesWithoutRoute,
  hiddenRouteIdsFor,
  hiddenStubId,
  hiddenStubSource,
  loadRouteSources,
  missingRouteScreens,
  offlinePageAnswer,
  parseRouteScreens,
  planHiddenOmission,
  pruneSitemapRoutes,
  resolveStubModule,
  visibleDeepLinkRoutes,
} from '../../../scripts/hidden-omission-plan';
import { DEEP_LINKABLE_ROUTE_NAMES } from '../../domain/deepLinkRoutes';
import {
  HIDDEN_MODULE_IDS,
  hiddenBuildPayloads,
  hiddenBuildStubs,
} from '../moduleHiderIds';

const routeSources = () => loadRouteSources(process.cwd());

describe('hidden screen omission plan', () => {
  it('resolves every route module to a screen module and an export name', () => {
    const parsed = parseRouteScreens(routeSources());

    expect(parsed.routeIds.length).toBeGreaterThanOrEqual(20);
    expect(missingRouteScreens(parsed)).toEqual([]);
    for (const routeId of parsed.routeIds) {
      const screen = parsed.screens[routeId];
      expect(screen?.modulePath).toMatch(/^\.\.[A-Za-z]/);
      expect(screen?.exportName.length).toBeGreaterThan(0);
    }
  });

  it('omits nothing while every module is active', () => {
    expect(planHiddenOmission(parseRouteScreens(routeSources()), [])).toEqual([]);
  });

  it('omits the screen of a hidden route id', () => {
    const omitted = planHiddenOmission(parseRouteScreens(routeSources()), ['judge']);

    expect(omitted).toHaveLength(1);
    expect(omitted[0]).toMatchObject({
      id: 'judge',
      component: 'JudgeNotebookScreen',
      modulePath: '../JudgeNotebookScreen',
      exportName: 'JudgeNotebookScreen',
    });
  });

  it('leaves a hidden module that is not a route to its launchers', () => {
    expect(planHiddenOmission(parseRouteScreens(routeSources()), ['ocr-parser'])).toEqual([]);
  });

  it('throws rather than shipping a hidden route with no parseable screen', () => {
    const parsed = parseRouteScreens(routeSources());
    const doctored = {
      routeIds: [...parsed.routeIds, 'ghost'],
      screens: parsed.screens,
    };

    expect(() => planHiddenOmission(doctored, ['ghost'])).toThrow(/ghost.*hidden.*no parseable screen/s);
  });

  it('names hidden content modules that no route renders', () => {
    const parsed = parseRouteScreens(routeSources());

    expect(hiddenContentModulesWithoutRoute(parsed.routeIds, ['healthReference'])).toEqual([
      'healthReference',
    ]);
    expect(
      hiddenContentModulesWithoutRoute(parsed.routeIds, ['judge', 'healthReference', 'genetics'])
    ).toEqual(['healthReference']);
    expect(hiddenContentModulesWithoutRoute(parsed.routeIds, ['ocr-parser'])).toEqual([]);
    expect(hiddenContentModulesWithoutRoute(parsed.routeIds, [])).toEqual([]);
  });

  it('serves a stub under a virtual id that keeps the named export', () => {
    const stub = hiddenStubSource('JudgeNotebookScreen');

    expect(hiddenStubId('JudgeNotebookScreen')).not.toBe(hiddenStubId('HerdScreen'));
    expect(stub).toContain('export const JudgeNotebookScreen = () => null;');
    expect(stub).toContain('export default JudgeNotebookScreen;');
  });

  it('drops the screens an owner takes with it, as the runtime gate does', () => {
    const parsed = parseRouteScreens(routeSources());

    // The folder, not a hand-kept list, is the route order: sorted by module file name.
    expect(hiddenRouteIdsFor(parsed.routeIds, ['admin'])).toEqual([
      'admin',
      'hider-helper',
      'prompts',
      'suggestions',
      'workflows',
    ]);
    expect(planHiddenOmission(parsed, hiddenRouteIdsFor(parsed.routeIds, ['admin'])).map(
      (screen) => screen.id
    )).toEqual(['admin', 'hider-helper', 'prompts', 'suggestions', 'workflows']);
    expect(hiddenRouteIdsFor(parsed.routeIds, ['judge'])).toEqual(['judge']);
    expect(hiddenRouteIdsFor(parsed.routeIds, [])).toEqual([]);
  });
});

describe('hidden build payloads', () => {
  it('prunes nothing while every module is active', () => {
    expect(hiddenBuildPayloads([])).toEqual([]);
  });

  it('prunes the payload of a hidden module and nothing else', () => {
    expect(hiddenBuildPayloads(['judge'])).toEqual([]);
    expect(hiddenBuildPayloads(['ocr-parser'])).toEqual([
      { moduleId: 'ocr-parser', path: 'ocr' },
    ]);
  });

  it('follows an owner: a child of a hidden module keeps nothing of its own', () => {
    // `admin` owns prompts/suggestions/hider-helper; none of them declares a payload today, so the
    // cascade is observable only through the ids the helper would sweep.
    const owned = hiddenBuildPayloads(['admin']);

    expect(
      owned.every((payload) => !['prompts', 'suggestions', 'hider-helper'].includes(payload.moduleId))
    ).toBe(true);
  });

  it('names the payload the shipped build is hiding right now', () => {
    // The OCR parser is hidden at rest, so its engine folder is the one payload a release drops;
    // this assertion is what turns a silently re-enabled switch into a failing test.
    expect(hiddenBuildPayloads(HIDDEN_MODULE_IDS)).toEqual([
      { moduleId: 'ocr-parser', path: 'ocr' },
    ]);
  });
});

describe('hidden module stubs', () => {
  it('stubs nothing while every module is active', () => {
    expect(hiddenBuildStubs([])).toEqual([]);
  });

  it('stubs the panel a hidden route-less module owns and nothing else', () => {
    expect(hiddenBuildStubs(['judge'])).toEqual([]);
    expect(hiddenBuildStubs(['ocr-parser'])).toEqual([
      {
        moduleId: 'ocr-parser',
        modulePath: 'src/components/PedigreeOcrScannerPanel',
        exportName: 'PedigreeOcrScannerPanel',
      },
    ]);
  });

  it('follows an owner: hiding admin stubs its mounted panel and no child panel of its own', () => {
    expect(hiddenBuildStubs(['admin'])).toEqual([
      // Admin Quick Add lives in the staying Add Rabbit Record modal while the admin module owns
      // it, so hiding admin stubs its host wrapper too.
      {
        moduleId: 'admin',
        modulePath: 'src/components/AdminQuickAddPanelHost',
        exportName: 'AdminQuickAddPanelHost',
      },
    ]);
  });

  it('resolves a declared stub to a real file without its extension', () => {
    for (const stub of hiddenBuildStubs(HIDDEN_MODULE_IDS)) {
      const resolved = resolveStubModule(process.cwd(), stub.modulePath);

      expect(resolved?.file).toMatch(/\.tsx?$/);
      expect(resolved?.key.endsWith(stub.modulePath)).toBe(true);
    }
  });

  it('reports a path that resolves to nothing, rather than stubbing in silence', () => {
    expect(resolveStubModule(process.cwd(), 'src/components/NoSuchPanel')).toBeNull();
  });

  it('names the stub the shipped build applies right now', () => {
    // A silently disabled switch is a failing test here, exactly as for the payload above.
    expect(hiddenBuildStubs(HIDDEN_MODULE_IDS).map((stub) => stub.exportName)).toEqual([
      'PedigreeOcrScannerPanel',
      'HerdBossImporter',
      // Bea, 2026-12-21 (EVANS-READER-1 part 2): the Evans XML entry ships hidden until a real
      // Evans XML export proves the import, so its stand-in leaves the keeper build.
      'EvansXmlImporter',
      'buildEvansXml',
      'HealthReferenceModal',
      'BinderOptionsPanel',
      'HelpDocumentationModal',
      'HubSyncPanel',
      'AdminQuickAddPanelHost',
      'CoatExplorerSandbox',
      'PairingComparisonMatrix',
      'GeneticsBreakdownSection',
      'FounderAndHeritabilityPanel',
      'AnimalEditorGeneticsSection',
      'ColorGeneticsNotice',
      'HerdCarrierFilter',
      'ColoredGenotypeDisplay',
      'LegEntryButton',
      // Kim, 2026-12-14: a module owns its buttons, so the hub's `Printable Reports` door leaves the
      // keeper build with the hidden `reports` module. The list stays exact on purpose.
      'PrintableReportsButton',
      // Kim, 2026-12-15 (WOOL-HIDE-1): wool ships hidden behind its own module, so its panel stub
      // replaces `WoolHarvestPanel` in the keeper build; stored wool harvests stay untouched.
      'WoolHarvestPanel',
      // Kim, 2026-12-27: Storage Forecast is its own hidden-by-default module inside the Settings
      // Storage section, so its card is stubbed out of the keeper build.
      'StorageForecastCard',
      // Kim, 2026-12-27: Rescue Bundle is its own hidden-by-default module on the Developer page
      // and inside Backup Copies, so its panel is stubbed out of the keeper build.
      'RescueBundlePanel',
      // Kim, 2026-12-27: Withdrawal Hold Poster is its own hidden-by-default module on the species
      // dashboard, so its strip and poster builder are stubbed out of the keeper build.
      'WithdrawalPoster',
      // T4-01: the Barn-Sitter Sheet panel is its own hidden-by-default module docked in Reports, so
      // its panel stub replaces it in the keeper build while the Reports screen keeps Print Care Sheet.
      'BarnSitterSheetPanel',
      // Kim, 2026-12-15 (HIDE-CAGES-1): the Cages module owns the hub cage-block panels, the
      // facility board and the editor cage field, so their stubs leave the keeper build.
      'SpeciesCagesHeader',
      'SpeciesCagesList',
      'CageOccupantChips',
      'CagesNewCageForm',
      'FacilityPenBoard',
      'AnimalEditorCageField',
      // Kim, 2026-12-27: Scoped Cache Reset is its own hidden-by-default module inside the
      // Developer page cache recovery card, so its panel is stubbed out of the keeper build.
      'ScopedCacheResetPanel',
      // WO-66: the Veterinary Visit Packet button is stubbed out of the keeper build.
      'VetPacketButton',
      // WO-67: the Linebreeding Map layer is stubbed out of the keeper build.
      'LinebreedingMap',
      // WO-68: the Descendant Poster button is stubbed out of the keeper build.
      'Descendants',
      // WO-69: the Co-Ownership / Lease fields and attribution helper are stubbed out of the keeper build.
      'Ownership',
      'ownershipLine',
      // WO-64: Photo Watermark controls and their overlay helper follow the hidden `pedigree-cards`
      // module that already owns the shareable card and breeder showcase.
      'Watermark',
    ]);
  });
});

describe('visible deep-link routes', () => {
  it('keeps every deep-linkable route when nothing is hidden', () => {
    const routes = visibleDeepLinkRoutes([]);

    expect(routes).toContain('dashboard');
    expect(routes).toContain('importExport');
    expect(routes).toHaveLength(DEEP_LINKABLE_ROUTE_NAMES.length);
  });

  it('drops a hidden deep-linkable screen from the crawl surface', () => {
    const routes = visibleDeepLinkRoutes(['dashboard']);

    expect(routes).not.toContain('dashboard');
    expect(routes).toHaveLength(DEEP_LINKABLE_ROUTE_NAMES.length - 1);
  });

  it('leaves the crawl surface alone when the hidden id owns no route', () => {
    expect(visibleDeepLinkRoutes(['ocr-parser'])).toHaveLength(DEEP_LINKABLE_ROUTE_NAMES.length);
  });

  it('keeps the shell settings page, which no module can hide', () => {
    expect(visibleDeepLinkRoutes(['settings'])).toContain('settings');
  });

  it('drops growth from the page list and the sitemap while its neighbours survive', () => {
    const visible = visibleDeepLinkRoutes(['growth']);
    expect(visible).not.toContain('growth');
    expect(visible).toContain('breeding');
    expect(visible).toContain('pedigree');

    // The sitemap the identity plugin prunes has its `%SITE_URL%` tokens substituted already.
    const sitemap = [
      '<urlset>',
      '  <url><loc>https://example.test/</loc></url>',
      '  <url><loc>https://example.test/breeding/</loc></url>',
      '  <url><loc>https://example.test/growth/</loc></url>',
      '  <url><loc>https://example.test/pedigree/</loc></url>',
      '</urlset>',
    ].join('\n');
    const pruned = pruneSitemapRoutes(sitemap, ['growth']);

    expect(pruned).not.toContain('https://example.test/growth/');
    expect(pruned).toContain('<loc>https://example.test/</loc>');
    expect(pruned).toContain('https://example.test/breeding/');
    expect(pruned).toContain('https://example.test/pedigree/');
  });

  it('keeps the sitemap count line true after a hidden route is pruned', () => {
    const sitemap = [
      '<urlset>',
      '  <!-- Thirteen indexable URLs: the landing page plus one page per screen. -->',
      '  <url><loc>https://example.test/</loc></url>',
      ...DEEP_LINKABLE_ROUTE_NAMES.map(
        (name) => `  <url><loc>https://example.test/${name}/</loc></url>`
      ),
      '</urlset>',
    ].join('\n');
    const pruned = pruneSitemapRoutes(sitemap, ['growth']);
    const locCount = (pruned.match(/<loc>/g) ?? []).length;

    expect(locCount).toBe(DEEP_LINKABLE_ROUTE_NAMES.length);
    expect(pruned).toContain(`${locCount} indexable URLs`);
  });
});

describe('conditional and lazy module stubs', () => {
  const stubPaths = (hidden: string[]) => hiddenBuildStubs(hidden).map((stub) => stub.modulePath);

  it('leaves the shared importer panel alone while one importer stays active', () => {
    expect(stubPaths(['csv-importer'])).not.toContain('src/components/ExternalImporterPanel');
  });

  it('stubs the shared importer panel once every importer is hidden', () => {
    expect(stubPaths(['csv-importer', 'herdboss', 'evans'])).toContain(
      'src/components/ExternalImporterPanel'
    );
  });

  it('stubs the exporters section only when every export format is hidden', () => {
    expect(stubPaths(['csv-exporter'])).not.toContain('src/components/importExport/ExportersSection');
    expect(
      stubPaths(['csv-exporter', 'pedigree-print', 'pedigree-cards', 'binder', 'reports', 'evans'])
    ).toContain('src/components/importExport/ExportersSection');
  });

  it('stubs the lazy health-library modal with its one hidden id', () => {
    expect(hiddenBuildStubs(['healthReference'])).toContainEqual(
      expect.objectContaining({
        moduleId: 'healthReference',
        modulePath: 'src/components/HealthReferencePanel',
        exportName: 'HealthReferenceModal',
      })
    );
  });

  it('stubs the lazy calendar modal with its one hidden id', () => {
    expect(hiddenBuildStubs(['ics-calendar'])).toContainEqual(
      expect.objectContaining({
        moduleId: 'ics-calendar',
        modulePath: 'src/components/CalendarIntegrationModals',
        exportName: 'CalendarSyncConfirmModal',
      })
    );
  });

  it('stubs the binder option bar and WO-62 extras with the hidden binder id', () => {
    expect(hiddenBuildStubs(['binder'])).toEqual([
      {
        moduleId: 'binder',
        modulePath: 'src/components/print-preview/BinderOptionsPanel',
        exportName: 'BinderOptionsPanel',
        extraExports: ['Tabs', 'Ink', 'ink'],
      },
    ]);
  });
});

describe('offlinePageAnswer', () => {
  it('answers from the page document when the worker precaches it', () => {
    expect(offlinePageAnswer('herd/index.html', ['herd/index.html'], false, false)).toBe('precached');
  });

  it('reads a leading slash and a revision query as the same entry', () => {
    expect(offlinePageAnswer('herd/index.html', ['/herd/index.html?__WB_REVISION__=abc'], false, false)).toBe(
      'precached'
    );
  });

  it('answers a page left out of the precache from the landing shell', () => {
    expect(offlinePageAnswer('growth/index.html', ['assets/app-abc.js'], true, true)).toBe('landing-shell');
  });

  it('reports an unanswered page when the shell itself is missing', () => {
    expect(offlinePageAnswer('growth/index.html', ['assets/app-abc.js'], false, true)).toBe('unanswered');
  });

  it('reports an unanswered page when the worker has no navigation fallback', () => {
    expect(offlinePageAnswer('growth/index.html', ['index.html'], true, false)).toBe('unanswered');
  });
});
