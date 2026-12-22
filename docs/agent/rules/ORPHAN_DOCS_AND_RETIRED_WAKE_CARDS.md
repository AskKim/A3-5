SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Orphan docs and retired wake cards: the weekly reachability report

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

`.github/workflows/orphan-docs-retired-cards.yml` runs every Sunday at 02:41 UTC. It finds two
kinds of loose ends on fresh `main`. First, tracked `docs/**/*.md` pages that no other tracked
Markdown page links to and that no index names. Second, wake cards in `docs/agent/team/wake/`
whose chat label is retired — not used by any chat in the wire `chats.md` file. Per-chat wake cards
were retired on 2026-12-20, so this folder normally holds no cards; the live route is one append-only
ping file per seat in `AskKim/buffy` `agent/team/wake/<seat>.md`.

It reports to one rolling GitHub issue labelled `orphan-docs-retired-cards`. Each finding names
its path and why it is listed. When there are no orphans and no retired cards, it updates the same
issue with a short clean result. It never edits a repository file, never pushes to `main` and never
opens a pull request.

When the issue shows findings: read the list, add a pointer in the right index or archive/delete
the retired card on a branch, and land through the Merge Train. The weekly full doc sweep is in
[`WEEKLY_DOC_SWEEP.md`](./WEEKLY_DOC_SWEEP.md), and the full reachability method is in `AskKim/buffy`
`agent/archive/findings/DOC_REACHABILITY_2026-12-16.md`.

## PART 2 — FOR AI / DEVELOPERS

- Workflow: `.github/workflows/orphan-docs-retired-cards.yml` (`Orphan Docs and Retired Wake
  Cards`), cron `41 2 * * 0` UTC and `workflow_dispatch`. The slot does not collide with
  `repo-ops.yml` (Sunday 02:00), `weekly-doc-sweep.yml` (Sunday 02:23),
  `cleanup-failed-branches.yml` (minute 17 every six hours: 00:17, 06:17, 12:17 and 18:17 UTC),
  `security-audit.yml` (Monday 06:00) or `codeql.yml` (Monday 05:00).
- Script: `scripts/orphan-docs-retired-cards.ts`; `--dry-run` scans the tree and prints the issue
  text without changing the rolling issue.
- Orphan rule: a tracked `docs/**/*.md` page is an orphan when no other tracked Markdown file has
  a non-image inline link that resolves to it and `docs/README.md`, `docs/agent/README.md` or
  `docs/agent/MEMORY_JOGGER.md` does not link or name it with a path-like `.md` token. Fenced code
  and inline code spans are skipped for links, matching `scripts/verify-agent-doc-links.ts` and
  `AskKim/buffy` `agent/archive/findings/DOC_REACHABILITY_2026-12-16.md`.
- Retired-card rule: a card in `docs/agent/team/wake/` (not `README.md` or `TEMPLATE.md`) is
  retired when its heading label, or the file stem when the heading is missing, is not a live chat
  label. Live labels are derived from both the `(chat: ...)` heading labels and `- Chat:` labels in
  `docs/agent/team/wire/chats.md`; nothing is hardcoded.
- Permissions: the workflow sets `contents: read` at the top and the `report` job adds
  `issues: write`. It authenticates with the default `GITHUB_TOKEN` only and uses no secrets. It
  never pushes `main`, writes a branch or opens a pull request.
- Rolling issue: label `orphan-docs-retired-cards`, marker `<!-- orphan-docs-retired-cards -->`. The
  lookup searches open issue bodies for `orphan-docs-retired-cards`, edits the first match in
  place, and opens a new issue only when no open issue matches that search. Every run updates the
  issue, clean or not. Exit code stays 0 on a finding, so `main` never goes red.
- Tests: `src/domain/__tests__/orphanDocsRetiredCards.test.ts`.
- State page: `AskKim/buffy` `agent/archive/state/orphan-docs-retired-cards-2026-12-17.md`.
