SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk, 2026-12-26: the photo viewer

**Last-Edited Timestamp:** 2026-12-26

**Date:** 2026-12-26
**Repo:** `AskKim/A3-5`, base `origin/main` `e12ed6e44`
**Author:** bo
**Scope:** the animal photo gallery and its full-size viewer (`src/components/AnimalPhotoGallery.tsx`), reached from the Herd list and the animal record.

## PART 1 — FOR HUMANS

I walked the photo viewer as a keeper at phone width (390 × 844, touch on) and desktop width
(1280 × 800) on a fresh keeper build. Each width got its own fresh workspace, Rabbit only, empty
start. I added one animal, `Juniper` (`ARW-001`), with two photos through the **Add Rabbit** form,
then opened the animal record from the **Herd** list and tried every control the gallery and the
viewer offer. Two doors lead to the same photo viewer: the **View photo** button in the record
header, and the photo card / **Inspect full size** button in the gallery.

**Fixed on the branch, each with a red-first test:**

- `94b063cd1` — the primary-photo prompt told the keeper that tapping any thumbnail prints that
  photo; a thumbnail tap only previews it.
- `d7862b45a` — at 1280 the viewer close button, both viewer arrows, both gallery arrows, Inspect,
  Delete photo, Set as Cover, the caption field, Set Primary, Done and the delete-confirm buttons
  were under 44 × 44. At 390 touch every control was already 48 × 48.
- `129824f7a` — when the full-size photo could not be read from local storage, the message appeared
  only in the gallery behind the open viewer; the viewer stayed open on the thumbnail with no
  notice.

**Left open:** the viewer's top line clips a long caption and hides the photo position and size at
390; and the gallery uses two words (**Cover** and **Primary**) for one setting. Both are design
or terms calls, not cheap copy edits, and are explained below.

### Numbered findings

| # | Width | Status | What I saw | Screenshot |
| --- | --- | --- | --- | --- |
| 1 | 390 and 1280 | **Fixed `94b063cd1`** | Gallery, two photos, primary prompt visible. The sentence under **Primary Photo for Profile & Printed Pedigree** read `Tap any thumbnail below or mark your favorite as Primary so you can print it on official pedigrees.` I tapped the second, non-primary thumbnail: it became the active photo and the card showed `Set as Cover`, while the primary labels stayed `Primary ★` and `Set Primary` and no primary write happened. Tapping a thumbnail only previews it. The sentence now reads `Tap any thumbnail below to preview it, and use Set Primary to choose the photo that prints on official pedigrees.` Red-first: new assertion in `src/components/__tests__/animalPhotoGalleryEdges.render.test.tsx` failed on the old sentence, then passed. | Before: `390-20-tapped-non-primary-thumb.png`; after: `390-after-05-primary-prompt.png`, `1280-after-01-primary-prompt.png` |
| 2 | 1280 (390 touch passed) | **Fixed `d7862b45a`** | At 1280 desktop the viewer controls measured Close `36×36`, Previous and Next `40×40`; the gallery measured Set as Cover `103×28`, Inspect full size `30×30`, gallery Previous/Next `32×32`, Photo caption field `939×32`, Delete photo `30×30`, Set Primary `73×19.3`, the disabled `Primary ★` label `63×17.3`, the prompt Done `50×28`, delete-confirm `Yes, delete` `76×28` and `Cancel` `56×28`. At 390 with touch on all of them were 48 × 48. Every interactive control now states a 44 px minimum on both sides: after the fix at 1280 they all measure `44×44` or taller/wider (`Set as Cover` `103×44`, caption `925×44`, `Set Primary` `73×44`, `Primary ★` `63×44`, `Yes, delete` `76×44`, `Cancel` `56×44`); at 390 they remain 48 px or larger. Red-first: new `44 px controls` test in `animalPhotoGalleryEdges.render.test.tsx` failed on the 28 px Set as Cover class, then passed. | Before: `1280-05-viewer-from-header.png`, `1280-09-gallery-after.png`, `1280-12-delete-confirm.png`; after: `1280-after-02-gallery.png`, `1280-after-03-viewer.png`, `390-after-03-viewer.png` |
| 3 | 390 and 1280 | **Fixed `129824f7a`** | Gallery and viewer, a photo whose full-size copy fails to read from local storage. The gallery said `Could not open this photo. Try again, or close other tabs to free memory.` above the photo card, but opening the viewer put `role="dialog"` over that message. The viewer showed the thumbnail with no error inside it, so an open viewer hid the failure. The viewer now shows the same sentence in a `role="alert"` block inside the dialog when a photo write/open error is present. Red-first: new test in `src/components/__tests__/animalPhotoGalleryHydrationFailure.render.test.tsx` expects the message inside the dialog and failed when it was only outside, then passed. The failure itself needs the local-storage read to fail, so it was proved by the rendered test and not photographed in the keeper build; the screenshot shows the viewer surface where the message was missing. | `390-05-viewer-from-header.png`, `1280-05-viewer-from-header.png` |
| 4 | 390 (1280 passed) | **Open — design call** | Viewer header with a long photo caption. At 390 the caption `Left ear tattoo and side profile view of the rabbit sitting on the hutch shelf` showed as `Juniper — Left ear tattoo and side profile view of the ra…` and the whole `(2/2 · 1280×900 · 43.7 KB)` position and size run was hidden (measured scroll width 655 px in a 318 px box, `truncate`). At 1280 the full line fits with no clipping. Fixing it means choosing a header layout at phone width — wrap the caption, or move the position/size to its own line — which is a design call, not a copy fix. | `390-11-viewer-long-caption.png`, `1280-11-viewer-long-caption.png` |
| 5 | 390 and 1280 | **Open — terms call** | One photo flag has two names on one card: the active photo badge and button say `Cover Photo` / `Set as Cover`, while the prompt, thumbnail label and checkbox say `Primary Photo`, `Primary ★`, `Set Primary` and `Primary`. Both words appear together in the gallery at both widths. Picking one keeper word across the card is a terms decision (the printed-pedigree checkbox also says `Print primary photo`), so it is left open rather than edited on one sentence. | `390-21-after-set-as-cover.png`, `390-20-tapped-non-primary-thumb.png`, `1280-after-01-primary-prompt.png` |

### What passes

- **Both doors, both widths:** `View photo` in the record header and `Inspect full size` / the photo
  card open the same dialog on the right photo; closing returns focus to the button that opened it
  (`View photo full size` or `Inspect full size`).
- **Focus:** the viewer opens with focus on `Close photo viewer`; Tab and Shift+Tab stay inside the
  dialog (`Close` → `Previous` → `Next` → `Close`, and the reverse); Escape and the backdrop close it
  and restore focus. The delete confirmation moves focus to `Cancel`, and after deleting returns
  focus to `Delete photo`. `Done` dismisses the upload prompt.
- **Viewer controls:** close button, Previous/Next buttons and Left/Right arrow keys step with
  wrap-around (`1/2` ↔ `2/2`), and the header updates the dimensions and stored size. A reload
  re-opens the viewer with the full-size image.
- **Gallery controls:** `+ Add Photos` from the gallery uploads a second photo and opens the
  primary prompt; `Set as Cover` moves the cover and reorders the thumbnails; `Set Primary` sets the
  primary; caption saves on Enter and blur; `Delete photo` → `Yes, delete` removes one photo and
  keeps the record; `Cancel` leaves it.
- **No off-edge controls or sideways scroll:** every measured control stayed inside the viewport at
  390 and 1280 (`docScrollWidth` 390 and 1280), 0 console errors and 0 page errors at both widths.

### What this walk did not check

- A real phone, touch scrolling, the on-screen keyboard or a screen reader; the browser is headless
  Chromium.
- A photo whose full-size row is missing while a thumbnail exists (the loader resolves `null`); the
  `null` path was not reproduced in the browser.
- A real local-storage read failure in the browser; finding 3 is proved by the rendered test only.
- The photo viewer reached from any other screen; `AnimalPhotoGallery` is only rendered by the
  animal record, so both doors are on the record.

## PART 2 — FOR AI / DEVELOPERS

### Method and build

- Started from fresh `origin/main` `e12ed6e44` and ran `git submodule update --init packages/engine`
  first.
- Keeper build: `npm run build` (base `/`), entry before the fixes `assets/index-COSS-sTU.js`
  sha256 `a880aeb2c408`, after the fixes `assets/index-DLbSF0yO.js` sha256 `f61805f66bf2`
  (`node scripts/check-bundle-hash.mjs`). `dist/` copied to `~/serve-7b5b` and served with
  `vite preview --bypass-lock --host 127.0.0.1 --port 3011`; the page's entry script was checked
  against the build hash in the after pass.
- Driver: Playwright headless Chromium with the rootless libraries from `scripts/browser-libs`
  (`LD_LIBRARY_PATH=$HOME/.local/pw-libs/usr/lib/x86_64-linux-gnu`,
  `FONTCONFIG_FILE=$HOME/.config/fontconfig/fonts.conf`).
- Fresh context per width: 390 × 844 with `hasTouch: true, isMobile: true`; 1280 × 800 desktop.
  Onboarding: Continue, Continue, `Add your first animal`, `Finish setup`, Herd nav, `Add Rabbit`,
  name `Juniper`, `ARW-001`, two PNG photos (the 2026-12-24 workflow-title-clip screenshots),
  `Save Rabbit`, `Open Juniper`.
- Measurements: control bounding boxes and `document.elementFromPoint` hit check through
  `page.evaluate`; off-edge flags, `scrollWidth` vs `innerWidth`, and text clipping by
  `scrollWidth > clientWidth` with `overflow: hidden` / ellipsis.
- Screenshots under `docs/agent/state/photo-viewer-2026-12-26/` (`390-*`, `1280-*`,
  `390-after-*`, `1280-after-*`).

### Code anchors and proof

| Row | Source change | Red-first test | Browser proof |
| --- | --- | --- | --- |
| 1 | `src/components/AnimalPhotoGallery.tsx` primary prompt sentence only. | `animalPhotoGalleryEdges.render.test.tsx` `says a thumbnail tap previews the photo and Set Primary picks the printed one` failed on the old sentence, then passed; tap of non-primary thumbnail calls no `onSetPrimary`, `Set Primary` calls it with `p2`. | `390-after-05-primary-prompt.png` and `1280-after-01-primary-prompt.png` show the new sentence; the after pass log printed it at both widths. |
| 2 | `src/components/AnimalPhotoGallery.tsx`: `min-h-[44px]` (and `min-w-[44px]` on icon-only controls) on Set as Cover, Inspect full size, gallery Previous/Next, Photo caption, Yes/delete, Cancel, Delete photo, Done, Set Primary / Primary label, viewer Close and viewer Previous/Next. The touch `@media (hover: none)` 48 px floor is unchanged. | `animalPhotoGalleryEdges.render.test.tsx` `44 px controls` failed on `min-h-[28px]` Set as Cover, then passed for all listed controls; `Done` assertion added to the primary-prompt test. Focused 3 files / 34 tests pass. | After-pass boxes at 1280: Set as Cover `103x44`, Inspect `44x44`, gallery arrows `44x44`, caption `925x44`, Delete `44x44`, Set Primary `73x44`, Primary label `63x44`, viewer Close/Prev/Next `44x44`, Yes delete `76x44`, Cancel `56x44`, Done `50x44`. At 390: all `48×48` or larger. |
| 3 | `src/components/AnimalPhotoGallery.tsx`: `uploadError` block inside the viewer dialog (`role="alert"`, `w-11/12 max-w-md`, terracotta tint) after the header. | `animalPhotoGalleryHydrationFailure.render.test.tsx` new test opens the viewer after a rejected full-size read and expects the sentence `within(viewer)`; failed before the block existed, passed after. | Failure path requires the storage read to reject; covered by the rendered test, not photographed. Viewer surface shown in `390-05-viewer-from-header.png` / `1280-05-viewer-from-header.png`. |

Open rows carry no code change: row 4 is the viewer header layout (`AnimalPhotoGallery.tsx` viewer
top line, `truncate` on the name/caption/count block at 390); row 5 is the Cover vs Primary words
across the same card.
