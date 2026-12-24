# Visual QA report: baseline before redesign

Run date: 24 December 2026. Judged against CLAUDE.md only (no DESIGN.md yet).

Source: the 40 PNGs in shots/ (iphone = 393 x 659 CSS px viewport at 3x, se = 320 x 568 at 2x; Chromium with iPhone emulation). I also ran two scratch scripts that load the app with the same fixture and measure element boxes with `getBoundingClientRect` and `elementFromPoint`. For issue 1, one scratch run injected a single CSS rule into the page (nothing written to the repo) so I could see what the play screen looks like once the root cause is fixed. Those preview PNGs are not in shots/; numbers from them are marked "preview".

**Line numbers:** index.html line numbers are for commit 0c41d1a, the version these screenshots show. While I was writing, commit 54e561e added `#app { height: 100%; }` as a new line 35. That is the fix for issue 1, and it moves every index.html line from 35 onward down by one. app.js line numbers are unchanged. The shots in shots/ still show the collapsed layout; re-run `node scripts/screenshot.cjs` to confirm the fix and to re-check issues 2, 7 and 9 at full map height.

Colour tokens are named without their CSS prefix below (for example "the muted token" means the custom property `muted` in `:root`, index.html line 21).

Total: 18 issues. Ranked by on-course impact, most severe first.

---

## 1. Play screen collapses to the top 45% of the phone: map 150 px tall, centre yardage cut in half, actions mid-screen

**Status: fixed in commit 54e561e** (`#app { height: 100%; }`). Line numbers in this report are from commit 0c41d1a; from index.html line 35 on, add one.

**Screenshots:** every play state on both phones and both schemes: `*-02-play-approach`, `*-03-play-green`, `*-06-play-tee`, and the backgrounds of `*-04`, `*-05`, `*-07`.

**What you see:**
- The map is a short green strip at the top (about 410 device px of 1977 on iPhone). The caddie panel and the Log shot, Score and Card buttons sit just under it, and the bottom 55% of the screen is empty paper (light) or near-black (dark).
- The centre yardage, the single most important number in the app, is sliced through the middle by the caddie panel: you see the top half of "158" and of "491". The Front yardage row is hidden completely.
- The three map buttons (Green view, Move pin, Plan from a spot) stack upward from the bottom of the 150 px map, so Green view lands under the topbar: its label reads "Green v‹ew" with the back chevron and hole number "1" printed through it.
- The GPS badge ("GPS ±4 yd") is buried under the translucent Move pin button and reads as grey on grey.
- The hole info line "Par 4 406 yds Hcp 5" runs across the green and the aim circle (02, 03).
- On the tee (06) the whole 499 yd par 5 is squeezed into a 65 px wide sliver; the 100, 150 and 200 labels pile on top of each other and the stream.
- The golfer dot is half hidden under the top edge of the caddie panel (02).

**Measured:** `#app` is 393 x 783 on iPhone (content height, not viewport height). `#play` is 289 px tall on iPhone and 309 px on SE in a 659 / 568 px viewport. `#mapwrap` and `#map` are exactly 150 px tall, the default height of an SVG whose percentage height has nothing to resolve against. Action buttons sit at y = 223 to 277 (iPhone), in the top half.

**Tap hazard, confirmed with `elementFromPoint`:** a tap on the left half of "Green view" lands on `#exitBtn` ("Back to home"), because the topbar (z-index 5) covers the map buttons (z-index 4) in the same stacking context. Trying to zoom to the green throws you out of the round. The right half of the button hits `.holeid` and does nothing.

**Cause:** index.html line 183, `<main id="app">` has no height. `.screen { height: 100% }` (line 39) therefore resolves to auto, `#mapwrap { flex: 1 }` (line 74) has no free space to grow into, and `#map { height: 100% }` (line 75) falls back to 150 px. `html, body` are 100% tall (line 34) but the chain breaks at `#app`.

**Preview with `#app { height: 100% }` injected:** map grows to 520 px (iPhone) / 409 px (SE), actions move to y = 593 (bottom third), all three map buttons sit bottom left, the GPS badge and full Back / 158 / Front box are readable. This one rule resolves most of what is listed above; issues 2, 7 and 9 remain after it.

**Status:** commit 54e561e adds exactly this rule. Not yet verified from new screenshots.

**Why it matters on the course:** the yardage is unreadable, the map is too small to judge a layup, the primary buttons are out of thumb reach one-handed, and the zoom button exits the round. The play screen is not usable in its current state.

---

## 2. Yardage box and topbar cover the green and flag even when the map is full height

**Screenshots:** `iphone-light-03-play-green`, `iphone-dark-03-play-green` (yardage box over the water right of the green). Clearer in the preview with issue 1 fixed: on iPhone approach the dark yardage box sits on the right half of the green and hides the flag; on SE green view it covers the top right of the green and a third of the yellow shot-pattern oval; on SE hole 2 tee the green and flag sit under the topbar.

**What you see:** the 105 x 138 px yardage panel (top right), the badge (top left), the 62 px topbar and the map buttons (bottom left, 120 x 127 px block) are drawn over the map with no regard for where the green lands. In green view the map buttons also cover the front bunker.

**Cause:** app.js `computeViewBox`, lines 364 to 378. It frames the hole with fixed fractional padding (`padTop = 0.16, padBot = 0.06`, line 373) and a symmetric horizontal fit. It knows nothing about the overlay rectangles defined in index.html: `.topbar` (line 69), `.yard` (line 76, `right: 12px; top: calc(safe-area + 72px)`), `.badge` (line 81), `.mapbtns` (line 83). The green is placed near the top centre, exactly where the topbar and yardage box live.

**Why it matters on the course:** CLAUDE.md says panels never cover the green. Hidden flag position and hidden hazards next to the green defeat the purpose of green view and of the aim point.

---

## 3. Toast: unreadable in dark mode, squeezed to half width, covers the yardage, and follows you off the play screen

**Screenshots:** `*-06-play-tee`, `*-07-scorecard`, `*-08-my-game`, `*-09-session`, `*-10-settings` (all four variants).

**What you see:**
- Dark mode: the toast is a near-white slab with the action "Score this hole" in yellow. Estimated contrast of the flag yellow (#F2C12E) on the dark-mode ink (#EEF1E8) is about 1.5:1. The action is close to invisible in sun.
- Both modes: "At the 2 tee?" and "Score this hole" each wrap onto two lines inside a box only 197 px wide on iPhone and 160 px on SE, though the toast allows 90vw.
- On the play screen it sits at y = 70, directly over the top of the yardage box (hiding "Back" and most of "502") and over the Plan from a spot button. On SE it also covers the green and flag of hole 2.
- It floats above the scorecard sheet and its scrim (07), and stays on screen after you leave play for My game, the practice session and Settings (08 to 10), covering the page title ("Warm‹toast›" in 09, "Bag and settings" second line in SE 10).
- The action button is 41 px tall and 64 px (SE) / 83 px (iPhone) wide.

**Cause:**
- index.html line 139, `.toast { left: 50%; transform: translateX(-50%); max-width: 90vw }`. With `left: 50%` the shrink-to-fit width is capped at the remaining half of the viewport, so text wraps at about 50% width whatever `max-width` says.
- Line 141, `.toast button { color: flag }` with the toast background set to the ink token, which flips to #EEF1E8 in dark mode (line 31). Nothing re-colours the action for dark.
- Line 139, `top: calc(safe-area + 70px)` puts it on the yardage box (`top: safe-area + 72px`, line 76). `z-index: 30` puts it above the sheet (21) and scrim (20).
- app.js `toast()`, lines 37 to 44: 6 second timeout for toasts with an action; `show()` (lines 53 to 60) does not clear it. The screenshot script moves faster than 6 s, which exaggerates 08 to 10, but a real user who taps Back within 6 s sees the same thing.
- Line 141 gives the action no padding, so its height is just two lines of text.

**Why it matters on the course:** this is the prompt that asks you to score the hole you just finished as you walk to the next tee. In dark mode you cannot read the button; in either mode it hides the yardage for 6 seconds and is a small target.

---

## 4. Play screen text below the 7:1 sunlight target

**Screenshots:** `*-light-02`, `*-light-03`, `*-light-06` (caddie panel), all play shots (topbar and yardage box).

**What you see and estimated contrast:**
- Caddie panel secondary text in light mode ("plays 158", "to 275", "Water right", "Fairway is about 38 yd wide through your landing area"): muted token #5D6B60 on paper #F6F7F2, about 5.2:1. Passes 4.5:1, fails the 7:1 course-screen rule. Dark mode (#9AA89C on #121A15) is about 7.1:1 and passes.
- Topbar hole line "Par 4 406 yds Hcp 5": white at 90% opacity over the bottom of a gradient that fades to transparent. Where it crosses the fairway or green (02, 03, 06) it is roughly 1.5:1 to 3.3:1. In 02 the "5" sits on the green and the aim circle.
- Yardage box labels "Back" and "Front": 11 px Figtree at 64% white (opacity .8 inside .8), about 5.6:1 to 6.8:1 depending on the map colour behind, and very small.
- Map distance labels (100, 150, 200) are 12 px white with a 55% black halo on light fairway. Readable indoors, marginal in sun.

**Cause:** index.html
- `.cad-club small` line 94, `.cad-text .note` line 96, both use the muted token; muted is defined at line 21.
- `.topbar` gradient line 69 (`rgba(10,18,13,.72)` to transparent over 62 px) with `.holeid .meta { opacity: .9 }` line 73.
- `.yard .fb` line 77 (`opacity: .8`) and `.yard .fb span:first-child` line 78 (`font-size: 11px; opacity: .8`).
- app.js `txt()` line 465 and `fs = 12 * u` line 411 for the map labels.

**Why it matters on the course:** the caddie note is where hazards are named ("Water right"). The hole line is how you confirm par and handicap at the tee. Both wash out first in bright sun.

---

## 5. Tap targets under 48 px on the play screen and shot log

**Screenshots:** all play shots, `*-05-shot-log`.

**Measured (CSS px):**
- Topbar back, previous hole, next hole: 44 x 44, with only 8 px between previous and next (index.html line 70, `.topbar .ic`). A slip changes hole, which resets the plan and pin (app.js `goHole`, line 333 area).
- Map buttons Green view / Move pin / Plan from a spot: 120 x 37 (line 84, `.mapbtns button`, padding 9 px).
- Shot log club chips: 38 px tall (line 150, `.clubs button`).
- Toast action: 41 px tall (line 141), see issue 3.
- Score sheet: Left / Fairway / Right tee-shot buttons 42 px (line 114, `.seg button`); minus and plus steppers 46 x 46 (line 111).

**Off-course screens:** `.btn.small` is 38 px tall (line 52), used for "‹ Back", "‹ End" and the course "Remove" button (app.js lines 678, 719, 836, 919). Bag table inputs are 38 px (line 132, `.bag input`).

**Why it matters on the course:** one-handed use with a glove or wet fingers. The club chip is a required tap in the shot log for useful club stats, and the map buttons are used on nearly every approach.

---

## 6. Shot log club row hides most clubs, including the one already selected

**Screenshots:** `iphone-light-05-shot-log`, `iphone-dark-05-shot-log`, `se-light-05-shot-log`, `se-dark-05-shot-log`.

**What you see:** five chips on iPhone (Driver to 5 iron) and four on SE (Driver to 4 iron, the last one cut). On iPhone the fifth chip ends right at the screen edge, so the row looks complete. There is no scrollbar, fade or arrow.

**Measured:** the row holds 13 clubs (`scrollWidth` 843 px against 357 px visible on iPhone, 284 px on SE). `openLog(true)` preselects the caddie's club (app.js line 756, `logClub = planRes.club.name`, here "8 iron"), and that chip sits at x = 515, fully off screen. Nothing on screen shows that a club is already chosen.

**Cause:** index.html line 149, `.clubs { overflow-x: auto; scrollbar-width: none }` with no visual cue; app.js line 773 builds the row in bag order and never scrolls the pressed chip into view.

**Why it matters on the course:** the golfer either logs the wrong club without knowing one was preselected, or has to swipe to find it. Both slow down a log that must take under 30 seconds.

---

## 7. Caddie panel hides the bottom 14 px of the map, including the OpenStreetMap credit

**Screenshots:** all play shots. Visible as the clipped bottom edge of "Plan from a spot" and the half-hidden golfer dot in `*-02-play-approach`.

**Measured:** `.caddie` starts 14 px above the bottom of `#mapwrap` (preview: caddie top 506, `.osm` at y = 505 to 518). The "© OpenStreetMap contributors" line is entirely behind the panel on every play screen.

**Cause:** index.html line 91, `.caddie { margin-top: -14px; z-index: 6 }` overlaps the map, while `.mapbtns` (line 83), `.tgt` (line 86) and `.osm` (line 88, `bottom: 2px; z-index: 3`) are positioned from the true bottom of `#mapwrap` without allowing for that overlap. `computeViewBox` `padBot = 0.06` (app.js line 373) also ignores it.

**Why it matters on the course:** the bottom of the map is where the golfer stands, so the dot and the target readout can tuck under the panel. The credit is required by the ODbL licence, and right now it never shows during play.

---

## 8. Hole info line reads as a run of numbers and truncates on SE

**Screenshots:** all play shots; truncation in all `se-*-02`, `03`, `05`, `06`, `07`.

**What you see:** "Par 4 406 yds Hcp 5" with single spaces, so "4 406" reads like one number. On SE it is cut to "Par 4 406 yds Hc..." and "Par 5 499 yds H...". It says "yds" while every other string in the app says "yd".

**Cause:** app.js line 588 joins the parts with three spaces (`'Par ' + h.par + '   ' + ...`), which HTML collapses to one. index.html line 73, `.holeid .meta { white-space: nowrap; overflow: hidden; text-overflow: ellipsis }` in a 118 px slot on SE (the hole number and four 44 px buttons take the rest).

**Why it matters on the course:** par and stroke index are what you check standing on the tee. Mis-reading "Par 4 406" or losing the handicap on the smaller phone is avoidable.

---

## 9. Map labels and markers collide on the tee view

**Screenshots:** `*-06-play-tee` (labels 100, 150, 200 stacked and the stream drawn through them). Preview with issue 1 fixed, SE hole 2: the "200" label sits on top of the yellow aim circle and the bunker beside it; "250" touches a second bunker.

**Cause:** app.js `drawMap`, lines 409 to 416. Distance ticks are always drawn at 100 / 150 / 200 / 250 on the left of the centre line at 12 px, with no check against the aim point, shot-pattern ellipse (lines 419 to 426) or hazards. The aim marker is drawn after the labels, so it paints over them.

**Why it matters on the course:** off the tee the 200 and 250 marks are exactly where a driver lands, so the label most needed is the one most likely to be covered.

---

## 10. Dark mode surfaces lack separation

**Screenshots:** `iphone-dark-04`, `iphone-dark-05`, `iphone-dark-07`, `se-dark-05`, `iphone-dark-02`.

**What you see:**
- The sheet and the caddie panel are the same colour (paper token, #121A15). With a 40% black scrim over an already dark panel, the sheet's top edge is barely distinguishable from the dimmed panel behind it.
- The sheet's grab handle (line token #2E3B33 on #121A15, about 1.4:1) is nearly invisible.
- The left colour strips on the shot result buttons: Trees (#3E5C38) and Rough (#6E8F52) almost vanish on the dark card (#1B2620).
- The current-hole highlight on the scorecard turns muddy olive (yellow at 22% over near-black).
- The caddie panel's upward shadow (`rgba(0,0,0,.18)`) has no visible effect over the dark map edge.

**Cause:** index.html line 31 overrides only ink, paper, card, line and muted for dark. `.sheet` (line 104) and `.caddie` (line 91) both use paper; `.scrim` (line 102) uses a fixed 40% black; `.grab` (line 106) uses line; `.res button` strips (line 154 with lines 156 and 157) and `.card-tbl tr.cur` (line 123) use light-mode colours.

**Why it matters on the course:** dark mode is for early tee times and the simulator. When the sheet is not clearly on top, it is easy to tap the wrong layer.

---

## 11. Search row overflows the right margin on iPhone SE

**Screenshots:** `se-light-01-home`, `se-dark-01-home`.

**What you see:** the Search button pokes 12 px past the right edge of the content column (its right edge is 8 px from the screen edge while everything else stops at 20 px). The placeholder is cut to "Search a course by nam".

**Measured:** `#q` 212 px wide, `#searchBtn` from x = 242 to 312 against a content edge at 300.

**Cause:** index.html line 54, `.field { flex: 1 }` on an `<input>` (line 193). Inputs have an intrinsic width and `min-width: auto`, so the flex item will not shrink below it, and the row (line 192) overflows.

**Why it matters on the course:** this is the way in when GPS search fails in the car park. Off-course, but it looks broken on the smaller phone.

---

## 12. Back bar wraps on iPhone SE

**Screenshots:** `se-light-10-settings`, `se-dark-10-settings`.

**What you see:** the back button breaks into two lines ("‹" above "Back", 61 x 43 px) and the title "Bag and settings" wraps to two lines at 38 px, with the second line partly hidden (by the toast in these shots).

**Cause:** index.html line 137, `.backbar` is a flex row; the `.btn.small` back button (line 52) is allowed to shrink and wrap because it has no `flex: none` or `white-space: nowrap`; `.backbar h1` (line 138) is 38 px with no smaller size for narrow screens. Built in app.js line 719.

**Why it matters on the course:** off-course screen, low impact, but the squashed back button is a smaller target.

---

## 13. Caddie detail sheet covers the map it describes

**Screenshots:** `*-04-caddie-detail`.

**What you see:** the sheet fills from y = 118 (iPhone) or 68 (SE) to the bottom and the scrim darkens the rest, while the "Why" text says "the yellow oval holds about 9 of 10 shots". The oval is hidden behind the sheet. On SE the last section ("Map data for this hole") is cut off below the fold.

**Cause:** index.html line 104, `.sheet { max-height: 88vh }`; app.js caddie detail handler (lines 555 to 580 area) opens a full sheet. The copy refers to a map element the layout hides.

**Why it matters on the course:** the golfer has to close the sheet to see what the explanation refers to.

---

## 14. Home screen: orphan divider and uneven gaps

**Screenshots:** `*-01-home`.

**What you see:** a lone horizontal rule under the search row, with about 40 px of empty space above and below it, then "Downloaded courses". Between "3 holes mapped" and "My game and practice" there are two rules with a gap between them, so the nav list looks like a separate, orphaned block with no heading.

**Cause:** index.html line 55, `.list { border-top: 1px solid line }` applies to the empty `#results` list (line 197), so an empty list still draws its top border. The nav block (lines 203 to 209) is a `.block` with its own `.list` top border and no `h2`, so its top rule doubles up with the previous list's bottom rule plus the 28 px block margin (line 46).

**Why it matters on the course:** low. It makes the first screen look unfinished.

---

## 15. Brand wordmark reads as "cAddle"

**Screenshots:** `*-01-home`.

**What you see:** in Big Shoulders Display the capital I is a plain vertical stroke, identical to a lowercase l, so "cAddIe" reads as "cAddle". The pun on AI is lost.

**Cause:** index.html line 44, `.brand { font-family: num token }` with the text at line 186.

**Why it matters on the course:** cosmetic only.

---

## 16. UI strings that break the writing rules

**Screenshots:** `*-06` to `*-10` (toast), `*-02`, `*-03`, `*-04` (caddie text), all play shots (hole line).

- "Score this hole" (toast action, app.js line 257): you are standing on hole 2's tee and the button scores hole 1. CLAUDE.md asks buttons to say exactly what happens; "Score hole 1" would.
- "At the 2 tee?" (same line): reads oddly; "On the hole 2 tee?" or "At hole 2?" is plainer.
- "Worth 0.05 strokes over flag-hunting." (caddie panel): jargon, and a number this small reads as noise. Plain words rule.
- "Wind +0 (no data), temperature +0, elevation +0." (caddie detail, app.js line 561): with no data, "+0" looks like a measured value. Expected in this environment, but the string should say the adjustment is off rather than zero.
- "yds" and "Hcp" in the hole line (app.js line 588) against "yd" everywhere else.
- Settings uses an `h2` for a full sentence ("Club distances in yards. Carry is in the air, roll is extra on the fairway.", app.js line 721), styled as a bold muted heading.

Checked and clean: no em dashes or double dashes in UI strings (the only hits are code comments in app.js), Canadian spelling throughout ("centre", "practise this week"), buttons are in sentence case.

---

## 17. Inconsistent corner radii and crescent-shaped colour strips

**Screenshots:** `*-05-shot-log`, `*-01-home`, `*-08-my-game`, play shots.

**What you see:** seven different radii on one screen family: 8 px (chips, selects, bag inputs), 10 px (small buttons, badge, seg), 12 px (buttons, fields, map buttons), 14 px (yardage box, resume card, session card), 18 px (club pills, caddie panel), 20 px (sheet), 22 px (round icons). On the shot result buttons the 6 px left colour strip is drawn as an inset shadow, so it follows the 12 px corner and renders as a crescent rather than a straight bar.

**Cause:** index.html radii at lines 48, 52, 54, 63, 70, 76, 81, 84, 91, 104, 114, 117, 131, 132, 148, 150, 154, 170. Strip: line 154, `box-shadow: inset 6px 0 0 var(k)` on `.res button`.

**Why it matters on the course:** cosmetic; worth settling when DESIGN.md is written.

---

## 18. Dark mode primary buttons are glaring white slabs

**Screenshots:** `iphone-dark-01-home`, `iphone-dark-07-scorecard`, `iphone-dark-08-my-game`, `iphone-dark-09-session`, matching SE shots.

**What you see:** "Find courses near me", "Finish round", "Start session 1" and "Next drill" become full-width near-white (#EEF1E8) blocks, the brightest thing on a dark screen, brighter than the yellow "Start timer" that is meant to lead.

**Cause:** index.html line 49, `.btn.primary { background: ink; color: paper }`; ink flips to near-white in dark (line 31).

**Why it matters on the course:** at dawn or in a dim simulator bay the white slab dazzles and inverts the intended hierarchy. Low impact.
