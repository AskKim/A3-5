SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Preflight warts — row R6 (2026-12-25 order, run 2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Row:** `R6` of `AskKim/staging` `plans/workorder-preflight-warts-2026-12-25.yaml` (Crawl: crawl-setup + crawl-guide HIGH 1, LOW 1, INFO 4). LOW: carry `location.search + location.hash` onto the onward link in `public/404.html`, or amend crawl-guide §2 if the no-redirect design is chosen. Fix the stale "Seventeen indexable URLs" comment in `public/sitemap.xml`. Leave the live dev-preview INFO as recorded; it is crawled on the product origin at release. HIGH is owner-only row `account-verification-strings` in `humanAttentionRegister.ts` and is left untouched.

**Proof line:** `npm run -s verify:site-identity` passes on the subpath build and `public/404.html` keeps the query and hash. Owner row stays in the human queue.

**Base:** `AskKim/A3-5` `origin/main` `f986c29d9`.

## PART 1 — FOR HUMANS

The two source repairs were already landed on `origin/main` by `2b234f2cf`, and the precache-budget trims `7e9d7b84b` and `233b824f0` kept the onward link and the short 404 header. This run re-checked them and fixed the one thing that did not hold on a real build: the sitemap comment's count sentence.

1. **404 onward link.** `public/404.html` gives the onward link `id="onward"` and sets its address to the build base plus `location.search + location.hash`. A keeper who reloads a deep link keeps the query and the hash. The no-redirect design stays; `crawl-guide` §2 already says "preserved", so §2 was not changed.
2. **Sitemap count comment.** The comment had been rewritten to say "seventeen today; the build rewrites this count when a hidden module drops a screen", but the build's own count rewrite (`pruneSitemapRoutes` in `scripts/hidden-omission-plan.ts`) matches the phrase `<word> indexable URLs`. With that phrase gone, the dev-preview build pruned 7 hidden screens to 10 URLs while the comment still said "seventeen today". The comment now says "Seventeen indexable URLs: the landing page plus one page per deep-linkable screen (the build rewrites this count when a hidden module drops a screen)." On the source template it reads 17, and a build that drops hidden screens rewrites it to the real number.
3. **Left alone.** Row `account-verification-strings` in `src/domain/humanAttentionRegister.ts` is Kim's HIGH row and was not edited. The live dev-preview INFO stays as recorded. No gate, ceiling, workflow, prompt, `AGENTS.md`, engine pin, deploy script or new automated test changed.

## PART 2 — FOR AI / DEVELOPERS

- Subpath build: `npm run build -- --base=/A3-5/`, exit 0; precache 121 entries (4,682.35 KiB).
- `npm run -s verify:site-identity -- --base="/A3-5/"` — PASS: `10 canonicals, 10 sitemap URLs, robots.txt and the 404.html redirect all agree on https://askkim.github.io/A3-5/ (base "/A3-5/")`.
- `dist/sitemap.xml` after the build: 10 `<loc>` entries, and `pruneSitemapRoutes` rewrites the comment's count word to `10 indexable URLs`, matching the 10 emitted URLs. The source `public/sitemap.xml` carries 17 `<url>` entries and the word `Seventeen`.
- 404 query/hash check (jsdom on `dist/404.html`, URL `https://askkim.github.io/A3-5/no-such-path?route=herd&species=Rabbit#top`): `onward.href=https://askkim.github.io/A3-5/?route=herd&species=Rabbit#top`.
- Changed in this run: `public/sitemap.xml` comment line only, plus this page, its row in `docs/README.md` and its line in `docs/agent/LIVE_DOCS.txt`.

### Limits

- The 404 check ran in jsdom, not a browser; no screen was opened for this row.
- `verify:site-identity` and the 404 check are the row's proof; the full `verify` gate and coverage suite were not run on this docs-and-comment change.
- The live dev-preview INFO and the HIGH owner row were not re-checked in the app; they stay as recorded.
