# V4 Concept Set — The Rules These Pages Propose

**Status:** a list of proposals, not decisions. Nothing here is agreed, and nothing here is enforced.
`docs/decisions/decisions.json` is untouched.

## PART 1 — FOR HUMANS

The eight pages in this set describe work that has not started. This page lists every rule they state
that no older spec already carries, one line each.

Read a line like this: the rule, then the page that states it, then what would hold it true if you
adopt it. Where it says nothing enforces it yet, the page states the rule and no script reads it.

**None of these is binding.** A concept page is a plan, not a promise. When you approve one, it becomes
a row in `docs/decisions/decisions.json` with the thing that enforces it.

- **01** The two public repo names must pair, and carry neither our product name nor the word "framework". *Held by:* nothing yet — your choice.
- **01** Both new repos must carry the About line, the seven topic words, the coding-assistant docs registration, and Pages source set to GitHub Actions. *Held by:* nothing yet — read by hand in each repo's settings.
- **01** The first way to use the engine is a Git submodule; a numbered npm release waits. *Held by:* nothing yet — your press.
- **01** Every concept document writes the placeholder names (`<name>-engine`, `<name>-starter`) and never a guessed name. *Held by:* nothing yet.
- **02** The word "pedigree" may sit in a stored key, cache name or file name only as a default an app can override. *Held by:* `scripts/verify-shareable-identifiers.ts` (X1).
- **03** A heavy optional part must be reachable only through its own documented subpath, never the root entry. *Held by:* `scripts/verify-opt-in-exports.ts` (X2).
- **03** A breaking change gets a major number, a new capability a minor number, a fix a patch number, written in `CONTRIBUTING.md`. *Held by:* nothing yet.
- **03** The published package must ship no documentation, no website files and no sample output. *Held by:* the `files` list in `package.json` plus `npm pack --dry-run` (X2).
- **04** `android-wrapper/BRIDGE_CONTRACT.md` is the one contract, and the check fails when the page and the Kotlin disagree. *Held by:* `scripts/verify-bridge-contract.ts` (X3).
- **04** Every build-time wrapper choice lives in `wrapper.properties`, and gradle, manifest and strings may not hardcode it. *Held by:* `scripts/verify-wrapper-config.ts` (X3).
- **04** A host web app may implement only the subset of bridge methods it names. *Held by:* `scripts/verify-bridge-contract.ts` (X3).
- **04** The bridge transport is plain `window.<bridgeObject>` messaging carrying a JSON envelope. *Held by:* `scripts/verify-bridge-contract.ts` (X3) proves the method list; nothing yet proves the envelope.
- **04** Pedigree's current values stay the committed defaults in `wrapper.properties`, so the APK build stays repeatable. *Held by:* nothing yet.
- **04** A shell that is not built says so in its own file, carries its `BRIDGE_CONTRACT.md` stub, and imports nothing it does not use. *Held by:* nothing yet.
- **05** A fresh clone must start with one install and one start command, and the demo must keep a row across an offline reload. *Held by:* `scripts/verify-starter-demo.ts` (X4), plus a device check.
- **05** The template must carry no account, key, secret, `.env`, cloud service or database server, and no engine documentation or showcase. *Held by:* `scripts/verify-starter-demo.ts` (X4).
- **05** The template holds three things only — how to start, the demo, the licence files — so a newcomer deletes nothing. *Held by:* `scripts/verify-starter-demo.ts` (X4), in part.
- **06** Every link and command in both READMEs must resolve or exist, and each licence bullet must name its file. *Held by:* `scripts/verify-readme-claims.ts` (X5).
- **06** The name and the branding are not part of the licence. *Held by:* nothing yet.
- **06** No README line may show a Google sign-in as present. *Held by:* nothing yet — the claim check proves links and commands, not what a sentence means.
- **06** A sentence about the phone's own browser tab names it only as a later route for a sign-in, never as a working feature. *Held by:* nothing yet.
- **06** Both READMEs carry a short comparison table that names the solved pain and says plainly what the project is not. *Held by:* nothing yet.
- **07** Each repo's `AGENTS.md` may name only commands that exist, and every path and URL in `AGENTS.md` and `llms.txt` must resolve. *Held by:* `scripts/verify-agent-entry.ts` (X6).
- **07** Every public export carries a two-line comment saying when to use it and what it needs. *Held by:* `scripts/verify-agent-entry.ts` (X6).
- **07** No example may import an undocumented subpath. *Held by:* `scripts/verify-agent-entry.ts` (X6).
- **07** `llms.txt` is served live as plain text, so an assistant reads today's copy. *Held by:* a browser check of the site (X7).
- **07** Every public export carries a strict type, with no `any` in a signature and no type escape. *Held by:* nothing yet — `npx tsc --noEmit` lets a written `any` through.
- **07** Each `SKILL.md` recipe runs as written, and each capability has one runnable example. *Held by:* nothing yet — run by hand as the `X6` acceptance step.
- **08** Each app on the shared host keeps its own address, and the showcase is links only — never a copied app. *Held by:* `scripts/verify-pages-showcase.ts` (X7).
- **08** Each showcase card carries a name, one line, a live link, a source link and tags, and one slot stays empty. *Held by:* `scripts/verify-pages-showcase.ts` (X7).

## PART 2 — FOR AI / DEVELOPERS

Each line above names the concept page that states the rule. Do not cite a concept page as an agreed
rule, and do not add these to `docs/decisions/decisions.json`. A register row needs something that
enforces it, and most of the checks named above do not exist yet; `npm run verify:decisions` gates that
file, so a wish written there reads as binding to the next run.

Approval is one pass by the owner when V4 starts. On approval each line becomes a `soft`, `rule` or
`gated` row of `docs/decisions/decisions.json` with its enforcement named, and the check is written in
the same run that starts the row it protects.

`X1`–`X7` are rows of `docs/plans/handoff-v4-post-extraction-launch-readiness.yaml`. The page numbers
refer to `V4_CONCEPT_01` to `V4_CONCEPT_08` in this folder.
