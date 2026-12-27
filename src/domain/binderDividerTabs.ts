/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Groups herd animals into printable binder divider tabs by breed, sex or cage section.
 * PART 2 — FOR AI / DEVELOPERS: Pure grouping and HTML fragment builder for WO-62. Blank values sort last
 * under `Unspecified`; the Animal model stores the cage section in `cageLocation`, so `cageSection` accepts
 * either field and falls back to `cageLocation`.
 */
import { escapeSafeHtml } from './inputSanitization';

export type BinderDividerGroupBy = 'breed' | 'sex' | 'cageSection';

export interface BinderDividerAnimal {
  readonly id?: string;
  readonly name?: string;
  readonly breed?: string;
  readonly sex?: string;
  readonly cageLocation?: string;
  readonly cageSection?: string;
}

export interface BinderDividerGroup {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly animals: BinderDividerAnimal[];
}

export const BINDER_DIVIDER_UNSPECIFIED = 'Unspecified';

const GROUP_KEYS: Readonly<Record<BinderDividerGroupBy, string>> = Object.freeze({
  breed: 'Breed',
  sex: 'Sex',
  cageSection: 'Cage Section',
});

function groupValue(animal: BinderDividerAnimal, groupBy: BinderDividerGroupBy): string {
  if (groupBy === 'breed') return animal.breed ?? '';
  if (groupBy === 'sex') return animal.sex ?? '';
  return animal.cageSection ?? animal.cageLocation ?? '';
}

function cleanLabel(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  return cleaned || BINDER_DIVIDER_UNSPECIFIED;
}

function compareGroups(a: BinderDividerGroup, b: BinderDividerGroup): number {
  const aBlank = a.label === BINDER_DIVIDER_UNSPECIFIED;
  const bBlank = b.label === BINDER_DIVIDER_UNSPECIFIED;
  if (aBlank !== bBlank) return aBlank ? 1 : -1;
  const aKey = a.label.toLowerCase();
  const bKey = b.label.toLowerCase();
  if (aKey < bKey) return -1;
  if (aKey > bKey) return 1;
  if (a.label < b.label) return -1;
  if (a.label > b.label) return 1;
  return 0;
}

export function groupBinderDividerAnimals(
  animals: readonly BinderDividerAnimal[],
  groupBy: BinderDividerGroupBy
): BinderDividerGroup[] {
  const buckets = new Map<string, BinderDividerGroup>();
  for (const animal of animals) {
    const label = cleanLabel(groupValue(animal, groupBy));
    const key = label === BINDER_DIVIDER_UNSPECIFIED ? 'unspecified' : label.toLowerCase();
    const existing = buckets.get(key);
    if (existing) {
      existing.animals.push(animal);
      buckets.set(key, { ...existing, count: existing.animals.length });
    } else {
      buckets.set(key, { key, label, count: 1, animals: [animal] });
    }
  }
  return Array.from(buckets.values()).sort(compareGroups);
}

export function binderDividerInitial(label: string): string {
  const match = label.trim().match(/[\p{L}\p{N}]/u);
  return match ? match[0].toUpperCase() : '?';
}

export function buildBinderDividerTabsFragment(
  animals: readonly BinderDividerAnimal[],
  groupBy: BinderDividerGroupBy
): string {
  const groups = groupBinderDividerAnimals(animals, groupBy);
  if (groups.length === 0) return '';
  const kind = GROUP_KEYS[groupBy];
  const pages = groups
    .map((group) => {
      const label = escapeSafeHtml(group.label);
      const badge = escapeSafeHtml(binderDividerInitial(group.label));
      const count = `${group.count} animal${group.count === 1 ? '' : 's'}`;
      return `<section class="batch-page binder-divider-page">
        <div class="binder-divider-tab">
          <div class="binder-divider-badge">${badge}</div>
          <div class="binder-divider-text">
            <div class="binder-divider-kicker">Binder Divider &middot; ${kind}</div>
            <div class="binder-divider-label">${label}</div>
            <div class="binder-divider-count">${count}</div>
          </div>
        </div>
        <div class="binder-divider-edge">${label} &middot; ${count}</div>
      </section>`;
    })
    .join('\n');
  return `<style>
.binder-divider-page { box-sizing: border-box; width: 7.8in; max-width: 100%; margin: 0 auto 14px auto; padding: 0.35in 0.45in; background: #ffffff; color: #000000; border: 1px solid #000000; }
.binder-divider-page:not(:last-child) { break-after: page; page-break-after: always; }
.binder-divider-tab { display: flex; align-items: center; gap: 0.35in; border: 3px solid #000000; padding: 0.35in; background: #ffffff; color: #000000; }
.binder-divider-badge { width: 1.15in; height: 1.15in; border: 3px solid #000000; display: flex; align-items: center; justify-content: center; font: 700 56px/1 Arial, Helvetica, sans-serif; flex: 0 0 auto; background: #ffffff; color: #000000; }
.binder-divider-kicker { font: 700 14px/1.2 Arial, Helvetica, sans-serif; letter-spacing: 0.08em; text-transform: uppercase; }
.binder-divider-label { font: 700 42px/1.05 Georgia, "Times New Roman", serif; margin: 6px 0; overflow-wrap: anywhere; }
.binder-divider-count { font: 700 22px/1.2 Arial, Helvetica, sans-serif; }
.binder-divider-edge { margin-top: 0.3in; border-top: 1px solid #000000; padding-top: 8px; font: 700 16px/1.2 Arial, Helvetica, sans-serif; }
@media print {
  .binder-divider-page { margin: 0 auto !important; }
  .binder-divider-page, .binder-divider-tab, .binder-divider-badge { background: #ffffff !important; background-color: #ffffff !important; color: #000000 !important; -webkit-print-color-adjust: economy !important; print-color-adjust: economy !important; }
}
</style>
${pages}`;
}

export function insertBinderDividerTabs(baseHtml: string, fragment: string): string {
  if (!fragment) return baseHtml;
  return /<body([^>]*)>/i.test(baseHtml)
    ? baseHtml.replace(/<body([^>]*)>/i, `<body$1>\n${fragment}`)
    : `${fragment}\n${baseHtml}`;
}
