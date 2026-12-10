/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fails when `.github/structure.txt` and the real tree disagree. A file in
 * `.github/`, `.github/workflows/` or `.github/instructions/` with no line in the map is an error,
 * and so is a map line that names a `.github/` file or folder that no longer exists. A map that
 * hides a file, or points at a deleted one, sends the next reader to the wrong place.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Structure-map freshness gate (`scripts/verify-structure.ts`).
 *
 * `.github/structure.txt` is hand-maintained. Nothing read it, so it drifted: it listed ten
 * workflows and no `.github/repo-health.json` while the tree held forty-two and the file existed,
 * and the omission only surfaced when a reader compared the two by hand. This gate compares both
 * directions on every run.
 *
 * The comparison reads the tree's own lines: a line is a map entry only when it carries a `├──`
 * or `└──` marker, and the entry's name is the first token after that marker, with any trailing
 * ` <--` note removed. So prose above and below the tree cannot satisfy a file by mentioning it.
 * Nesting comes from the marker prefix (four characters per level), so each entry resolves to a
 * real path and a directory's name is not matched against a file somewhere else.
 *
 * What it checks:
 *   - every file directly in `.github/` (the map's own `structure.txt` included);
 *   - every file in `.github/workflows/` and `.github/instructions/`;
 *   - every map entry that resolves under `.github/` — file or folder — still exists on disk.
 *
 * Folders are checked only where the map lists one under `.github/` (`.github/workflows/` and
 * `.github/instructions/`). A missing folder is a stale line too: renaming a folder leaves the map
 * pointing at a path a reader cannot open.
 *
 * `structureProblems` is the whole rule set as a pure function: the map text, the file names on
 * disk, and an `exists` probe. `src/domain/__tests__/verifyStructure.test.ts` drives it with made-up
 * trees, so the rules are pinned without reading the real `.github/` folder.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = process.cwd();
const GITHUB_DIR = path.join(ROOT, ".github");
const WORKFLOWS_DIR = path.join(GITHUB_DIR, "workflows");
const INSTRUCTIONS_DIR = path.join(GITHUB_DIR, "instructions");
const STRUCTURE_PATH = path.join(GITHUB_DIR, "structure.txt");

/** One map line that carries a tree marker, resolved through its nesting level. */
export interface MapEntry {
  /** Name as written in the map, with any trailing `/` removed. */
  name: string;
  /** Whether the map wrote it with a trailing `/`. */
  isFolder: boolean;
  /** Path relative to the repository root, or `null` when the entry sits outside `.github/`. */
  relativePath: string | null;
}

/** File names in the three checked folders, and a probe for a map entry's path. */
export interface StructureInput {
  githubFiles: string[];
  workflowFiles: string[];
  instructionFiles: string[];
  exists: (relativePath: string) => boolean;
}

/** The two ways the map can be wrong, each labelled the way a reader opens the file. */
export interface StructureReport {
  /** Real files with no tree line. */
  missing: string[];
  /** Tree lines under `.github/` that name nothing on disk. */
  stale: string[];
}

/** One entry per map line that carries a tree marker, resolved through its nesting level. */
export function listedEntries(text: string): MapEntry[] {
  const entries: MapEntry[] = [];
  const stack: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const marker = /^([│ ]*)[├└]── (.*)$/.exec(line);
    if (!marker) continue;
    const depth = marker[1].length / 4;
    const raw = marker[2]
      .replace(/\s*<--.*$/, "")
      .split(/\s+/)[0]
      .trim();
    if (raw === "") continue;
    const isFolder = raw.endsWith("/");
    const name = isFolder ? raw.slice(0, -1) : raw;
    stack.length = depth;
    const parents = stack.slice(0, depth);
    const relativePath = [...parents, name].join("/");
    stack.push(name);
    entries.push({
      name,
      isFolder,
      relativePath:
        relativePath === ".github" || relativePath.startsWith(".github/")
          ? relativePath
          : null,
    });
  }
  return entries;
}

/** Both directions of the comparison, as data. */
export function structureProblems(
  mapText: string,
  input: StructureInput,
): StructureReport {
  const entries = listedEntries(mapText);
  const listedNames = new Set(entries.map((entry) => entry.name));
  const expected = [
    ...input.githubFiles.map((name) => `.github/${name}`),
    ...input.workflowFiles.map((name) => `.github/workflows/${name}`),
    ...input.instructionFiles.map((name) => `.github/instructions/${name}`),
  ];

  return {
    missing: expected.filter(
      (label) => !listedNames.has(label.split("/").pop() ?? label),
    ),
    stale: entries
      .filter(
        (entry) =>
          entry.relativePath !== null && !input.exists(entry.relativePath),
      )
      .map((entry) => `${entry.relativePath}${entry.isFolder ? "/" : ""}`),
  };
}

/** Every regular file in one directory, sorted. */
function filesIn(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();
}

function main(): void {
  if (!fs.existsSync(STRUCTURE_PATH)) {
    console.error(
      "[verify:structure] FAIL — .github/structure.txt is missing.",
    );
    process.exit(1);
  }

  const report = structureProblems(fs.readFileSync(STRUCTURE_PATH, "utf8"), {
    githubFiles: filesIn(GITHUB_DIR),
    workflowFiles: filesIn(WORKFLOWS_DIR),
    instructionFiles: filesIn(INSTRUCTIONS_DIR),
    exists: (relativePath) => fs.existsSync(path.join(ROOT, relativePath)),
  });
  const checked = report.missing.length;

  if (report.stale.length === 0 && report.missing.length === 0) {
    const count =
      filesIn(GITHUB_DIR).length +
      filesIn(WORKFLOWS_DIR).length +
      filesIn(INSTRUCTIONS_DIR).length;
    console.log(
      `[verify:structure] PASS — .github/structure.txt names all ${count} file(s) in .github/, .github/workflows/ and .github/instructions/, and every .github/ entry in it exists.`,
    );
    process.exit(0);
  }

  if (report.missing.length > 0) {
    console.error(
      `[verify:structure] FAIL — .github/structure.txt does not name ${report.missing.length} file(s) that exist:`,
    );
    for (const label of report.missing) console.error(`  - ${label}`);
    console.error(
      "\nAdd a tree line for each one under `.github/`, `.github/workflows/` or `.github/instructions/`.\n",
    );
  }
  if (report.stale.length > 0) {
    console.error(
      `[verify:structure] FAIL — .github/structure.txt names ${report.stale.length} .github/ ${report.stale.length === 1 ? "entry" : "entries"} that no longer exist:`,
    );
    for (const label of report.stale) console.error(`  - ${label}`);
    console.error(
      "\nDelete the stale tree line, or restore the file it names.\n",
    );
  }
  console.error(
    `[verify:structure] ${checked} missing, ${report.stale.length} stale.`,
  );
  process.exit(1);
}

if (
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
