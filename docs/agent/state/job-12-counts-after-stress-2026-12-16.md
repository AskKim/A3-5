SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — idle-work job 12: counts after a stress run, and what Clear removes

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

Job 12 of `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`) asked whether every reader agrees after a stress run and
whether Clear takes only its own rows. The job is done; the full side-by-side table, screen words,
code reasons, before/after counts and the 20 screenshots are in
`COUNTS_AFTER_STRESS_2026-12-16.md` — retired 2026-12-18; carried by docs/agent/state/job-12-counts-after-stress-2026-12-16.md, docs/agent/state/fix-reports-roster-active-only-2026-12-16.md and decision 2026-12-16-counts-name-what-they-leave-out
and [`job-12-counts-2026-12-16/`](./job-12-counts-2026-12-16/).

**Build walked:** fresh `origin/main` at `6e5387107` (short `6e538710`), audit build
`assets/index-Plo9lZ8K.js`, `0.1.0-alpha.3`, `builtAt 2026-12-16T08:46:53.895Z`, `dev: false`,
served on the chat preview host; browser local module overrides set `admin`, `reports`, `economics`
active. Branch `job-12-counts-agree`. No app code, copy or data outside the test workspace changed.

**What was seen:**

- A fresh workspace with 3 real rabbits (2 Active, 1 Retired) plus one Storage Stress **Small** run
  wrote **361 rows** in 249 ms (300 animals, 30 litters, 30 photos, 1 species profile).
- Without clearing, screens showed different totals: Storage Stress page **361**; Home and Settings →
  Storage **363 saved records** (whole workspace, records not animals); species hub Storage Stress
  **300 (300 active)** and **360** for Delete All; Herd **Active (300)**; Reports **300 rows**; the
  Rabbit side showed **3 (2 active)** on the hub, **Active (2) / Archived (1)** in Herd, and
  **Filter: All · 2 rows** in Reports (active-only roster hiding the retired rabbit); Economics showed
  **Per Litter (30)** and **Per Animal (0)** for Storage Stress, both `(0)` for Rabbit; Settings →
  Storage showed **30 photos · 1.41 MB** and **363 saved records**. No stale or cached count was seen.
- Clear reported **Removed 361 rows in 322 ms**, `Rows Clear will remove now: 0`, and `Only rows with
  the stress- prefix were touched.` After Clear all 3 rabbits were still there (Keeper One's record
  opened, Keeper Three in Archived), Home and Storage fell from 363 to **3 saved records** and 30 to
  **0 photos**, and the Storage Stress species was gone from Home, Herd and Reports. Clear took only
  its own rows.

**What waits on Bo or Kim:** one vocabulary for records vs animals and the 360 vs 361 species-row
difference on Home, hub and Storage Stress; whether synthetic stress animals should keep generated
`legsCount` (1/3 legs beside Shows: 0). **Answered 2026-12-16:** the Reports `Filter: All` wording
on an active-only roster is fixed in
[`fix-reports-roster-active-only-2026-12-16.md`](./fix-reports-roster-active-only-2026-12-16.md)
§ *Which side was wrong* / § *The new words*.

**Next job revealed:** idle-work job 13 (the QR handoff), still open.

## PART 2 — FOR AI / DEVELOPERS

- Branch `job-12-counts-agree`, based on `origin/main` `6e5387107`.
- Build command: `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 PEDIGREE_HIDDEN_AUDIT=1
  npx vite build` (exit 0). `dist/build.json` = `{"entry":"assets/index-Plo9lZ8K.js",
  "appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T08:46:53.895Z","commit":"6e538710","dev":false}`.
- Walk method: Cloud browser tab, fresh profile, service worker blocked, localStorage key
  `pedigree.dev.moduleStatusOverrides.v1` = `{"reports":"active","economics":"active","admin":"active"}`;
  `Small` run from Settings → Admin → Storage Stress; all readings from the real screens before and
  after Clear, with 20 screenshots in `docs/agent/state/job-12-counts-2026-12-16/`.
- Docs-only change: two new docs pages (this state page and the findings page), screenshots,
  `docs/README.md` rows, `IDLE_WORK.md` job 12 marked done, and one `bo` wire entry.
- Checks: docs-only gates plus `verify:wire`, `verify:wire-index` after the wire append; no source,
  gate, ceiling, budget or keep-off list changed.
