SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# WebKit desktop: pale selects and the `interactive-widget` viewport key, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

**Read this on its own, in one line.** No: this note does not touch the tag bar or any proven row.
The bar is `V3_TAG.md` — "CSV import works, and records read back out of the month grid on the
Breeding page" (`TAG_READINESS_2026-12-14.md:28-29`). The readiness line it rests on is
`TAG_READINESS_2026-12-14.md:370-371`: "**The phone, Safari and Firefox are not covered by either
walk.** Every figure on this page is Chromium at two widths." This note is a read of two things seen
in the existing desktop Playwright Firefox 159.0 / WebKit 27.2 walk on Linux; it adds no phone,
real Safari or Firefox proof and changes no readiness row, verdict, test or requirement.

**Basis.** Read on fresh `origin/main` `d72d4b8f9966b071b9c3319890bbd86acf1fde99` (`d72d4b8f9`), on
branch `docs/webkit-select-viewport-2026-12-16`. No app code, test or `TAG_READINESS` file was edited.
The CSS files cited here are unchanged from the walk's keeper build base `edfd16a38` (`git diff
--stat edfd16a38..d72d4b8f9 -- src/index.css index.html ...` is empty). The evidence is the 18
existing screenshots in
[`docs/screenshots/browser-engines-firefox-webkit-2026-12-16/`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/)
and the app stylesheet and markup; no new screenshots were taken.

### 1. The pale native selects in WebKit

**Short answer.** The pale background is almost certainly **WebKit's own native select rendering**,
not an app CSS rule asking for a light background. Every dark-mode token and every cited select
class asks for a dark fill and light ink; Firefox 159.0 paints those same controls dark with light
text. What the app does **not** do is turn off native select appearance (`appearance: none` is
nowhere in `src/index.css`, and no `select` rule sets `appearance`) or declare a dark `color-scheme`
outside print. WebKit 27.2 therefore
draws its native select chrome pale while the select's text still inherits the dark theme's light
ink, giving low contrast. This was read from screenshots and source, not from WebKit's inspector.

**What the screenshots show (existing files only).**

| Screen pair (Firefox / WebKit) | Select visible | Firefox 159.0 | WebKit 27.2 |
| --- | --- | --- | --- |
| [`firefox-02-own-csv-review-top.png`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/firefox-02-own-csv-review-top.png) / [`webkit-02-own-csv-review-top.png`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-02-own-csv-review-top.png) | Source Platform | Dark fill, light text | Pale fill, very low-contrast light text |
| [`firefox-04-own-csv-receipt.png`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/firefox-04-own-csv-receipt.png) / [`webkit-04-own-csv-receipt.png`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-04-own-csv-receipt.png) | Source Platform and Default Species (Firefox crop); Export Species Scope and Pedigree Depth (WebKit crop) | Dark fill, light text | Pale fill, low-contrast light text |
| [`firefox-07-delete-stage-1.png`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/firefox-07-delete-stage-1.png) / [`webkit-07-delete-stage-1.png`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-07-delete-stage-1.png) | Edit Cedar: Herd Status; Weight unit | Dark fill, light text | Pale fill with faint white value (`Active`, `lbs / oz`) |
| [`firefox-08-archived-profile-with-delete-toast.png`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/firefox-08-archived-profile-with-delete-toast.png) / [`webkit-08-archived-profile-with-delete-toast.png`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-08-archived-profile-with-delete-toast.png) | Profile Species | Dark fill, light text | Pale fill with faint light `Rabbit` |
| [`firefox-09-restored-profile-with-toast.png`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/firefox-09-restored-profile-with-toast.png) / [`webkit-09-restored-profile-with-toast.png`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-09-restored-profile-with-toast.png) | Species switcher | Dark fill, light text | Pale fill, very low-contrast light text |

The same pale native boxes are visible behind the modal in
[`webkit-05-calendar-review.png`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-05-calendar-review.png)
(Export Species Scope and Pedigree Depth); the Firefox pair
[`firefox-05-calendar-review.png`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/firefox-05-calendar-review.png)
keeps them dark. Non-select screens such as
[`webkit-01-empty-workspace-hub.png`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-01-empty-workspace-hub.png)
and [`webkit-03-own-csv-review-button.png`](../../screenshots/browser-engines-firefox-webkit-2026-12-16/webkit-03-own-csv-review-button.png)
render the rest of the dark theme normally.

**Evidence from the stylesheet (`src/index.css`).**

- Tailwind v4 is imported at `src/index.css:1`: `@import "tailwindcss" source(none);`.
- Light and dark tokens, `src/index.css:72-80` and `107-119`:

```css
:root {
  --workspace-canvas: #f2e9da;
  --workspace-surface: #faf5eb;
  --workspace-border: #cfc0a8;
  --workspace-control-border: #81796f;
  --workspace-ink: #241e18;
  /* … */
}

.dark {
  --workspace-canvas: #0f1611;
  --workspace-surface: #172219;
  --workspace-border: #2e4032;
  --workspace-control-border: #787d74;
  --workspace-ink: #efece4;
  /* … */
  --workspace-accent-fill: #783519;
  --workspace-accent-on-fill: #fff8f0;
  /* … */
}
```

- Base canvas/ink, `src/index.css:130-134`:

```css
html,
body {
  background-color: var(--workspace-canvas);
  color: var(--workspace-ink);
  /* … */
```

- The `dark` class is toggled on `<html>` by `src/hooks/workspaceStore/useWorkspaceShellEffects.ts:155-163`:

```ts
const root = document.documentElement;
if (snapshot.settings.themeMode === 'dark') {
  root.classList.add('dark');
} else {
  root.classList.remove('dark');
}
```

No `color-scheme` is set there or in `.dark`.

- The compiled stylesheet (`dist/assets/index-Dm90Ygw-.css`, from the walk's keeper build; the
  source files are unchanged on fresh `main` as noted above) contains this Tailwind preflight rule:

```css
button,input,select,optgroup,textarea{font:inherit;font-feature-settings:inherit;font-variation-settings:inherit;letter-spacing:inherit;color:inherit;opacity:1;background-color:#0000;border-radius:0}
```

That is `color: inherit` and a transparent background only; it does not set `appearance: none` on
selects and does not set a select text color. The compiled CSS does contain `appearance:none` on
`::-webkit-search-cancel-button` and `::-webkit-search-decoration` (from
`src/components/SearchableParentPicker.tsx:215`), and Tailwind preflight sets `appearance:button` on
buttons. The compiled utility classes used by the markup are:

```css
.bg-\[var\(--workspace-canvas\)\]{background-color:var(--workspace-canvas)}
.bg-\[var\(--workspace-surface\)\]{background-color:var(--workspace-surface)}
.bg-\[var\(--workspace-accent-fill\)\]{background-color:var(--workspace-accent-fill)}
.text-\[var\(--workspace-accent-on-fill\)\]{color:var(--workspace-accent-on-fill)}
```

- The only select-related authored rules in `src/index.css` are a border-color override at
  `src/index.css:253-259`:

```css
button[class*='var(--workspace-border)']:not(:hover),
a[class*='var(--workspace-border)']:not(:hover),
select[class*='var(--workspace-border)']:not(:hover),
textarea[class*='var(--workspace-border)']:not(:hover),
[role='button'][class*='var(--workspace-border)']:not(:hover) {
  border-color: var(--workspace-control-border);
}
```

  and the phone font-size rule at `src/index.css:375-382` (only `font-size: max(16px, 1em);`), plus
  the forced-colors border rule at `src/index.css:279-286` (`border-color: ButtonText;`). None sets a
  background, text color, appearance or `color-scheme`.
- The **only** `color-scheme` declaration in `src/index.css` is inside print, at `src/index.css:755-765`:

```css
@media print {
  :root,
  .dark,
  html,
  body,
  #root {
    color-scheme: light only !important;
    background: #ffffff !important;
    background-color: #ffffff !important;
    color: #000000 !important;
  }
  /* … */
```

  There is no dark `color-scheme` rule and no `appearance` declaration in `src/index.css` (other
  `color-scheme: light only` occurrences are in generated print/export documents, not the app UI).
  There are no CSS rules for `option`, and no `<option>` in `src/` has a `className` or inline
  `style`.

**Evidence from the markup (examples among 150 `<select` tags in `src/`).** The selects use the
same dark utility backgrounds as the surrounding cards; none carries a pale background class or a
`color-scheme` attribute:

- `src/components/external-importer/PlatformSpeciesSelector.tsx:57-65` — Source Platform:
  `className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-semibold"`.
- `src/components/ActiveSpeciesSwitcher.tsx:76-89` — Species switcher:
  `className="min-h-[38px] min-w-0 px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-semibold"`.
- `src/components/importExport/ExportersSection.tsx:140-145` — Export Species Scope:
  `className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-semibold"`;
  `:166-173` — Pedigree Depth has the same `bg-[var(--workspace-surface)]` with `text-xs font-medium`.
- `src/components/HerdScreen.tsx:1339-1345` — Herd status:
  `className="min-h-[32px] max-sm:min-h-[44px] px-2 py-0.5 rounded-lg bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] text-[11px] font-medium shrink-0 tabular-nums"`;
  `:1354-1362` (Sex) and `:1367-1373` (Age) use
  `bg-[var(--workspace-surface)] border border-[var(--workspace-border)]`; sort select at `:1426-1432`
  uses the same surface background.

**Why this is WebKit's rendering rather than a wrong app background.** In dark mode the author
background utilities compute dark (`#0f1611`, `#172219` or `#783519`) and the preflight makes
selects inherit the light `#efece4` ink. Firefox 159.0 respects both in the same screenshots. WebKit
27.2 paints a pale native control while the text still inherits the light ink. The missing app
declarations (`appearance: none` or dark `color-scheme`) are why WebKit is left to use its native
light control chrome, so a CSS-only fix is possible, but no app rule paints the pale fill itself.
Contrast was not measured in this read; the screenshots show the text is faint, not a measured ratio.

### 2. The WebKit console message `Viewport argument key "interactive-widget" not recognized and ignored.`

**Where it comes from.** `index.html:17-20`:

```html
<meta
  name="viewport"
  content="width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content"
/>
```

The comment at `index.html:11-16` states the intent: `viewport-fit=cover` reaches the notch/home
indicator, and `interactive-widget=resizes-content` "asks the browser to shrink the layout viewport
for the on-screen keyboard instead of covering it." WebKit 27.2 accepts the other keys but does not
recognize `interactive-widget`, so it logs
`Viewport argument key "interactive-widget" not recognized and ignored.` and ignores that key. In
the earlier walk the identical message appeared 3 times in WebKit and 0 times in Firefox; it did not
block any screen or action.

**What depends on it.** `interactive-widget=resizes-content` appears only in `index.html`, comments
and docs; no test or script asserts the meta key. Its known dependents are:

- **Chromium/Android browsers that support it:** the native shrink-layout keyboard behavior on a
  phone. The app also has a fallback hook, `src/hooks/useKeyboardInset.ts`, mounted in
  `src/App.tsx:120-122`, which publishes `--kb-inset` for browsers that ignore the key (the hook
  comment names Safari at `src/hooks/useKeyboardInset.ts:11-16`; `docs/knowledge/02-frontend.md:136-139`
  and `src/hooks/README.md:11` describe the same split). The hook's tests
  (`src/hooks/__tests__/useKeyboardInset.test.ts`,
  `startupAndShellResiduals.test.ts`, `utilsFeaturesAppResiduals.test.tsx`) test the hook's
  `visualViewport` math and `--kb-inset` fallback; they do **not** read or assert the viewport meta
  tag. `docs/agent/findings/ADD_ANIMAL_TAB_ORDER_2026-12-15.md:25,202` describes manual emulated
  Chromium keyboard behavior based on the meta key; that is a finding, not an automated dependency.
- **Boot lock:** `index.html` is SHA-256 locked in `src/domain/bootEntryLocks.ts:26`
  (`ad0d834cb2b4cc05c23554e939322a468e8d460613b459c817b7cd716e705b83`) and enforced by
  `src/domain/__tests__/modularLayerArchitecture.test.ts:189-203`. An approved edit to `index.html`
  must run `npm run relock:boot -- --write`, which rewrites only `src/domain/bootEntryLocks.ts`.
  `scripts/verify-boot-shims.ts:49` also lists `src/hooks/useKeyboardInset.ts` as a boot-locked
  import target; keeping or removing the meta key does not remove that hook.
- **No other engine or test depends on the key:** Firefox 159.0 produced no console message in the
  walk; WebKit warns and ignores it; the hook and its tests run independently of the key.

**Safe or needs a decision?** This needed a decision from Bea; she ruled Option 1 on 2026-12-16
(keep it; see §4). **Keeping it is safe now:** it preserves the intended native
keyboard resize on engines that honor it, the WebKit warning is non-fatal console noise seen only
in the desktop Playwright WebKit walk, and the hook already covers browsers that ignore the key.
**Removing it is not a no-risk cleanup:** it edits boot-locked `index.html`, needs `relock:boot`
and its gate, and would change keyboard behavior on Android Chromium unless the fallback is proved
to cover it on a real phone. Removing it would silence the WebKit message; keeping it leaves the
message as a known, harmless WebKit 27.2 warning.

### 3. Options for Bea (now ruled — see §4)

**Bea ruled on 2026-12-16 (17:02 CST): Option 1 for both. No option is open now. No app code, test or verdict was changed.**

#### Selects

| Option | What it would do | What it would need | Risk / cost |
| --- | --- | --- | --- |
| **1. Keep as is; record as a WebKit desktop rendering limit** | No code change. Treat the pale native select as a WebKit 27.2 desktop finding, not a tag-bar defect. | Nothing now. Recheck on real Safari/macOS or iPhone before calling it a Safari result. | Pale native selects with faint text remain in WebKit 27.2 desktop. No tag-bar row moves. |
| **2. Let WebKit draw dark native controls with CSS `color-scheme`** | Add a dark color-scheme declaration scoped to the dark theme (for example light by default and dark under `.dark`) so native UI, including selects, follows the app's dark mode. | Small stylesheet change; verify light, dark, print, forced-colors, Firefox and WebKit; check contrast and native dropdowns. | Could affect other native controls/scrollbars and print rules; needs visual checks in all engines. Not a proven fix from this read. |
| **3. Reset select appearance and draw the control fully** | Add `appearance: none` to selects and supply the background, text color, border and a chevron/padding; then the author CSS paints the control everywhere. | Larger stylesheet/markup change across the shared select patterns (150 `<select` tags exist); focus, disabled, forced-colors and phone 16px rules must be preserved; contrast check. | Most consistent cross-engine paint, but highest regression surface and needs broad screen checks. |

#### Viewport key

| Option | What it would do | What it would need | Risk / cost |
| --- | --- | --- | --- |
| **1. Keep `interactive-widget=resizes-content`** | Leave `index.html` and the boot lock untouched; keep the WebKit warning as known console noise. | Nothing now; mention in the WebKit walk state page as a known non-fatal message. | WebKit 27.2 still logs the message 3 times on the fresh walk; no functional failure observed. |
| **2. Remove the key** | Drop `interactive-widget=resizes-content` from `index.html`; rely on `useKeyboardInset` for keyboard insets. | Bea's ruling; edit `index.html`; run `npm run relock:boot -- --write` and the boot/architecture gates; verify on real Android Chrome and iOS Safari that keyboard-open sheets still keep the focused field visible. | Silences the WebKit warning, but changes native keyboard resize on Chromium Android and touches a boot-locked file; not safe as a blind cleanup. |

### 4. Bea's ruling — 2026-12-16 17:02 CST

**Applied on fresh `origin/main` `3b62146c2`.** Both options are resolved. This change edits docs only:
this findings note and one pointer at `TAG_READINESS_2026-12-14.md` line 370.

- **Selects — Option 1 (resolved): keep as is and record it as a WebKit 27.2 desktop rendering
  limit.** Reason: the tag is close, and shared select styling is not touched now. No select rule,
  theme token or component was changed. **Left to recheck on a real phone / real Safari after the
  tag:** the pale native selects and faint values on real Safari (macOS) or an iPhone. WebKit 27.2
  on Linux is a desktop engine; it does not prove iOS Safari and does not close any phone row.
- **Viewport key — Option 1 (resolved): keep `interactive-widget=resizes-content`.** `index.html`
  and its boot lock in `src/domain/bootEntryLocks.ts` stay untouched. Reason: the warning is
  known, harmless console noise on engines that ignore the key, and the keyboard hook
  (`src/hooks/useKeyboardInset.ts`) already covers those engines. **Left to recheck on a real
  phone after the tag:** that the focused field stays visible when the keyboard opens (Android
  Chrome and iPhone Safari). This ruling does not close any phone row.

**Scope reminder.** The evidence here is desktop Firefox 159.0 and desktop WebKit 27.2 only. These
are desktop engines and do not close any phone, Safari or Firefox row on
`TAG_READINESS_2026-12-14.md`.

## PART 2 — FOR AI / DEVELOPERS

**Branch and base.** Branch `docs/webkit-select-viewport-2026-12-16`, cut from fresh `origin/main`
`d72d4b8f9966b071b9c3319890bbd86acf1fde99` (`d72d4b8f9`). Read-only on app code. Evidence:
existing screenshots under `docs/screenshots/browser-engines-firefox-webkit-2026-12-16/` (18 PNGs);
`src/index.css`, component markup, `index.html`, `src/domain/bootEntryLocks.ts`,
`src/hooks/useKeyboardInset.ts`, `src/App.tsx`, `src/hooks/workspaceStore/useWorkspaceShellEffects.ts`,
and related docs/tests. No new screenshots; no app code, tests, `TAG_READINESS`, verdict or wire
change.

**Source facts.**

- `rg` over `src/index.css`: no `appearance` declaration, no `select` or `option` color/background
  rule, no `color-scheme` outside `@media print` (`src/index.css:761`). The `select` mentions are
  `:255` (border-color override), `:282` (forced-colors border), `:376` and `:379` (phone 16px
  font-size), and prose in a comment. `.dark` (`:107-128`) only sets CSS variables; the `dark` class
  is applied in `useWorkspaceShellEffects.ts:155-163`.
- Tailwind compiled preflight in `dist/assets/index-Dm90Ygw-.css` (build base `edfd16a38`; the
  source files did not change through `d72d4b8f9`):
  `button,input,select,optgroup,textarea{...color:inherit;...background-color:#0000;border-radius:0}`.
  Compiled background utilities map to `background-color:var(--workspace-canvas|surface|accent-fill)`;
  the compiled CSS has no `color-scheme` except the print rule. It does contain `appearance:none` on
  `::-webkit-search-cancel-button` and `::-webkit-search-decoration` (from
  `src/components/SearchableParentPicker.tsx:215`), and Tailwind preflight sets `appearance:button` on
  buttons; no `select` rule sets `appearance`.
- 150 `<select` tags exist under `src/components`, `src/App.tsx` and `src/features`; no `<option>`
  has `className` or inline `style`. Representative classes are quoted in PART 1.
- `index.html:19` carries `interactive-widget=resizes-content`; `index.html` is pinned by
  `BOOT_ENTRY_LOCK_CHECKSUMS['index.html']` at `src/domain/bootEntryLocks.ts:26` and enforced by
  `modularLayerArchitecture.test.ts:189-203`; `npm run relock:boot -- --write` rewrites only
  `src/domain/bootEntryLocks.ts` (`package.json:25`).
- `rg "interactive-widget"` finds `index.html`, hook/app comments, `src/hooks/README.md`,
  `docs/knowledge/02-frontend.md`, earlier findings/state docs; no test or script asserts the meta
  tag. `useKeyboardInset` tests cover `visualViewport` math and `--kb-inset`; `scripts/verify-boot-shims.ts:49`
  lists `src/hooks/useKeyboardInset.ts` as a boot-shim import target.

**Readiness anchor (pointer added 2026-12-16; wording unchanged).** `TAG_READINESS_2026-12-14.md:28-29`
defines the bar; `:370-371` states: `**The phone, Safari and Firefox are not covered by either walk.** Every figure on this page
is Chromium at two widths.` Line 370 now carries one added pointer to
`docs/agent/state/browser-engines-firefox-webkit-2026-12-16.md` and says plainly those are desktop
engines and do not close any phone row. The original sentence, the bar and every proven row are
unchanged.

**Ruling applied (2026-12-16 17:02 CST).** Bea ruled Option 1 for both options: keep selects as is
and record a WebKit 27.2 desktop rendering limit (tag is close; shared select styling not touched
now; recheck on real Safari or iPhone after the tag); keep `interactive-widget=resizes-content`
(`index.html` and boot lock untouched; known harmless console noise on engines that ignore it; the
keyboard hook already covers them). Neither ruling closes a phone row; both are desktop-engine
findings only.

### Independent check — 2026-12-16

Fresh-eyes read on fresh `origin/main` `9d5f06700`, read-only; no claim, option, code, test or
verdict changed.

- **Matches — stylesheet (`src/index.css`):** `@import "tailwindcss" source(none);` is `:1`. The
  quoted light tokens are at `:72-78` in `:root` (`:71-105`); the quoted dark tokens are at
  `:108-113`, `:118-119` in `.dark` (`:107-128`); the cited ranges `72-80` and `107-119` cover the
  quoted token lines. Base canvas/ink is `:130-133` (`html, body` starts `:130`; `:134` is
  `font-family`). The `dark` toggle is `src/hooks/workspaceStore/useWorkspaceShellEffects.ts:158-162`
  inside the effect `:155-163`, with no `color-scheme` there or in `.dark`. Select rules: border
  override `:253-259`, forced-colors block `:279-286` (`border-color: ButtonText` at `:285`), phone
  font-size `:375-382` (`font-size: max(16px, 1em)` at `:381`). Print block `:755-765` holds the
  only `color-scheme` in the file (`:761`). No `appearance` declaration, no `select`/`option`
  color/background rule, and no `option` element rule (the two hits at `:475` and `:501` are
  `[role='option']`). `src/index.css` is the only CSS file in `src/`.
- **Matches — compiled CSS and markup:** `dist/assets/index-Dm90Ygw-.css` contains the quoted
  preflight rule and utility rules; its only `color-scheme` is the print rule. All quoted `<select>`
  class strings match at `PlatformSpeciesSelector.tsx:57-65` (`:64`),
  `ActiveSpeciesSwitcher.tsx:76-89` (`:88`), `ExportersSection.tsx:140-145` (`:144`) and
  `:166-173` (`:172`), `HerdScreen.tsx:1339-1345` (`:1344`), `:1354-1362` (`:1361`), `:1367-1373`
  (`:1372`) and `:1426-1432` (`:1431`). `rg -o "<select"` counts 150 over `src/components`,
  `src/App.tsx` and `src/features`; all 351 `<option` tags have no `className` or `style`.
- **Matches — viewport meta and dependencies:** `index.html` comment `:11-16`, meta `:17-20`, key
  on `:19`. `index.html` SHA-256 `ad0d834c…705b83` matches `src/domain/bootEntryLocks.ts:26`; the
  lock test is `src/domain/__tests__/modularLayerArchitecture.test.ts:189-203`.
  `scripts/verify-boot-shims.ts:49` lists `src/hooks/useKeyboardInset.ts`; `package.json:25` is
  `relock:boot`; `src/App.tsx:120-122` mounts the hook; hook comment
  `src/hooks/useKeyboardInset.ts:11-16`, `docs/knowledge/02-frontend.md:136-139`,
  `src/hooks/README.md:11`, `docs/agent/findings/ADD_ANIMAL_TAB_ORDER_2026-12-15.md:25,202` match.
  `interactive-widget` appears in no test or script under `src/`, `scripts/` or `.github/`; the hook
  tests (`src/hooks/__tests__/useKeyboardInset.test.ts`, `startupAndShellResiduals.test.ts`,
  `utilsFeaturesAppResiduals.test.tsx`) do not read or assert the meta tag.
  `TAG_READINESS_2026-12-14.md:28-29` and `:370-371` quote matches.
- **Matches — unchanged files:** `git diff --stat edfd16a38..d72d4b8f9` is empty for
  `src/index.css`, `index.html` and every cited component and hook; the same is still empty to
  `origin/main` `9d5f06700`.
- **Matches — screenshots (spot-check):** opened pairs 02, 04, 05, 07, 08 and 09 in
  `docs/screenshots/browser-engines-firefox-webkit-2026-12-16/` (18 PNGs present). WebKit shows
  pale native select boxes with faint light text (`Source Platform`, `Export Species Scope`,
  `Pedigree Depth`, Herd Status `Active` and the weight-unit select, Profile Species `Rabbit`, and
  the species switcher); Firefox shows the same controls dark with light text. Row 07's weight-unit
  value reads `lbs / oz`; the table shortens it to `lbs`. Non-select WebKit screens named in the
  note keep the dark theme.
- **Mismatches (minor, not fixed):**
  1. Compiled stylesheet wording: `appearance: none` is absent from `src/index.css`, but the
     compiled `dist/assets/index-Dm90Ygw-.css` does contain `appearance:none` on
     `::-webkit-search-cancel-button` and `::-webkit-search-decoration` (from
     `src/components/SearchableParentPicker.tsx:215`), and Tailwind preflight sets
     `appearance:button` on `button` and `::file-selector-button`. No `select` rule sets
     `appearance`, so the note's conclusion about selects still holds.
  2. Table row 04: the named selects (`Export Species Scope`; `Pedigree Depth`) are visible in
     `webkit-04-own-csv-receipt.png` but are outside the visible crop of
     `firefox-04-own-csv-receipt.png` (that file shows `Source Platform` and `Default Species`
     dark); `firefox-05-calendar-review.png` shows `Export Species Scope` dark behind the modal,
     so the Firefox claim holds from the 05 pair.

**Wording fixes — 2026-12-16:** the two wording fixes above (compiled `appearance` wording; screenshot table rows 04 and 07) landed in this commit.

**Ruling recorded — 2026-12-16:** Bea's 17:02 CST ruling (Option 1 for selects; Option 1 for the viewport key) is recorded in §4 and in the PART 2 ruling paragraph; the readiness pointer at line 370 landed in this commit.
