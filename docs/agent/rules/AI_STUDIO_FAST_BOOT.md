SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# AI Studio fast-boot

## PART 1 — FOR HUMANS

Importing this repository into AI Studio and doing nothing else should reach a running app on port
3000 in as few steps as possible, with a three-line reply. These are the facts that let an assistant
skip discovery scans. The detailed facts moved out of `AGENTS.md` §0 (always loaded), which still keeps the short pointer and three-line reply, because only an import needs those facts.

## PART 2 — FOR AI / DEVELOPERS

Split out of `AGENTS.md` §0 rather than moved verbatim. Applies to boot-to-ready with no requested app feature edits.

When initializing or importing this repository into AI Studio (boot-to-ready with no requested app feature edits):
- **Keep Master Prompt Mandatory:** Always read `prompts/master_system_prompt.md` first (required).
- **Pre-Configured Runtime Facts (Skip Discovery Scans):**
  - Runtime/Stack: Web (`Node.js` + `npm` via `.npmrc` `legacy-peer-deps=true`, `audit=false`, `fund=false`). The lean snapshot omits `bun.lock` and `.nvmrc` (their presence triggers AI Studio's `github-import-migration` pass on every import) and pre-seeds `.ai-studio-commit-count.json` beside `.ai-studio-slim-meta.json` so first boot needs zero file writes. The web app is a React + Vite + TypeScript PWA (`src/main.tsx`); `android-wrapper/` is strictly a thin hybrid WebView shell.
  - Server/Env: `vite.config.ts` is already configured for `0.0.0.0:3000`, `base: '/'`, `hmr: false`, `ws: false`, and file watching **enabled** (`watch` with `node_modules`, `.git` and `dist` ignored) — never set `watch: null`, which stops Vite invalidating its transform cache, so edits then only appear after a restart. When `.ai-studio-slim-meta.json` exists, `previewAllowedHosts()` auto-appends `.run.app` so AI Studio preview iframes return `200 OK` without a manual `.preview-hosts` file. Storage is client-side SQLite via `sql.js` WASM saved to OPFS (`/db/pedigree_master.sqlite`), with an IndexedDB fallback lane; no backend database and no required env vars — do **not** scan `src/` for `process.env` or `import.meta.env` (create `.env.example` with `# No required environment variables.` only if missing).
- **Fast-Boot Skip List (Faster Working State):**
  - Do **not** read `ARCHITECTURE.md`, `ROADMAP.md`, `EXTRACTION_INVENTORY.md`, `android-wrapper/`, `docs/` (except this page and the rule pages it names), `export/`, or `import/` on initial import.
  - Run **only** install and boot/compile (`install_applet_dependencies` + `compile_applet`, or `npm install` + `npm run build` / `npm run dev`) to reach port `3000`. Do **not** run `npm test`, `npm run lint` (`tsc --noEmit`) or `npm run verify:decisions` on import-only boot unless compile or dev start fails; reserve the full suites for turns that change code.
- **Minimal Initial Screen Output:**
  - Suppress multi-line migration checklists, bulleted stack summaries, and postmortems. On clean GitHub import / boot-to-ready, output **only**:
    `ALIGNED`
    `Ready: The Free Pedigree Project (port 3000).`
    `NOW: <YYYY-MM-DD HH:MM CST|CDT>` (real current Central USA date and time)
    `AI Studio Commit Count: <count> / 50` (when `.ai-studio-slim-meta.json` exists, per `GEMINI.md`)
  - On active coding tasks (non-import turns), follow `prompts/master_system_prompt.md` §0, `AGENTS.md` §7, `GEMINI.md` (blank lines) and `docs/user-terms/WORK_ORDER_PROTOCOL.md`: read open plans, handoffs and claims in `AskKim/staging` `plans/` and on the wire (that folder is read-only from A3-5), then emit the status block right after `ALIGNED` in §7 order — `PLANS: mine=<topic|none> claimed=<n> [quiet=<n>] open=<n>`, `EXISTING INCOMPLETE: workorder-<topic>, plan-<topic>` only when other unfinished plans remain, then the [§7](../../../AGENTS.md#7-chat-title-status-line-required) `STATUS:` line (the `NOW:` clock line closes the reply, `AGENTS.md` §7).
