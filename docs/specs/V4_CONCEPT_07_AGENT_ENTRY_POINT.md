# V4 Concept 7 — A Coding Assistant Can Pick It Up Cold

**Status:** a proposal for V4, not a commitment, and concept only. Row `X6` of
`docs/plans/handoff-v4-post-extraction-launch-readiness.yaml` implements it. No slice has run. The rules
this page proposes are listed on [`V4_CONCEPT_00_PROPOSED_RULES.md`](./V4_CONCEPT_00_PROPOSED_RULES.md).

## PART 1 — FOR HUMANS

A person is not the only one who arrives at a new repository. A coding assistant arrives too, often with
no memory and no patience. If the repository does not say how to install it, test it and stay inside its
walls, the assistant guesses, and guessing is how a working project gets broken.

**One page of instructions, at the top of each repo.** It lists the four commands (install, test, build,
verify), what may import what, which files are off limits, and where a waiting owner decision is written
down. Short enough to read in a minute.

**One index the assistant's tooling can fetch live.** A small text file lists where the architecture
page is, what the public exports are, the worked examples, and the phone-shell contract. A service can
then serve that text, so an assistant reads today's version instead of a copy from a year ago.

**Two recipes, copyable end to end.** The two things most people will actually want: add an offline
screen with its own table, and add a new action the phone can perform. Each recipe runs as written — no
"insert your own code here".

**Every public part says when to use it.** One or two lines above each export, in plain words: what it
is for, and what it needs. Plus a small folder of runnable examples, one per capability, and each example
imports only the documented doors.

## PART 2 — FOR AI / DEVELOPERS

**Row.** `X6` — agent entry, when-to-use JSDoc and examples, a green slice in one run, in both the
`engine` and `starter` repos.

**Paths.** Root `AGENTS.md` in both repos: install, test, build and verify commands; the layer import
boundaries that [`AGENTS.md`](../../AGENTS.md) §§3.1–3.3 already state, plus the React-free and
`lucide-react`-free rule this work order's decisions block adds; the off-limits files ([`AGENTS.md`](../../AGENTS.md)
§1 boot-entry lock, `release`, Pages workflows); and where an owner item waits. Engine repo `public/llms.txt` indexing architecture, public exports, the golden
examples, and a link to `android-wrapper/BRIDGE_CONTRACT.md` in the home repo — `M5` does not extract the
wrapper. `SKILL.md` recipes for the two common downstream jobs. Strict types on every public export, no
`any` in a signature and no type escape, each with a two-line JSDoc that says when to use it and what it
needs. A minimal `examples/` directory: offline SQLite screen, OCR pass, QR scan, Google Drive AppFolder
sync, an Android bridge call, each importing only documented subpaths.

**The check.** `scripts/verify-agent-entry.ts`: every command in `AGENTS.md` exists in the engine repo's
`package.json`, every path and URL in `AGENTS.md` and `llms.txt` resolves, every public export carries
the two-line comment, and no example uses an undocumented import. Command:
`npx tsx scripts/verify-agent-entry.ts && npx tsc --noEmit` in the engine repo. Each `SKILL.md` recipe is
run as written. The live `text/plain` fetch of `llms.txt` is reported under `X7`, once the site exists.

**Out of scope.** A new feature or a new export; a React helper outside the `./react` subpath; a CDN
script, font or snippet in an example (the engine's zero-CDN rule holds inside examples too); publishing
the package.
