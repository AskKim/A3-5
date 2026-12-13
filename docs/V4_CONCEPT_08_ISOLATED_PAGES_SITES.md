# V4 Concept 8 — Two Small Sites, Each In Its Own Room

**Status:** a proposal for V4, not a commitment, and concept only. Row `X7` of
`docs/plans/handoff-v4-post-extraction-launch-readiness.yaml` implements it. No slice has run. The rules
this page proposes are listed on [`V4_CONCEPT_00_PROPOSED_RULES.md`](./V4_CONCEPT_00_PROPOSED_RULES.md).

## PART 1 — FOR HUMANS

The engine and the starter each get a small website. The engine's site is the reading room: what the
engine is, how it is built, where the examples are, and who already uses it. The starter's site is the
live demo: a person clicks around and sees the thing work.

**One important rule: each app keeps its own address.** A modern website can install itself on a phone
and can keep a copy of itself for when the network is gone. That stored copy belongs to an address. If
two apps share one address, one can serve the other's stored copy, and the user sees the wrong app. So
the showcase on the engine's site is a **list of links**. It never contains a copy of another app. Every
app on this shared host lives under its own repository's own address.

**The showcase is a simple list that grows by pull request.** Each card carries the app's name, one line
about what it does, a live link, a link to its source, and tags for what it uses. It starts with this
project and holds one empty slot for a future app.

**What proves the sites are right:** both addresses load, the demo works with the network off after one
online visit, the assistant index answers as plain text, and a check shows no showcase app registered a
worker under the engine's address.

## PART 2 — FOR AI / DEVELOPERS

**Row.** `X7` — isolated sites and the community showcase, a green slice in one run, in both repos.

**Paths.** `M5` leaves neither repo with a Pages workflow, so create one in each: `public/` site files
plus `.github/workflows/pages.yml` in the engine repo, and `.github/workflows/pages.yml` in the starter
repo publishing its own build (`C5` already writes the starter's `public/` assets, so add no page files
there). Engine site at `askkim.github.io/<engine-name>/`: overview landing page, API/architecture docs,
a link to `android-wrapper/BRIDGE_CONTRACT.md` in the home repo, the `public/llms.txt` `X6` wrote, a link
to the live starter demo, and a `Built With This Engine` showcase. Starter site at
`askkim.github.io/<starter-name>/`: only the live clickable demo, which doubles as the deployment check.

**Showcase data.** `showcase.json`, community pull requests welcome; each card carries the app name, a
one-line purpose, the live PWA link, the source repo link, and modules-used tags (`SQLite`,
`Android APK Wrapper`, `OCR`, `Google Drive Sync`). Seed it with The Free Pedigree Project and leave one
placeholder slot. Never nest a showcased app inside the engine Pages folder.

**The check.** `scripts/verify-pages-showcase.ts`: every card has the four fields, every link answers, and
no app directory sits inside the engine Pages folder. Commands: `npx tsx scripts/verify-pages-showcase.ts`
in the engine repo, `npm run build` in the starter repo, then a browser check of both subpaths.
`[OWNER-ACTION]` enabling Pages and pressing the first publish on each repo routes to the `[OWNER]` row.

**Deploy facts, restated because this row writes deploy workflows.** The dev deploy can never reach the
live repo: `deploy-pages.yml` in the home repo fails its first step when the repository is
`AskKim/Pedigree`. The live deploy stays manual — the owner presses it, and no agent dispatches,
retargets or edits it. The two new repositories get their own Pages setup and their own workflows; the
home repo keeps serving what it serves, and neither of its deploy scripts changes behaviour here.

**Out of scope.** Touching `AskKim/Pedigree`'s `release` branch, `deploy-pages.yml`, `release.yml`, the
Pages source, the custom domain or the `404.html`/site-identity wiring; a copied app inside the engine
site; an automatic `push` trigger on any live-serving branch; an agent enabling Pages or pressing
publish.
