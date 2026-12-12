SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Alpha 3 release readiness

## PART 1 — FOR HUMANS

A tag would still be refused today, but for a shorter list than before. The release checklist now has
3 steps left to run instead of 6, and the open "high" findings are 10: 4 are decisions only you can make,
3 are real code refactors, 2 are the same Search Console row counted twice, and 1 is a new finding I
found and did not paper over.

## PART 2 — FOR AI / DEVELOPERS

Read of `main` and a run of the release checklist on 2026-12-12. Nothing in the repository version, no
tag, no workflow and no setting was changed.

### The gate, before and after this turn

```
before: WART_TOTAL crit=0 high=9 med=33 low=20 info=28
        WARTS_NOT_RUN=6   WART_GATE: FAIL — critical or high findings are open.
after:  WART_TOTAL crit=0 high=10 med=33 low=20 info=30
        WARTS_NOT_RUN=3   WART_GATE: FAIL — critical or high findings are open.
```

The count went up because one more journey ran and found a real mismatch. That is the honest direction:
a step that never ran hides what it would have found.

### What `main` says now

| Check | Value | Verdict |
| --- | --- | --- |
| `package.json` version | `0.1.0-alpha.3` | Ready to tag `v0.1.0-alpha.3` |
| Four version files | `package.json`, `public/version.json`, `upgradeGate.ts`, `build.gradle.kts` all `0.1.0-alpha.3` | `verify:versions` PASS, 9 checks |
| Android pair | `versionCode` 2 ↔ `changelogs/2.txt`, 223 characters | Agrees |
| Precache | 4488 KiB over 146 entries | At the recorded ceiling; no raise |

### Steps that ran this turn

- **`click-through`** — ran for real: `npm run verify:click-through` against `dist/` in headless Chromium,
  3 of 3 journeys driven. `add-record` and `edit-record` PASS. `first-run` FAILS: see the new high below.
- **`ver-update`** — PASS, nothing to change: every version file already agrees and the changelog and
  roadmap sections for alpha.3 exist.
- **`release-recovery`** — written: anchors measured, three routes back named, rollback-ready yes.

### The 10 open high findings, and who closes each

| Finding | Who | What closes it |
| --- | --- | --- |
| Search Console / Bing verification and sitemap submission (crawl audit, counted as `crawl-setup` and `crawl-guide`) | **You** | Verify both properties, submit the 12-URL sitemap, record the URL count |
| `lightningcss` family, 12 MPL-2.0 build-time packages | **You** | Accept MPL-2.0 for build tooling on the record, or replace the minifier |
| Installed-client upgrade unverified — no tagged build in this tree | **You** | Fetch a tagged release and re-run that row, or run it on a device holding the last build |
| `ci.yml` failing step never read; no completed `main` run seen since the fix | **You** | Open the Actions run with a logged-in session and name the failing job |
| 13 files over 2,000 lines; 90 functions over 250 lines; `useWorkspaceStore` body 1,375 lines | **Nobody yet** | Real refactor work, 3 findings, not a decision and not a one-line fix |
| **New:** after setup a new user lands on All Species, the journey expects the Dashboard | **You** | Say which is right. The app's `resolveStartupLanding` starts at `home` and only opens the Dashboard for a deep link or a pinned species, so the code and the journey disagree. Then either the landing changes (with its unit tests) or the journey's expectation does |

### Steps still never run

`release-check-p1`, `release-check-p2`, `release-plan`. The last one aggregates the other two, so the
order is p1 → p2 → plan. None of them needs your account; they were not reached in this turn's time.

### The commands you would type, once the list above is closed

1. Run the three steps above and land their reports (an agent can do this).
2. Actions → **Release PWA & Android Bundle** → *Run workflow*, on `main`:
   `release_version` `v0.1.0-alpha.3`, `publish_github_release` **true**, `mark_prerelease` **true**,
   `allow_warts` **false**.
3. Check, in order: the summary shows `WART_GATE` passed and not overridden; the version check printed
   one version for all four files; the PWA archive and its SHA-256 exist; the GitHub Release is marked
   *pre-release*; the Android APK artifact exists; then press **Deploy Pages** in `AskKim/Pedigree` and
   smoke the live site in a fresh window, once in airplane mode.
