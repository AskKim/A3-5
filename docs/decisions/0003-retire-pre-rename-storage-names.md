# 0003 — Retire the pre-rename storage names outright

## PART 1 — FOR HUMANS

The project used to store data under an older brand name. Because no real user data existed yet, the
old names were removed outright instead of being kept readable, which leaves less code to maintain.

## PART 2 — FOR AI / DEVELOPERS

**Status:** accepted (2026-11-29)

## Context

The project carried an older brand in its persisted identifiers: database names, format tags, the
vault tag, an encrypted-envelope tag, OCR boilerplate and two fixtures. A partial rename had already
moved the display name and most internal ids onto the content-neutral `pedigree` token, and a copy
migration had been built so an install using the old names would keep working.

The owner has confirmed the operative fact: **there is no pre-existing data of any kind** — no
databases, no printed pedigrees, no exported files, nothing that would need re-importing. Testers
know not to rely on data while the database layout is still moving.

## Decision

Retire the old names outright. No compatibility readers, no copy migration, no alias:

- storage keys, format tags, vault and envelope tags are canonical-only;
- the pre-rename copy helper and its test are deleted;
- the remaining fallback readers for pre-rename folder-handle keys and the pre-rename portable
  bundle tag are deleted;
- the retired spelling is barred from tracked files by `npm run verify:naming`, with exactly three
  exemptions: `docs/archive/`, a `forbiddenSubstrings` declaration inside the improvements registry,
  and an explicit `naming-gate: allow` marker on a line that needs the phrase as ordinary English.

## Consequences

- A build from before this decision cannot read data written after it, and the app does not try to.
  That is correct while nothing has shipped; it would be wrong the moment real user data exists.
- Any future rename follows the rule already written in `formatTags.ts`: write the new value, keep
  reading the old one **only** for a tag a shipped release actually produced, and add a fixture
  proving an old file still loads.
- The gate is the forward-looking guard. It is intentionally stricter than the registry invariants:
  it scans the whole tracked tree, including the registry and the workflows, and it fails on prose
  as well as code. History is described by what the names were, not by retyping them.
- A conditional compatibility branch added "for safety" here is a defect, not diligence: it would be
  untested surface for data that does not exist.

## References

- `IMP-257` — deleted the pre-rename constants and the copy path.
- `IMP-258` — added the naming gate.
- `IMP-259` — deleted the remaining compatibility readers and artifact copies; extracted
  `src/domain/namingPolicy.ts`.
