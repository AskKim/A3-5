/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes the real page a search engine can read for each screen the build emits — nine in this
 * build, plus the landing page and one legacy alias —
 * each with its own address, title, description and short explanation of what that screen does.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Build-time Prerender (`scripts/prerender.ts`).
 *
 * GitHub Pages cannot run a server, so the multi-URL surface is emitted at build time: Vite writes
 * `dist/index.html`, and this module writes one copy of that shell per deep-linkable screen at
 * `dist/<name>/index.html`, rewriting only the parts that differ — title, description, canonical,
 * Open Graph / Twitter URLs, structured data and the static first-paint copy inside `#root`.
 *
 * The shell is the same shell: the boot guard, the module script and the manifest are untouched, so
 * every path boots the React app exactly as the landing page does, and the app resolves the screen
 * from the path (`@domain/routePaths`). The `?route=` alias keeps working and is rewritten to the
 * canonical path after boot; both forms render one screen, and only the path is in the sitemap.
 *
 * Markers, not guesswork: `index.html` carries `PRERENDER_INTRO_*` and `PRERENDER_JSONLD_*`
 * comments, so a rewrite targets a named region and a missing marker fails the build instead of
 * silently shipping an unprerendered page.
 *
 * Runs as a Vite `writeBundle` hook (so the pages exist before vite-plugin-pwa globs `dist/` for
 * the precache list) and standalone for a post-build audit:
 *   tsx scripts/prerender.ts --dist dist --base /Pedigree/
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { DEEP_LINKABLE_ROUTE_NAMES, type DeepLinkableRouteName } from '../src/domain/deepLinkRoutes';
import {
  legacyRouteSegments,
  routeHrefFor,
  routeSlugFor,
} from '../src/domain/routePaths';
import { HIDDEN_MODULE_IDS } from '../src/app/moduleHiderIds';
import { pruneSitemapRoutes, visibleDeepLinkRoutes } from './hidden-omission-plan';
import { resolveSiteIdentity, type SiteIdentity } from './siteIdentity';

/** What one prerendered page says about its screen. */
interface PrerenderPageCopy {
  /** Page-level `<h1>` and the name used in the title and breadcrumb. */
  readonly title: string;
  /** The one description sentence shared by meta, Open Graph, Twitter and JSON-LD. */
  readonly description: string;
  /**
   * At least one static paragraph: the no-JavaScript copy a crawler can read. The landing page
   * carries one; every screen page carries two. Never empty — the copy is the crawlable text.
   */
  readonly paragraphs: readonly [string, ...string[]];
}

/** Copy for the seventeen deep-linkable screens; the landing page keeps its own. */
export const PRERENDERED_PAGE_COPY: Readonly<Record<DeepLinkableRouteName, PrerenderPageCopy>> =
  Object.freeze({
    dashboard: {
      title: 'Species Workspace Hub',
      description:
        'Open one species workspace: its dashboard, herd, tasks and breeding dates, all read from the local database on this device.',
      paragraphs: [
        'The Species Workspace Hub is where a barn day starts. Choose the species you keep — rabbits, goats, sheep, swine, cattle, cavies — and the hub shows that species’ active animals, open chores and upcoming breeding dates without mixing records across species.',
        'Every count is read from your local database, so a species with no records shows an empty workspace rather than another species’ data. No account is needed and nothing leaves the device.',
      ],
    },
    herd: {
      title: 'Herd Records',
      description:
        'Animal records with the identifier you gave each animal, sex, color, weights, photos and parentage, searchable offline.',
      paragraphs: [
        'The Herd screen lists and edits animal records. Each row carries the identifier you gave the animal, its species, sex, color and current status; opening a record adds weights, breeding history, photos and a link to its pedigree.',
        'Search and filters run against the local database, so the herd list stays instant with hundreds of animals and behaves the same with the network switched off.',
      ],
    },
    bench: {
      title: 'Bench Mode',
      description:
        'Weigh, treat and record animals one after another without leaving the working screen.',
      paragraphs: [
        'Bench Mode is the working view for hands-on tasks: put an animal on the scale, record its weight, note a treatment and move to the next animal without going back to a list.',
        'Entries save to local storage as you add them, so a dropped connection or a closed tab does not lose the last weight you took.',
      ],
    },
    breeding: {
      title: 'Breeding',
      description:
        'Record matings and work out due dates, pregnancy checks and weaning from species gestation lengths and local records.',
      paragraphs: [
        'The Breeding screen records a mating and works out the rest of the calendar from species-specific gestation lengths — due date, nest-box date and weaning date — using plain calendar dates so no timezone shifts them.',
        'Upcoming litters, repeat breedings and pregnancy outcomes stay together per pair, which makes a breeding history readable without a spreadsheet.',
      ],
    },
    growth: {
      title: 'Growth & Survival Lab',
      description:
        'Weigh-in trends, average daily gain, target weight curves and litter survival, computed offline from the records on this device.',
      paragraphs: [
        'The Growth & Survival Lab charts weight against age for the animals you choose, with start and latest weights, overall and peak average daily gain, and a goal curve you set per species.',
        'Every curve comes from the weigh-ins and birth dates stored on this device, and litter survival is counted from your own breeding records, so the page reads the same with the network switched off.',
      ],
    },
    tasks: {
      title: 'Chores & Tasks',
      description:
        'The task list for the herd: add a task, tick it off, see what is due, and open the animal it belongs to.',
      paragraphs: [
        'The Tasks screen lists the chores a barn day runs on: what is open, what is due, and what was finished, each task tied to the animal it belongs to.',
        'Tasks save to the local database as you tick them off, so the list reads the same after a reload or with the network switched off.',
      ],
    },
    shows: {
      title: 'Shows & Events',
      description:
        'Track show entries, placements, awards, judge notes and E-Leg certificates for every animal in the herd, offline.',
      paragraphs: [
        'The Shows & Events screen keeps a species’ show calendar and results in one place: upcoming shows and entry deadlines, the animals entered, class placements, awards and judge notes.',
        'Each result records the legs and certificates earned, and the entry form and remark cards can be printed directly from the records on this device.',
      ],
    },
    'e-legs': {
      title: 'E-Legs',
      description:
        'Follow each animal’s show legs toward a Grand Championship, with judges, certificate numbers and certificate photos in one ledger.',
      paragraphs: [
        'The E-Legs screen shows each animal’s show legs and Grand Championship progress in one ledger, with the shows, judges and certificate numbers behind every leg.',
        'Certificate photos are stored in the local database alongside the show results, so the ledger reads the same offline and travels with a workspace backup.',
      ],
    },
    calendar: {
      title: 'Calendar',
      description:
        'Shows, chores and breedings on one month, read by date and species, with no record changed from this screen.',
      paragraphs: [
        'The Calendar screen lays a species’ month out on one grid: show dates and entry deadlines, open chores, and breedings with their due, nestbox and weaning dates, each read from records kept on this device.',
        'Switch between month and agenda views, pick a day for its details, and open a show on its own screen while that module is on. The calendar writes nothing; each record is changed where it lives.',
      ],
    },
    pedigree: {
      title: 'Pedigree Generator',
      description:
        'Build three- to six-generation pedigree trees and calculate the Wright coefficient of inbreeding from recorded parentage.',
      paragraphs: [
        'The Pedigree screen draws a family tree from the parentage you record, up to six generations deep, with a printable certificate layout for each animal.',
        'It also computes the Wright coefficient of inbreeding and shows which ancestors contribute to a shared bloodline, so a pairing can be judged before it is made.',
      ],
    },
    economics: {
      title: 'Economics & Yields',
      description:
        'Track what a herd costs and earns: feed, purchases, sales and a detailed ledger by animal and by year.',
      paragraphs: [
        'The Economics screen keeps money beside the animals: feed and bedding costs, purchase prices and sale proceeds, each attached to a record where you know it.',
        'Totals are computed locally and split by species and period, so a project ledger can be produced without exporting anything.',
      ],
    },
    'youth-4h-books': {
      title: '4-H Project Books',
      description:
        'Keep a 4-H youth project record book beside the herd: enrolled animals, feed and costs, goals and a printable completion report.',
      paragraphs: [
        'The 4-H Project Books screen keeps a youth project record book beside the records it draws on: the animals enrolled in the project, their feed and costs, and the money in and out.',
        'Each book prints a completion report for a county fair or an advisor sign-off, and every total is computed locally from this device.',
      ],
    },
    'youth-ffa-books': {
      title: 'FFA Project Books',
      description:
        'Keep an FFA supervised agricultural experience record book beside the herd: enrolled animals, feed and costs, goals and a printable completion report.',
      paragraphs: [
        'The FFA Project Books screen keeps an SAE record book beside the records it draws on: the animals enrolled in the project, their feed and costs, and the money in and out.',
        'Each book prints a completion report for a chapter advisor sign-off, and every total is computed locally from this device.',
      ],
    },
    reports: {
      title: 'Reports',
      description:
        'Print or save herd inventories, breeding schedules, task sheets and pedigree certificates from the records on this device.',
      paragraphs: [
        'The Reports screen assembles the documents a barn actually uses — inventory counts, breeding and weaning schedules, chore sheets and pedigree certificates — from the records already on the device.',
        'Reports render to a printable layout, so the same page goes to a printer, a PDF or the native Android print bridge without a server in between.',
      ],
    },
    memo: {
      title: 'Memo Pad',
      description:
        'Notes attached to the herd: reminders, decisions and observations that do not belong in an animal record.',
      paragraphs: [
        'The Memo Pad holds the text that has no field of its own: a note about a breeder, a reminder for the next show, a decision about a line of animals.',
        'They are stored with the rest of the workspace, searched alongside it, and can be pinned to a species or left general.',
      ],
    },
    journal: {
      title: 'Personal Journal',
      description:
        'A dated personal journal for the barn, kept offline beside the herd and breeding records.',
      paragraphs: [
        'The Personal Journal is a dated log for everything worth remembering: a hard kindling, a good litter, a change in feed.',
        'Entries are local and private by default. They are searchable by date and text, and they travel with the workspace in a backup.',
      ],
    },
    importExport: {
      title: 'Import / Export Hub',
      description:
        'Import records from another system or export a full backup, photos included, with no server involved.',
      paragraphs: [
        'The Import / Export Hub reads JSON, ZIP and SQLite backups, checks them before writing, and reports what a restore would change; exports produce a single portable file.',
        'A shared file can arrive through the operating system’s share sheet: the offline worker parks it and the hub imports it once.',
      ],
    },
    settings: {
      title: 'Settings',
      description:
        'Set up the workspace for your barn: species, units, identifier formats, storage, diagnostics and privacy.',
      paragraphs: [
        'Settings covers the practical setup: which species you keep, preferred units, the default pedigree depth, storage and backup controls, and the diagnostics screens used to recover a device.',
        'Everything here changes behavior on this device only; there is no remote account and no setting that sends herd data anywhere.',
      ],
    },
    development: {
      title: 'Development',
      description: 'Developer tools.',
      paragraphs: [
        'The Development screen holds the help tools: storage and OPFS status, runtime and sync checks, logs and support actions, and maintenance controls.',
        'It reads and changes only this device, so the rescue links on the 404 and recovery pages open it offline.',
      ],
    },
  });

/** The landing page's own copy, kept identical to the authored `index.html` introduction. */
export const LANDING_PAGE_COPY: PrerenderPageCopy = Object.freeze({
  title:
    'The Free Pedigree Project — Free Offline-First Livestock Registry & Pedigree Generator',
  description:
    'Free, open-source, offline-first livestock registry and pedigree generator with Wright COI genetics. Works 100% offline.',
  paragraphs: [
    'A free, open-source livestock registry and pedigree generator that runs entirely on your own device. Keep herd records, breeding dates, tasks and printed pedigrees for rabbits, goats, sheep, swine and cattle in local storage — no account and no cloud.',
    'It calculates Wright coefficients of inbreeding across three to six generations, predicts coat color genetics, cascades care tasks from breeding dates, and prints pedigree certificates and cage cards.',
    'The app installs as a PWA, works offline after the first visit, and keeps every record in local storage on your device.',
  ] as const,
});

/** Short label used for the static navigation anchors. */
const ROUTE_LABELS: Readonly<Record<DeepLinkableRouteName, string>> = Object.freeze({
  dashboard: 'Dashboard',
  herd: 'Herd',
  bench: 'Bench',
  breeding: 'Breeding',
  growth: 'Growth',
  tasks: 'Tasks',
  shows: 'Shows',
  'e-legs': 'E-Legs',
  calendar: 'Calendar',
  pedigree: 'Pedigree',
  economics: 'Economics',
  'youth-4h-books': '4-H Project Books',
  'youth-ffa-books': 'FFA Project Books',
  reports: 'Reports',
  memo: 'Memo Pad',
  journal: 'Journal',
  importExport: 'Files',
  settings: 'Settings',
  development: 'Development',
});

const INTRO_START = '<!-- PRERENDER_INTRO_START -->';
const INTRO_END = '<!-- PRERENDER_INTRO_END -->';
const JSONLD_START = '<!-- PRERENDER_JSONLD_START -->';
const JSONLD_END = '<!-- PRERENDER_JSONLD_END -->';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Serializes a JSON-LD node so a `<` inside a string cannot close the script element. */
function scriptJson(value: unknown): string {
  return JSON.stringify(value, null, 2).replace(/</g, '\\u003c');
}

/** True when the built shell still carries every marker this module rewrites. */
function assertMarkers(html: string): void {
  for (const marker of [INTRO_START, INTRO_END, JSONLD_START, JSONLD_END]) {
    if (!html.includes(marker)) {
      throw new Error(
        `[prerender] dist/index.html is missing the ${marker} marker — the shell cannot be prerendered.`
      );
    }
  }
}

/** Replaces exactly one marked region, keeping the markers in place. */
function replaceRegion(html: string, startMarker: string, endMarker: string, build: (inner: string) => string): string {
  const start = html.indexOf(startMarker);
  const end = html.indexOf(endMarker);
  if (start === -1 || end === -1 || end < start) {
    throw new Error(`[prerender] region ${startMarker} … ${endMarker} is missing or out of order.`);
  }
  const inner = html.slice(start + startMarker.length, end);
  return `${html.slice(0, start + startMarker.length)}${build(inner)}${html.slice(end)}`;
}

/** The authored `WebSite` + `Organization` block, reused verbatim on every page. */
function extractWebsiteBlock(jsonLdRegion: string): string {
  const blocks = jsonLdRegion.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g) ?? [];
  const website = blocks.find((block) => block.includes('"@type": "WebSite"'));
  if (!website) {
    throw new Error('[prerender] the WebSite JSON-LD block is missing from index.html.');
  }
  return website.trim();
}

function pageUrlFor(identity: SiteIdentity, routeName: DeepLinkableRouteName | null): string {
  // `identity.url` already ends with the deployment base, so the screen's published segment is
  // appended rather than resolved as a relative URL (which would repeat the base). The segment is
  // the slug, not the route name: the canonical always names the address the screen is published
  // at, including on the legacy page that still serves an old link.
  return routeName ? `${identity.url}${routeSlugFor(routeName)}/` : identity.url;
}

function structuredDataBlocks(
  identity: SiteIdentity,
  routeName: DeepLinkableRouteName | null,
  copy: PrerenderPageCopy
): string {
  const pageUrl = pageUrlFor(identity, routeName);
  const websiteId = `${identity.url}#website`;
  const webpage = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${pageUrl}#webpage`,
    url: pageUrl,
    name: copy.title,
    description: copy.description,
    inLanguage: 'en-US',
    isPartOf: { '@id': websiteId },
  };
  const breadcrumbItems = [
    { '@type': 'ListItem', position: 1, name: 'Home', item: identity.url },
    ...(routeName
      ? [{ '@type': 'ListItem', position: 2, name: copy.title, item: pageUrl }]
      : []),
  ];
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${pageUrl}#breadcrumb`,
    itemListElement: breadcrumbItems,
  };
  return [webpage, breadcrumb]
    .map((node) => `    <script type="application/ld+json">\n${scriptJson(node)}\n    </script>`)
    .join('\n');
}

function introRegion(
  identity: SiteIdentity,
  copy: PrerenderPageCopy,
  visibleRoutes: readonly DeepLinkableRouteName[]
): string {
  const links = visibleRoutes.map(
    (name) =>
      `            <li><a href="${routeHrefFor(name, identity.base)}">${escapeHtml(
        ROUTE_LABELS[name]
      )}</a></li>`
  ).join('\n');
  const paragraphs = copy.paragraphs
    .map((paragraph) => `        <p>${escapeHtml(paragraph)}</p>`)
    .join('\n');
  return `
        <h1 id="page-title">${escapeHtml(copy.title)}</h1>
${paragraphs}
        <nav class="pedigree-static-nav" aria-label="App screens">
          <ul>
${links}
          </ul>
        </nav>
        <div class="pedigree-static-status" role="status">Loading&hellip; please wait.</div>
      `;
}

/**
 * Turns the `<noscript>` preflight card's heading into a paragraph.
 *
 * The card is what a browser with JavaScript off renders, and its heading sat beside the
 * prerendered `<h1 id="page-title">`, so a crawler that runs no script read two headings. The words
 * stay, at the same size through `.pedigree-preflight-title`; only the element stops being a
 * heading, because the page has one and it is the title.
 */
function foldNoScriptHeading(html: string): string {
  return html.replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, (block) =>
    block
      .replace(/<h1(\s[^>]*)?>/gi, (_match, attributes: string | undefined) => `<p${attributes ?? ''}>`)
      .replace(/<\/h1>/gi, '</p>')
  );
}

/** Rewrites the single-occurrence head tags a page differs by. */
function replaceHeadTag(html: string, pattern: RegExp, value: string): string {
  // The pattern has three groups: the attribute prefix, the existing value and the tag's close, so
  // the callback takes all three — reading the second argument as the suffix would append the old
  // value instead of replacing it.
  return html.replace(pattern, (match, prefix: string, _existing: string, suffix: string) => {
    if (!match.startsWith(prefix) || suffix === undefined) return match;
    return `${prefix}${value}${suffix}`;
  });
}

function buildPageHtml(
  baseHtml: string,
  identity: SiteIdentity,
  routeName: DeepLinkableRouteName | null,
  visibleRoutes: readonly DeepLinkableRouteName[]
): string {
  const copy = routeName ? PRERENDERED_PAGE_COPY[routeName] : LANDING_PAGE_COPY;
  const pageUrl = pageUrlFor(identity, routeName);

  let html = foldNoScriptHeading(baseHtml);

  if (routeName) {
    html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(`${copy.title} — The Free Pedigree Project`)}</title>`);
    html = replaceHeadTag(html, /(<meta name="description" content=")([^"]*)(" \/>)/, escapeHtml(copy.description));
    html = replaceHeadTag(html, /(<link rel="canonical" href=")([^"]*)(" \/>)/, pageUrl);
    html = replaceHeadTag(html, /(<meta property="og:url" content=")([^"]*)(" \/>)/, pageUrl);
    html = replaceHeadTag(
      html,
      /(<meta property="og:title" content=")([^"]*)(" \/>)/,
      escapeHtml(`${copy.title} — The Free Pedigree Project`)
    );
    html = replaceHeadTag(
      html,
      /(<meta property="og:description" content=")([^"]*)(" \/>)/,
      escapeHtml(copy.description)
    );
    html = replaceHeadTag(html, /(<meta name="twitter:url" content=")([^"]*)(" \/>)/, pageUrl);
    html = replaceHeadTag(
      html,
      /(<meta name="twitter:title" content=")([^"]*)(" \/>)/,
      escapeHtml(`${copy.title} — The Free Pedigree Project`)
    );
    html = replaceHeadTag(
      html,
      /(<meta name="twitter:description" content=")([^"]*)(" \/>)/,
      escapeHtml(copy.description)
    );
  }

  html = replaceRegion(html, INTRO_START, INTRO_END, () =>
    introRegion(identity, copy, visibleRoutes)
  );

  let websiteBlock = '';
  html = replaceRegion(html, JSONLD_START, JSONLD_END, (inner) => {
    websiteBlock = extractWebsiteBlock(inner);
    const blocks = structuredDataBlocks(identity, routeName, copy);
    const head = routeName
      ? `\n${websiteBlock}\n`
      : inner.replace(/\s*$/, '\n');
    return `${head}${blocks}\n    `;
  });

  return html;
}

/**
 * Drops a hidden screen's URL from the copied sitemap.
 *
 * `public/sitemap.xml` is authored once with every deep-linkable screen; the build prunes the ones
 * a hidden module owns, so a page, its sitemap entry and `verify:indexability`'s page list are the
 * same set. Matching is on the trailing `/<name>/` so it works whether the identity tokens have
 * been substituted yet or not.
 */
async function pruneSitemap(distDir: string, hiddenRoutes: readonly string[]): Promise<void> {
  if (hiddenRoutes.length === 0) return;
  const sitemapPath = path.join(distDir, 'sitemap.xml');
  let sitemap: string;
  try {
    sitemap = await readFile(sitemapPath, 'utf8');
  } catch {
    // Absence is the answer: no sitemap.xml emitted yet, nothing to prune.
    return;
  }
  const next = pruneSitemapRoutes(sitemap, hiddenRoutes);
  if (next !== sitemap) await writeFile(sitemapPath, next, 'utf8');
}

/** Writes the landing page and one page per visible deep-linkable screen into `dist/`. */
export async function emitPrerenderedPages(options: {
  distDir: string;
  identity: SiteIdentity;
}): Promise<number> {
  const { distDir, identity } = options;
  const indexPath = path.join(distDir, 'index.html');
  const baseHtml = await readFile(indexPath, 'utf8');
  assertMarkers(baseHtml);

  const visibleRoutes = visibleDeepLinkRoutes(HIDDEN_MODULE_IDS);
  const hiddenRoutes = DEEP_LINKABLE_ROUTE_NAMES.filter((name) => !visibleRoutes.includes(name));

  const landing = buildPageHtml(baseHtml, identity, null, visibleRoutes);
  await writeFile(indexPath, landing, 'utf8');

  for (const routeName of visibleRoutes) {
    const pageHtml = buildPageHtml(baseHtml, identity, routeName, visibleRoutes);
    const pageDir = path.join(distDir, routeSlugFor(routeName));
    await mkdir(pageDir, { recursive: true });
    await writeFile(path.join(pageDir, 'index.html'), pageHtml, 'utf8');
  }

  // A screen whose address was renamed keeps its old segment as a page that serves the same shell,
  // so a shared link still opens on GitHub Pages, which has no server to redirect it. The page's
  // canonical already names the published address, and a clean boot rewrites the bar to it.
  const legacySegments = legacyRouteSegments().filter((entry) => visibleRoutes.includes(entry.name));
  for (const entry of legacySegments) {
    const legacyDir = path.join(distDir, entry.legacy);
    await mkdir(legacyDir, { recursive: true });
    const legacyHtml = buildPageHtml(baseHtml, identity, entry.name, visibleRoutes);
    await writeFile(path.join(legacyDir, 'index.html'), legacyHtml, 'utf8');
  }

  await pruneSitemap(distDir, hiddenRoutes);
  return visibleRoutes.length + legacySegments.length + 1;
}

async function main(): Promise<void> {
  const argValue = (name: string): string | undefined => {
    const prefix = `--${name}=`;
    const match = process.argv.slice(2).find((arg) => arg.startsWith(prefix));
    return match?.slice(prefix.length);
  };
  const distDir = path.resolve(argValue('dist') ?? 'dist');
  const identity = resolveSiteIdentity({ base: argValue('base') });
  const written = await emitPrerenderedPages({ distDir, identity });
  console.log(`[prerender] PASS — ${written} pages emitted under ${identity.base}.`);
}

if (process.argv[1] && import.meta.url === new URL(`file://${path.resolve(process.argv[1])}`).href) {
  void main();
}
