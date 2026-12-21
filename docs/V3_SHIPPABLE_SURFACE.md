# V3 shippable surface — what the owner ships, what stays hidden

Written 2026-12-08 for every agent working near the end of the V3 line. It records the owner's
product decision in plain terms, so an agent can tell a feature that ships from one that must stay
off the screen. It is a scope note, not a rule file: the binding rules stay in `AGENTS.md`.

## PART 1 — FOR HUMANS

### Why this page exists

Most of this app was built before it had modules. The feature set is rich, but much of it is not
proven yet. The owner is now tucking things away for the V3 build: only the tools that are tested
and ready will be visible to a real breeder. Everything else must be off the screen **and** out of
the release build. This page says what "ready" means here, and what that means for code.

### The shipping list

These are the tools a V3 user gets:

1. **Backup out.** Save a copy of the whole workspace off the device.
2. **CSV in.** Import a herd from a CSV file.
3. **CSV out.** Export the herd to a CSV file.
4. **The herd.** Animals exist, with their basic details: identity, sex, species, and who their
   parents are.
5. **The pedigree.** Show the current pedigree. Print or save it as a document.
6. **Breedings.** Record that two animals were bred. That is the record: sire, dam, date.
7. **Tasks.** Create the tasks that follow a breeding, pull tasks in from a calendar feed, and
   write tasks out to a calendar file.

If a screen does more than this list, the extra is either proven and included on purpose, or it is
meant to be hidden.

### After the tag

These come after the V3 tag, not in it:

1. **Restore in.** Bring a copy back, safely.

[`agent/V3_TAG.md`](agent/V3_TAG.md) puts import and restore after the tag and names **Back Up Now**
as the one durable backup action before it.

### Imports that are not in V3

The hidden Evans `.HTM` chart reader was removed on 2026-12-15 by Bea's ruling: it was hidden, had only
ever run on an invented sample, and no real Evans `.HTM` file exists. A `.XPEDX` reader and exporter and
the Everbreed (Hutch) import remain post-V3 and pre-V4: Kim ruled on 2026-12-14 that V3 ships with its
CSV path fully working and gains those imports after V3, with the gap between V3 and V4 kept short. No
Evans or Everbreed import is claimed to work until a real export file from that service has been run
through a reader. The sample files under [`fixtures/import-samples/`](./fixtures/import-samples/) are
ours, not a keeper's real export, so they cannot carry that claim. The needs list, with who can supply
each export, is in [`agent/team/STATE_OF_PLAY.md`](./agent/team/STATE_OF_PLAY.md).

### The hidden list, in practice

Most of the genetics feature is not shipping. That sounds odd, because the app has a lot of it:
coat colours, genotypes, carrier records, COI maths, a coat sandbox, a pairing matrix, a heritability
panel, and a genetics lab screen. None of that is proven to the owner's standard yet. It must not
appear in V3.

One conflict is recorded here on purpose: the plan is to show carrier status on the pedigree, and
that cannot happen in V3. The carrier records in the animal editor are not tested or ready either,
so that data entry is hidden too.

### What "hidden" means, exactly

- The screen, its route, its nav entry, its dashboard card and its deep link are gone.
- The screen's code is not in the release build, and not in the offline cache.
- Panels that a *staying* screen mounts are stubbed out too, once they are declared in
  `MODULE_MOUNTED_PANELS` (the list this line adds; see `docs/agent/rules/HIDE_MODULE.md` for the other
  four mechanisms).
- Stored records are never deleted. A hidden carrier field still loads and still saves with a
  backup or a CSV round trip. Only the way to edit or show it is gone.

## PART 2 — FOR AI / DEVELOPERS

### The one rule for new or unproven code

If a feature is not proven, declare it so that hiding its module removes all of it: give it a route
screen, or a `MODULE_BUILD_STUBS` row if it owns a panel alone, or a `MODULE_MOUNTED_PANELS` row if
a staying screen mounts it. `npm run verify:module-hidability` fails a module with no way out of the
build, on purpose.

A hidden feature must never be hidden with CSS, a settings flag or a `false &&` in a component.
Those leave the code in the release, in the precache, and in the chunk budgets, and they read as a
fix when they are not one. They also break the promise that "hidden" means "not in this build".

### Why genetics is the awkward case

`genetics` became a module on 2026-12-08 (`532b09f7`), long after its UI was built into breeding and
the animal editor. The switch therefore removes `/genetics` and nothing else. The coat sandbox
(223 nodes of a 1,083-node breeding mount), the comparison matrix (143), the COI/Punnett rail (29)
and the founder panel (9) are still mounted by breeding, and the carrier entry fields are still in
the animal editor. `docs/plans/handoff-gemini-v3-essentials-hide.yaml` is the work that closes that
gap. Its R1 row adds the missing mechanism; R2 to R4 hide the breeding panels, the editor fields
and the import/print notices.

The carrier engine (`src/domain/carrierGenetics.ts`, 13 KB in the release) stays on purpose. The
herd list, the animal editor, breeding and pedigree all read it, and stored records carry the data.
Removing it would break screens that ship, and would make a restored backup render differently.

### What an agent should do when it finds another unproven surface

Add a row to that plan. Do not widen a row that is already written, and do not hide the surface with
a local trick. A new row keeps each change one green commit, and keeps the list of hidden surfaces
in one place where the owner can read it.

### What is out of scope for V3, in code terms

- No genotype or coat-colour UI surfaced to a user who has not opted into a proven build.
- No carrier entry, carrier filter or carrier badge on a shipping screen.
- No genetics notice in an import review or a print preview.
- No new analytics panel that needs a lab screen to explain it.

### Where the detail lives

| Question | File |
| --- | --- |
| How hiding works, all five mechanisms | [`agent/HIDE_MODULE.md`](agent/rules/HIDE_MODULE.md) |
| The V3 hide work itself | Completed in `handoff-gemini-v3-essentials-hide` (plan deleted after landing) |
| Module ids and their status word | `src/app/moduleHiderIds.ts` |
| Why shared code stays, with the files that keep it | `src/app/moduleSharedCode.ts` |
| The current release scope | [`ALPHA_TO_BETA_SPEC.md`](specs/ALPHA_TO_BETA_SPEC.md), [`../ROADMAP.md`](../ROADMAP.md) |
