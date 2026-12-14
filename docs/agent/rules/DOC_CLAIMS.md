# Doc claims — a page that names something the tree does not have

## PART 1 — FOR HUMANS

On 2026-12-13 the decisions ledger, the `moduleHiderIds.ts` header and the
`verify-dev-preview-admin` pass line all promised an Admin "Storage Stress" page. That page lives
only in an unmerged pull request. Nothing caught it: every gate reads text, and no gate asked whether
the text names something real. It took a browser, a missing page and a person looking.

This command asks that question of the docs and of the checks' own pass lines:

```bash
npm run check:doc-claims
```

It prints one line per claim it cannot back — the file, the line, the thing named and what is wrong —
and exits non-zero when it finds any. On the tree that added this command it finds two, and both are
true: `docs/agent/rules/COVERAGE.md` still names `src/domain/importers/pedigreeImportCore.ts`,
which the cold-store rename removed, and `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` tells a reader to run
`npm run regen:entries`, which `package.json` does not define. They are plan rows, not fixes here.

**It is not in the gates, and it should stay out.** A text check cannot tell a real sentence from a
quoted one, from an example, or from a note about what used to be true. As a gate it would fail a
correct page that quotes a lie, and it would teach every agent to write less rather than truer. It is
a report a person or a chat runs after a sweep, a rename or a deleted screen.

What it cannot see: a claim in a Word file, an image, a page on the live site, a commit message, a
GitHub issue or a chat; a name that is spelled right but describes the wrong thing; a true path whose
page is empty; a route that exists but opens the wrong screen. It also cannot see a promise written
without one of the four shapes below — plain prose that says "we have a page for that" without naming
it is invisible to it.

## PART 2 — FOR AI / DEVELOPERS

`npm run check:doc-claims` → `scripts/check-doc-claims.ts`, with the rules in
`scripts/lib/doc-claims.ts` and their test in `src/app/__tests__/docClaims.test.ts`.

| It reads | Why |
| --- | --- |
| `docs/**/*.md`, minus `docs/plans/`, `docs/archive/` and the `V4_CONCEPT_*` proposal set | The pages readers act on. A plan describes work not done, an archive is superseded, and the V4 set says in its header that it carries proposals, not decisions. |
| Top-level `*.md` | `README.md`, `AGENTS.md`, `ROADMAP.md` carry the same promises. |
| The header comment of every `scripts/**` and `src/**` code file | That is where the `moduleHiderIds` lie was written. |
| Every `console.log(` line in `scripts/` and `src/` | That is where the `verify-dev-preview-admin` lie was printed. |
| `package.json`, the route names and slugs, and all of `src/` | The evidence a claim is checked against. |

Four claim shapes, checked only when the sentence says the thing is there:

| Shape | Fails when |
| --- | --- |
| A path in backticks, under a tree the repo keeps (`docs/`, `src/`, `scripts/`, `public/`, `prompts/`, `android-wrapper/`, `.github/`) | It resolves from the citing file's folder, the root, or by file name nowhere. |
| `npm run <name>` | No script has that name or an unambiguous prefix of it. |
| `?route=<name>` on a line that says a link opens, loads or goes somewhere | The name is not one the app opens. |
| "the `<Name>` page/screen/tab/panel/tool/view" | `src/` never mentions the name, outside the sentences that say it is absent. |

Every skip exists to keep a false alarm out, because a false alarm costs more than a miss:

- a sentence that says the thing is absent — "not in this tree", "does not exist", "planned",
  "removed", "lives in an unmerged pull request", "was", "lands on" (a refused link) — is skipped;
  that sentence is the correction;
- the paragraph or table row around a line is read too, so a correction on the next line counts;
- an output or scratch path (`dist/sw.js`, `diagnostics/support-report.txt`) is skipped: the repo
  writes it, it does not own it;
- `docs/plans/` targets are skipped: a plan is deleted in the run that finishes it, so citing one is
  a record, not a promise;
- a test file is not read at all: it names fixtures and renamed paths on purpose;
- the lines that say a thing is absent are left out of the evidence, so "the Storage Stress page is
  not in this tree" cannot become proof that the page exists.

A fenced code block is skipped: it holds a command to copy or a sentence quoted to show what a lie
looks like, not a promise the page makes.

Proof in both directions: on a scratch copy of the tree with one invented sentence added, it fails
with all four shapes named; on the real tree it reports only the two true findings above.

```text
The Storage Stress page opens at `?route=storage-stress` and is held by `scripts/verify-storage-stress.ts` with `npm run verify:storage-stress`.
```

Run it after a rename, a deleted screen or a doc sweep.
