# The core copy (Pedigree Express) — Kim's plan

## PART 1 — FOR HUMANS

Kim's plan for a second, much lighter product built from this repo once the main app is settled. This
is her backstory of 2026-12-13, kept in her own terms.

**What it is.** A second, much lighter product built from this repo once the main app is settled.
Working name was "core pedigree" — which is why the word "core" is largely avoided in code naming.
Names floated: Pedigree Express, Pedigree Mini, Pedigree Light. A name chosen recently fell apart on
2026-12-12; expect more names.

**Why it exists.** Kim saw early that this app would be heavy no matter how hard we fight memory. We
will keep fighting memory. But a leaner version is wanted to reach older devices and older browsers
that the main app cannot serve, with less memory.

**Preconditions — nothing starts before all of these.**

1. The engine is fully out and settled.
2. Plugins are settled.
3. Modules are settled.
4. The database is settled.
5. The main app is at MVP — including import/export and the QR module, because the copy will need it.

Then: copy the repo ("take apart with a fork"), strip everything the copy does not need, and try to
drive down memory footprint and device/browser requirement.

**The go/no-go.** If the gains are not big enough to justify maintaining two copies, the copy is
thrown in the bin. That is an accepted outcome, not a failure.

**When.** Roughly the V5 to V6 range. Some boundaries are vague on purpose, because a lot will change.

**Terminology — do not mix these up.**

- "Lean" does NOT mean this second product. "Lean" is the AI Studio workaround: AI Studio has a
  1,000-file cap, so a lean copy is created in a branch, developed in AI Studio's own dev repo, then
  fetched back and merged. Two workflows do the out and back trip. Bringing it back in is tricky and
  is its own risk.
- "Core copy" / "Pedigree Express" / "mini" / "light" = the second product.

## PART 2 — FOR AI / DEVELOPERS

Same facts as a checklist, so a reader can act on them without re-reading the prose:

- **Preconditions, all five, before any work:** engine fully out and settled; plugins settled;
  modules settled; database settled; main app at MVP, including import/export and the QR module.
  `AGENTS.md` §5.5 names this list. Nothing here fixes a measurement: the app a measurement would be
  taken against does not exist yet, so no size, memory or browser floor is recorded in advance.
- **Start:** fork the repo ("take apart with a fork"), strip what the copy does not need, then drive
  down memory footprint and the device/browser requirement.
- **Stop rule:** if the gains do not justify maintaining two copies, bin the copy. That is an
  accepted outcome.
- **Window:** roughly V5 to V6; the boundaries are vague on purpose.
- **Names:** "core copy", Pedigree Express, Pedigree Mini, Pedigree Light. "Lean" is the AI Studio
  workaround (1,000-file cap, lean copy in a branch, developed in AI Studio's dev repo, fetched back
  and merged) and is never a name for this product.
