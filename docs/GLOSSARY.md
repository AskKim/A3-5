# Glossary

## PART 1 — FOR HUMANS

Words the code, the docs and the keeper copy must keep apart. `npm run verify:cold-store` and
`npm run verify:engine-name` enforce the two that have drifted before.

- **Archived** — a state of an animal record. The record stays whole and drops out of pick lists and
  active views.
- **Cold store** — the place where offloaded data sits. An animal can be archived without being
  offloaded, and offloaded without being archived. Those are two different facts.
- **core** — not a name for our code. The reusable part is the engine and its features.

## PART 2 — FOR AI / DEVELOPERS

- **Archived** is `animals.archived`, the Archived status and `isAnimalArchived`. Nothing about the
  record state is renamed.
- **Cold store** is the OPFS `/cold` namespace and `offloaded_cold_key`. Do not use "archive" for the
  storage side anywhere; a backup ZIP is a file format and may keep the word. The rule lives in
  `src/domain/coldStoreGlossary.ts` and the gate is `scripts/verify-cold-store.ts`.
- **core** names a different, lean build, never our code. The rule lives in
  `src/domain/engineNamePolicy.ts` and the gate is `scripts/verify-engine-name.ts`.
