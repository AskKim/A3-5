SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Dev — Tab order and focus on the add-animal form, measured 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

**Tier A job 6** of [`state/IDLE_WORK.md`](./state/IDLE_WORK.md): "Tab order and focus on the add-animal form. Done when the file names every stop that is out of order or invisible."

**Answer in one line:** no stop is out of visual order; one stop is invisible — the fourth press of Tab on **Birth Date** draws no focus ring; and the form opens with focus already on **Close modal**, not on Animal Name.

## PART 1 — FOR HUMANS

### What I did

I built the app, opened it in a real browser, opened the add-animal form on the Herd screen, and pressed Tab until the focus came back to where it started. I did that at a phone width (390 x 844) and a desktop width (1280 x 800). I did it again with both optional boxes open. I did it once backward with Shift+Tab. Then I took a picture of the Birth Date box at each of its four stops and looked at the pictures.

Nothing on the form moved, so this page reports no fix. It names what is wrong and what is right.

### The stops that are out of order

**None.** At both widths the Tab order runs straight down the form: Close, Animal Name, Ear Tattoo, the three sex buttons, Herd Status, the first optional box, Breed, Variety, Cage, Birth Date, Weight, Weight unit, Show Legs Won, Sire, Dam, the second optional box, + Select Photo(s), Cancel, Save. Every stop sits below and to the right of the one before it. Shift+Tab walks the same line backward and gives the same order.

### The stops that are invisible

**One: the fourth press of Tab inside Birth Date.**

Birth Date is one box that takes **four** presses of Tab: month, day, year, and then a fourth stop. The first three draw a green ring around the box and put a blue block on the part you are on. The fourth draws nothing: no ring, no blue block, nothing that says where you are. A keeper who presses Tab there sees the screen freeze. My picture of that stop is plain; the picture of the stop before it has both the ring and the blue block.

### The stops that are in order but wasteful

These are not broken, and the order is correct. They cost presses.

- **One choice, three presses.** Sex is Buck, Doe and Unknown, and each is its own button, so a keeper presses Tab three times to reach Herd Status. The same shape appears in the first optional box for ownership: Owned, Reference, Outside, three more presses. A radio group would take one press and the arrow keys.
- **One value, four presses.** Birth Date above. Weight, Weight unit and Show Legs Won are separate boxes, which is correct, but Birth Date alone takes four.

### Where the focus is when the form opens

On **Close modal**, the X in the top right corner. Not on Animal Name. Nothing is typed yet, so a keeper's first Tab goes to Animal Name, and the second to Ear Tattoo — one press more than needed, and the first press lands on the button that throws the form away.

### What is right, and should not be touched

- 21 different controls at phone width, the same 21 at desktop width, in the same order.
- Every stop except the Birth Date's fourth has a 2-pixel green ring with the app's own colour, and the ring is drawn on screen, not off it.
- No stop was hidden behind a banner or a footer at either width: at every stop, a tap in the middle of the focused control reached that control.
- Focus cannot leave the form. At the last control (Save) the next Tab comes back to Close; at Close the Shift+Tab goes to Save.
- The whole form is one Tab loop, 21 stops, and it closes: the 24th press is Close again and the 25th is Animal Name.
- Press Save with the name empty: focus goes back to Animal Name, the form scrolls to its top, and the red line says "Enter a name for this animal before saving. Name and tattoo are required."

### What I could not do

- I did not measure the stops that only appear after a keeper does something: the "Save anyway" button after a reused ear number, Sale details, Loss details, the cull box, the searchable parent picker, and the carrier-trait box. They are listed in Part 2 as unmeasured.
- I did not try a screen reader, a real phone, or Safari. All numbers are Chromium 159, headless, on the built app.
- I did not change code. Tier A changes no code.

## PART 2 — FOR AI / DEVELOPERS

### The build and the base

- Tree: this dev copy, `AskKim/A3-5`, commit `bc253bca1` at measurement time.
- Build: `npm run build`, base `/` (`dist/index.html` loads `/assets/index-CUxlwmws.js`).
- Served: `cp -a dist $HOME/serve`, then `python3 -m http.server 3008 --directory $HOME/serve --bind 127.0.0.1`; the page opened at `http://127.0.0.1:3008/herd/`.
- Browser: Playwright Chromium 159.0.8154.6 (headless shell v1255), `npx playwright install chromium`, then `sh scripts/setup-browser-libs.sh` for the shared libraries on this rootless host, then
  `LD_LIBRARY_PATH=$HOME/.local/pw-libs/usr/lib/x86_64-linux-gnu FONTCONFIG_FILE=$HOME/.config/fontconfig/fonts.conf node <the probe below>`.
- Seeding: the fresh profile walked Getting Started with its defaults to `Finish setup`, then `Add Rabbit` on `/herd/`. Page title was `Herd`; `pageerror` count was 0 in all three runs.

### The probe

Run from the repo root with `node probe.mjs <width> <height> <openDetails 0|1> <outFile>`. It is not committed; it is the whole measuring device.

```js
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
const [width = '390', height = '844', openDetails = '0', out = '/tmp/tabwalk.json'] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: +width, height: +height } })).newPage();
await page.goto('http://127.0.0.1:3008/herd/', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('#page-title', { timeout: 60000 });
for (let i = 0; i < 6; i += 1) {                       // Getting Started, defaults
  const finish = page.getByRole('button', { name: /Finish setup/i });
  if (await finish.count()) { await finish.first().click(); break; }
  const cont = page.getByRole('button', { name: /^Continue$/ });
  if (!(await cont.count())) break;
  await cont.first().click(); await page.waitForTimeout(150);
}
await page.waitForTimeout(1500);
await page.getByRole('button', { name: /^Add [A-Za-z]+$/ }).first().click();
await page.waitForSelector('[role="dialog"][aria-modal="true"]');
await page.waitForTimeout(600);
if (openDetails === '1') await page.evaluate(() => document.querySelectorAll('[role="dialog"] details').forEach((d) => { d.open = true; }));
const snap = () => page.evaluate(() => {
  const el = document.activeElement; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
  const top = r.width && r.height ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
  return { tag: el.tagName.toLowerCase(), id: el.id || null, text: (el.getAttribute('aria-label') || (el.labels && el.labels[0] ? el.labels[0].textContent : '') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 70),
    rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }, outlineWidth: cs.outlineWidth, outlineStyle: cs.outlineStyle,
    hitSelf: top ? top === el || el.contains(top) || top.contains(el) : null, formScrollTop: document.querySelector('[role="dialog"] form')?.scrollTop ?? null,
    inDetails: el.closest('details') ? (el.closest('details').open ? 'open' : 'closed') : null, inDialog: Boolean(el.closest('[role="dialog"]')) };
});
const stops = [{ step: 0, note: 'initial focus', ...(await snap()) }];
for (let i = 1; i <= 90; i += 1) { await page.keyboard.press('Tab'); stops.push({ step: i, ...(await snap()) }); if (!stops.at(-1).inDialog) break; }
writeFileSync(out, JSON.stringify(stops, null, 2));   // reverse run: focus Close modal, then Shift+Tab 6x
await browser.close();
```

### The measurements, closed by default

Identical at 390 x 844 and 1280 x 800: 26 recorded entries, **21 different controls**, wrap at the 24th press.

| Press | Control | `outline-style` / `outline-width` |
| --- | --- | --- |
| 0 (on open) | `button` "Close modal" | none / 3px |
| 1 | `#_r_0_-name` | solid / 2px |
| 2 | `#_r_0_-tattoo` | solid / 2px |
| 3, 4, 5 | buttons Buck, Doe, Unknown | solid / 2px |
| 6 | `#_r_0_-status` | solid / 2px |
| 7 | `summary` "More details (optional) — ownership, cost, sale and cull" | solid / 2px |
| 8, 9, 10 | `#_r_0_-breed`, `#_r_0_-variety`, `#_r_0_-cage` | solid / 2px |
| 11, 12, 13 | `#_r_0_-birth-date` (mm, dd, yyyy) | solid / 2px |
| **14** | **`#_r_0_-birth-date` (fourth stop)** | **none / 3px** |
| 15, 16, 17 | `#_r_0_-weight`, `#_r_0_-weight-unit`, `#_r_0_-legs` | solid / 2px |
| 18, 19 | `#_r_0_-sire`, `#_r_0_-dam` | solid / 2px |
| 20 | `summary` "More details (optional) — genetics, registry numbers and notes" | solid / 2px |
| 21, 22, 23 | "+ Select Photo(s)", Cancel, Save Rabbit | solid / 2px |
| 24 | Close modal (focus trap wrapped) | solid / 2px |
| 25 | `#_r_0_-name` | solid / 2px |

- **Order.** Every stop's document position (viewport `y` plus the form's `scrollTop`) increases with its press number at both widths, and every row reads left to right. No stop is out of visual order.
- **Not covered.** `hitSelf` was `true` at every stop in every run: `document.elementFromPoint` at the centre of the focused control returned that control, so no fixed banner or footer sat over a stop.
- **Reverse.** From Close, `Shift+Tab` gave Save, Cancel, + Select Photo(s), the genetics summary, Dam, Sire — the forward order reversed, at every position checked.

### The measurements with both optional boxes open (390 x 844)

37 recorded entries, **32 different controls**. Presses 8, 9, 10 are the ownership buttons Owned, Reference, Outside; 11, 12, 13 are the checkboxes "Archived / Non-Active (Retain for Pedigrees Only)", "Needs Attention (Review / Complete Record)" and "Cull — remove from breeding"; 26 is the genetics summary; 27 to 31 are Registration #, Grand Champion #, Breeder, Owner and Animal Notes. The order is still top to bottom and the fourth Birth Date press (20) is still the only stop with `outline-style: none`.

The three opened checkboxes measured **13 x 13 px** as a control (`rect.w` 13, `rect.h` 13). The wrapping `<label>` is the real target and `src/index.css:172` gives it `min-height: 24px`.

### The one invisible stop, in a picture

Four screenshots of the focused Birth Date box, one per press (`page.screenshot({ clip: box })` around the focused element):

- press 1: green ring, blue block on `mm`.
- press 2: green ring, blue block on `dd`.
- press 3: green ring, blue block on `yyyy`.
- press 4: no ring, no blue block. The calendar icon at the right shows nothing different.

Cause: it is the native draw of `<input type="date">` in Chromium. Presses 1 to 3 are its internal month, day and year segments; press 4 is the picker indicator. `src/index.css:144` puts the app's ring on `:focus-visible`, and the browser does not match `:focus-visible` for that fourth stop. The element is `src/components/AnimalEditorModal.tsx:1226`.

### Focus when the form opens

`document.activeElement` on open, both widths, all three runs: `button` "Close modal" (`src/components/AnimalEditorModal.tsx:1007`).

- `src/components/AnimalEditorModal.tsx:399` — `useAccessibleDialog({ isOpen: true, onClose: requestClose })`, with no `initialFocusRef`.
- `src/utils/useAccessibleDialog.ts:128-142` — with no `initialFocusRef`, the hook focuses the first visible focusable in the dialog, and the closing X is first in the DOM.
- `src/components/AnimalEditorModal.tsx:277` — `nameInputRef` exists and is passed to the name input (`:1058`, `src/components/herd/AnimalEditorSections.tsx:114`), so the fix is one argument, but it is a code change and this job makes none.

### Focus moves that do work

Press Save with the name empty: focus is `INPUT#_r_0_-name`, the form's `scrollTop` is `0`, and the alert reads `Enter a name for this animal before saving. Name and tattoo are required.` Code: `src/components/AnimalEditorModal.tsx:941`. The same handler moves focus to `#<baseId>-birth-date` for a future birth date (`:948`).

### The focus trap's own list does not match the real one

Measured inside the dialog with the trap's own selector copied from `src/utils/useAccessibleDialog.ts:46-53`:

- the trap resolves **30** stops; **11** of them sit inside a closed `<details>` and the browser never tabs to them;
- the trap cannot see the **2** `<summary>` stops that the browser does tab to, because its selector has no `summary` branch;
- the real sequence is **21**.

So 30 = 21 − 2 summaries + 11 hidden. The wrap is correct today only because the trap's first (`Close modal`) and last (`Save Rabbit`) happen to be real controls; if the last control in the dialog ever moved inside a `<details>`, the trap would never see the end and Tab would leave the dialog. That is a risk read from the code, not an observed failure.

### Stops this run did not measure

Each appears only after a keeper acts, so none is in the table above: "Save anyway" under a reused ear number (`src/components/AnimalEditorModal.tsx:1089`), Sale details and Loss details when the status changes (`:1131`, `:1144`), the cull box when Cull is ticked, `SearchableParentPicker` when "Include Archived" is ticked (`src/components/herd/AnimalEditorSections.tsx:1000`, its input carries `tabIndex={-1}` at `src/components/SearchableParentPicker.tsx:220`), and `CarrierTraitCombobox` inside the genetics module (`src/components/CarrierTraitCombobox.tsx:259`, `tabIndex={-1}`). The two `tabIndex={-1}` inputs are the ones to measure next: they are reachable by pointer and by arrow keys, and the job that reads them is the one this page reveals.

### What this proves, and what it does not

Proves: the Tab sequence of the add form on the built app, its order against the screen, the focus ring of every stop, the wrap in both directions, the initial focus, and the size of the trap's own list. Does not prove: a screen reader, Safari or Firefox, a real phone, the conditional stops above, or anything about a workspace with a large herd.

### The next job this revealed

Measure the two `tabIndex={-1}` comboboxes — `SearchableParentPicker` and `CarrierTraitCombobox` — as Tier A job 20 would: keyboard only, no pointer, and write whether a keeper can reach and change them and what the screen reader would say. That is job 20's shape ("every control that reads as a number, a letter or nothing"), not this job's.
