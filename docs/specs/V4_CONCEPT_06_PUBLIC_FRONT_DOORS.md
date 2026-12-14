# V4 Concept 6 — Two Front Doors A Stranger Can Find

**Status:** a proposal for V4, not a commitment, and concept only. Row `X5` of
`docs/plans/handoff-v4-post-extraction-launch-readiness.yaml` implements it. No slice has run. The rules
this page proposes are listed on [`V4_CONCEPT_00_PROPOSED_RULES.md`](./V4_CONCEPT_00_PROPOSED_RULES.md).

## PART 1 — FOR HUMANS

Two repositories will be public, and each needs one page that answers a stranger's question in the first
screen: is this for me, what does it do, and what does it cost me in freedom?

**Write for the search, not for ourselves.** A developer looks for words like these: open source,
offline first, web app, Android app file, local database, works on older phones, no third-party
scripts. The page should say those things because they are true, not to game a search engine.

**One short table that ends an argument.** People compare this project with the online builders that
package a website into an app file. The table names what those tools charge for or leave out and what
this project does instead: files and sharing handed to the phone, a database that lives on the device,
and none of the basics behind a paywall. The table also says plainly what this project is **not**: not a
hosted service, not an account system, not a store listing of its own.

**The calendar side is planned, not shipped.** The table must not offer a Google sign-in as something a
keeper can use today. The calendar module is hidden because it is only a shell, there is no working
Google sign-in in the app, and none is promised before the `alpha.3` tag. [`BARN_UX_SPEC.md`](./BARN_UX_SPEC.md)
is the authority for the calendar promise, and it calls two-way Google Calendar sync *planned*. Any
sentence about the phone's own browser tab is for later, as the route a future sign-in would take, and
never as a working feature.

**The licence is written once, in the charter.** [`PRODUCT_CHARTER.md`](../PRODUCT_CHARTER.md), *License &
Governance*, states the grant: `AGPL-3.0-or-later` outbound with an `Apache-2.0` inbound option. Do not
write the grant a second time on this page. One fact is new here and the charter does not state it: the
name and the branding are not part of the licence.

**No claim the code cannot back.** Every link must work, every command shown must exist, and every
promise must be one the tests can prove. A promise that outruns the code is a bug in the page.

## PART 2 — FOR AI / DEVELOPERS

**Row.** `X5` — discovery copy, comparison table and licence summary, a green slice in one run, in both
the `engine` and `starter` repos.

**Paths.** Keep the starter's one-command setup text that `C5` wrote; open both `README.md` files with
plain-English discovery copy aimed at real developer searches. Add a short `Why This Instead of Canned
APK Builders / What This Is Not` table whose rows name the solved pain and state plainly what the
project is not. Add the plain-English three-bullet `What This License Means for You` block for the
`AGPL-3.0-or-later` outbound plus `Apache-2.0` inbound dual grant.

**Licence files first.** The starter has no licence files from `C5`: copy `LICENSE`, `LICENSE-APACHE`,
`NOTICE` and `CONTRIBUTING.md` from the engine repo into it before writing the bullets. The copy must
match those four files. Any change to the legal text itself is `[OWNER-ACTION]` and routes to the
`[OWNER]` row — a grant is never reworded to fit a sentence.

**The check.** `scripts/verify-readme-claims.ts` (same file in both repos): every relative link and URL
resolves, every install and build command it shows exists in `package.json`, and the three licence
bullets name the three files. Command: `npx tsx scripts/verify-readme-claims.ts` in each repo.

**Out of scope.** Rewriting `C5`'s setup section; a rewritten licence or a changed grant; an advertised
capability the code does not have; keywords that are not true; any pricing or store claim; and any row
that shows a Google sign-in as present. The calendar module is a hidden shell, the sync is planned, and
[`BARN_UX_SPEC.md`](./BARN_UX_SPEC.md) keeps the wording on that.
