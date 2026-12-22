import { describe, expect, it } from "vitest";

import {
  listedEntries,
  structureProblems,
  type StructureInput,
} from "../../../scripts/verify-structure";

/**
 * `npm run verify:docs` runs this check, which compares `.github/structure.txt` with the files on disk in both
 * directions. The rule set is `structureProblems`, a pure function, so these cases build a tiny map
 * and a tiny disk instead of reading the real `.github/` folder. Each one pins a failure the real
 * tree has hit or could hit: a file the map hides, a line a deleted file left behind, and a new
 * directive file under `.github/instructions/`.
 */

const MAP = [
  "Tree/",
  "├── .github/",
  "│   ├── instructions/                      <-- Copilot path-scoped instruction files",
  "│   │   ├── android-wrapper.instructions.md",
  "│   │   └── engine-and-features.instructions.md",
  "│   ├── workflows/                      <-- Workflows",
  "│   │   ├── ci.yml",
  "│   │   └── release.yml",
  "│   ├── dependabot.yml",
  "│   └── structure.txt",
  "└── src/",
].join("\n");

const disk = (overrides: Partial<StructureInput> = {}): StructureInput => {
  const input: StructureInput = {
    githubFiles: ["dependabot.yml", "structure.txt"],
    workflowFiles: ["ci.yml", "release.yml"],
    instructionFiles: [
      "android-wrapper.instructions.md",
      "engine-and-features.instructions.md",
    ],
    exists: () => false,
    ...overrides,
  };
  // The probe follows the same lists, so a file removed from a list is gone from disk too.
  input.exists = (relativePath) =>
    [
      ".github",
      ".github/workflows",
      ".github/instructions",
      ...input.githubFiles.map((n) => `.github/${n}`),
      ...input.workflowFiles.map((n) => `.github/workflows/${n}`),
      ...input.instructionFiles.map((n) => `.github/instructions/${n}`),
    ].includes(relativePath);
  return input;
};

describe("structureProblems", () => {
  it("passes a map that matches the disk", () => {
    expect(structureProblems(MAP, disk())).toEqual({ missing: [], stale: [] });
  });

  it("fails a real file that has no tree line", () => {
    const report = structureProblems(
      MAP,
      disk({ workflowFiles: ["ci.yml", "release.yml", "audit.yml"] }),
    );
    expect(report.missing).toEqual([".github/workflows/audit.yml"]);
    expect(report.stale).toEqual([]);
  });

  it("fails a tree line under .github/ that names a deleted file", () => {
    const report = structureProblems(MAP, disk({ workflowFiles: ["ci.yml"] }));
    expect(report.missing).toEqual([]);
    expect(report.stale).toEqual([".github/workflows/release.yml"]);
  });

  it("fails a file added under .github/instructions/ with no tree line", () => {
    const report = structureProblems(
      MAP,
      disk({
        instructionFiles: [
          "android-wrapper.instructions.md",
          "engine-and-features.instructions.md",
          "export-rules.instructions.md",
        ],
      }),
    );
    expect(report.missing).toEqual([
      ".github/instructions/export-rules.instructions.md",
    ]);
  });

  it("fails a stale instruction folder line and keeps the trailing slash", () => {
    const report = structureProblems(
      MAP.replace("│   ├── workflows/", "│   ├── gone/"),
      disk(),
    );
    expect(report.stale).toContain(".github/gone/");
  });

  it("reads only tree lines, so a note in the prose cannot satisfy a file", () => {
    const map = `Mentioning .github/workflows/audit.yml here must not count.\n${MAP}`;
    const report = structureProblems(
      map,
      disk({ workflowFiles: ["ci.yml", "release.yml", "audit.yml"] }),
    );
    expect(report.missing).toEqual([".github/workflows/audit.yml"]);
  });

  it("resolves nesting, so an instruction file is not matched by a same-named workflow", () => {
    const entries = listedEntries(MAP);
    expect(
      entries.find((entry) => entry.name === "android-wrapper.instructions.md")
        ?.relativePath,
    ).toBe(".github/instructions/android-wrapper.instructions.md");
    expect(
      entries.find((entry) => entry.name === "src")?.relativePath,
    ).toBeNull();
  });
});
