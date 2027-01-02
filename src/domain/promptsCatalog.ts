/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads the prompts folder and lists what each prompt is for.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Prompt Directory Catalog & Parser (`src/domain/promptsCatalog.ts`).
 *
 * Maintenance Note:
 * If the `/prompts/` folder in the repository root is ever moved or renamed,
 * update `PROMPTS_FOLDER_PATH` and `PROMPTS_FILE_STRUCTURE_BREADCRUMB` here,
 * the corpus reader in `scripts/vite-plugin-prompts-prose.ts` (the module
 * `src/components/PromptsDirectoryScreen.tsx` inflates), and the disk scanner in
 * `vite.config.ts`.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with zero browser DOM (`window`, `document`) or Node imports.
 */

export const PROMPTS_FOLDER_PATH = '/prompts';

export const PROMPTS_FILE_STRUCTURE_BREADCRUMB: readonly string[] = [
  'Pedigree (Repo Root)',
  'prompts',
];

export const PROMPTS_MOVED_DOCUMENTATION_NOTE =
  'Documentation Note: All prompts are protected in /prompts/ (DO_NOT_REMOVE_WITHOUT_CONFIRMATION). If these prompt files are ever moved or renamed in the repository, this Prompts Directory page (src/components/PromptsDirectoryScreen.tsx), src/domain/promptsCatalog.ts, and the /prompts/ manifest scanner in vite.config.ts must be updated to match.';

/**
 * Documentation that lives beside the prompts and must not appear as one.
 *
 * `/prompts` holds prompt files at its root and, since the preflight work landed,
 * a whole step library under `prompts/preflight/uni/`. Every prompt in the tree is
 * catalogued; these companions are skipped so a single preflight step is not
 * listed three times (its prompt, its readme and its pristine template), a JSON
 * schema document is not offered as executable instructions, and the audit
 * reports under `reports/` are output rather than prompts.
 */
const PROMPTS_CATALOG_NON_PROMPT_SEGMENTS: readonly string[] = [
  'read',
  'templates',
  'scripts',
  'manifest',
  // Audit output written by the audit steps; never instructions anyone runs.
  'reports',
];

const PROMPTS_CATALOG_NON_PROMPT_SUFFIXES: readonly string[] = [
  // Any readme, including a plain `README.md` dropped beside the prompts: documentation, not instructions.
  'readme.md',
  '-wiring.md',
  '.schema.json.md',
  // The folder's own index (`prompts/README.md`): it says which of the four `master_system_prompt*`
  // files binds an agent, so it is documentation about the prompts, not instructions anyone runs.
  'readme.md',
];

/** True for a repository-relative or rooted path the Prompts Directory lists. */
function isCataloguedPromptPath(rawPath: string): boolean {
  const normalized = normalizePromptPath(rawPath);
  if (!normalized.toLowerCase().endsWith('.md')) return false;
  if (normalized.split('/').some((segment) => PROMPTS_CATALOG_NON_PROMPT_SEGMENTS.includes(segment))) {
    return false;
  }
  const lower = normalized.toLowerCase();
  return !PROMPTS_CATALOG_NON_PROMPT_SUFFIXES.some((suffix) => lower.endsWith(suffix));
}

type PromptStatus = 'active' | 'archived';

export interface PromptCatalogEntry {
  filename: string;
  relativePath: string;
  title: string;
  summary: string;
  whenToUse: string;
  status: PromptStatus;
  protectedDoNotRemove: boolean;
  protectionFlag: string | null;
  lastEdited: string | null;
  lineCount: number;
  byteLength: number;
  rawContent?: string;
}

export interface PromptsCatalogManifest {
  folderPath: string;
  scannedAtIso: string;
  entries: PromptCatalogEntry[];
}

interface CuratedPromptDescription {
  title: string;
  summary: string;
  whenToUse: string;
  preferredOrder: number;
}

const CURATED_PROMPT_DESCRIPTIONS: Record<string, CuratedPromptDescription> = {
  'master_system_prompt.md': {
    title: 'Master System Prompt (Active)',
    summary:
      'Single source of truth for execution discipline, strict TypeScript safety, modular boundaries (core vs storage/hooks/components/utils), offline-first IndexedDB/SQLite/OPFS invariants, memory limits, and pure calendar date math.',
    whenToUse:
      'Load first at the start of any engineering session or automated prompt workflow before modifying application code.',
    preferredOrder: 1,
  },
  'start_new_backlog_prompt.md': {
    title: 'Start New Backlog Item Prompt',
    summary:
      '7-step workflow for picking the highest-priority item from docs/plans/suggestions-backlog.md, drafting the active plan in the staging plans folder, implementing end-to-end, auditing stability/memory/performance, and cleaning up completed items. The precheck refuses to start a new item while any plan or handoff is still open.',
    whenToUse:
      'Run when starting the next pending item from the suggestions backlog (continues an open handoff in the staging plans folder, or redirects to resume_backlog_plan_prompt.md when the active plan in the staging plans folder exists).',
    preferredOrder: 2,
  },
  'resume_backlog_plan_prompt.md': {
    title: 'Resume Backlog Plan Prompt',
    summary:
      '4-phase continuation workflow that loads the active master system prompt, reads the active plan in the staging plans folder or an open handoff there, executes the next pending task, runs tests/typechecks, and closes out the plan once all tasks pass. A milestone closure is a checkpoint, not a turn boundary: the run continues into the next milestone until the list is empty or the budget runs out.',
    whenToUse:
      'Run when resuming an in-progress implementation plan or open handoff in the staging plans folder across sessions.',
    preferredOrder: 3,
  },
  'fix_error_log_prompt.md': {
    title: 'Automated Crash Diagnostic & Code Remediation Prompt',
    summary:
      '4-phase root-cause debugging workflow that ingests crash/support logs, inspects [ERROR]/[FATAL]/[WARN] traces and storage/memory warnings, implements defensive fixes with regression tests, and reports verified results.',
    whenToUse:
      'Run alongside an exported support-report.txt, error-logs.json, or stack trace to diagnose and fix application crashes.',
    preferredOrder: 4,
  },
  'master_system_prompt_old_v4.md': {
    title: 'Master System Prompt (Archived v4)',
    summary:
      'Superseded v4 edition of the Master System Prompt for The Free Pedigree Project, preserved strictly for historical reference and diff comparison.',
    whenToUse:
      'Reference only — do not use as active instructions; use prompts/master_system_prompt.md instead.',
    preferredOrder: 100,
  },
  'master_system_prompt_old_v2.md': {
    title: 'Master System Prompt (Archived v2)',
    summary:
      'Superseded v2 edition of the Master System Prompt for The Free Pedigree Project, preserved strictly for historical reference and diff comparison.',
    whenToUse:
      'Reference only — do not use as active instructions; use prompts/master_system_prompt.md instead.',
    preferredOrder: 101,
  },
  'master_system_prompt_old_v1.md': {
    title: 'Master System Prompt (Archived v1)',
    summary:
      'Original v1 edition of the Master System Prompt for The Free Pedigree Project, kept strictly for historical audit and provenance.',
    whenToUse:
      'Reference only — do not use as active instructions; use prompts/master_system_prompt.md instead.',
    preferredOrder: 102,
  },
  'prompts/preflight/uni/pf-launcher.md': {
    title: 'PreFlight Launcher (Reusable Modular Release & Setup Launcher)',
    summary:
      'The file a sweep reads first: it handshakes with the master system prompt and the guardrails, then lists every step in order — the sweep steps and, under each phase block, the release track — with duplicate-step, branch/version and stale-checkpoint guards. Rendered from prompts/preflight/uni/manifest/preflight.manifest.json by `npm run preflight:gen`.',
    whenToUse:
      'Start any preflight run here: it says which runner executes each block, which steps are release-only, and refuses to re-run a step already completed for the same branch, version and HEAD.',
    preferredOrder: 10,
  },
  'prompts/preflight/uni/human-review-needed.md': {
    title: 'Human Review Needed: Pre-Flight And Release Audit Guide',
    summary:
      'The checks an AI cannot do on your behalf: reading the exported files, verifying the deployed site by hand, confirming privacy and store copy, and signing off before a build is published. Written for a first-time maintainer, in order from staging to post-release.',
    whenToUse:
      'Work through it before publishing a release or a hosted build, and again before each release that changes what the public sees.',
    preferredOrder: 12,
  },
};

function computeUtf8ByteLength(text: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  // FIX-181: older WebViews have no `TextEncoder`. Count the UTF-8 bytes by hand instead of
  // throwing or guessing one byte per code unit, so the size limits stay honest on those devices.
  let bytes = 0;
  for (let index = 0; index < text.length; index += 1) {
    let code = text.charCodeAt(index);
    if (code >= 0xd800 && code <= 0xdbff && index + 1 < text.length) {
      const low = text.charCodeAt(index + 1);
      if (low >= 0xdc00 && low <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (low - 0xdc00);
        index += 1;
      }
    }
    if (code >= 0xd800 && code <= 0xdfff) code = 0xfffd;
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code < 0x10000) bytes += 3;
    else bytes += 4;
  }
  return bytes;
}

function humanizeFilename(filename: string): string {
  const base = filename.replace(/\.[^.]+$/, '');
  return base
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function normalizePromptPath(rawKey: string): string {
  return rawKey.replace(/\\/g, '/').replace(/^\/+/, '');
}

function toPromptsRelativePath(rawKey: string): string {
  const normalized = normalizePromptPath(rawKey);
  return normalized.startsWith('prompts/') ? normalized : `prompts/${normalized}`;
}

function extractFilenameFromPath(rawKey: string): string {
  const normalized = normalizePromptPath(rawKey);
  const segments = normalized.split('/');
  return segments[segments.length - 1] || normalized;
}

function extractMarkdownTitle(filename: string, content: string): string {
  const curated = CURATED_PROMPT_DESCRIPTIONS[filename];
  if (curated) return curated.title;

  const lines = content.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('<!--')) continue;
    const h1Match = /^#\s+(.+)$/.exec(trimmed);
    if (h1Match && h1Match[1]) {
      return stripMarkdownEmphasis(h1Match[1]);
    }
    const commentHeading = /^(?:\/\/|#)\s*([A-Za-z0-9].+)$/.exec(trimmed);
    if (commentHeading && commentHeading[1] && !commentHeading[1].startsWith('!')) {
      return commentHeading[1].trim();
    }
  }
  return humanizeFilename(filename);
}

function extractLastEdited(content: string): string | null {
  const match = /\*\*Last-Edited(?:\s+Timestamp)?:\*\*\s*(.+)/i.exec(content);
  return match && match[1] ? match[1].trim() : null;
}

function detectArchivedStatus(filename: string, content: string): PromptStatus {
  const lowerName = filename.toLowerCase();
  if (
    lowerName.includes('_old_') ||
    lowerName.includes('old_v') ||
    lowerName.includes('archived') ||
    lowerName.includes('deprecated')
  ) {
    return 'archived';
  }
  if (
    /ARCHIVED\s*[—-]\s*STRICTLY FOR REFERENCE ONLY/i.test(content) ||
    /older v\d+ version of the master system prompt/i.test(content) ||
    /<!--\s*PROMPT_STATUS\s*:\s*archived\s*-->/i.test(content)
  ) {
    return 'archived';
  }
  return 'active';
}

function detectProtectionFlag(content: string): {
  protectedDoNotRemove: boolean;
  protectionFlag: string | null;
} {
  if (/DO_NOT_REMOVE_WITHOUT_CONFIRMATION/i.test(content)) {
    return {
      protectedDoNotRemove: true,
      protectionFlag: 'DO_NOT_REMOVE_WITHOUT_CONFIRMATION',
    };
  }
  if (
    /Never delete,\s*overwrite,\s*(?:remove|or remove)/i.test(content) ||
    /Do not delete,\s*move,\s*(?:overwrite,\s*)?or remove/i.test(content)
  ) {
    return {
      protectedDoNotRemove: true,
      protectionFlag: 'PROTECTED_PROMPT_FILE',
    };
  }
  return {
    protectedDoNotRemove: false,
    protectionFlag: null,
  };
}

const PROMPT_METADATA_LINE =
  /^(?:[-*]\s*)?\*{0,2}(?:last updated|last-edited|owner|purpose|step id|track|allowed diff scope|companion readme|log entry|version|execution|status)\b/i;

function stripMarkdownEmphasis(text: string): string {
  return text.replace(/\*\*/g, '').replace(/`/g, '').trim();
}

/** The `- **Purpose:** …` line preflight step prompts use to state what they prove. */
function extractPurposeLine(content: string): string | null {
  const match = /^\s*-?\s*\*\*Purpose:\*\*\s*(.+)$/im.exec(content);
  return match && match[1] ? stripMarkdownEmphasis(match[1]) : null;
}

/** The `> **Part 1 — For A Human …**` line, minus the repeat/cost metadata. */
function extractHumanBrief(content: string): string | null {
  const match =
    /^>\s*\*\*Part 1[^*]*\*\*\s*(.+)$/im.exec(content) ??
    /^\s*\*\*In plain terms:\*\*\s*(.+)$/im.exec(content);
  if (!match || !match[1]) return null;
  const withoutMeta = match[1]
    .replace(/\s*\**\s*(?:Repeats|Runs in|Needs):?\**\s*[\s\S]*$/i, '')
    .replace(/\*+/g, '')
    .trim();
  if (withoutMeta.length === 0) return null;
  return withoutMeta.charAt(0).toUpperCase() + withoutMeta.slice(1);
}

/** `- **Step ID:**` / `- **Track & Lifecycle:**` facts preflight prompts already carry. */
function extractPreflightStepFacts(content: string): { stepId: string | null; track: string | null } {
  const stepIdMatch = /^\s*-?\s*\*\*Step IDs?:\*\*\s*`?([A-Za-z0-9._-]+)`?/im.exec(content);
  const trackMatch = /^\s*-?\s*\*\*Track & Lifecycle:\*\*\s*([^(\\[]+)/im.exec(content);
  return {
    stepId: stepIdMatch && stepIdMatch[1] ? stepIdMatch[1].trim() : null,
    track: trackMatch && trackMatch[1] ? trackMatch[1].trim() : null,
  };
}

function extractFallbackSummary(content: string): string {
  const lines = content.split(/\r?\n/);
  const proseLines: string[] = [];
  let inHtmlComment = false;

  for (const line of lines) {
    const trimmed = line.trim();

    // Block comments hold agent protocol, not the prompt's purpose.
    if (inHtmlComment) {
      if (trimmed.includes('-->')) inHtmlComment = false;
      continue;
    }
    if (trimmed.startsWith('<!--')) {
      if (!trimmed.includes('-->')) inHtmlComment = true;
      continue;
    }

    if (
      !trimmed ||
      trimmed === '---' ||
      trimmed.startsWith('#') ||
      trimmed.startsWith('>') ||
      PROMPT_METADATA_LINE.test(trimmed) ||
      /^\*\*[^*]{3,60}:\*\*/.test(trimmed)
    ) {
      if (proseLines.length > 0) break;
      continue;
    }
    const cleaned = trimmed
      .replace(/^[-*]\s+/, '')
      .replace(/^\d+\.\s+/, '')
      .replace(/\*\*/g, '')
      .replace(/`/g, '');
    if (cleaned.length > 0) {
      proseLines.push(cleaned);
    }
    if (proseLines.join(' ').length >= 220) break;
  }

  const joined = proseLines.join(' ').trim();
  if (!joined) {
    return 'Custom prompt or script detected in /prompts/. Click View Source to inspect its instructions.';
  }
  return joined.length > 260 ? `${joined.slice(0, 257).trimEnd()}...` : joined;
}

export function parsePromptEntry(
  rawFilenameOrPath: string,
  rawContent: string,
  includeContent = true
): PromptCatalogEntry {
  const relativePath = toPromptsRelativePath(rawFilenameOrPath);
  const filename = extractFilenameFromPath(relativePath);
  const curated = CURATED_PROMPT_DESCRIPTIONS[relativePath] ?? CURATED_PROMPT_DESCRIPTIONS[filename];
  const status = detectArchivedStatus(filename, rawContent);
  const protection = detectProtectionFlag(rawContent);
  const title = curated ? curated.title : extractMarkdownTitle(filename, rawContent);
  const stepFacts = extractPreflightStepFacts(rawContent);
  const summary = curated
    ? curated.summary
    : (extractPurposeLine(rawContent) ??
      extractHumanBrief(rawContent) ??
      extractFallbackSummary(rawContent));
  const whenToUse = curated
    ? curated.whenToUse
    : status === 'archived'
      ? 'Archived for historical reference only; check active prompts before executing.'
      : stepFacts.stepId
        ? `Preflight step \`${stepFacts.stepId}\`${stepFacts.track ? ` (${stepFacts.track})` : ''} — run it standalone, or let the launcher schedule it in the track above.`
        : `Added to ${relativePath.startsWith('prompts/preflight/uni/') ? 'prompts/preflight/uni/' : '/prompts/'} — review the source instructions before invoking.`;
  const lastEdited = extractLastEdited(rawContent);
  const lineCount = rawContent.length === 0 ? 0 : rawContent.split(/\r?\n/).length;
  const byteLength = computeUtf8ByteLength(rawContent);

  const trimmedSummary = summary.length > 260 ? `${summary.slice(0, 257).trimEnd()}...` : summary;

  return {
    filename,
    relativePath,
    title,
    summary: trimmedSummary,
    whenToUse,
    status,
    protectedDoNotRemove: protection.protectedDoNotRemove,
    protectionFlag: protection.protectionFlag,
    lastEdited,
    lineCount,
    byteLength,
    ...(includeContent ? { rawContent } : {}),
  };
}

export function buildPromptsCatalogManifest(
  filesByPath: Record<string, string>,
  scannedAtIso: string = new Date().toISOString(),
  includeContent = true
): PromptsCatalogManifest {
  const dedupedByPath = new Map<string, PromptCatalogEntry>();

  for (const [key, content] of Object.entries(filesByPath)) {
    if (typeof content !== 'string') continue;
    const relativePath = toPromptsRelativePath(key);
    if (!isCataloguedPromptPath(relativePath)) continue;
    const filename = extractFilenameFromPath(relativePath);
    if (!filename || filename.startsWith('.')) continue;
    dedupedByPath.set(relativePath, parsePromptEntry(relativePath, content, includeContent));
  }

  const curatedOrder = (entry: PromptCatalogEntry): number =>
    (CURATED_PROMPT_DESCRIPTIONS[entry.relativePath] ?? CURATED_PROMPT_DESCRIPTIONS[entry.filename])
      ?.preferredOrder ?? 50;

  const entries = Array.from(dedupedByPath.values()).sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'active' ? -1 : 1;
    }
    const orderA = curatedOrder(a);
    const orderB = curatedOrder(b);
    if (orderA !== orderB) {
      return orderA - orderB;
    }
    return a.relativePath.localeCompare(b.relativePath);
  });

  return {
    folderPath: PROMPTS_FOLDER_PATH,
    scannedAtIso,
    entries,
  };
}

export function partitionPromptsByStatus(entries: readonly PromptCatalogEntry[]): {
  active: PromptCatalogEntry[];
  archived: PromptCatalogEntry[];
} {
  const active: PromptCatalogEntry[] = [];
  const archived: PromptCatalogEntry[] = [];

  for (const entry of entries) {
    if (entry.status === 'archived') {
      archived.push(entry);
    } else {
      active.push(entry);
    }
  }

  return { active, archived };
}

export function isValidPromptsManifest(raw: unknown): raw is PromptsCatalogManifest {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.folderPath !== 'string' || typeof obj.scannedAtIso !== 'string') return false;
  if (!Array.isArray(obj.entries)) return false;

  return obj.entries.every((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
    const entry = item as Record<string, unknown>;
    return (
      typeof entry.filename === 'string' &&
      typeof entry.relativePath === 'string' &&
      typeof entry.title === 'string' &&
      typeof entry.summary === 'string' &&
      (entry.status === 'active' || entry.status === 'archived') &&
      typeof entry.protectedDoNotRemove === 'boolean' &&
      typeof entry.lineCount === 'number' &&
      typeof entry.byteLength === 'number'
    );
  });
}
