SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State: the herd screen's photo control had no door on a phone

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

A keeper opened an animal, added a photo, and could not see the control that opens the photo. On a
390-wide phone the `Inspect` button sat 1,142 px down the page, below the first screen. The control
was there and visible, but a keeper had to hunt for it.

The fix is a door at the top: when the animal has a photo, its header now shows **View photo**. One tap
opens the same full-size photo viewer the gallery opens. The gallery below is unchanged.

Measured with `scripts/reachability.ts` on the built keeper app at 390, sample herd, one uploaded
photo:

| | Found | y | First screen |
| --- | --- | --- | --- |
| Before | 2 | 1,142 | no |
| After | 3 | 593 | yes |

## PART 2 — FOR AI / DEVELOPERS

**The defect.** The animal profile places `AnimalPhotoGallery` after the key-metrics row. At 390 its
own tap target (`button[aria-label^="Inspect"]`) measured y 1,142 on a 844-tall viewport. The
reachability probe said `REACHABLE — a keeper can use it without opening anything` with
`first screen no`, which is the verdict this job fixes: reachable in the DOM, not on the first screen.

**The change, smallest honest fix.**

- `src/components/herd/AnimalProfileView.tsx`: the header action row gains a `View photo` button
  (`aria-label="Inspect photo full size"`) when the animal has a photo. It opens the gallery's
  full-size viewer on the primary photo (or the first photo). It is a second door to the same
  viewer, not a scroll and not a new screen.
- `src/components/AnimalPhotoGallery.tsx`: new optional prop `inspectRequest?: { photoId; token }`.
  Each new token opens the lightbox on that photo. The token, not the object, is what opens it, so a
  profile re-render cannot reopen a viewer the keeper closed. `photos` is read through a ref so the
  effect runs only on a new request.
- No new module, no new route, no new file in the boot chunk; two existing files changed.

**Test first.** `src/components/__tests__/animalProfileView.render.test.tsx` gained two cases:

- `offers a named photo door in the header that opens the photo full size` — it failed before the
  change (`Unable to find role="button" name "Inspect photo full size"`) and passes after; it clicks
  the door and reads the dialog `Willow photo viewer`.
- `offers no photo door when the animal has no photo` — no dead control on an animal with an empty
  album.

The door's accessible name is its own (`Inspect photo full size`), so the gallery's existing
`Inspect <animal> photo full size` button cannot stand in for it in the test.

**The run, as run on this tree.**

```
npx tsx scripts/reachability.ts --url /herd/ --seed-herd --click "Reachability Doe" \
  --upload docs/agent/memory-map/photo.jpg --selector 'button[aria-label^="Inspect"]' \
  --width 390 --first-screen
before: found 2, visible yes, y 1142, first screen no
after:  found 3, visible yes, y 593,  first screen yes
```

**The look.** Built app served from `dist/`, sample herd, one photo, at 390x844 and 1280x800. The
door sits in the header row at y 593 (390) and y 321 (1280); clicking it opens the photo viewer at
both widths; console errors 0. Seen on the screenshots of this run, not inferred from the test.

**Checks on this tree.**

- `npx tsc --noEmit` clean.
- Focused suites: 8 files, 133 tests passed — the two animal-profile and photo-gallery suites plus
  the herd screen suites that render this header.
- `npm run verify:gates` PASS (54 gates; `verify:agent-config` needs `npm run rules:load` first and
  `verify:knowledge-base` needs `npm run knowledge:write` after the source change — both ran).
- `npm run build` exit 0; `npm run verify:chunks` PASS — largest code chunk 374 KiB, inside its
  ceiling; `npm run verify:bundle-budget` PASS for the keeper and the dev preview.

**What is left.**

- Landing. The branch is `freebuff/83d04e9df3a5efa9225c0040`; it lands through `npm run land` and the
  Merge Train. Merge ids belong to the landing record, not this page.
- Nothing waits on Kim. The gallery's own `Inspect` button stays where it is; this job added a door,
  it did not move the gallery.
- A wider question for the owner (not started): the whole photo section is still below the metrics
  at 390. Moving it would move every control under it, so this job did not.
