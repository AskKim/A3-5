SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# AI Studio fast-boot

## PART 1 — FOR HUMANS

Importing this repository into AI Studio and doing nothing else should reach a running app on port
3000 in as few steps as possible, with a three-line reply. These are the facts that let an assistant
skip discovery scans. They moved out of `AGENTS.md` (always loaded) because only an import needs them.

## PART 2 — FOR AI / DEVELOPERS

Moved verbatim from `AGENTS.md` §0. Applies to boot-to-ready with no requested app feature edits.

When initializing or importing this repository into AI Studio (boot-to-ready with no requested app feature edits):
- **Keep Master Prompt Mandatory:** Always read `prompts/master_system_prompt.md` first (required).
- **Pre-Configured Runtime Facts (Skip Discovery Scans):**
  - Runtime/Stack: Web (`Node.js` + `npm` via `.npmrc` `legacy-peer-deps=true`, `audit=false`, `fund=false`). The web app is a React + Vite + TypeScript PWA (`src/main.tsx`); `android-wrapper/` is strictly a thin hybrid WebView shell.
  - Server/Env: `vite.config.ts` is already configured for `0.0.0.0:3000`, `base: '/'`, `hmr: false`, `ws: false`, and file watching **enabled** (`watch` with `node_modules`, `.git` and `dist` ignored) — never set `watch: null`, which stops Vite invalidating its transform cache, so edits then only appear after a restart. Storage is client-side `sql.js`/IndexedDB with no backend database and no required env vars — do **not** scan `src/` for `process.env` or `import.meta.env` (create `.env.example` with `# No required environment variables.` only if missing).
- **Fast-Boot Skip List (Faster Working State):**
  - Do **not** read `ARCHITECTURE.md`, `ROADMAP.md`, `EXTRACTION_INVENTORY.md`, `android-wrapper/`, `docs/`, `export/`, or `import/` on initial import.
  - Run **only** install and boot/compile (`install_applet_dependencies` + `compile_applet`, or `npm install` + `npm run build` / `npm run dev`) to reach port `3000`. Do **not** run `npm test`, `npm run lint` (`tsc --noEmit`) or `npm run verify:decisions` on import-only boot unless compile or dev start fails; reserve the full suites for turns that change code.
- **Minimal Initial Screen Output:**
  - Suppress multi-line migration checklists, bulleted stack summaries, and postmortems. On clean GitHub import / boot-to-ready, output **only**:
    `ALIGNED`
    `Ready: The Free Pedigree Project (port 3000).`
    `NOW: <YYYY-MM-DD HH:MM CST|CDT>` (real current Central USA date and time)
  - On active coding tasks (non-import turns), follow `GEMINI.md` by emitting its status line right after `ALIGNED`, then the [§7](../../../AGENTS.md#7-chat-title-status-line-required) `STATUS:` line (the `NOW:` clock line closes the reply, `AGENTS.md` §7): `PLANS: mine=<topic|none> claimed=<n> open=<n>` from `npm run verify:plans -- --mine <label>` (plus `quiet=<n>` when a claim's heartbeat has gone stale), or `NO PENDING WORK` when `docs/plans/` holds no plan file at all.
