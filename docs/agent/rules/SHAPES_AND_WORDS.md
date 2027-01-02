SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Dev — Shapes and words

## PART 1 — FOR HUMANS

Kim's design conversation of 2026-12-13, 21:57 to 22:44, written down so it survives the night. This is what the app is made of, in plain words, and where the engine stops and the app starts.

## PART 2 — FOR AI / DEVELOPERS

## Why this exists

The engine is meant to be reused by someone else. That only works if its shapes are general and its words are honest. Tonight's talk found out which shapes the app already has, which it is missing, and which of its words carry two meanings.

## The groupings

Eleven kinds of thing keep turning up in record-keeping apps. The app has most of them, sometimes without naming them.

Subject: a thing with a record and relationships. Rabbit, goat, animal, but equally a machine, a person, a lot.

Item: a row on a list with a state. A task. Also a shopping line, a punch list, a waitlist entry.

Event: something that happened on a date, attached to a subject. A breeding, a service call, a vet visit.

Container event: a thing with a date range, a place, participants and its own items inside it. A show, a season, a project, an order. Kim's addition, and it is the one holding several of the others together.

Measurement: a number, a date and a unit, attached to a subject. Weights today.

Document: a thing that gets issued and printed, with a date and a version. A pedigree, a certificate, an itinerary, a flyer. It reads the others and owns no data.

Link: the relationship itself, with a kind and often dates. Parent to child. Owner to animal. Animal to sale.

Party: a person or a business, with roles over time. Owner, buyer, seller, vet, judge, exhibitor.

Place: a barn, a pen, a pasture, a cage.

File: a photo or an attachment, with its own rules about size and storage.

Setting: a rule that belongs to a group rather than a record. Per species, per keeper.

## The shapes the engine is missing

Party with dated roles. One shape covers owner, buyer, seller, vet, judge and exhibitor, and it gives ownership history, which pedigrees want anyway. Today an owner is a field on an animal, not a link with a start date. The CRM module is the first consumer of this shape, not the owner of it. If the CRM invents its own contact record, the vet and judge work will copy it.

Container event. You already have the small event. This is the one that has items inside it and touches four groupings at once.

Place can wait. It stays a label on the animal until a cage needs a history of what lived in it.

## Items and events are not the same

Both carry dates, and that hides a real difference. A task is an item: a state and a due date. A breeding is an event: it happened and stays true.

The calendar shows both, and that is deliberate. The calendar module exists to gather anything useful to the owner: tasks, shows, show dates, breedings. The breeding page keeps its own list because that is a working list, not a diary.

So the calendar needs one small contract every module can emit: a date, a title, what it points at, and which module it came from. Under that contract each module writes in, and the calendar owns nothing. That contract is not built yet: today the calendar reads the other modules' records, and no module writes into it.

## Files are two kinds

Files the app owns go into the backup: the workspace records, photos and printable binder pages.

Files the app does not own are references: the vet's records on the keeper's own disk, copyrighted material. The app helps the keeper find them and never copies them, so they never enter a backup. Both shapes need naming in the engine, and the backup must say which is which. That distinction is also the copyright line.

## The words

Cull. The animal is leaving the herd. Soft cull: it leaves alive, sold or given to another keeper. Hard cull, also called terminal cull, from the livestock term terminal sire: its end point is butchering.

Marked is not the same as done. An animal marked for a soft cull is a plan. An animal that has been culled is a fact, and the fact needs a date and a disposition: where it went, whether it left alive, and whether the money was for the animal or for the meat.

A steer shows why the line is fuzzy. It is terminal from the knife, may still be shown, may work as an ox, and stays in the herd book for a season or two, alive and edited. Sale books and meat books overlap, because a terminal animal can be bought alive and butchered later by whoever owns it. So the for-sale list is a list of live animals going to a new keeper, and nothing else belongs on it.

A flagged animal is still a living record with a feed bill and editable attributes. Nothing about the flag may archive it or stop its record being edited. It leaves when it leaves, and the keeper confirms that.

## Modules and the V3 trim

Modules are how unfinished things are kept without being deleted. Some of them hold features that do not strictly belong together; that is accepted, because the alternative is losing work nobody can find again.

Before V3, the cull-related screens may be hidden. Hidden means out of the menu and every door, with the source and tests still in place behind the existing module switch; the screen, stubbed panels and the `public/` payloads leave the keeper build. Nothing is commented out and nothing is deleted. A list in the repo must say what is off and why, because the next agent will find it switched off and call it a bug.

The pre-flight launcher prompts live in real files under `prompts/preflight/uni/`; the launcher never rewrites itself (every step line stays armed, and completion is recorded only in `docs/preflight-state.json`), and nothing is commented out.

Its companion page, [`MODULES_AND_OVERLAPS.md`](./MODULES_AND_OVERLAPS.md), takes the same talk one step further: which module holds each of these things, which module owns it, and where two modules meet.
