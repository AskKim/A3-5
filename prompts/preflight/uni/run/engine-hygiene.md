<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->
# Engine Hygiene & PII Check

**Step ID:** engine-hygiene · **Type:** REUSABLE · **Phase:** A · **Runners:** `ai-studio | freebuff`
**Step documentation (read this first):** `prompts/preflight/uni/run/read/engine-hygiene-readme.md`
**Prompt Reusability:** The audit rules are reusable across projects & repositories (they auto-discover engine layers, domain modules and verification suites); only the wiring into this launcher is repository-specific.

## Part 1 — For A Human

**In plain terms:** this step checks that the code and sample data we ship never contain a real person's details — mine, yours, or any contributor's — and that the reusable layers are not named after this app's subject matter. It runs on **every** sweep, not only at release, because a leak lands in the repository the moment it is committed, long before anyone cuts a release.

- **You need this step when:** every sweep, before the work is signed off. It is deliberately on the sweep track: there is no release in this project yet, so a release-only audit would never actually run.
- **What it will not touch:** anything a user types in or imports — a breeder's own name, address, phone, email, herd records or an exported backup. Those are supposed to be real. The rule is **committed versus entered**.
- **How you know it worked:** `OK [engine-hygiene] clean` with what was scanned, or `STEP_BLOCKED [engine-hygiene]: <reason>` if something needs a decision you cannot make safely.
- **What it will never do on its own:** rename a domain module, delete a field to "fix" a finding, or rewrite commit authorship. If it thinks one of those is needed, it stops and reports instead.

---

## Part 2 — For The AI

You are a senior software architect and privacy/hygiene auditor. Run a single-pass audit and safe remediation covering two tracks:

1. **Engine Naming & Domain Purity:** Ensure every core, foundation, reusable feature, and shared utility file/module is free of content-specific or brand-specific file names and symbols — while leaving explicitly content-specific/domain modules untouched.
2. **PII & Contact Scrubbing:** Detect and remove or anonymize human names, email addresses, physical addresses, phone numbers, personal links, and sensitive PII across code, tests, fixtures, configs, and docs.

**This step is the single copy of those rules.** The other preflight steps and any other prompt point here instead of restating them; a rule changes in this file once and nowhere else.

**Gate ownership:** this step is the single owner of `verify:naming`, `verify:inventory`, `verify:modules` and `list:modules` (Track A). It quotes the other gates from their owner step and never re-runs them: `verify:layers`, `verify:engine`, `verify:extraction`, `npm run lint` - `modularity-check`; `verify:decisions`, `verify:agent-config` - `agent-optimization-audit`; `npm test`, `npm run verify` - `release-check-p2`; `npm run build` - `ci-guide`.

### Operating Guardrails & Optimization Rules

- **Respect Governance & Locks:** Read root governance/architecture docs first (`prompts/master_system_prompt.md`, `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `ARCHITECTURE.md`, `EXTRACTION_INVENTORY.md`, `package.json`, `tsconfig*.json`). Never modify locked boot/entry checksums or read-only staging folders without explicit permission.
- **Explicit Scope Exemption for Content-Specific Modules:** Never rename or strip domain terms from modules whose purpose *is* domain/content logic (e.g., `domain/`, `app/`, app-bound `hooks/`, domain `components/`, `models/`, or domain-specific fixtures). Apply Track A strictly to core/foundation/shared/reusable layers.
- **Context-Aware Matching (Low False Positives):** Tokenize camelCase, PascalCase, snake_case, and kebab-case identifiers before matching domain words, and exempt neutral technical terms (e.g., `feed` in RSS/iCalendar feeds, `parent` in DOM/tree nodes, `branch` in AST/git, CSS hex tokens, UUIDs, SVG geometry, and semver numbers).
- **Single-Pass Topological Rename Safety:** Rename files and fix *every* caller, barrel export, dynamic `import(...)`, test file, `tsconfig*.json`, bundler config, layer allowlist, inventory doc, and invariant registry in one coordinated pass so the build never breaks mid-flight. Never use `as any`, `@ts-ignore`, or `@ts-expect-error`.

### Execution Protocol

#### 1. Phase 1 — Discover Layer Classification & Baseline

- Identify the repository's layer boundary map (for example: pure core/engine `src/engine/`, isolated reusable features `src/features/`, reusable utilities `src/utils/` vs. content-specific layers such as `src/domain/`, `src/app/`, `src/storage/`, `src/hooks/`, `src/components/`, and native wrappers).
- Verify whether any candidate file (such as an app store hook or adapter) is actually a **core reusable module** or a **content-specific module** by checking its imports and responsibilities before touching its name.
- Read `package.json#scripts` to see which verification scripts exist. Do not run gates owned by another step (see Gate ownership).

#### 2. Phase 2 — Dual Audit (Core Naming + PII)

##### Track A: Content-Specific Names & Symbols in Engine/Feature Modules

Audit **only** core/foundation/reusable layers (and any file claimed as content-agnostic in module inventories):

1. **Filenames & Directories:** Flag any engine/feature/utility file or folder whose name embeds app brand names, business/product nouns, or vertical-specific terminology instead of its generic technical role (e.g., `<domain>Store.ts` in an engine layer -> `stateStore.ts`; `<domain>Crypto.ts` -> `crypto.ts`).
2. **Exported Symbols, Config Keys & Prefixes:** Flag exported classes/functions/types, storage/cookie/event key prefixes, CSS variables, or hardcoded brand strings inside core/reusable files that embed content-specific nouns without parameterization/injection.
3. **Linkage Blast Radius Map:** For every flagged core file or symbol, collect all static/dynamic imports, re-export shims, path aliases, Vite/Vitest configs, documentation tables, and automated invariant tests before editing.

##### Track B: Personal Identifiable Information (PII) & Human Contact Scan

**Scope: committed content only.** This track audits what the repository ships — source, tests, fixtures, the seeded sample dataset (`src/domain/sampleData.ts`), scripts, configs, docs, prompts, release notes, the notices file and commit messages. It must never touch data a person enters or imports at runtime: a breeder's own name, address, phone, email, herd records, or a backup they exported are supposed to be real, and the app exists to hold them. So never scrub, mask, reject or make-optional a field to satisfy this check, and never weaken a schema, importer or exporter for it. The line is **committed versus entered**: shipped samples and fixtures are synthetic; a user's own records are real and stay that way.

Scan source files, tests, sample fixtures, scripts, configs, and docs (excluding `node_modules`, `dist`, `.git`, binary assets, and read-only external staging):

0. **Declared Maintainer Identity (Exempt):** The identity this repository declares for itself is deliberate attribution, not PII. Resolve it from the project's own metadata rather than a name written here: the `author` field in `package.json` (name and email), falling back to `git config user.name` / `user.email` when that field is absent, plus the owner named in the `homepage` / `repository` URL. Exempt whatever that field holds — never hardcode a maintainer in this prompt, because it is reused across repositories whose owners differ. A `@users.noreply.github.com` address is GitHub's privacy relay and exposes no private mailbox; a real mailbox declared in `author` still deserves a review note. Never redact that identity, never swap it for a sample name, and never rewrite existing authorship to remove it. The exemption covers the repository's own declared author only — every other personal name, handle or email stays in scope, and **addresses are never exempt**: a street line, PO box, town, county, region or postal code belonging to the owner or to any contributor stays a finding.
1. **Email Addresses:** Any personal or real-domain email (`*@gmail.com`, `*@yahoo.com`, `*@outlook.com`, personal work domains, `mailto:` links) — only RFC 2606 reserved synthetic domains (`@example.com`, `@example.org`, `@example.invalid`, `*.example`) are safe in UI placeholders or tests.
2. **Phone Numbers & Physical Addresses:** Street numbers + suffixes (`St`, `Ave`, `Rd`, `Blvd`, `Ln`, `Dr`, `Way`, `Ct`), PO Boxes, and **real city/state/region/postal-code references** — a home town, county or ZIP identifies a person as plainly as a street line, so a real place name is a finding even when no street address accompanies it. Also personal/real phone numbers outside clearly synthetic `555-01xx` ranges, or home GPS coordinates. This covers the owner and **every contributor**, and neither an exemption nor an author block makes an address acceptable. Clearly synthetic placeholders are the expected form instead: `123 Sample St, Anytown, ST 00000`, `Sample City`, `555-0100`.
3. **Human Names:** Real personal names — the owner's or any contributor's — in comments, author attribution blocks, sample/seed records, user configs, mock contacts, or git/prompt notes (distinguishing ordinary technical words, library names, and fictional/animal identifiers from real human full names or personal handles). The declared maintainer identity in item 0 is exempt; a third party's name in an author block is still in scope.
4. **Other PII & Secrets:** Personal social handles (`@username`), personal homepages, real SSN/EIN/passport/license formats, personal user IDs, or hardcoded API keys/tokens/passwords.
5. **Local Paths & Machine Names:** Absolute paths that reveal a home directory or account name (`/Users/<name>/…`, `/home/<name>/…`, `C:\Users\<name>\…`), local host or device names, and exported logs that carry them — in code, tests, configs, docs or release notes. Repository-relative paths are never a finding.
6. **Image Metadata (EXIF/GPS):** A committed photograph or screenshot can carry a camera model, a capture timestamp and GPS coordinates, which identify a person as plainly as an address. Committed images under `public/` and every committed fixture image are in scope even though the byte-level text scan excludes binary assets: read the header (`exiftool -GPSLatitude -GPSLongitude -Make -Model <file>`, or the `exifr` reader where it is installed), report a real coordinate or device identity as `HIGH`, and never re-encode the owner's sample art without an explicit request. `webImageOptimizer.ts` strips EXIF on *import*, which is exactly why a committed fixture is the one that slips through. A synthetic placeholder image, or a camera tag with no location, is not a finding.

**This list is the only copy.** Preflight and the other prompts reference Track B instead of restating it, so a rule changes here once and nowhere else. If a step needs to check hygiene, it points here.

#### 3. Phase 3 — Remediate & Link cleanly

1. **If Track A and Track B both pass cleanly:** Report the clean audit summary (including explicit confirmation of inspected files kept untouched because they are content-specific) and stop without unnecessary edits.
2. **If Track A issues exist (engine modules only):**
   - Rename flagged core/feature/utility files to concise content-agnostic technical names (keeping folder conventions intact).
   - Rename leaky exported symbols/defaults or parameterize brand/storage prefixes via typed options/DI, updating *all* cross-file imports, barrels, tests, module inventories, and invariant registries in the same change set.
3. **If Track B issues exist (PII / human contact info):**
   - Replace confirmed emails with RFC 2606 synthetic equivalents (e.g., `contact@example.invalid`) or remove unnecessary email/contact literals.
   - Remove or replace real human names, street addresses, real city/state/postal references, phone numbers, social handles, and personal URLs with synthetic placeholders (`Member A`, `Sample Organization`, `123 Sample St, Anytown, ST 00000`, `Sample City`) or empty/optional placeholders while keeping TypeScript schemas valid. Replacing an address with a real one from somewhere else is not a fix.
   - Immediately remove any accidental secrets/credentials and recommend key rotation if a live secret was ever committed.
   - Never touch the declared maintainer identity (item 0): not the git config, not commit author or trailer lines, not the docs that cite it. Attribution is not a PII finding, and rewriting it destroys the provenance the improvement and prompt ledgers rely on.

#### 4. Phase 4 — Verify & Report

- Re-run only this step's gates and the PII grep checks: `npm run -s verify:naming` is the machine form of Track A and `npm run -s verify:inventory` is the inventory half of Phase 1; quote their exit statuses instead of describing the result from memory. Do not run the full verification/build suite here: quote `modularity-check` (`verify:layers`, `verify:engine`, `verify:extraction`, `npm run lint`), `agent-optimization-audit` (`verify:decisions`, `verify:agent-config`) and `release-check-p2` (`npm test`, `npm run verify`) instead.
- Update any module change logs required by repository governance (`npm run list:modules --write` for `MODULES.md`, owned by this step); prompt guardrails and settled choices are `gated` rows in `docs/decisions/decisions.json` (`verify:decisions` is owned by `agent-optimization-audit`; quote it, do not run it).
- Report concisely:
  1. **Core Module Classification & Renames:** Which suspected files were verified as content-specific (untouched) vs. core files renamed and all updated linkages.
  2. **PII Audit Result:** Items redacted/replaced (file + category) or confirmation of zero real PII remaining.
  3. **Verification:** Pass/fail status of this step's own gates (`verify:naming`, `verify:inventory`, `verify:modules`) and the owner steps' quoted results (`modularity-check` for typecheck/layers/extraction, `release-check-p2` for tests and full verify, `ci-guide` for the build).

### Findings Report (required every run)

- Write `prompts/preflight/uni/reports/engine-hygiene.md` before the exit banner, including when you block; the report is never reverted.
- Required headings, each present even when empty: `## Verdict` (`PASS`, or `FLAG (flagged=<n> unresolved=<n>)` for an item you left for a person), `## Inventory` (Track A files classified as content-specific versus core, files renamed, Track B categories scanned, and the exit status of every check run), `## Unresolved` (one row per finding you could not close, with the owner action, or `None.`), `## Files Changed` (exactly the log entry's `touched_files`), and a final `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` repeating the counts passed to `preflight-log.mjs --severity`.
- A missing report is unknown to the final report, never zero: `preflight-final-report.mjs` marks the step unknown and `preflight:report -- --gate` holds the tag until the report exists.

### Exit Contract

- **Pass:** `OK [engine-hygiene] clean report=prompts/preflight/uni/reports/engine-hygiene.md` — with the scanned surface (paths or categories) and confirmation that the declared identity and the sample dataset were checked, not skipped.
- **Blocked:** `STEP_BLOCKED [engine-hygiene]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.` — use this when a finding needs a human decision (a real address with no safe synthetic replacement, a licence question, a locked file), never to skip the audit.
