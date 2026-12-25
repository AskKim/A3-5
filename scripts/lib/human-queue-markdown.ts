/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads `HUMAN_QUEUE.md`, the one markdown file with everything that waits
 * on a person, and compares it with the code list the Admin page, `owner:queue` and the daily
 * digest use. The check fails when either list has a row the other does not, or when any field
 * differs.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The markdown is the source of truth: `HUMAN_QUEUE.md` at the repo root. This module holds the
 * exact file shape so `scripts/verify-human-register.ts` can fail loudly when the markdown and
 * `src/domain/humanAttentionRegister.ts` disagree.
 *
 * Shape:
 *   - header marker `<!-- human-queue:reviewed-on YYYY-MM-DD -->`
 *   - sections: `## <title>` then `<!-- human-queue-section: <id> -->` then the intro lines
 *   - rows: `### <title>` then `- **id:** \`slug\``, `- **tier:** \`hard\``, `- **summary:** ...`,
 *     `- **action:** ...`, `- **done when:** ...`, optional `- **note:** ...`, optional
 *     `- **plan:** ...`, then `- **evidence:**` and one `  - \`path\` :: <anchor>` line per anchor.
 */

/** Kim's exact words, kept verbatim in `HUMAN_QUEUE.md`. */
export const HUMAN_QUEUE_QUOTE =
  "The next agent or teammate who messes with how this file operates, or routes the things that belong in here anywhere else, we'll find their digital fingers unwired.";

/** The plain rule under the quote: one file, nowhere else, only Kim changes its routing. */
export const HUMAN_QUEUE_RULE =
  'Everything that needs human attention goes in this one file and nowhere else. Only Kim may change how this file works or where its items are routed. Do not split it, rename it, move it, or copy rows into another list.';

export interface HumanQueueEvidence {
  readonly path: string;
  readonly contains: string;
}

export interface HumanQueueItem {
  readonly id: string;
  readonly title: string;
  readonly tier: string;
  readonly summary: string;
  readonly action: string;
  readonly doneWhen: string;
  readonly note?: string;
  readonly plan?: string;
  readonly evidence: readonly HumanQueueEvidence[];
}

export interface HumanQueueSection {
  readonly id: string;
  readonly title: string;
  readonly intro: string;
  readonly items: readonly HumanQueueItem[];
}

export interface ParsedHumanQueue {
  readonly reviewedOn: string;
  readonly sections: readonly HumanQueueSection[];
  readonly problems: readonly string[];
}

const REVIEWED_ON_PATTERN = /^<!--\s*human-queue:reviewed-on\s+(\d{4}-\d{2}-\d{2})\s*-->$/;
const SECTION_MARKER_PATTERN = /^<!--\s*human-queue-section:\s*([a-z0-9-]+)\s*-->$/;

/** Parse `HUMAN_QUEUE.md` into the same shape the code list uses. */
export function parseHumanQueueMarkdown(text: string): ParsedHumanQueue {
  const problems: string[] = [];
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  let reviewedOn = '';
  let sectionIndex = -1;
  let itemIndex = -1;
  let inEvidence = false;

  interface MutableSection {
    id: string;
    title: string;
    introLines: string[];
    items: MutableItem[];
  }
  interface MutableItem {
    id?: string;
    title: string;
    tier?: string;
    summary?: string;
    action?: string;
    doneWhen?: string;
    note?: string;
    plan?: string;
    evidence: HumanQueueEvidence[];
  }
  const sections: MutableSection[] = [];
  const sectionObjects = (): MutableSection[] => sections;

  const currentSection = (): MutableSection | undefined => sections[sectionIndex];
  const currentItem = (): MutableItem | undefined => {
    const section = currentSection();
    return section && itemIndex >= 0 ? section.items[itemIndex] : undefined;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();
    const lineNumber = i + 1;

    const reviewedMatch = REVIEWED_ON_PATTERN.exec(trimmed);
    if (reviewedMatch) {
      reviewedOn = reviewedMatch[1];
      continue;
    }

    if (line.startsWith('## ')) {
      const title = line.slice(3).trim();
      sections.push({ id: '', title, introLines: [], items: [] });
      sectionIndex = sections.length - 1;
      itemIndex = -1;
      inEvidence = false;
      continue;
    }

    if (line.startsWith('### ')) {
      const title = line.slice(4).trim();
      const section = currentSection();
      if (!section) {
        problems.push(`HUMAN_QUEUE.md:${lineNumber}: row heading "${title}" has no section.`);
        continue;
      }
      section.items.push({ title, evidence: [] });
      itemIndex = section.items.length - 1;
      inEvidence = false;
      continue;
    }

    const sectionMatch = SECTION_MARKER_PATTERN.exec(trimmed);
    if (sectionMatch) {
      const section = currentSection();
      if (section) section.id = sectionMatch[1];
      continue;
    }

    const item = currentItem();
    if (!item) {
      const section = currentSection();
      if (section && trimmed !== '' && !section.items.length && !trimmed.startsWith('#')) {
        section.introLines.push(trimmed);
      }
      continue;
    }

    if (inEvidence && line.startsWith('  - ')) {
      const entry = line.slice(4);
      const pathMatch = /^`([^`]+)` :: (.*)$/.exec(entry);
      if (!pathMatch) {
        problems.push(
          `HUMAN_QUEUE.md:${lineNumber}: evidence line must be \`path\` :: anchor — found ${JSON.stringify(entry)}.`
        );
        continue;
      }
      item.evidence.push({ path: pathMatch[1], contains: pathMatch[2] });
      continue;
    }

    const field = /^- \*\*(id|tier|summary|action|done when|note|plan|evidence):\*\*(.*)$/.exec(line);
    if (!field) {
      if (trimmed.startsWith('- **')) {
        problems.push(`HUMAN_QUEUE.md:${lineNumber}: unknown row field — ${trimmed}.`);
      }
      continue;
    }
    const key = field[1];
    const rawValue = field[2].startsWith(' ') ? field[2].slice(1) : field[2];
    inEvidence = key === 'evidence';
    if (key === 'id' || key === 'tier') {
      const codeMatch = /^`([^`]+)`$/.exec(rawValue);
      if (!codeMatch) {
        problems.push(`HUMAN_QUEUE.md:${lineNumber}: ${key} must be in backticks.`);
        continue;
      }
      if (key === 'id') item.id = codeMatch[1];
      else item.tier = codeMatch[1];
      continue;
    }
    if (key === 'evidence') continue;
    const value = rawValue;
    if (key === 'summary') item.summary = value;
    else if (key === 'action') item.action = value;
    else if (key === 'done when') item.doneWhen = value;
    else if (key === 'note') item.note = value;
    else if (key === 'plan') item.plan = value;
  }

  const parsedSections: HumanQueueSection[] = sectionObjects().map((section) => ({
    id: section.id,
    title: section.title,
    intro: section.introLines.join(' ').trim(),
    items: section.items.map((item) => {
      const base = {
        id: item.id ?? '',
        title: item.title,
        tier: item.tier ?? '',
        summary: item.summary ?? '',
        action: item.action ?? '',
        doneWhen: item.doneWhen ?? '',
        evidence: item.evidence,
      };
      return {
        ...base,
        ...(item.note === undefined ? {} : { note: item.note }),
        ...(item.plan === undefined ? {} : { plan: item.plan }),
      };
    }),
  }));

  if (reviewedOn === '') {
    problems.push('HUMAN_QUEUE.md: missing the `<!-- human-queue:reviewed-on YYYY-MM-DD -->` marker.');
  }

  return { reviewedOn, sections: parsedSections, problems };
}

/** Compare the markdown rows with the code list and name every disagreement. */
export function compareHumanQueue(
  markdown: ParsedHumanQueue,
  codeSections: readonly {
    readonly id: string;
    readonly title: string;
    readonly intro: string;
    readonly items: readonly {
      readonly id: string;
      readonly title: string;
      readonly tier: string;
      readonly summary: string;
      readonly action: string;
      readonly doneWhen: string;
      readonly note?: string;
      readonly plan?: string;
      readonly evidence: readonly HumanQueueEvidence[];
    }[];
  }[],
  codeReviewedOn: string
): string[] {
  const problems: string[] = [];
  const mdItems = new Map<string, HumanQueueItem>();
  for (const section of markdown.sections) {
    for (const item of section.items) {
      if (item.id === '') {
        problems.push(`HUMAN_QUEUE.md: row "${item.title}" has no id.`);
        continue;
      }
      if (mdItems.has(item.id)) {
        problems.push(`HUMAN_QUEUE.md: duplicate row id "${item.id}".`);
      }
      mdItems.set(item.id, item);
    }
  }
  const codeItems = new Map<string, (typeof codeSections)[number]['items'][number]>();
  for (const section of codeSections) {
    for (const item of section.items) codeItems.set(item.id, item);
  }

  const mdIds = [...mdItems.keys()];
  const codeIds = [...codeItems.keys()];
  const codeIdSet = new Set(codeIds);
  const mdIdSet = new Set(mdIds);

  for (const id of mdIds) {
    if (!codeIdSet.has(id)) {
      problems.push(
        `HUMAN_QUEUE.md: row "${id}" exists in the markdown but not in src/domain/humanAttentionRegister.ts. Regenerate or update the code list.`
      );
    }
  }
  for (const id of codeIds) {
    if (!mdIdSet.has(id)) {
      problems.push(
        `${id}: row exists in src/domain/humanAttentionRegister.ts but is missing from HUMAN_QUEUE.md. Add it to the markdown.`
      );
    }
  }

  if (mdIds.join('\n') !== codeIds.join('\n')) {
    const sameSet =
      mdIds.length === codeIds.length && mdIds.every((id, index) => id === codeIds[index]);
    if (!sameSet && mdIds.length === codeIds.length) {
      problems.push(
        'HUMAN_QUEUE.md: row order differs from src/domain/humanAttentionRegister.ts. Keep the same order.'
      );
    }
  }

  for (const id of mdIds) {
    const mdItem = mdItems.get(id);
    const codeItem = codeItems.get(id);
    if (!mdItem || !codeItem) continue;
    const fields: (keyof HumanQueueItem)[] = [
      'title',
      'tier',
      'summary',
      'action',
      'doneWhen',
      'note',
      'plan',
    ];
    for (const field of fields) {
      const mdValue = mdItem[field] ?? '';
      const codeValue = codeItem[field] ?? '';
      if (mdValue !== codeValue) {
        problems.push(
          `HUMAN_QUEUE.md: row "${id}" field "${field}" differs from src/domain/humanAttentionRegister.ts.`
        );
      }
    }
    const mdEvidence = mdItem.evidence;
    const codeEvidence = codeItem.evidence;
    if (mdEvidence.length !== codeEvidence.length) {
      problems.push(
        `HUMAN_QUEUE.md: row "${id}" has ${mdEvidence.length} evidence anchors but the code list has ${codeEvidence.length}.`
      );
    } else {
      for (let index = 0; index < mdEvidence.length; index += 1) {
        if (
          mdEvidence[index].path !== codeEvidence[index].path ||
          mdEvidence[index].contains !== codeEvidence[index].contains
        ) {
          problems.push(
            `HUMAN_QUEUE.md: row "${id}" evidence ${index + 1} differs from src/domain/humanAttentionRegister.ts.`
          );
        }
      }
    }
  }

  if (markdown.sections.length !== codeSections.length) {
    problems.push(
      `HUMAN_QUEUE.md: ${markdown.sections.length} sections but the code list has ${codeSections.length}.`
    );
  } else {
    for (let index = 0; index < markdown.sections.length; index += 1) {
      const mdSection = markdown.sections[index];
      const codeSection = codeSections[index];
      if (mdSection.id !== codeSection.id) {
        problems.push(
          `HUMAN_QUEUE.md: section ${index + 1} id is "${mdSection.id}" but the code list has "${codeSection.id}".`
        );
      }
      if (mdSection.title !== codeSection.title) {
        problems.push(
          `HUMAN_QUEUE.md: section "${mdSection.id}" title differs from the code list.`
        );
      }
      if (mdSection.intro !== codeSection.intro) {
        problems.push(
          `HUMAN_QUEUE.md: section "${mdSection.id}" intro differs from the code list.`
        );
      }
      const mdOrder = mdSection.items.map((item) => item.id).join(',');
      const codeOrder = codeSection.items.map((item) => item.id).join(',');
      if (mdOrder !== codeOrder) {
        problems.push(
          `HUMAN_QUEUE.md: section "${mdSection.id}" rows differ in order or membership from the code list.`
        );
      }
    }
  }

  if (markdown.reviewedOn !== codeReviewedOn) {
    problems.push(
      `HUMAN_QUEUE.md: reviewed-on ${markdown.reviewedOn || '(missing)'} differs from HUMAN_REGISTER_REVIEWED_ON ${codeReviewedOn}.`
    );
  }

  return problems;
}
