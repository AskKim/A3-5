# SHAPE3-CERT-NOTE-1 — Certificate Note row at 320 px (2026-12-24)

**Job:** `SHAPE3-CERT-NOTE-1`, row 4 of `SHAPE-3-NARROW-DENSE-2026-12-24.md` only. No order file.
**Base:** `AskKim/A3-5` `origin/main` `8c7c8be19`; branch `freebuff/shape3-cert-note-1`.
**Code:** `src/components/BreedingScreen.tsx` only — the breeding certificate preview `extraToolbarContent` row. The label `Certificate Note:` and the placeholder `Optional stud service / pedigree note for recipient...` are unchanged. No `src/index.css` change; the ZOOM-98PX-FIT-1 area is untouched. No gate, cap, ceiling, boot-lock, deploy or live-repo change.
**Keeper build:** `npm run build` on the base tree plus this fix; base `/`, entry `assets/index-DhzzSZcS.js`, 378,456 B, sha256 `cc6a3ca3aa308ee8028db8eb1f3fa4bcb3c162fea5e4729d163d8ad20bfa8d62`, `builtAt` `2026-12-24T11:40:57.164Z`, commit `8c7c8be1` (the base commit; the code fix was uncommitted at build time), `appVersion` `0.1.0-alpha.4`, dev false, PWA precache 123 entries / 4,641.82 KiB.
**Evidence:** `docs/agent/state/shape3-cert-note-1-2026-12-24/` — `320-note-row.png`, `390-preview.png`, `1280-preview.png`.

## PART 1 — FOR HUMANS

### What changed at 320 × 568

The note row now stacks: `Certificate Note:` sits above the input, and the input spans the panel inner width. The placeholder reads to the end: `Optional stud service / pedigree note for recipient...`.

| Measure at 320 × 568 | Before (shape 3 row 4) | After |
| --- | --- | --- |
| Row direction | horizontal row | column, items stretch |
| Note input width | 181 px | **302 px** (panel inner width; panel 304 px wide) |
| Input content width | about 161 px | **280 px** at 11 px text |
| Placeholder | `Optional stud service / pedigre…` (cut mid-word) | **fits**, 273 px text in 280 px content box |
| Page width | 320 / 320 | 320 / 320 |

The measurement was taken in the live preview on the keeper build: input x 9, width 302, height 44, font 11 px, padding 10 px each side, border 1 px each side; placeholder text width 273 px <= 280 px content width. Label x 21, y 270; input y 292.66. The row starts below the preview toolbar; no other preview toolbar control moved. The note row wrapper is the only element changed.

### Unchanged at 390 px and desktop

`max-[24rem]` matches only widths up to 24 rem (384 px), so 390 px and 1280 px keep the existing horizontal row.

| Width | Row direction | Row box | Label | Input | Body |
| --- | --- | --- | --- | --- | --- |
| 390 × 844 | row | 348 px wide, 44 px high, x 21, y 312 | x 21, width 89 | x 118, width 251, height 44, font 16 px | 390 / 390 |
| 1280 × 900 | row | 982 px wide, 30 px high, x 149, y 138 | x 149, width 89 | x 246, width 885, height 30, font 12 px | 1280 / 1280 |

The 390 px screenshot shows the row as before (including the existing placeholder clip on that width, which the order says to leave unchanged). The desktop screenshot shows the full row and placeholder as before.

### Screenshots

![320 × 568: Certificate Note row stacked, input full width, full placeholder visible](./shape3-cert-note-1-2026-12-24/320-note-row.png)

![390 × 844: same preview, Certificate Note row still horizontal and unchanged](./shape3-cert-note-1-2026-12-24/390-preview.png)

![1280 × 900: same preview, Certificate Note row still horizontal and unchanged](./shape3-cert-note-1-2026-12-24/1280-preview.png)

### Browser notes

Playwright headless Chromium 159, fresh profile per width, keeper `dist/` served from loopback. Seed: `docs/fixtures/mock-herds/stonebridge-rabbitry-large.json` written to IndexedDB `pedigree_local_db` → `sqlite_files` → `pedigree_fallback_json` before app boot (1,500 animals / 408 breedings); opened Breeding → `Breeding Certificate` on ledger row `Stonebridge Rabbitry Indigo Garden × Stonebridge Rabbitry Bramble Crest`. 0 console errors and 0 page errors at all three widths. Manual check only; no new test.

## PART 2 — FOR AI / DEVELOPERS

- **Change (`src/components/BreedingScreen.tsx:446-462`):** the `extraToolbarContent` wrapper adds `max-[24rem]:-mx-3 max-[24rem]:flex-col max-[24rem]:items-stretch`; the label span adds `max-[24rem]:ml-3`; the input adds `max-[24rem]:w-full`. The negative inline margin lets the note input span the panel inner width at phone width while the label keeps its 12 px inset. Existing classes `flex-1 min-w-[200px]`, `px-2.5`, `text-xs`, placeholder and `aria-label` stay.
- **Why full width needed the extra 17 px:** at 320 px the high-zoom input rule renders 11 px text; the 54-character placeholder measures 273 px with that font. The 278 px row content box has 256 px after padding and border, so the row also spans the toolbar side padding at this width (302 px input, 280 px content).
- **Scope:** 390 px and desktop are above `max-[24rem]`; their computed row direction, label and input boxes are unchanged from before the fix. No other preview toolbar control classes or positions changed.
- **Checks:** `npm run build` PASS, `npx tsc --noEmit` PASS, `npm run verify:gates` PASS (see landing report). `verify:landing-tree` and docs checks ran before landing.
