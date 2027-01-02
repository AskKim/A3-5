# Doc claims — a page that names something the tree does not have

## PART 1 — FOR HUMANS

On 2026-12-13 the decisions ledger, the `moduleHiderIds.ts` header and the
`verify-dev-preview-admin` pass line all promised an Admin "Storage Stress" page. That page was in an unmerged pull request at the time (PR #27); it landed on 2026-12-13 in
`src/components/StorageStressPage.tsx` and opens from the Admin room. Nothing caught it: every gate reads text, and no gate asked whether
the text names something real. It took a browser, a missing page and a person looking.

On 2026-12-26 commit `78c9839bf` pruned that check: `npm run check:doc-claims`, its runner
`scripts/check-doc-claims.ts` and its test `src/app/__tests__/docClaims.test.ts` are no longer in the
tree. `scripts/lib/doc-claims.ts` remains, with no runner and no importer. The paragraphs below
describe what the removed check did and why it was never a gate.

It asked that question of the docs and of the lines containing `console.log(` in the checks. It
printed one line per claim it could not back — the file, the line, the thing named and what is wrong —
and exited non-zero when it found any. On the tree that added it (2026-12-13 `9acc93e11`) it found two, and both were true: the
then-named `COVERAGE_DARK_LINES.md` (now `docs/agent/rules/COVERAGE.md`) dated the removed
`src/domain/importers/pedigreeImportCore.ts`, and the then-named
`SWEEP_ALREADY_RULED_OUT.md` (now `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md`) told a reader to run `npm run regen:entries`, which
`package.json` does not define. Both were fixed the same day in `517c906d1`; the pages now live at
`docs/agent/rules/COVERAGE.md` and `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md`.

**It was not in the gates, and it should stay out.** A text check cannot tell a real sentence from a
quoted one, from an example, or from a note about what used to be true. As a gate it would fail a
correct page that quotes a lie, and it would teach every agent to write less rather than truer. It was
a report a person or a chat ran after a sweep, a rename or a deleted screen.

What it could not see: a claim in a Word file, an image, a page on the live site, a commit message, a
GitHub issue or a chat; a name that is spelled right but describes the wrong thing; a true path whose
page is empty; a route that exists but opens the wrong screen. It also could not see a promise written
without one of the four shapes below — plain prose that says "we have a page for that" without naming
it is invisible to it.

## PART 2 — FOR AI / DEVELOPERS

The removed check ran as `npm run check:doc-claims` → `scripts/check-doc-claims.ts`, with the rules in
`scripts/lib/doc-claims.ts` and their test in `src/app/__tests__/docClaims.test.ts`. The npm script,
the runner and the test were removed in `78c9839bf`; `scripts/lib/doc-claims.ts` remains, unused.
The tables and list below describe what that check read and skipped.

| It read | Why |
| --- | --- |
| `docs/**/*.md`, minus `docs/plans/`, `docs/archive/` and `docs/specs/` (the `V4_CONCEPT_*` proposals and the product specs; `docs/specs/` has since moved out of the tree) | The pages readers act on. A plan describes work not done, and a spec page states a proposal or a product plan, not a current promise. |
| Top-level `*.md` | `README.md`, `AGENTS.md`, `ROADMAP.md` carry the same promises. |
| The first 40 lines of every `scripts/**` and `src/**` `.ts`/`.tsx` code file (test files skipped) | That is where the `moduleHiderIds` lie was written. |
| Every line containing `console.log(` in `scripts/` and `src/` (only that line is read; a message on the next line of a multi-line call is not, and the `verify-dev-preview-admin` PASS text sits there today) | That is where the `verify-dev-preview-admin` lie was printed. |
| `package.json`, the route names and slugs, and all of `src/` | The evidence a claim is checked against. |

Four claim shapes, checked only when the sentence said the thing was there:

| Shape | Fails when |
| --- | --- |
| A path in backticks, under a tree the repo keeps (`docs/`, `src/`, `scripts/`, `public/`, `prompts/`, `android-wrapper/`, `.github/`) | It resolves from the citing file's folder, the root, or by file name nowhere. |
| `npm run <name>` | No script has that name or an unambiguous prefix of it. |
| `?route=<name>` on a line that says a link opens, loads or goes somewhere (words such as open, load, goes, takes, arrives, starts or deep-link) | The name was not one the app opened. |
| "the `<Name>` page/screen/tab/panel/tool/view" | `src/` never mentioned the name, the name was not a single generic page word such as Admin, Settings or Storage, and its first two words did not appear in `src/` — outside the sentences that say it is absent. |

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

Proof in both directions: `docClaims.test.ts` named all four shapes and the absence, context, archive,
output and plan skips. On the tree that added the command it reported the two findings above; on
2026-12-17 it reported 27 path claims in 1389 sources, all left behind by pages that moved out of the
tree.

```text
The Storage Stress page lives in `src/components/StorageStressPage.tsx`, a full-page view inside `src/components/AdminScreen.tsx` opened from Admin → Storage Stress; no `scripts/verify-storage-stress.ts` or `npm run verify:storage-stress` exists in the tree today.
```

Run such a check after a rename, a deleted screen or a doc sweep.
