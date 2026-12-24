# Design review, round 3

Reviewer: design lead. 24 December 2026. Round 3 of 3, the last.

Judged from the 30 iPhone PNGs in shots/ (iphone, light and dark, screens 01 to 10 plus 06a to 06e) against DESIGN.md and CLAUDE.md. The golfer uses an iPhone 15 Pro size phone and will not use an SE, so SE screenshots were looked at but not ranked; DESIGN.md now says so at the top. before-after-play.png was ignored. Where a state had no screenshot I read app.js (renderCaddie and the caddie detail handler). The made-up course, Chromium rendering and the blocked weather service are not counted against the app. The screenshots use Playwright's iPhone 15 Pro viewport (393 by 659, Safari with its toolbars); as a home-screen app the map is about 100 px taller, so every map judgement here is the worst case.

Verdict: nothing is above minor. The visual work is done. Item 1 should still ship, because it breaks a written rule, but it needs one screenshot to check, not another review round.

## Round 2 items

| Item | Status | Evidence |
|:-|:-|:-|
| 1. Caddie panel grew with its text | Fixed | Every play shot (02, 03, 06, 06c, 06d, 06e) has the same two-line row and the same map height. "No weather data" sits under GPS; the sub-line reads "to 158" or "to 275"; aim lines drop "Aim"; notes read "Water right", "Bunker long right", "Bunkers long and right", "Fairway 38 yd wide". The toast covers the row exactly (06a). The putt state has no screenshot; from app.js it is "Putter" over "24 ft" with one line, "Finish past the hole.", so it cannot grow. See item 2. |
| 2. Hole 2 tee marks | Fixed | 06: 100, 150, 200 and 250, each with its number. The blue disc now sits over the oval's dashes and under the aim ring, and reads whole in both schemes. |
| 3. Why text in decimals | Fixed for Why | 04: "Aiming here saves about 1 shot in 20 over aiming at the flag. About 8 in 10 finish on the green. No sand or water in range." The tee-shot Plan and Club by club table in the same sheet still use two decimals. See item 1. |
| 4. Next drill a second filled button | Fixed | 09: Next drill is card fill with a line-strong border; Start timer is the only filled button. |
| 5. Target leg label on the aim line | Fixed | 06e: "64" and "95" sit beside their white legs, clear of the yellow aim line, the 100 label and the green. |

## Remaining changes, ranked

Summary: 2 changes, both minor.

### 1. Tee-shot caddie detail still shows strokes to two decimals

- **Severity:** minor
- **Owner:** ui-engineer
- **DESIGN.md changed:** yes (V3-1: "Tee-shot wording" in Sheets)
- **Screens:** caddie detail on a tee shot. No screenshot exists; found in app.js, the tee-shot branch of the `#cadMain` handler.

**What is wrong.** The Plan reads "Leaves about N yd in. Averages N.NN strokes for the hole from here." The Club by club table ends in an Avg column to two decimals. DESIGN.md already says "No numbers with two decimals anywhere in the sheet"; round 2 only listed the Why text, so these were missed.

**Apply.**
- Plan: "Leaves about 152 yd in. Driver saves about 1 shot in 25 over 3 wood." Under a 0.02 difference: "Driver and 3 wood score about the same from here."
- Table: sort best first. Rename Avg to "Vs best": "Best" in the first row, "Same" under 0.02 behind, otherwise "+1 in N". One fs-small muted line under the table: "+1 in 20 means about one extra shot every 20 times you play that club from here." Fairway and Trouble stay as whole percentages.

**Why it matters on the course.** This is the sheet a golfer opens on a tight tee to choose between driver and 3 wood. The lowest number still shows which club wins, so nobody picks the wrong club, which is why this is minor. "+1 in 25" tells them how much it matters; "4.62 against 4.66" does not.

### 2. Two play states have no screenshot: the putt and the tee-shot caddie detail

- **Severity:** minor
- **Owner:** ui-engineer (scripts/screenshot.cjs)
- **DESIGN.md changed:** no
- **Screens:** new 03b (golfer on the green, putt state) and 04b (caddie detail opened on the hole 2 tee).

**What is wrong.** Both states were reported as unmeasured. From the code the putt row cannot grow, and the tee-shot sheet is item 1, but neither has been seen.

**Apply.** Add the two states to the script in both schemes, and check them once after item 1 ships: the putt row is the same height as the approach row, and the Club by club table fits 353 px without wrapping a cell.

**Why it matters on the course.** The putt row shows on every green, 18 times a round. A rule checked only by reading code is how the round 1 and round 2 overflow got through.

## Not ranked

- **Session screen layout.** Start timer sits in the middle third (09), not the bottom third that CLAUDE.md asks for. Accepted as is: the button belongs next to the timer it starts, the screen is used standing still in a simulator bay, and the middle of a 15 Pro is an easy thumb reach.
- **Weather status on tee shots.** "No weather data" shows on approaches but not on tee shots (06). Correct: tee shots are not plays-like adjusted, and the sub-line says "to 275", not "plays".
- **Loading placeholder.** While the plan is computing, the club slot shows "…" (app.js, renderCaddie). It lasts a moment and was never captured; if ui-engineer is in that code, a blank club slot with "Reading the hole" is enough.
- The 150 label on hole 2 still crosses the stream line; the halo keeps it readable.
- "Warm-up ladder" at fs-title: the Big Shoulders hyphen is long. It is the typeface's glyph, not a dash.

## Checked and fine (iPhone, light and dark)

- Play: tee sign, chevrons, map clear of panels, green never covered, credit readable, centre yardage is the bold thing, Log shot the only yellow button, "From a spot" the only other yellow fill, toast dark with the dark-scheme border.
- Target point: centre stays 155, column reads Target over To pin, legs and labels clean.
- Caddie detail at half height with the map refit above it; Distance and Why wording as written in DESIGN.md.
- Shot log: all eight result buttons above the fold, preselected club centred, right edge fade, lie strips visible in dark.
- Scorecard, home, My game, session, settings: rules and headings, one primary per screen, sentence case, Canadian spelling, no em dashes.

SE only, not ranked: the mode hint wraps "from" onto a second line (06b); Out of bounds and Holed sit below the fold in the shot log (05); the scorecard strip cuts a target leg label at the sheet edge (07).
