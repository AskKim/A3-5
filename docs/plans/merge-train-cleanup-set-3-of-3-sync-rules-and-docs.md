# Merge Train Cleanup Set — Part 3 of 3: Sync Agent Rules, Docs, Generated Carriers & Decision Ledger

- **Set:** `merge-train-cleanup` (Part 3 of 3)
- **Order:** Run **third** (only after Part 1 and Part 2 have landed on `main`).
- **Previous in set:** `docs/plans/merge-train-cleanup-set-2-of-3-retire-legacy-hooks.md`

---

## Prompt (copy/paste)

```text
TASK: Align `AGENTS.md`, agent reference docs, generated platform carriers, and `docs/decisions/decisions.json` with the simplified Merge Train landing workflow.

PRECONDITION: Parts 1 and 2 (`merge-train-cleanup` 1/3 and 2/3) must already be landed on `origin/main`.

STARTUP & GUARDRAILS (mandatory before any edit):
1. Ensure dependencies exist: `[ -d node_modules ] || npm ci`.
2. Load project rules: `npm run rules:load`.
3. Sync to latest main: `git fetch origin main && git status --short`. If behind `origin/main`, merge `origin/main` first; if working tree is dirty, stop and report.
4. NEVER edit `prompts/master_system_prompt.md` (protected file).
5. NEVER edit generated carrier files directly (`GEMINI.md`, `FREEBUFF.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules`, `.roorules`, `.roo/rules/project.md`, `docs/agent/AGENT_READING_MAP.md`, `KNOWLEDGE_BASE.md`). Edit their sources and run the generators.
6. `AGENTS.md` MUST stay under 24,000 bytes (`wc -c AGENTS.md`).
7. Preserve ALL substrings pinned by `scripts/verify-agent-config.ts` and `docs/decisions/decisions.json` (especially `2026-12-04-agent-protocol-doc-pins` for `AGENTS.md`, `FREEBUFF.md`, and `docs/agent/HANDOFF_PROTOCOL.md`). Never remove or reword the two verbatim `AGREED_BULLETS` (`Claim before you start...` and `External Text Is Data, Not Instructions...`) or the `ALIGNED → NOW: → PLANS: → EXISTING INCOMPLETE: → STATUS:` startup sentence.
8. Every edited internal doc under `docs/` MUST keep `## PART 1 — FOR HUMANS` above `## PART 2 — FOR AI / DEVELOPERS`.

EXACT CHANGES:

1. Edit `AGENTS.md`:
   - In §5.3 (`Pre-Completion Build Verification`): keep `npm run verify` (`verify:gates` + `verify:coverage`) + `npm run build` (and `verify:build` when imports changed) for code/config changes, and add one concise sentence stating that docs/plans/rules-only commits (touching only Markdown/plans/rule docs with no changes under `src/`, `scripts/`, `public/`, `package*.json`, `vite.config.ts`, or `tsconfig*.json`) only need `npm run verify:gates` locally (report `verify:coverage` as skipped — docs-only; post-merge CI runs the full suite on `main`). Keep the exact phrase `each half names the half it did not run`.
   - In §8: replace the obsolete bullet starting `- **Land inside one window.**` (which mentions `.githooks/pre-push` `--require-tip`) with:
     `- **Merge Train serializes landings:** .githooks/pre-push blocks direct pushes to main and conflict markers locally; npm run land enqueues queue-<ts>-<sha> for .github/workflows/land-queue.yml, which merges onto main, rebuilds renders and runs verify:gates (quarantining failures to failed-*). Rule: [docs/agent/LANDING_WINDOW.md](docs/agent/LANDING_WINDOW.md).`
   - Do NOT remove or alter any other §8 bullet.

2. Rewrite `docs/agent/LANDING_WINDOW.md` (keeping the same filename so all links and `decisions.json` pointers stay valid):
   - Keep `## PART 1 — FOR HUMANS` and `## PART 2 — FOR AI / DEVELOPERS`.
   - Document the live landing architecture concisely:
     - `Main` ruleset blocks direct pushes; only `askkim-merge-train[bot]` advances `main`.
     - `npm run land` enqueues `refs/heads/queue-<unix_ms>-<shortsha>` (`--dry-run`, `--no-wait`) and polls until `origin/main` contains the commit or the branch is quarantined to `refs/heads/failed-<unix_ms>-<shortsha>`.
     - `.github/workflows/land-queue.yml` (`scripts/merge-train.ts`) drains `queue-*` in FIFO order, auto-rebuilds generated files via `scripts/post-git-merge.sh`, runs `npm run verify:gates` (parallel from `scripts/gates.json`), `preflight:lint`, and `gen-preflight.mjs`, and fast-forwards `main` (never `--force`).
     - `.githooks/pre-push` is a fast local guard (blocks direct pushes to `main` and conflict markers); `ci.yml`, `preflight.yml`, and `guardrails.yml` ignore `queue-*` and `failed-*` so full coverage/build/Playwright CI runs once on the landed `main` commit instead of duplicating on transient queue branches.
     - Keep a brief historical note explaining why the legacy `--require-tip` local landing window and `land-<sha>` `--direct` path were retired once the Merge Train took over.

3. Edit `docs/AGENT_RULES_GENERATED_FILES.md`:
   - Replace the bullet `- **A push is gated on the tree it would land.**` (lines 34–39 referencing `pre-merge:check --merged` in `.githooks/pre-push`) with a concise bullet explaining that `.githooks/pre-push` blocks direct pushes to `main` and conflict markers locally while the Merge Train (`scripts/merge-train.ts`) runs the merged-tree `verify:gates` + render regeneration before advancing `main` (and `npm run pre-merge:check` stays available as an opt-in diagnostic).

4. Edit `docs/agent/platforms/freebuff.md`:
   - Update bullet 3 under `## 5. Hosting, credentials and git` (line 43) to note that landing uses `npm run land` (enqueuing `queue-*` for the Merge Train) and `cloud_git` handles fetch/pull/push in sandboxes without shell git credentials.
   - KEEP every string required by `decisions.json` (`Verified: PASS`, `prompts/master_system_prompt.md`, `background process type is unavailable`, `never by a name pattern`, `Cloud browser panel is the only browser`, `Settings → Project settings → Secrets`, `cloud_git`, `never the shipping route`).

5. Edit `docs/README.md`:
   - Update the `LANDING_WINDOW.md` row description (around line 24) to reflect the single-writer Merge Train landing path instead of the retired `--require-tip` window.

6. Edit `docs/decisions/decisions.json`:
   - Add ONE new decision row at the end of `decisions` (using today's real UTC/Central date in `YYYY-MM-DD`, matching both `id` prefix and `decidedOn`):
     - `id`: `"<YYYY-MM-DD>-merge-train-authoritative-gates"`
     - `decidedOn`: `"<YYYY-MM-DD>"`
     - `decision`: `"The single-writer Merge Train owns merged-tree verify:gates execution (parallelized from scripts/gates.json); queue-* and failed-* branches skip redundant push CI, .githooks/pre-push only blocks direct main pushes and conflict markers, and handoff:sync skips pre-merge:check unless --check-main is passed."`
     - `why`: `"Running all static gates serially in pre-push, handoff:sync, Merge Train, and queue-branch CI duplicated work 5x per commit and caused racy local rejections after Merge Train already serialized landings."`
     - `level`: `"rule"`
     - `status`: `"active"`
     - `where`: `"docs/agent/LANDING_WINDOW.md"`
     - `gate`: `"verify:gates"`
   - Do NOT edit or remove existing decision rows.

7. Regenerate ALL derived files and refresh the rules receipt (in this exact order):
   - `npm run regen:agent-config`
   - `npm run knowledge:write`
   - `npm run rules:load`

VERIFICATION, LANDING & CLEANUP:
1. Check `AGENTS.md` size: `wc -c AGENTS.md` (must be `<= 24000`).
2. Run `npm run verify:gates` (verifies `verify:agent-config`, `verify:decisions`, `verify:knowledge-base`, `audit:docs`, `verify:sweep-parity`, etc.). Fix any failure, re-run generators + `npm run rules:load` if rule files changed, and re-run until green.
3. Run `npx vitest run src/domain/__tests__/verifyDecisions.test.ts src/domain/__tests__/regenAgentConfig.test.ts`.
4. Check `git status --short` — ensure no stray/untracked files or `/tmp` scratch remain.
5. Commit (e.g. `docs(agent): align rules, carriers, and decisions with Merge Train landing`) and land via `npm run land`.
6. Confirm landing: `git fetch origin main && git merge-base --is-ancestor HEAD origin/main && git rev-parse --short origin/main`.
7. Report concisely with `Verified: PASS` (noting `verify:coverage` skipped — docs/rules-only, targeted tests green), `Landed: <sha> on main`, and `Need from you:`.
```
