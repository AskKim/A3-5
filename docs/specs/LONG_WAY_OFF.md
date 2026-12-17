SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A3-5 — Long way off: a soft list

## PART 1 — FOR HUMANS

Ideas worth keeping that nobody has scheduled. Nothing here is promised or gated. Each item says what must be true before it can start, and any item can be deleted without ceremony.

One naming rule, stated plainly: "core" is not the centre of the main app. In this project "core" names the lean Mini/Express build, the whittled-down copy that may never happen. The reusable part of this app is the engine, and no file or folder of ours carries "core" in its name.

## PART 2 — FOR AI / DEVELOPERS

An item leaves this list by becoming a work order, not by growing here. Nothing here may justify a budget raise today. Where `docs/plans/` already holds a row for an item, the row is linked instead of restated.

### Pedigree styling plugin

A plugin that changes how the pedigree looks, and takes on the weight of any custom fonts itself.
Must be true first: the plugin system exists; the pedigree template has had a real improvement pass;
the database has stopped moving; a few keepers use the app consistently.

### Selective recovery from backups

Bring back one deleted record from the app's own backups without restoring the whole workspace.
Must be true first: every backup proved by a restore round trip, and the schema stopped moving.
Kim's line: not V3, probably V5, no date. Until it ships keepers are told plainly that a delete is
permanent, because a repair tool that can fail is worse than none.

### Per-breed refinement of the early-breeding reminder

The species setting is a yes/no plus an age; within a species a small breed and a New Zealand differ
by months. Must be true first: the species setting has been in use long enough to show it is not enough.

### Species-level extras for litters

Fostering chains, split litters, a per-breed weaning age, an explicit death cause list per species.
Must be true first: the rearing-unit model is in use and has not needed rewriting.

### Calendar merge

The breeding calendar and the shell Calendar module are two things; whether they become one is
undecided. Must be true first: a decision, not machinery.

### Plugin system

Work can be added without everyone carrying every feature. The closest item here, because everything
above waits on it. Must be true first: the engine is out of the app as its own repo, still earning its keep.

### A real starter kit

A React-free engine repo, a starter repo with React components, and a quickstart site.
Must be true first: the engine extraction has reached the point where a second app could use it.
The row that holds it: `docs/plans/handoff-v4-boot-lock-shims-and-cutover.yaml` (C2 creates the
engine repo, C5 scaffolds the starter). Not restated here.

### Weaning notes per species

What is done to a litter at weaning differs by species: tattooing, sexing, first weigh-in, vaccines.
Must be true first: the litter unit exists and keepers ask for the checklist.

### The team module (Buffy, admin-owned)

One hidden module, owned by admin, holding state of play, claim board, decision inbox, handoff packets,
weekly digests and the chat week index. Read only; its own lazy chunk; dark in live; no product feature
depends on it. Must be true first: the docs folder has a structure and the files exist.

### The core copy for old barn devices

A second, much lighter product built from this repo once the main app is settled, not a whittling
down of it. Working names: core copy, Pedigree Express, Mini or Light. "Lean" is the AI Studio
workaround, never a name for this product. Must be true first: engine fully out and settled, plugins,
modules and database settled, main app at MVP with import/export and QR. Roughly V5 to V6; bin the copy if gains do not justify two copies. It may never happen.
The deferral is recorded in `docs/plans/handoff-v4-engine-extraction.yaml` ("DEFER MINI/EXPRESS SPLIT"),
and the plan for it is `docs/agent/rules/PEDIGREE_EXPRESS_PLAN.md`.

### How this list is kept

- One section per idea, short. If it needs a page, it is not long way off any more.
- Every item says what must be true first.
- An item leaves by becoming a work order, not by growing here.
- Nothing here may justify a budget raise today.
