/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds a descendant chart from one foundation animal down through
 * sons and daughters, and formats that chart as a clean printable poster.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure, cycle-safe descendant tree builder and printable HTML poster builder.
 * Depth is capped at 4 generations below the root. Each branch carries its own ancestor
 * set, so a malformed link back to an ancestor is skipped and flagged without stopping
 * the rest of the chart. Archived, sold and deceased records stay in the default chart
 * with a status note; the optional active-only filter drops them and their branches.
 * Printed descendant nodes stop at 100 while totals count every descendant up to the cap.
 */

import { escapeSafeHtml } from '@engine/primitives/index';
import { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';
import {
  formatReadableDate,
  isAnimalArchived,
  todayDateIso,
  type Animal,
} from './models';
import { buildPrintFileName } from './printPageBox';

/** Deepest descendant generation the chart will follow below the root. */
export const MAX_DESCENDANT_DEPTH = 4;

/** Most descendant nodes the printed poster shows before it adds the honest total note. */
export const MAX_PRINTED_DESCENDANT_NODES = 100;

export interface DescendantTreeOptions {
  /** Generations below the root, clamped to 1–4. Default 4. */
  readonly maxDepth?: number;
  /** Keep archived, sold and deceased descendants (default true). */
  readonly includeArchived?: boolean;
}

export interface DescendantNode {
  readonly id: string;
  readonly name: string;
  readonly tattoo: string;
  readonly sex: Animal['sex'];
  readonly status: Animal['status'];
  /** Muted status note for the poster: Deceased, Archived, Sold or ''. */
  readonly statusLabel: string;
  readonly generation: number;
  readonly registrationNumber: string;
  readonly grandChampionNumber: string;
  readonly legsCount: number;
  readonly children: DescendantNode[];
}

export interface DescendantTreeTotals {
  readonly children: number;
  readonly grandchildren: number;
  /** Every descendant node in the counted tree, across all generations. */
  readonly totalDescendants: number;
}

export interface DescendantTree {
  readonly root: DescendantNode;
  readonly totals: DescendantTreeTotals;
  readonly cycleGuardTriggered: boolean;
  readonly maxDepth: number;
  readonly includeArchived: boolean;
  /** Descendant nodes included in the nested tree; capped at 100. */
  readonly printedNodes: number;
  /** True when printedNodes is less than totals.totalDescendants. */
  readonly truncated: boolean;
}

export interface DescendantPosterDocument {
  readonly title: string;
  readonly filename: string;
  readonly html: string;
  readonly tree: DescendantTree;
}

export interface DescendantPosterOptions extends DescendantTreeOptions {
  readonly workspaceName?: string;
  readonly speciesName?: string;
  readonly printedOnIso?: string;
  readonly appName?: string;
}

function descendantStatusLabel(animal: Animal): string {
  if (animal.status === 'Deceased' || animal.deceasedDateIso) return 'Deceased';
  if (animal.archived || animal.status === 'Archived') return 'Archived';
  if (animal.status === 'Sold') return 'Sold';
  return '';
}

function toDescendantNode(animal: Animal, generation: number): DescendantNode {
  return {
    id: animal.id,
    name: (animal.name || '').trim() || animal.tattoo || animal.id,
    tattoo: (animal.tattoo || '').trim(),
    sex: animal.sex,
    status: animal.status,
    statusLabel: descendantStatusLabel(animal),
    generation,
    registrationNumber: (animal.registrationNumber || '').trim(),
    grandChampionNumber: (animal.grandChampionNumber || '').trim(),
    legsCount: Number.isFinite(animal.legsCount) ? Math.max(0, animal.legsCount) : 0,
    children: [],
  };
}

/**
 * Builds the nested descendant tree for `rootId` from the full animal list.
 * Returns null when the root record is not present.
 */
export function buildDescendantTree(
  rootId: string,
  allAnimals: readonly Animal[],
  options: DescendantTreeOptions = {}
): DescendantTree | null {
  const rootAnimal = allAnimals.find((animal) => animal.id === rootId);
  if (!rootAnimal) return null;

  const requestedDepth = Number.isFinite(options.maxDepth)
    ? Math.floor(options.maxDepth as number)
    : MAX_DESCENDANT_DEPTH;
  const maxDepth = Math.max(1, Math.min(MAX_DESCENDANT_DEPTH, requestedDepth));
  const includeArchived = options.includeArchived !== false;

  const childrenByParent = new Map<string, Animal[]>();
  const seenChildByParent = new Set<string>();
  for (const animal of allAnimals) {
    if (animal.deletedAtIso) continue;
    const parentIds = new Set([animal.sireId, animal.damId].filter(Boolean));
    for (const parentId of parentIds) {
      const key = `${parentId}\u0000${animal.id}`;
      if (seenChildByParent.has(key)) continue;
      seenChildByParent.add(key);
      const list = childrenByParent.get(parentId);
      if (list) list.push(animal);
      else childrenByParent.set(parentId, [animal]);
    }
  }

  let cycleGuardTriggered = false;
  let printedNodes = 0;
  const totals: { children: number; grandchildren: number; totalDescendants: number } = {
    children: 0,
    grandchildren: 0,
    totalDescendants: 0,
  };

  const root = toDescendantNode(rootAnimal, 0);

  const walk = (
    animal: Animal,
    generation: number,
    visited: Set<string>,
    outputChildren: DescendantNode[] | null
  ): void => {
    if (generation >= maxDepth) return;
    for (const child of childrenByParent.get(animal.id) ?? []) {
      if (visited.has(child.id)) {
        cycleGuardTriggered = true;
        continue;
      }
      if (!includeArchived && isAnimalArchived(child)) continue;

      const childGeneration = generation + 1;
      totals.totalDescendants += 1;
      if (childGeneration === 1) totals.children += 1;
      else if (childGeneration === 2) totals.grandchildren += 1;

      let childNode: DescendantNode | null = null;
      if (outputChildren && printedNodes < MAX_PRINTED_DESCENDANT_NODES) {
        printedNodes += 1;
        childNode = toDescendantNode(child, childGeneration);
        outputChildren.push(childNode);
      }

      const branchVisited = new Set(visited);
      branchVisited.add(child.id);
      walk(child, childGeneration, branchVisited, childNode ? childNode.children : null);
    }
  };

  walk(rootAnimal, 0, new Set([rootAnimal.id]), root.children);

  return {
    root,
    totals,
    cycleGuardTriggered,
    maxDepth,
    includeArchived,
    printedNodes,
    truncated: printedNodes < totals.totalDescendants,
  };
}

function statusHtml(node: DescendantNode): string {
  return node.statusLabel
    ? ` <span class="status">(${escapeSafeHtml(node.statusLabel)})</span>`
    : '';
}

function badgesHtml(node: DescendantNode): string {
  const badges: string[] = [];
  if (node.grandChampionNumber) {
    badges.push(`<span class="badge">GC ${escapeSafeHtml(node.grandChampionNumber)}</span>`);
  }
  if (node.legsCount > 0) {
    badges.push(
      `<span class="badge">Show winner · ${node.legsCount} ${node.legsCount === 1 ? 'leg' : 'legs'}</span>`
    );
  }
  return badges.length ? ` <span class="badges">${badges.join(' ')}</span>` : '';
}

function nodeHtml(node: DescendantNode, isRoot: boolean): string {
  const metaParts = [node.sex, node.tattoo, node.registrationNumber].filter(Boolean);
  const meta = metaParts.length
    ? `<div class="meta">${metaParts.map((part) => escapeSafeHtml(part)).join(' · ')}</div>`
    : '';
  const children = node.children.length
    ? `<ul class="tree">${node.children.map((child) => nodeHtml(child, false)).join('')}</ul>`
    : '';
  return `<li class="node${isRoot ? ' root' : ''}"><div class="card"><div class="name">${escapeSafeHtml(
    node.name
  )}${statusHtml(node)}</div>${meta}${badgesHtml(node)}</div>${children}</li>`;
}

/**
 * Builds the printable descendant poster HTML for the existing print preview modal.
 */
export function buildDescendantPosterDocument(
  rootId: string,
  allAnimals: readonly Animal[],
  options: DescendantPosterOptions = {}
): DescendantPosterDocument | null {
  const tree = buildDescendantTree(rootId, allAnimals, options);
  if (!tree) return null;

  const workspaceName = (options.workspaceName || '').trim() || 'The Free Pedigree';
  const speciesName = (options.speciesName || '').trim() || 'Animals';
  const printedOnIso = options.printedOnIso || todayDateIso();
  const printedLabel = formatReadableDate(printedOnIso);
  const appName = options.appName || 'The Free Pedigree Project';
  const rootName = tree.root.name;
  const title = `Descendant Poster — ${rootName}`;
  const summary = `${tree.totals.children} ${
    tree.totals.children === 1 ? 'child' : 'children'
  } · ${tree.totals.grandchildren} ${
    tree.totals.grandchildren === 1 ? 'grandchild' : 'grandchildren'
  } · ${tree.totals.totalDescendants} ${
    tree.totals.totalDescendants === 1 ? 'descendant' : 'descendants'
  }`;
  const limitNote = tree.truncated
    ? `<p class="note" role="status">Showing first ${tree.printedNodes} of ${tree.totals.totalDescendants} descendants. The printed chart stops at ${MAX_PRINTED_DESCENDANT_NODES} nodes; the total counts every generation up to depth ${tree.maxDepth}.</p>`
    : '';
  const emptyNote = tree.printedNodes === 0 ? '<p class="empty">No descendants recorded.</p>' : '';
  const listHtml = tree.printedNodes > 0 ? `<ul class="tree">${nodeHtml(tree.root, true)}</ul>` : '';

  const html = renderHtmlDocument({
    title: escapeSafeHtml(`${title} - ${workspaceName}`),
    styles: `
  @page { size: letter portrait; margin: 10mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: #000000; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 18px; font-family: Helvetica, Arial, sans-serif; }
  .poster-sheet { width: 100%; max-width: 100%; margin: 0 auto; background: #ffffff; color: #000000; }
  .poster-header { border-bottom: 3px solid #000000; padding-bottom: 10px; margin-bottom: 14px; }
  .poster-kicker { font-size: 12px; font-weight: bold; letter-spacing: 0.06em; text-transform: uppercase; margin: 0 0 4px; }
  .poster-title { font-size: 30px; font-weight: bold; line-height: 1.1; margin: 0; overflow-wrap: anywhere; }
  .poster-summary { font-size: 14px; font-weight: bold; margin: 8px 0 0; overflow-wrap: anywhere; }
  .poster-stamp { font-size: 12px; margin: 4px 0 0; }
  ul.tree { list-style: none; margin: 0; padding: 0; }
  ul.tree ul.tree { margin: 8px 0 0 14px; padding-left: 14px; border-left: 2px solid #000000; }
  li.node { break-inside: avoid; page-break-inside: avoid; margin: 8px 0; }
  .card { border: 1px solid #000000; padding: 7px 9px; overflow-wrap: anywhere; }
  li.root > .card { border-width: 2px; }
  .name { font-size: 15px; font-weight: bold; line-height: 1.25; }
  li.root > .card .name { font-size: 19px; }
  .meta { font-size: 11px; line-height: 1.3; margin-top: 3px; color: #222222; }
  .status { font-size: 11px; font-weight: normal; color: #555555; }
  .badges { display: inline-block; margin-top: 3px; }
  .badge { display: inline-block; border: 1px solid #000000; padding: 1px 5px; margin: 0 4px 2px 0; font-size: 10px; font-weight: bold; }
  .note { border: 2px solid #000000; padding: 8px 10px; margin: 12px 0 0; font-size: 12px; font-weight: bold; }
  .empty { border: 2px solid #000000; padding: 12px; font-size: 14px; font-weight: bold; }
  .poster-footer { border-top: 1px solid #000000; margin-top: 14px; padding-top: 6px; font-size: 10px; color: #333333; overflow-wrap: anywhere; }
`,
    metaTags: defaultHtmlMetaTags({ viewport: '1', orientation: 'portrait' }),
    body: `<main class="poster-sheet">
    <header class="poster-header">
      <p class="poster-kicker">${escapeSafeHtml(workspaceName)} · ${escapeSafeHtml(speciesName)} · Descendant Chart</p>
      <h1 class="poster-title">${escapeSafeHtml(rootName)}${statusHtml(tree.root)}</h1>
      <p class="poster-summary">${escapeSafeHtml(summary)}</p>
      <p class="poster-stamp">Printed <time datetime="${escapeSafeHtml(printedOnIso)}">${escapeSafeHtml(printedLabel)}</time> · Depth ${tree.maxDepth} · ${tree.includeArchived ? 'All descendants' : 'Active only'}</p>
    </header>
    ${limitNote}
    ${emptyNote}
    ${listHtml}
    <footer class="poster-footer">Printed from ${escapeSafeHtml(appName)} on ${escapeSafeHtml(printedLabel)}.</footer>
  </main>`,
  });

  return {
    title,
    filename: buildPrintFileName(workspaceName, speciesName, 'descendant-poster', printedOnIso),
    html,
    tree,
  };
}
