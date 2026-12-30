## 11 — Your first hour

This page is the short path for a reader and an AI assistant on their first hour in this
repository: what to open, in what order, which commands to run, and which folders are safe to
change. Every command below was run on the current tree.

### PART 1 — FOR HUMANS

**What this project is.** The Free Pedigree Project is a free, offline-first record book for
livestock breeders: animals, pedigrees, breedings, chores, feed, weights, sales and shows. It is
one React + Vite + TypeScript progressive web app with no account, no server and no required
environment variable. The records live in a real SQLite database on the device, and a thin Android
WebView shell packages the same bundle for phones. The live copy is `AskKim/Pedigree`; this
repository is a development copy.

**What the existing pages already cover.** Most of the first hour is written down already; this
page only puts it in one order and points at it.

| Question | Read this |
| --- | --- |
| What the app is, how to install and run it, the folder guide | [`README.md`](../../README.md) |
| What the stack, layers and request path look like | [`01-system-overview.md`](./01-system-overview.md) |
| How the front end, data, livestock rules, engine, build and history work | [`02-frontend.md`](./02-frontend.md) through [`10-live-and-dev-repositories.md`](./10-live-and-dev-repositories.md) |
| Which rules bind, in what order to read them, what to skip | [`AGENT_READING_MAP.md`](../agent/rules/AGENT_READING_MAP.md) |
| The hard stops: protected files, budgets, git and secrets | [`AGENTS.md`](../../AGENTS.md) and [`GUARDRAILS.md`](../agent/rules/GUARDRAILS.md) |
| Which import may point where | [`ARCHITECTURE.md`](../../ARCHITECTURE.md) |
| Every check and what it fails on | [`07-engineering-system.md`](./07-engineering-system.md) and [`scripts/README.md`](../../scripts/README.md) |
| Setup, required checks, sign-off and licence terms | [`CONTRIBUTING.md`](../../CONTRIBUTING.md) |
| The map of every document | [`docs/README.md`](../README.md) and [`KNOWLEDGE_BASE.md`](../../KNOWLEDGE_BASE.md) |

**The order to read in.**

1. `README.md` — what the app is, the install and run commands, and the simple folder guide.
2. `docs/knowledge/01-system-overview.md` — the stack, the four boundaries and the request path.
3. `docs/agent/rules/AGENT_READING_MAP.md` — what to read for a coding task, and the cheap command
   for each large generated file (never open those whole).
4. `AGENTS.md` — the binding rules every assistant follows, then
   `docs/agent/rules/GUARDRAILS.md` for the hard stops. Read `AGENTS.md`; do not edit it.
5. `ARCHITECTURE.md` — the three-layer import direction that the layer checks enforce.
6. `docs/knowledge/07-engineering-system.md` and `scripts/README.md` — the check chain, what each
   check answers, and which checks need a build.
7. `docs/README.md` and `KNOWLEDGE_BASE.md` — the map for everything else. Open a knowledge chapter
   on the area you will touch; skip the rest until you need them.
8. `CONTRIBUTING.md` — local setup, the checks before a pull request, the commit sign-off, and the
   licence terms.

**Commands to build and check.** Node 22 or newer is the declared runtime (`.nvmrc` and
`engines.node`). Run these from the repository root.

| Command | What it does |
| --- | --- |
| `npm ci` | Installs the exact dependencies from the lockfile. |
| `git submodule update --init packages/engine` | Gets the engine submodule on a fresh clone, before any check runs. |
| `npm run prepare` | Installs the repository git hooks. |
| `npm run dev` | Starts the dev server at `http://localhost:3000/`. |
| `npm run verify:fast` | Typecheck, changed tests, and the fast gates: the inner loop. |
| `npm run verify:gates` | Runs the fast gates without build output; it names the coverage floor it did not run. |
| `npm run build` | Makes the production build in `dist/`. |
| `npm run verify:chunks` | Checks chunk budgets and circular imports; it needs `dist/`, so run it after the build. |
| `npm run verify:docs` | Checks the structure map, the dual licence, rule duplication and the startup rules. |
| `npm run verify:live-docs` | Checks that every page under `docs/` is named in `docs/agent/LIVE_DOCS.txt`. |
| `npm run verify:knowledge-base` | Checks that `KNOWLEDGE_BASE.md` and the generated blocks in the chapters match the tree. |

A change that adds a dependency, screen, table or script must regenerate the generated documents
(`npm run knowledge:write`, `npx tsx scripts/list-modules.ts --write`) in the same change; a check
names the file when one is stale. Never hand-edit a generated file.

**Folders a newcomer may change.**

- `src/` — the app: `components/` (screens and shared UI), `domain/` (livestock and pedigree
  rules), `app/` (wiring), `hooks/` (the store), `storage/` (browser adapters), `utils/` and
  `native/` (the bridge surface). Keep changes additive; do not refactor working modules unless the
  request asks for it.
- `docs/` — the prose pages. For a knowledge chapter, edit the chapter text and run
  `npm run knowledge:write`; never edit the generated block inside it or `KNOWLEDGE_BASE.md` by
  hand.
- `src/**/__tests__/` — tests that pin the behaviour you change.

Leave `packages/engine` alone unless the task names it: it is a git submodule from a separate
repository (`AskKim/offline-pwa-engine`).

**Folders and files that carry a promise.** Do not change these without the owner's word, given
for that specific change.

- `AGENTS.md`, `prompts/master_system_prompt.md` — the binding rules and the protected core prompt.
  Never delete, move or edit them.
- `src/main.tsx`, `src/App.tsx`, `index.html` — the boot and entry files, locked by SHA-256
  checksums in `src/domain/bootEntryLocks.ts`.
- `.github/workflows/` — deploy and release automation (`deploy-pages.yml`, `release.yml`). Never
  edit, run or re-trigger it, and never touch the `release` branch or tag a release.
- `import/` and `old/` — read-only staging; never execute, test, serve, bundle or import files
  from them.
- Schema and version constants, and every gate, ceiling or budget (bundle size, precache, memory,
  limits, coverage, audit) — never weaken, skip or raise one to make a run pass.
- `AskKim/Pedigree` — the live repository. No push, pull request, workflow dispatch or setting
  change there; its `release` branch is behind on purpose.

### PART 2 — FOR AI / DEVELOPERS

**Scope of this page.** This page adds no rule. It is a reading path; the binding text stays in
`AGENTS.md` and the pages it names. If this page and a rule page disagree, the rule page wins.

**Verified commands.** On the current tree: `npm ci`, `npm run prepare`,
`git submodule update --init packages/engine`, `npm run dev` (HTTP 200 on `/`),
`npm run verify:fast`, `npm run verify:gates`, `npm run build`,
`npm run verify:chunks`, `npm run verify:docs`, `npm run verify:live-docs` and
`npm run verify:knowledge-base` all run. The tree is React + Vite + TypeScript; a commit does not
change that.

**Safe change surface and hard stops.**

| Path | Status |
| --- | --- |
| `src/components/`, `src/domain/`, `src/app/`, `src/hooks/`, `src/storage/`, `src/utils/`, `src/native/` | Ordinary change surface. Edit screens and domain rules here; keep the three-layer import direction and add no `as any`, `@ts-ignore` or `@ts-expect-error`. |
| `docs/knowledge/*.md` | Prose chapters. Edit the chapter; regenerate with `npm run knowledge:write`. The generated block is not hand-editable. |
| `packages/engine/` (`@engine/*`, `@features/*`) | Submodule from `AskKim/offline-pwa-engine`. Touch only when the task names it; zero livestock terms in `@engine/*`, no sibling-feature imports in `@features/*`. |
| `AGENTS.md`, `prompts/master_system_prompt.md` | Protected. Owner's explicit permission, in the owner's own words, for that edit. |
| `src/main.tsx`, `src/App.tsx`, `index.html`, `src/domain/bootEntryLocks.ts` | Boot-locked by checksum. Owner's explicit permission for that change. |
| `.github/workflows/`, `release`, tags, releases | Deploy and release paths. Owner only. |
| Schema and version constants; gate list, budgets and ceilings | Owner's explicit permission; never loosen a check to pass it. |
| `import/`, `old/` | Read-only staging; never execute, serve, bundle or import from them. |
| `AskKim/Pedigree` | Live product repository. Read-only for everyone else. |

**Where a failure is answered.** The failure names the file and the rule. Open `scripts/README.md`
for that check, then run the focused test for the file you changed before the full loop. A check
that needs `dist/` (`verify:chunks`, `verify:hidden-omission`, `verify:reflow-browser`,
`verify:indexability`) is not part of `npm run verify:gates` or `npm run verify:fast`; run
`npm run build` first.
