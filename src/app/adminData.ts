/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Admin screen's owner-register rows and operator pages, kept compressed in the bundle and unpacked when Admin opens.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Build-compressed Admin data (`@app/adminData.ts`).
 *
 * The register rows and operator markdown pages are data, not code. As plain TypeScript and `?raw`
 * imports they cost about 80 KiB of the Admin chunk's precache weight, so the build gzips them into
 * `virtual:admin-data` and this module inflates them once, when the lazy Admin chunk loads. The
 * source of truth stays `@domain/humanAttentionRegister`, `src/app/adminDocs/*.md`, the generated
 * workflow catalog and the suggestion backlog; scripts and tests keep importing those files
 * directly.
 */

import bundledAdminDataGzip from 'virtual:admin-data';
import { decodeBase64GzipJson } from '../domain/backupVault';
import { groupWorkflows, type AdminWorkflowEntry } from './adminWorkflowCatalog';
import type {
  HumanRegisterItem,
  HumanRegisterSection,
  HumanRegisterTier,
} from '../domain/humanAttentionRegister';

/** One register row as it travels: id, title, summary, action, doneWhen, tier, path indices. */
type BundledHumanRegisterItem = readonly [
  string,
  string,
  string,
  string,
  string,
  HumanRegisterTier,
  readonly number[],
];

interface BundledHumanRegisterSection {
  readonly id: string;
  readonly title: string;
  readonly intro: string;
  readonly items: readonly BundledHumanRegisterItem[];
}

interface BundledAdminData {
  readonly humanAttentionRegister: {
    readonly reviewedOn: string;
    readonly paths: readonly string[];
    readonly sections: readonly BundledHumanRegisterSection[];
  };
  readonly adminDocs: Readonly<Record<string, string>>;
  readonly workflows: readonly AdminWorkflowEntry[];
  readonly suggestionsBacklog: string;
  readonly storageStressSites: string;
}

const BUNDLED_ADMIN_DATA = decodeBase64GzipJson<BundledAdminData>(bundledAdminDataGzip);
const REGISTER_PATHS = BUNDLED_ADMIN_DATA.humanAttentionRegister.paths;

export const HUMAN_REGISTER_REVIEWED_ON = BUNDLED_ADMIN_DATA.humanAttentionRegister.reviewedOn;

export const HUMAN_REGISTER_SECTIONS: readonly HumanRegisterSection[] = Object.freeze(
  BUNDLED_ADMIN_DATA.humanAttentionRegister.sections.map((section) => ({
    id: section.id,
    title: section.title,
    intro: section.intro,
    items: section.items.map(([id, title, summary, action, doneWhen, tier, evidence]) => ({
      id,
      title,
      summary,
      action,
      doneWhen,
      tier,
      evidence: evidence.map((index) => ({ path: REGISTER_PATHS[index] ?? '', contains: '' })),
    })),
  }))
);

const HUMAN_REGISTER_ITEMS: readonly HumanRegisterItem[] = Object.freeze(
  HUMAN_REGISTER_SECTIONS.flatMap((section) => section.items)
);

export const HUMAN_REGISTER_ITEM_IDS: readonly string[] = Object.freeze(
  HUMAN_REGISTER_ITEMS.map((item) => item.id)
);

export const HUMAN_REGISTER_OPEN_ITEMS: readonly HumanRegisterItem[] = Object.freeze([
  ...HUMAN_REGISTER_ITEMS,
]);

const HARD_TIER: HumanRegisterTier = 'hard';
const SOFT_TIER: HumanRegisterTier = 'soft';

export const HUMAN_REGISTER_HARD_ITEM_IDS: readonly string[] = Object.freeze(
  HUMAN_REGISTER_ITEMS.filter((item) => item.tier === HARD_TIER).map((item) => item.id)
);

export const HUMAN_REGISTER_SOFT_ITEM_IDS: readonly string[] = Object.freeze(
  HUMAN_REGISTER_ITEMS.filter((item) => item.tier === SOFT_TIER).map((item) => item.id)
);

export const AGENT_EXPECTATIONS_MARKDOWN = BUNDLED_ADMIN_DATA.adminDocs['AGENT_EXPECTATIONS.md'] ?? '';
export const PRE_RELEASE_VERIFICATION_MARKDOWN =
  BUNDLED_ADMIN_DATA.adminDocs['PRE_RELEASE_DEVICE_VERIFICATION.md'] ?? '';
export const PROJECT_RULES_MARKDOWN = BUNDLED_ADMIN_DATA.adminDocs['PROJECT_RULES.md'] ?? '';

/** Generated GitHub workflow catalog, compressed with the rest of the Admin prose payload. */
export const ADMIN_WORKFLOWS: readonly AdminWorkflowEntry[] =
  BUNDLED_ADMIN_DATA.workflows;

/** `ADMIN_WORKFLOWS` grouped into the Workflows page's sections. */
export const ADMIN_WORKFLOW_SECTIONS = groupWorkflows(ADMIN_WORKFLOWS);

/** The Suggestion Backlog markdown page. */
export const SUGGESTIONS_BACKLOG_MARKDOWN = BUNDLED_ADMIN_DATA.suggestionsBacklog;

/** The raw `storageStressSites.json` list the Storage Stress page renders. */
export const STORAGE_STRESS_SITES_RAW = BUNDLED_ADMIN_DATA.storageStressSites;
