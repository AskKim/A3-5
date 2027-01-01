SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Narrow the docs-only CI shortcut — ready patch (not applied)

**Status:** Ready for Kim's decision. `.github/workflows/ci.yml` is not changed by this page.
**Last-Edited Timestamp:** 2027-01-01

## PART 1 — FOR HUMANS

The CI workflow calls a diff docs-only when every changed file matches its path check. Today that
check accepts any file under `docs/`, any file under `.cursor/` or `.roo/`, every root-level Markdown
file, and four exact rule files. A docs-only diff skips both heavy jobs, `Test, Typecheck & Build`
and `Build & Size Checks`.

This page proposes a narrower rule: count only real Markdown files under `docs/` and the four exact
rule files `.github/copilot-instructions.md`, `.windsurfrules`, `.clinerules`, and `.roorules`. The
two heavy jobs still skip for that narrower docs-only diff. A new small job, `Docs & Secret Checks`,
runs the docs, live-docs, knowledge-base, agent-config, and secret checks instead. Kim must approve
the rule and the new job before anyone edits `.github/workflows/ci.yml`. The job exists only in this
proposal, not in CI today.

`verify:live-docs` is a local-only check today: it is not in `.github/workflows/ci.yml` or
`scripts/gates.json`. That is why five unlisted pages sat on main until a manual sweep found them.

### The literal path globs

- `docs/**/*.md` (includes `docs/*.md`)
- `.github/copilot-instructions.md`
- `.windsurfrules`
- `.clinerules`
- `.roorules`

Nothing else counts as docs-only. A file under `docs/` with another extension, a file under
`.cursor/` or `.roo/`, and a root-level `.md` file all trigger the full `verify` and `build-size`
jobs.

### What current paths count today

On main `73cccc40107fb0a724262d6001d3cee5eca897ce`, 184 tracked files match today's rule.

- **Still docs-only after narrowing:** 131 files — 127 Markdown files under `docs/` (`docs/**/*.md`)
  plus the four exact rule files listed above.
- **Would no longer be docs-only (53 files):**
  - `.cursor/` — 3 files: `rules/android-wrapper.mdc`, `rules/engine-and-features.mdc`,
    `rules/project.mdc`.
  - `.roo/` — 1 file: `rules/project.md`.
  - Root Markdown — 15 files: `AGENTS.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, `CLAUDE.md`,
    `CONTRIBUTING.md`, `EXTRACTION_INVENTORY.md`, `FREEBUFF.md`, `GEMINI.md`, `HUMAN_QUEUE.md`,
    `KNOWLEDGE_BASE.md`, `MODULES.md`, `README.md`, `ROADMAP.md`, `SECURITY.md`,
    `THIRD_PARTY_NOTICES.md`.
  - Non-Markdown under `docs/` — 34 files: 21 JSON (including `docs/agent/known-red-tests.json`,
    `docs/decisions/decisions.json`, `docs/preflight-state.json`, and fixture JSON), 8 CSV, 2 XPEDX,
    1 ICS, 1 YAML, and 1 TXT. No `.html` file sits under `docs/` on this main; any future
    `docs/**/*.html` would also be excluded.

## PART 2 — FOR AI / DEVELOPERS

### Rule and skipped jobs

The proposed classifier accepts a changed path only when it matches one of the literal globs above.
The implementation is one condition for `docs/` Markdown plus the four exact rule paths.

When the diff is docs-only under that rule:

- `verify` (`Test, Typecheck & Build`) stays skipped.
- `build-size` (`Build & Size Checks`) stays skipped.
- `changes` still runs and classifies the diff.
- `schema-guard` still runs and returns without a schema-trigger check.
- The new `docs-checks` job runs only when `needs.changes.outputs.docs_only == 'true'`.

### New small job commands

`Docs & Secret Checks` checks out the repo, sets up Node from `.nvmrc`, runs `npm ci`, then runs:

```bash
npm run verify:docs
npm run verify:live-docs
npm run verify:knowledge-base
npm run verify:agent-config
npm run verify:secret-scan
```

`verify:docs` covers the repo map, licence terms, rule duplication, and the agent-rules check.
`verify:live-docs` checks that every page under `docs/` is named on `docs/agent/LIVE_DOCS.txt`. Adding
this check makes the new job a few seconds longer. The new job exists only in this proposal and does
not run in CI today. The job does not install Chromium, build the app, run the unit suite, or run size
checks.

### CI minutes cost

- **Keep the shortcut as is:** 0 extra minutes; docs-only pushes finish in about 2–7 minutes versus
  8–16 minutes for full runs, and the skipped checks stay uncovered.
- **Narrow it as proposed:** about 1–3 extra runner minutes per docs-only push for `npm ci` plus the
  five commands above (adding `verify:live-docs` adds only a few seconds); full runs stay 8–16 minutes
  and docs-only runs stay far below full runs.
- **Remove it:** every docs-only push runs the full `verify` and `build-size` jobs, about 8–16
  minutes each and about 6–10 extra minutes per docs-only push versus today.

### Proposed patch to `.github/workflows/ci.yml` (quoted, not applied)

```diff
diff --git a/.github/workflows/ci.yml b/.github/workflows/ci.yml
--- a/.github/workflows/ci.yml
+++ b/.github/workflows/ci.yml
@@ -8,7 +8,8 @@
 #   schema paths in `schema-guard` below. `changes` classifies the diff; `verify` is the cheap gates
 #   and unit suite, `build-size` is the build and every size ceiling, with no `needs:` between them,
 #   so a red gate can never skip a size check (see the comment on `build-size`). A docs-only diff
-#   skips both heavy jobs at job level, so their check names still report as `skipped`.
+#   skips both heavy jobs at job level, so their check names still report as `skipped`; it runs the
+#   small `docs-checks` job instead for docs, live-docs, knowledge-base, agent-config and secret checks.
 
 name: CI
 
@@ -103,10 +104,9 @@
               const isDocsPath = (raw) => {
                 const p = raw.replace(/\\/g, "/").replace(/^\.\//, "");
                 if (p === "") return false;
-                if (p.startsWith("docs/")) return true;
-                if (p.startsWith(".cursor/") || p.startsWith(".roo/")) return true;
+                if (p.startsWith("docs/") && p.endsWith(".md")) return true;
                 if ([".windsurfrules", ".clinerules", ".roorules", ".github/copilot-instructions.md"].includes(p)) return true;
-                return !p.includes("/") && p.endsWith(".md");
+                return false;
               };
               process.exit(files.length > 0 && files.every(isDocsPath) ? 0 : 1);
             '; then
@@ -379,6 +379,38 @@
           NODE_ENV: production
         run: npm run verify:bundle-budget
 
+  # Docs-only diffs skip the two heavy jobs, so this small job still checks the docs, live docs,
+  # knowledge base, generated agent rules and secret scan before a docs-only change can pass.
+  docs-checks:
+    name: Docs & Secret Checks
+    needs: changes
+    if: needs.changes.outputs.docs_only == 'true'
+    runs-on: ubuntu-latest
+    timeout-minutes: 10
+
+    steps:
+      - name: Checkout repository
+        uses: actions/checkout@v7
+        with:
+          submodules: recursive
+
+      - name: Set up Node.js
+        uses: actions/setup-node@v7
+        with:
+          node-version-file: .nvmrc
+          cache: npm
+
+      - name: Install dependencies
+        run: npm ci
+
+      - name: Verify docs, live docs, knowledge base, agent config and secrets
+        run: |
+          npm run verify:docs
+          npm run verify:live-docs
+          npm run verify:knowledge-base
+          npm run verify:agent-config
+          npm run verify:secret-scan
+
   # Storage-schema guard: fails if storage schema files change without a SQLITE_SCHEMA_VERSION bump.
   schema-guard:
     uses: ./.github/workflows/reusable-schema-guard.yml
```
