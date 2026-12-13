# GC honour line, seen on screen 2026-12-12

## PART 1 — FOR HUMANS

One animal with a Grand Champion number, looked at on a real screen at three widths, so a doubled
prefix cannot come back unseen.

## PART 2 — FOR AI / DEVELOPERS

Animal: Copper Creek Firestorm, stored GC number `GC-NZR-201`.

| Width | Line under "Show Legs / GC" | Screenshot |
|---|---|---|
| 1280x900 | `GC #NZR-201` | `honour-1280.png` |
| 390x844 | `GC #NZR-201` | `honour-390.png` |
| 360x640 | `GC #NZR-201` | `honour-360.png` |

Before the fix both the animal page and the pedigree panel printed `GC #GC-NZR-201`, because each
surface printed the stored value under its own `GC #` prefix. Both now call `buildShowHonorParts`
(`src/domain/grandChampionLabel.ts`). The raw "Registration / GC" line still shows `GC-NZR-201`, which
is the value as stored, not a doubled prefix.
