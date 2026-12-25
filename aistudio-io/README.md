<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->

# aistudio-io

## PART 1 — FOR HUMANS

This folder is the two-way handoff tray between this repo and AI Studio:

- **Going to AI Studio (`AI Studio (1/2)`):** Anything you put in `aistudio-io/` is kept in the lean dev snapshot (as long as total snapshot files stay under 1,000).
- **Coming home (`AI Studio (2/2)`):** Anything AI Studio creates or edits in `aistudio-io/` (outside core runtime code) is pulled back in the sync PR.

## PART 2 — FOR AI / DEVELOPERS

- Preserved by `.github/workflows/ai-studio-1-launch-dev-repo.yml` (excluded from `STRIP_DIRS`).
- Synced back by `.github/workflows/ai-studio-2-sync-back-pr.yml` alongside runtime paths.
- Exempted in `scripts/verify-landing-tree.ts` so owner-curated handoff artifacts are not flagged as stray test output.
