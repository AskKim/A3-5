# Dev — State of play

Last updated: 2026-12-12 evening, Central.

## Where the project is

- The app is cut to just below MVP, so two teammates can dogfood it. The `0.1.0-alpha.3` tag is not cut yet.

- Dev Pages is live at https://askkim.github.io/A3-5/ and serves the app. Dev builds mark themselves no-index, so they cannot take search traffic from the live site.

- The live site is a separate repository, deployed by hand, and is not in sync with dev. Do not compare it to a tag.

- The database shape is deliberately free to change until the foundation is settled. Renames and schema fixes are cheap now and expensive after a tag.

## What is running tonight

Work orders go out after the daily model limit resets, about 21:00 Central:

- the run-once prompt repair, an approved iteration round

- deleting an animal that is in use: counts, archive as the easy option, a silent internal backup, and a stub left behind so no pedigree breaks

- renaming the storage side to cold store, so "archived" means one thing only

- removing the stray "core" from our own file names

- moving two long format sections out of AGENTS.md into a linked page, and adding the line that keeps the lean build out of scope

- the V3 blockers: printed sheet, deep links, and the small UI items

## What waits on Kim

- the tag decision for `0.1.0-alpha.3`

- the settings page overhaul, frozen until its own work order

- the name for the lean build, still open

## What agents must not do

- Do not start the lean build, under any name, and do not plan it. It is deferred by decision.

- Do not edit the master system prompt. Behaviour belongs in AGENTS.md.

- Do not change either deploy script without restating the rule: the dev deploy may never reach the live repo, and the live deploy stays manual.

- Do not raise a memory or bundle budget. Squeeze first, and record the reason if a raise is ever needed.
