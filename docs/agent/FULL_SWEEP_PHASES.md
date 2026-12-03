SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Full sweep — Phase 2 and Phase 3 detail

## PART 1 — FOR HUMANS

A full sweep checks the whole project and reports what it finds without changing anything. This page
holds the two phases that are too detailed for the always-loaded rule file: the repository inventory
and the live browser measurements.

## PART 2 — FOR AI / DEVELOPERS

`AGENTS.md` "Full sweep" keeps Phase 1 (the gate table that `verify:sweep-parity` reads) and the
report contract; the repo-inventory and browser phases live here so the always-loaded file stays
inside its budget. The portable mirror is `docs/FULL_SWEEP_SKILL.md`.

## Phase 2 — Repo & Git environment

| Area | What to collect |
| --- | --- |
| Git state | `git status -sb`, unpushed commits, branch vs remote, recent commits, total commit count |
| Pending work | `docs/plans/handoff-*.yaml` and active plans (exclude `suggestions-backlog.md`) |
| CI parity | Compare `.github/workflows/ci.yml`, `guardrails.yml`, `preflight.yml`, `security-audit.yml`, `release.yml` steps against what the sweep actually ran; list any CI step with no local equivalent |
| Docs drift | `MODULES.md` vs `src/` (`verify:modules`), `EXTRACTION_INVENTORY.md` coverage, version files |
| Dependencies | `npm audit --audit-level=high` (advisory only, never `npm audit fix`), `npm outdated`, `npm ls --depth=0` |
| Code inventory | Source and test file counts, total lines, 8 largest files, test-to-source ratio |
| Hygiene | `TODO`/`FIXME`/`HACK` markers in `src/`, `as any` / `@ts-ignore` / `@ts-expect-error` occurrences (repo rule forbids type escapes) |
| Build output | `dist/` size, asset count, largest chunks, PWA precache entry count and size |

Before starting Phase 1 on the storage layer, read
[`SWEEP_ALREADY_RULED_OUT.md`](./SWEEP_ALREADY_RULED_OUT.md): it names the surfaces a previous sweep
already checked by running code, with the result and the tip it was measured on, so the same clean
surface is not re-derived. Add a row whenever a check rules one out.

## Phase 3 — Agent environment

1. `npm run dev`, confirm the listener is on `0.0.0.0:3000`, probe `/` over HTTP (status,
   title, page size) and with the preview hostname header.
2. `cloud_show_dev_server` with that port, then `preview_open` in browser mode at the
   returned hostname, and check `preview_snapshot` / `preview_logs` for a real render:
   `#root` populated, visible text length, `<h1>` text, control count.
3. Accessibility baseline from the live DOM: images missing `alt`, buttons with no
   accessible name, unlabelled form controls, heading-level skips, `h1` count, `lang`.
4. Runtime depth: DOMContentLoaded/load timing, resource count and transfer size,
   service-worker state, console errors and failed requests.
5. No screenshots and no click-through unless the user asks for them.
6. Publish the result as a report artifact (Doc) titled `Full Sweep Report — <repo> (<date>)`,
   and keep the chat summary short with a link to it.
