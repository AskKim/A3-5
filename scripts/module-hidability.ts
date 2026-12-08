/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Every module must be able to leave the build. This is the rule, in one
 * function: a module is hidable when it owns a screen, a `public/` payload, a stubbed panel, or says
 * out loud which staying screen shares its code. Anything else is a module that would keep shipping
 * with its switch off, and the check that reads this refuses it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The pure half of `verify-module-hidability.ts`. No `fs`, no Vite: the gate reads the registry and
 * the route folder, then passes plain data here, so the rule is testable without a build.
 *
 * Why it exists: the hide switch was built one surface at a time — a route's screen, a `public/`
 * payload, then a route-less module's panel — and each new module could still be added with none of
 * them. `ocr-parser` was the case that proved it: hidden for two runs while its panel and 6.8 MB
 * engine shipped. Silence is the failure this function names.
 */

/** One `MODULE_SHARED_CODE` entry as the checker needs it. */
export interface SharedCodeDeclaration {
  /** One sentence saying why the code cannot leave with the module. */
  readonly reason: string;
  /** Repo-relative staying files that import it. */
  readonly keptBy: readonly string[];
}

/** Everything the rule needs, gathered by the gate. */
export interface HidabilityInventory {
  /** Every registered id, framework and content. */
  readonly ids: readonly string[];
  /** Route ids present in `src/components/routes/`. */
  readonly routeIds: readonly string[];
  /** Ids that own a `MODULE_BUILD_PAYLOADS` row. */
  readonly payloadIds: readonly string[];
  /** Ids that own at least one `MODULE_BUILD_STUBS` row. */
  readonly stubIds: readonly string[];
  /** Ids that own at least one `MODULE_MOUNTED_PANELS` row. */
  readonly mountedPanelIds?: readonly string[];
  /** `MODULE_SHARED_CODE`, keyed by id. */
  readonly shared: Readonly<Record<string, SharedCodeDeclaration | undefined>>;
  /** Whether a repo-relative path exists, so a `keptBy` sentence cannot go stale. */
  readonly fileExists: (repoPath: string) => boolean;
}

/** Shortest reason the gate accepts; anything shorter is a placeholder, not a decision. */
const MIN_REASON_LENGTH = 12;

/**
 * Every registered module with no declared way out of the build.
 *
 * A route id is covered by its screen stub; a route-less id needs a payload, a stub, a mounted-panel
 * declaration or a shared-code entry. The other rules keep those declarations honest: a shared entry
 * cannot be empty, cannot name a file that does not exist, cannot be attached to a route (its screen
 * already leaves), and cannot name an id the registry does not hold.
 *
 * @param inventory Registry and route data from the gate
 * @returns One human-readable gap per problem, empty when every module is hidable
 */
export function moduleHidabilityGaps(inventory: HidabilityInventory): readonly string[] {
  const ids = new Set(inventory.ids);
  const routes = new Set(inventory.routeIds);
  const payloads = new Set(inventory.payloadIds);
  const stubs = new Set(inventory.stubIds);
  const mountedPanels = new Set(inventory.mountedPanelIds ?? []);
  const gaps: string[] = [];

  for (const id of inventory.shared ? Object.keys(inventory.shared) : []) {
    if (!ids.has(id)) {
      gaps.push(`\`${id}\` has a MODULE_SHARED_CODE row but is not a registered module id.`);
    }
    if (routes.has(id)) {
      gaps.push(
        `\`${id}\` has a MODULE_SHARED_CODE row but is a route — its screen already leaves the build, so the row would excuse a screen that is not shared.`
      );
    }
  }

  for (const id of inventory.ids) {
    const shared = inventory.shared[id];
    if (routes.has(id) || payloads.has(id) || stubs.has(id) || mountedPanels.has(id)) {
      if (shared === undefined) continue;
      if (shared.keptBy.length === 0) {
        gaps.push(`\`${id}\` declares shared code but names no staying importer under \`keptBy\`.`);
      }
      continue;
    }

    if (shared === undefined) {
      gaps.push(
        `\`${id}\` has no way out of the build: give it a route, a MODULE_BUILD_PAYLOADS entry, a MODULE_BUILD_STUBS row, or a MODULE_SHARED_CODE reason naming the staying screen that keeps its code.`
      );
      continue;
    }
    if (shared.reason.trim().length < MIN_REASON_LENGTH) {
      gaps.push(`\`${id}\` has a MODULE_SHARED_CODE reason under ${MIN_REASON_LENGTH} characters — say why.`);
    }
    if (shared.keptBy.length === 0) {
      gaps.push(`\`${id}\` declares shared code but names no staying importer under \`keptBy\`.`);
    }
    for (const importer of shared.keptBy) {
      if (!inventory.fileExists(importer)) {
        gaps.push(
          `\`${id}\` names \`${importer}\` as a staying importer, but no such file exists — correct the path or record a stub instead.`
        );
      }
    }
  }

  return Object.freeze(gaps);
}
