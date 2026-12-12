# The breeder's first-run walk, 2026-12-12

## PART 1 — FOR HUMANS

One pass through the first things a new breeder does, on a real build. Three dead ends, worst first:
the Kits chip says zero while the kits are in the herd; an archived animal comes back to breeding with
one click, which the owner's rule says must not be possible; and every species row shows the same sample
numbers. Six other steps passed, and two were not walked. The fixes are rows W1 to W3 of
`docs/plans/workorder-first-run-walk-fixes.yaml`.

## PART 2 — FOR AI / DEVELOPERS

One pass over the owner's own list, on a real build (`assets/index-DS2t3AN1.js`, served from a fresh
copy of `dist/`), at 1280x800 and 360x640, by the recipe in `docs/agent/BROWSER_SCREEN_CHECKS.md`.
Each line is what was seen, with the steps to see it again. A failing line is a dead end she would
meet alone.

## Fails

| # | What | Repeat |
| --- | --- | --- |
| 1 | **The Kits chip reads `Kits (0)` while three kits sit in the herd** — the herd lists `Copper Creek Crimson Clover Kit #1`, `#2`, `#3` under the dam, and the chip above it still says zero. Another chat owns this fix; recorded, not fixed here. | `/breeding/` → `Log Kindling / Counts` → status `Born`, date `2026-12-12`, `Live Born (kits)` 3 → `Save Outcome` → `/herd/` and read the chip. |
| 2 | **A hard cull comes back with one click.** An animal archived to the tab shows `Restore to Active Herd` on its own page, and its editor's status list still offers `Kit / Active / Junior`. The owner's rule says a finished hard cull must be impossible to bring back. A product decision, not a crash: nothing here says which of the two paths is the mistake. | `/herd/` → open an animal → `Edit` → status `Sold` → `Save Rabbit` → the archive prompt → `Keep in Archived Tab` → reopen the animal → press `Restore to Active Herd`. |
| 3 | **The species step shows one set of sample numbers for every species** — `Rabbit Sample herd: 293 animals · 327 records`, then the same `293 animals · 327 records` beside `Goat` and `Sheep`. Either the numbers are real and identical by accident, or the row copies the first species' count. | Open a fresh workspace → setup step 1 `Continue` → step 2 `Choose your species` → read each row's `Sample herd:` line. |

## Passes

- **Setup** — three steps, plain words (`Everything stays on this device. Nothing is uploaded, and no
  account is needed.`), name optional (`Leave this blank to keep My Workspace.`), `Finish setup` lands on
  `/` with `My Workspace — All Species` and the notice `Sample data: 327 records across 1 species`.
- **Add an animal, then edit it** — `Add Rabbit` on the sample herd first asks `Sample rabbit data is
  still here … Remove 327 sample records, then add` / `Keep both`; `Keep both` then `Save Rabbit` added
  `Willow Bend Juniper NZR-901`; `Edit` → cage `Hutch R-09` → `Save Rabbit` kept it.
- **Kindling adds the kits** — three kits appeared as real records (`NZR-20-K1..K3`, `Doe/Buck · New
  Zealand Red · Active · Hutch R-06`). Only the chip counts them wrongly (fail 1).
- **Sold and archive prompts** — saving `Sold` opens `Archive … to OPFS` with `Keep in Archived Tab` and
  `Offload to OPFS /archives`, so the offload is a choice, not a surprise.
- **Certificate** — `/breeding/` → `Breeding Cert` → `Download .HTM` gives
  `breeding-certificate-…-2026-11-13.htm` and it reads correctly, with the owner line handled as in B6b.
- **Search** — the herd box `Name, ID, breed…` finds by name (`Firestorm` → 1 row) and by tattoo
  (`NZR-201` → 1 row); a miss says `No rabbit records match this filter.`
- **360 wide** — `/`, `/herd/`, `/breeding/`, `/pedigree/`, `/settings/` all measure
  `scrollWidth 350` against `innerWidth 360`: no sideways scroll.

## Not walked

- **Export then import the same file back** (step 6): not opened in this pass, so nothing is claimed
  about it.
- **The printed certificate as pixels** (step 5): the `.HTM` was downloaded and read as text; the page
  was not looked at in a print preview, so layout is unproven.
