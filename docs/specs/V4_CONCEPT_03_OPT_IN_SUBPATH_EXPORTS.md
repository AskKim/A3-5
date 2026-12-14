# V4 Concept 3 — Big Optional Parts Load Only When Asked

**Status:** a proposal for V4, not a commitment, and concept only. Row `X2` of
`docs/plans/handoff-v4-post-extraction-launch-readiness.yaml` implements it. No slice has run. The rules
this page proposes are listed on [`V4_CONCEPT_00_PROPOSED_RULES.md`](./V4_CONCEPT_00_PROPOSED_RULES.md).

## PART 1 — FOR HUMANS

Some of the engine is heavy: reading text from a photo, making QR codes, talking to Google Drive,
signing in to Google Calendar, or keeping the database in the browser's own file store. A small app may
want none of it.

**One front door, several side doors.** The engine's front door gives an app the basics. Each heavy part
has its own side door, and an app opens only the doors it needs. If an app never opens the photo-reading
door, the photo-reading code never becomes part of its download. That is the whole promise: a small app
stays small.

**The install is small too.** The published package ships code, not our documentation pages, not our
website files and not sample output. A person who installs the engine gets the engine.

**What has to be written down.** How to open a side door, and the rule for version numbers: a breaking
change gets a new major number, a new capability gets a minor number, a fix gets a patch number. The
rule lives where a contributor looks, not only in a promise in a chat.

**Not in this step.** Publishing the package, and anything about who pays for a download. Publishing is
your decision and it waits.

## PART 2 — FOR AI / DEVELOPERS

**Row.** `X2` — opt-in subpath exports and a lean package, a green slice in one run, in the `engine`
repo only.

**The check.** `scripts/verify-opt-in-exports.ts` (dual-audience header, one row in the `scripts/README.md`
that `X1` adds). It proves every optional capability is reachable only through its own documented
subpath — Google Drive AppFolder sync, OCR, QR codecs, Google Calendar auth, OPFS SQLite — and that none
of them is reachable from the root entry. It also proves `react` and `lucide-react` appear in no
`@engine/*` or `@features/*` import, and that a downstream app can pin through those subpaths.
Command: `npx tsx scripts/verify-opt-in-exports.ts && npx tsc --noEmit && npm pack --dry-run`, then one
throwaway consumer that imports a single subpath and typechecks.

**Manifest and docs.** Add `files` to `package.json` when the copied manifest has none, and confirm it
excludes `docs/`, Pages assets and example output. Add `CHANGELOG.md` and the semantic-versioning rule
to `CONTRIBUTING.md`. Publishing stays out of scope and routes to the `[OWNER]` row of the work order as
`[OWNER-ACTION]`.

**One check, not two.** Pedigree's `scripts/verify-framework-exports.ts` is written by `P1` and repointed
by `P5`; `X2` adds the engine repo's own check beside it and never copies it.

**Out of scope.** `npm publish`; any GitHub Release; a dependency change; a React helper outside the
documented `./react` subpath; an edit to `shareTargetInbox.ts` or `src/sw.ts` (starter-side, `C5`/`X1`).
