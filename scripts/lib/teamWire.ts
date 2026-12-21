/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Each assistant on this repository writes in its own wire file, so two people
 * writing at the same minute never touch the same file. This module reads those files, adds one entry
 * to one of them, and builds the index page from what it finds. Nothing else writes the index.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The wire's shape (`docs/agent/team/wire/`).
 *
 * One append-only file per author — `bea.md`, `bo.md`, `terry.md`, `jamie.md`, `frank.md`, `casey.md`, `dana.md`, `nora.md` — plus
 * `INDEX.md`, which this module generates and no hand may edit. Two chats appending to the historical
 * `docs/agent/team/WIRE.md` produced four or five merge collisions a day, so the file is now split.
 *
 * An entry is a heading `### YYYY-MM-DD HH:MM CST|CDT — <author>` and three lines, the wire's own
 * fields and vocabulary, unchanged:
 *   - `Did:` the gist: what was measured or done, with the number or command;
 *   - `Ref:` what was claimed: the commit, chat, landing or plan it rests on;
 *   - `Do not repeat:` what the next one must not redo, and what waits on whom.
 *
 * Newest entry first, as before. Legacy headings that say `Buffy A` / `Buffy B` resolve to `bea` /
 * `bo`, so history keeps the words it was written with.
 *
 * This module is pure with respect to its input: every function takes `root`, returns its problems and
 * writes nothing except `appendWireEntry` and `writeIndex`. `scripts/verify-wire.ts` judges the entries,
 * `scripts/verify-wire-index.ts` judge this index against the files, and
 * `scripts/wire-append.ts` is the one command an author runs.
 */
import fs from 'node:fs';
import path from 'node:path';

/** The folder every author file lives in, repo-relative and posix. */
export const WIRE_DIR = 'docs/agent/team/wire';
/** The generated index page, repo-relative and posix. */
export const WIRE_INDEX_PATH = `${WIRE_DIR}/INDEX.md`;
/** The people on the roster. Their names are the one thing a chat may never sign. */
export const PERSON_AUTHORS = ['bea', 'bo', 'terry', 'jamie', 'frank', 'casey', 'dana', 'nora'] as const;
export type PersonAuthor = (typeof PERSON_AUTHORS)[number];
/** The one author file an agent chat may write to. Its entries carry a free-text chat label. */
export const CHAT_AUTHOR = 'chats' as const;
/** The roster. Short, lowercase, stable; the file name is the author name. */
export const WIRE_AUTHORS = [...PERSON_AUTHORS, CHAT_AUTHOR] as const;
export type WireAuthor = (typeof WIRE_AUTHORS)[number];

/** Names the wire used before the split. They resolve, and new entries never use them. */
const LEGACY_AUTHOR_NAMES: Readonly<Record<string, WireAuthor>> = {
  'buffy a': 'bea',
  'buffy b': 'bo',
};

/** Where an entry is inserted: after this line, newest first, with the older entries below it. */
export const ENTRY_MARKER = '<!-- wire:entries -->';

const ENTRY_HEADING = /^###\s+(.+)$/;
const CLOCK = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}) (CST|CDT)$/;
const FENCE = /^\s*```/;

const CENTRAL = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago',
  timeZoneName: 'short',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export interface WireEntry {
  /** Repo-relative path of the file the entry lives in. */
  file: string;
  /** 1-based line of the heading. */
  line: number;
  heading: string;
  /** `2026-12-13 14:06 CST`, or empty when the heading carries no clock. */
  clock: string;
  /** The author as the roster resolves it, or `null` when the heading names nobody we know. */
  author: WireAuthor | null;
  /** The author exactly as written (`Buffy A`, `bea`), for a failure that can name it. */
  writtenAuthor: string;
  /** The chat label in the heading's `(chat: …)`, or `''` when the heading has none. */
  signatureChat: string;
  /** The chat label on the entry's own `- Chat:` line, or `''`. */
  chat: string;
  did: string;
  ref: string;
  noRepeat: string;
}

export interface AuthorFile {
  author: WireAuthor;
  /** Repo-relative path, posix. */
  file: string;
  text: string;
  entries: WireEntry[];
}

/** A refusal the helper prints and exits on, never a silent correction. */
export class WireRefusal extends Error {}

export function isWireAuthor(name: string): name is WireAuthor {
  return (WIRE_AUTHORS as readonly string[]).includes(name);
}

/** True when a name is one of the seven people, so a chat label can be refused when it uses one. */
export function isPersonAuthor(name: string): name is PersonAuthor {
  return (PERSON_AUTHORS as readonly string[]).includes(name);
}

/** Resolve a written name to one of the seven people, so a channel without a `chats` file cannot take it. */
export function resolvePerson(name: string): PersonAuthor | null {
  const resolved = resolveAuthor(name);
  return resolved !== null && isPersonAuthor(resolved) ? resolved : null;
}

/** Resolve a written author name to the roster, legacy `Buffy A` / `Buffy B` included. */
export function resolveAuthor(name: string): WireAuthor | null {
  const lowered = name.trim().toLowerCase();
  if (isWireAuthor(lowered)) return lowered;
  return LEGACY_AUTHOR_NAMES[lowered] ?? null;
}

/** `docs/agent/team/wire/bea.md` for `bea`. */
export function authorFilePath(author: WireAuthor): string {
  return `${WIRE_DIR}/${author}.md`;
}

/** The Central time of an instant, as the heading writes it. */
export function centralStamp(at: Date = new Date()): string {
  const parts = Object.fromEntries(CENTRAL.formatToParts(at).map((part) => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute} ${parts.timeZoneName}`;
}

/** True when `Intl` says Central read that label on that instant: date, minute and CST/CDT all agree. */
export function isCentralClock(label: string): boolean {
  const match = CLOCK.exec(label);
  if (!match) return false;
  const [, year, month, day, hour, minute, zone] = match;
  const date = `${year}-${month}-${day}`;
  const offset = zone === 'CST' ? '-06:00' : '-05:00';
  const instant = Date.parse(`${date}T${hour}:${minute}:00${offset}`);
  if (Number.isNaN(instant)) return false;
  return centralStamp(new Date(instant)) === label;
}

/** The file an author joins, header and marker first, so an empty wire is usable. */
export function authorFileTemplate(author: WireAuthor): string {
  if (author === CHAT_AUTHOR) {
    return `# The wire — chats

## PART 1 — FOR HUMANS

This file holds entries written by an agent chat, newest first. It is the only wire file a chat may
write to; a person's file is written only by that person.

To add an entry, run one command and name your chat:

    npm run wire:append -- --author chats --chat "chat id or title" "what I did" "what I claim" "what waits on whom"

Never write in a person's file. A chat label is your own name for your chat, and it may never be a
person's name.

## PART 2 — FOR AI / DEVELOPERS

Append-only. \`npm run wire:append -- --author chats --chat "<label>" …\` is the only accepted write
here, and an entry with no label is refused. The label rides in the heading as
\`— chats (chat: <label>)\` and on its own \`- Chat: <label>\` line. \`INDEX.md\` is generated by
\`npm run wire:index\`, and \`npm run verify:wire-index\` fails when it is stale. Entries go under the
marker, newest first.

${ENTRY_MARKER}
`;
  }
  return `# The wire — ${author}

## PART 1 — FOR HUMANS

This file holds ${author}'s wire entries, newest first. Only ${author} writes here.

To add an entry, run one command. One command appends the entry and rebuilds the index:

    npm run wire:append -- --author ${author} "what I did" "what I claim" "what waits on whom"

Do not edit this file by hand, and never write in another author's file.

## PART 2 — FOR AI / DEVELOPERS

Append-only. ${author} is the only writer: \`npm run wire:append -- --author ${author} …\` refuses
another author's file. \`INDEX.md\` is generated from these files by \`npm run wire:index\`, and
\`npm run verify:wire-index\` fails when it is stale. Entries go under the marker, newest first.

${ENTRY_MARKER}
`;
}

/**
 * Split `### … — bea` into its clock, the author as written and any `(chat: <label>)`; each half may be
 * absent. The chat label is free text, so it is taken from the last parenthetical only.
 */
function parseHeading(heading: string): { clock: string; writtenAuthor: string; signatureChat: string } {
  const cleaned = heading.trim();
  const parts = cleaned.split(/\s+[—–-]\s+/);
  let clock = '';
  let written = '';
  if (parts.length === 1) {
    const leading = /^[—–-]\s+(.+)$/.exec(cleaned);
    if (leading === null) clock = cleaned;
    else written = leading[1].trim();
  } else {
    clock = parts[0].trim();
    written = parts.slice(1).join(' — ').trim();
  }
  const chat = /^(.*?)\s*\(chat:\s*(.*?)\)\s*$/i.exec(written);
  if (chat === null) return { clock, writtenAuthor: written, signatureChat: '' };
  return { clock, writtenAuthor: chat[1].trim(), signatureChat: chat[2].trim() };
}

/** The value of one `- Name:` line in an entry, or `''` when it is absent or empty. */
function field(body: string, name: string): string {
  const pattern = new RegExp(`^- ${name}:[ \\t]*(.*)$`, 'm');
  return (pattern.exec(body)?.[1] ?? '').trim();
}

/** One entry per `###` heading outside a fenced block; its body runs to the next heading. */
export function parseEntries(text: string, file: string): WireEntry[] {
  const entries: WireEntry[] = [];
  let fenced = false;
  // Normalize CRLF so a Windows checkout (or a Windows editor) parses the same entries as LF.
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (FENCE.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    const heading = ENTRY_HEADING.exec(line);
    if (heading === null) continue;
    entries.push({ file, line: index + 1, heading: heading[1].trim(), ...emptyEntry() });
    const { clock, writtenAuthor, signatureChat } = parseHeading(heading[1]);
    const current = entries[entries.length - 1];
    current.clock = clock;
    current.writtenAuthor = writtenAuthor;
    current.signatureChat = signatureChat;
    current.author = resolveAuthor(writtenAuthor);
  }
  for (let index = 0; index < entries.length; index += 1) {
    const start = entries[index].line;
    const end = index + 1 < entries.length ? entries[index + 1].line - 1 : lines.length;
    const body = lines.slice(start, end).join('\n');
    entries[index].did = field(body, 'Did');
    entries[index].ref = field(body, 'Ref');
    entries[index].noRepeat = field(body, 'Do not repeat');
    entries[index].chat = field(body, 'Chat');
  }
  return entries;
}

function emptyEntry(): Omit<WireEntry, 'file' | 'line' | 'heading'> {
  return { clock: '', author: null, writtenAuthor: '', signatureChat: '', chat: '', did: '', ref: '', noRepeat: '' };
}

/** Flatten to one line; a pipe cannot break a Markdown table cell. */
function flattenLine(text: string): string {
  const flattened = text.replace(/\s*\n\s*/g, ' ').replace(/\s+/g, ' ').trim();
  return flattened.replace(/\|/g, '/').replace(/`/g, '');
}

/** One line, for an index cell: the table needs a short gist, so this is the one cap kept. */
export function oneLine(text: string, max = 200): string {
  const plain = flattenLine(text);
  return plain.length <= max ? plain : `${plain.slice(0, max - 1).trimEnd()}…`;
}

/** One wire entry field, flattened to one line and never shortened: a record loses no words. */
export function entryLine(text: string): string {
  return flattenLine(text);
}

/**
 * Read every author file under `root`. A missing author file and a file that is not on the roster are
 * problems, not silence: the index cannot list a file that is gone, and a sixth file is an author
 * nobody declared.
 */
export function readAuthorFiles(
  root: string = process.cwd(),
  wireDir: string = WIRE_DIR
): {
  files: AuthorFile[];
  problems: string[];
} {
  const problems: string[] = [];
  const files: AuthorFile[] = [];
  const directory = path.join(root, wireDir);
  if (!fs.existsSync(directory)) {
    return {
      files,
      problems: [`${wireDir}/ is missing — each author needs its own file there; restore it from git`],
    };
  }
  for (const author of WIRE_AUTHORS) {
    const file = `${wireDir}/${author}.md`;
    const absolute = path.join(root, file);
    if (!fs.existsSync(absolute)) {
      problems.push(`${file} is missing — every author on the roster has a file; restore it from git, then run npm run wire:index`);
      continue;
    }
    const text = fs.readFileSync(absolute, 'utf8');
    files.push({ author, file, text, entries: parseEntries(text, file) });
  }
  const known = new Set(WIRE_AUTHORS.map((author) => `${author}.md`));
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (entry.name === 'INDEX.md' || known.has(entry.name)) continue;
    problems.push(
      `${wireDir}/${entry.name} is not an author file — the roster is ${WIRE_AUTHORS.join(', ')}; delete it or move its entries into yours`
    );
  }
  return { files, problems };
}

/**
 * The problems in the entries themselves. `verify:wire` prints these; the index gate only cares that
 * the page matches the files.
 */
export function entryProblems(files: AuthorFile[], wireDir: string = WIRE_DIR): string[] {
  const problems: string[] = [];
  for (const file of files) {
    for (const entry of file.entries) {
      const at = `${entry.file}:${entry.line} entry "${entry.writtenAuthor || entry.heading}"`;
      if (!CLOCK.test(entry.clock)) {
        problems.push(`${at} is missing its time (heading must read "### YYYY-MM-DD HH:MM CST|CDT — ${file.author}")`);
      } else if (!isCentralClock(entry.clock)) {
        problems.push(`${at} has a clock that America/Chicago never reads ("${entry.clock}") — check the date, the time and CST versus CDT`);
      }
      if (entry.writtenAuthor === '') {
        problems.push(`${at} is missing its author (end the heading with "— ${file.author}")`);
      } else if (entry.author === null) {
        problems.push(`${at} names the author "${entry.writtenAuthor}" — write one of ${WIRE_AUTHORS.join(', ')}`);
      } else if (entry.author !== file.author) {
        problems.push(
          `${at} was written by ${entry.author} but sits in ${file.file}; only ${file.author} writes there — move the entry to ${wireDir}/${entry.author}.md`
        );
      }
      for (const label of new Set([entry.signatureChat, entry.chat].filter((value) => value !== ''))) {
        if (isPersonAuthor(label.toLowerCase())) {
          problems.push(
            `${at} carries the chat label "${label}", which is a person's name — a chat label is a chat id, a chat title or both, never a person`
          );
        }
      }
      if (entry.signatureChat !== '' && entry.chat !== '' && entry.signatureChat !== entry.chat) {
        problems.push(
          `${at} signs the chat "${entry.signatureChat}" in its heading but "${entry.chat}" on its Chat: line — both must say the same thing`
        );
      }
      if (file.author === CHAT_AUTHOR) {
        if (entry.signatureChat === '') {
          problems.push(`${at} is in ${file.file} with no chat label — sign the heading "— ${CHAT_AUTHOR} (chat: <label>)"`);
        }
        if (entry.chat === '') {
          problems.push(`${at} is in ${file.file} with no chat label of its own — add "- Chat: <label>"`);
        }
      }
      if (entry.did === '') problems.push(`${at} is missing the gist (add "- Did: ...")`);
      if (entry.ref === '') problems.push(`${at} is missing what it claims (add "- Ref: commit <sha>, chat <name> or plan <file>")`);
      if (entry.noRepeat === '') problems.push(`${at} is missing what waits on whom (add "- Do not repeat: ...")`);
    }
  }
  return problems;
}

/**
 * The day the base-and-direction rule took effect.
 *
 * Ledger row C1 landed the rule on 2026-12-15. An entry written before that day is history: it is
 * listed as legacy so a reader can see what the older numbers were, and it is never failed. From this
 * day on, an entry that quotes a size names the build it was measured on and the direction it is.
 * The date is the rule's own date, not a moving window, so the legacy list can only shrink.
 */
export const SIZE_BASE_RULE_DATE = '2026-12-15';

/**
 * A size somebody could act on: `382,028 B`, `372 KiB`, `4,439 KiB`, `12 MB`.
 *
 * The unit needs a space before it on purpose: `1B` in prose is a label or a typo, not a measurement,
 * and a rule that fires on it teaches a chat to write less plainly than it thinks.
 */
const SIZE_TOKEN = /\b\d[\d,]*(?:\.\d+)?\s(?:KiB|MiB|KB|MB|bytes|B)\b/g;
/** The build's address, said with the word base: "base `/`" or "base `/A3-5/`". */
const BASE_NAMED = /\bbase\b[^.;\n]{0,24}`?\/[\w-]*\/?`?/i;
/** Which build direction the number belongs to. */
const DIRECTION_NAMED = /\b(?:keeper|dev[ -]preview|all[ -]modules|audit build)\b/i;

/** What the size rule found: entries that fail it, and entries written before it. */
export interface WireSizeClaimReport {
  /** A size quoted from the rule's day on with no base or no direction. These fail the gate. */
  problems: string[];
  /** A size quoted before the rule: listed for the reader, never a failure. */
  legacy: string[];
}

/**
 * The wire's base-and-direction rule, applied to the entries one file already holds.
 *
 * A number without its base and its direction is not a number a reader can act on: "372 KiB" is the
 * keeper build's entry chunk, the dev preview's, or neither, and the two have different ceilings. The
 * rule asks for both in the same entry, because the reader may be looking at one line of it.
 *
 * @param entries Entries from `parseEntries`; every entry carries its own file and line
 * @returns failures for entries dated `SIZE_BASE_RULE_DATE` or later, and the earlier ones as legacy
 */
export function sizeClaimReport(entries: readonly WireEntry[]): WireSizeClaimReport {
  const problems: string[] = [];
  const legacy: string[] = [];
  for (const entry of entries) {
    const body = `${entry.did}\n${entry.ref}\n${entry.noRepeat}`;
    SIZE_TOKEN.lastIndex = 0;
    const sizes = [...body.matchAll(SIZE_TOKEN)].map((match) => match[0].trim());
    if (sizes.length === 0) continue;
    const at = `${entry.file}:${entry.line} entry "${entry.heading}"`;
    const written = entry.clock.slice(0, 10);
    if (written !== '' && written < SIZE_BASE_RULE_DATE) {
      legacy.push(
        `${at} predates the base-and-direction rule (from ${SIZE_BASE_RULE_DATE}) and quotes "${sizes[0]}"`
      );
      continue;
    }
    const hasBase = BASE_NAMED.test(body);
    const hasDirection = DIRECTION_NAMED.test(body);
    if (hasBase && hasDirection) continue;
    const missing =
      hasBase && !hasDirection
        ? 'with no direction'
        : !hasBase && hasDirection
          ? 'with no base'
          : 'with no base and no direction';
    problems.push(
      `${at} quotes "${sizes[0]}" ${missing} — name the build (base \`/\` or \`/A3-5/\`) and the direction (keeper, dev preview, all modules)`
    );
  }
  return { problems, legacy };
}

/** The newest entry across every file, or `null` when nobody has written yet. */
export function newestEntry(files: AuthorFile[]): WireEntry | null {
  let newest: WireEntry | null = null;
  for (const file of files) {
    for (const entry of file.entries) {
      if (!isCentralClock(entry.clock)) continue;
      if (newest === null) {
        newest = entry;
        continue;
      }
      const candidate = Date.parse(entry.clock.replace(' CST', ' -06:00').replace(' CDT', ' -05:00'));
      const held = Date.parse(newest.clock.replace(' CST', ' -06:00').replace(' CDT', ' -05:00'));
      if (candidate > held) newest = entry;
    }
  }
  return newest;
}

/** The generated index page: every author file, its newest entry's date and a one-line gist. */
export function renderIndex(files: AuthorFile[]): string {
  const rows = WIRE_AUTHORS.map((author) => {
    const file = files.find((candidate) => candidate.author === author);
    const entries = file?.entries ?? [];
    const newest = entries
      .filter((entry) => isCentralClock(entry.clock))
      .sort(
        (left, right) =>
          Date.parse(right.clock.replace(' CST', ' -06:00').replace(' CDT', ' -05:00')) -
          Date.parse(left.clock.replace(' CST', ' -06:00').replace(' CDT', ' -05:00'))
      )[0];
    const last = newest === undefined ? 'no entries yet' : newest.clock;
    const gist = newest === undefined ? '—' : oneLine(newest.did, 160) || '—';
    return `| [${author}](./${author}.md) | ${last} | ${gist} |`;
  });
  return [
    '# The wire index — generated',
    '',
    '## PART 1 — FOR HUMANS',
    '',
    'This page answers one question: what did each person last write on the wire? Each row names that',
    'person\'s own file, the date and time of its newest entry, and a one-line gist of it.',
    '',
    'Do not edit this page. It is built from the author files by one command, and a check fails when it',
    'disagrees with them.',
    '',
    '## PART 2 — FOR AI / DEVELOPERS',
    '',
    'Generated by `npm run wire:index` from `docs/agent/team/wire/<author>.md`; never hand-edited.',
    '`npm run verify:wire-index` fails when this page is stale, and the fix it names is that same command.',
    '',
    '| Author | Last entry | Gist |',
    '| --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}

/** Rebuild `INDEX.md` from the author files and return the text it wrote. */
export function writeIndex(root: string = process.cwd()): { file: string; text: string } {
  const { files, problems } = readAuthorFiles(root);
  if (problems.length > 0) throw new WireRefusal(problems.join('\n'));
  const text = renderIndex(files);
  const absolute = path.join(root, WIRE_INDEX_PATH);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, text, 'utf8');
  return { file: WIRE_INDEX_PATH, text };
}

/** The gate's whole judgement: the roster is present, the entries are sound, the page matches. */
export function checkWireIndex(root: string = process.cwd()): { problems: string[]; summary: string } {
  const { files, problems } = readAuthorFiles(root);
  if (problems.length > 0) {
    return { problems, summary: '' };
  }
  const absolute = path.join(root, WIRE_INDEX_PATH);
  if (!fs.existsSync(absolute)) {
    return {
      problems: [`${WIRE_INDEX_PATH} is missing — it is generated, so run \`npm run wire:index\``],
      summary: '',
    };
  }
  const onDisk = fs.readFileSync(absolute, 'utf8');
  const expected = renderIndex(files);
  if (onDisk !== expected) {
    const stale = files
      .map((file) => `${file.author} (${file.entries.length})`)
      .join(', ');
    return {
      problems: [
        `${WIRE_INDEX_PATH} does not match the author files — it is stale or was edited by hand; run \`npm run wire:index\` (files read: ${stale})`,
      ],
      summary: '',
    };
  }
  const total = files.reduce((sum, file) => sum + file.entries.length, 0);
  return {
    problems: [],
    summary: `[verify:wire-index] PASS — ${WIRE_INDEX_PATH} matches ${files.length} author file(s) holding ${total} entry(s).`,
  };
}

export interface AppendRequest {
  root?: string;
  /** The author writing. Must be on the roster, lowercase. */
  author: string;
  /** What was measured or done — the gist. */
  did: string;
  /** What it claims: a commit, a chat, a plan. */
  ref: string;
  /** What waits on whom, and what must not be repeated. */
  waits: string;
  /** The instant to sign, for a test; the real clock otherwise. */
  at?: Date;
  /** A file the caller asked for. Refused unless it is this author's own file. */
  file?: string;
  /** The chat's own label (id, title or both). Required for `chats`, optional for a person. */
  chat?: string;
}

/** Normalise a repo-relative path from the command line, for a refusal that names the real target. */
function normaliseRelative(root: string, named: string): string {
  return path.relative(root, path.resolve(root, named)).split(path.sep).join('/');
}

/**
 * Append one entry to one author's own file, then rebuild the index. A refusal throws
 * `WireRefusal` and writes nothing, so the caller can print it and exit 1.
 */
export function appendWireEntry(request: AppendRequest): { file: string; count: number } {
  const root = request.root ?? process.cwd();
  const authorName = request.author.trim().toLowerCase();
  if (!isWireAuthor(authorName)) {
    const resolved = resolveAuthor(authorName);
    throw new WireRefusal(
      resolved === null
        ? `"${request.author}" is not on the wire roster — write --author ${WIRE_AUTHORS.join(', ')}`
        : `"${request.author}" signs as ${resolved} now — write --author ${resolved}`
    );
  }
  const author: WireAuthor = authorName;
  const chatLabel = (request.chat ?? '').replace(/\s+/g, ' ').trim();
  if (chatLabel.length > 120) {
    throw new WireRefusal('the chat label is too long — a chat id or title in 120 characters or fewer');
  }
  if (isPersonAuthor(chatLabel.toLowerCase())) {
    throw new WireRefusal(
      `"--chat ${chatLabel}" is a person's name — a chat signs its own label (a chat id, a chat title or both), never a person; only ${chatLabel.toLowerCase()} writes --author ${chatLabel.toLowerCase()}`
    );
  }
  if (author === CHAT_AUTHOR && chatLabel === '') {
    throw new WireRefusal(
      `--author ${CHAT_AUTHOR} needs --chat <label> — an entry in ${authorFilePath(CHAT_AUTHOR)} must say which chat wrote it`
    );
  }
  const own = authorFilePath(author);
  if (request.file !== undefined && normaliseRelative(root, request.file) !== own) {
    const named = normaliseRelative(root, request.file);
    const owner = resolveAuthor(path.basename(named, '.md'));
    throw new WireRefusal(
      `${author} writes only to ${own}; ${named} ${owner === null ? 'is not an author file' : `belongs to ${owner}`}`
    );
  }
  for (const [name, value] of [
    ['gist', request.did],
    ['claim', request.ref],
    ['what waits on whom', request.waits],
  ] as const) {
    if (value.trim() === '') throw new WireRefusal(`the ${name} is empty — an entry needs all three parts to be useful`);
  }
  const absolute = path.join(root, own);
  const text = fs.existsSync(absolute) ? fs.readFileSync(absolute, 'utf8') : authorFileTemplate(author);
  const lines = text.split('\n');
  const marker = lines.indexOf(ENTRY_MARKER);
  if (marker === -1) {
    throw new WireRefusal(`${own} has no ${ENTRY_MARKER} line, so an entry cannot be placed without guessing`);
  }
  const block = [
    '',
    `### ${centralStamp(request.at)} — ${author}${chatLabel === '' ? '' : ` (chat: ${chatLabel})`}`,
    '',
    `- Did: ${entryLine(request.did)}`,
    `- Ref: ${entryLine(request.ref)}`,
    `- Do not repeat: ${entryLine(request.waits)}`,
    ...(chatLabel === '' ? [] : [`- Chat: ${chatLabel}`]),
  ];
  lines.splice(marker + 1, 0, ...block);
  fs.writeFileSync(absolute, lines.join('\n'), 'utf8');
  writeIndex(root);
  const count = parseEntries(lines.join('\n'), own).length;
  return { file: own, count };
}
