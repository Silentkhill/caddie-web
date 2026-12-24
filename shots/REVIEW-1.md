# Design review, round 1

Reviewer: design lead. 24 December 2026. Round 1 of at most 3.

Judged from the 56 PNGs in shots/ (iphone and se, light and dark) against DESIGN.md and CLAUDE.md. Where a screen state was unclear I read scripts/screenshot.cjs, and where a cause was unclear I read app.js and index.html. Chromium font rendering and the blocked weather service are expected and not counted against the app. The made-up course shapes are not judged; only how they are drawn.

Every item that needed a rule change has been made in DESIGN.md already, marked "V1" plus the item number (for example V1-3), and indexed in its issue table. Owners work from DESIGN.md, not from this file.

Summary: 9 changes. 1 major, 4 moderate, 4 minor. Ranked by what costs the golfer most on the course.

The redesign itself holds up. The tee sign, the clear map, the bottom caddie panel, the 48 px tools, the toast docking, the dark sheet edge, the club row fade and the lie strips all read as DESIGN.md intended, on both phones and in both schemes. The items below are mostly words and edge cases.

## 1. The caddie says plays-like is off when it is on, and shows a plays-like number it never measured

- **Severity:** major
- **Owner:** ui-engineer
- **DESIGN.md changed:** yes (V1-1: "Under the club" in the caddie panel, "Distance wording" in Sheets, do and don't)
- **Screens:** caddie detail sheet and caddie panel. `*-04-caddie-detail` (all four), `*-02-play-approach`, `*-03-play-green`.

**What is wrong.** The Distance section reads "158 to your aim point. Plays 158. Wind adjustment is off, no weather data, temperature adjustment is off, elevation adjustment is off." The Plays-like yardage setting is on; only the data is missing. "Off" is false, the sentence repeats "adjustment is off" three times, and it runs to four lines on SE. In the panel, "plays 158" under "8 iron" tells the golfer conditions were checked and changed nothing, when nothing was checked. (Cause: app.js, the `#cadMain` handler and the panel's club sub-line.)

**Apply.**
- Caddie detail, Distance. "Off" only means the setting is off. Name missing data once, in one sentence:
  - No data at all: "158 to your aim point. No weather or elevation data yet, so no plays-like change."
  - Some data: "158 to your aim point. Plays 163: wind +4 (18 km/h, into you), temperature +1 (12°C). No elevation data."
  - Setting off: "158 to your aim point. Plays-like yardage is off in Settings."
- Caddie panel, the fs-small muted line under the club: "plays 163" only when at least one adjustment had data; "no weather data" when the setting is on and nothing came back; "to 158" when the setting is off.

**Why it matters on the course.** Plays-like is the number a golfer picks a club from. On a windy day with no signal, "plays 158" says "I checked, hit your 158 club", and the golfer comes up a club short into the wind. Honest wording lets them add the wind themselves.

## 2. The advice line is cut off with an ellipsis, mid-number on iPhone and mid-sentence on SE

- **Severity:** moderate
- **Owner:** ui-engineer
- **DESIGN.md changed:** yes (V1-2: "Advice wording" in the caddie panel, do and don't)
- **Screens:** play, tee shots. `iphone-light-06-play-tee`, `iphone-dark-06-play-tee` ("Fairway is about 38..."), `se-light-06-play-tee`, `se-dark-06-play-tee` ("74% finish in the fairway...." with the note lost completely). Also `se-*-02-play-approach`, where "Water right" wraps with a leading indent.

**What is wrong.** The panel tries to fit the aim, a percentage sentence and a long note ("Fairway is about 38 yd wide through your landing area") into two lines, so the line clamp cuts it. On iPhone the cut lands after "38", which reads as a complete number. On SE the hazard note, the most useful part, never shows, and the clamp leaves "fairway.…". When the note wraps on SE it starts with a one-space indent.

**Apply.**
- At most two short sentences that fit two lines on SE (about 26 characters a line) with no ellipsis: first the aim, then the note in muted, in short form.
- Tee: "Aim down the centre line." then "Fairway 38 yd wide" (or "Widest fairway 220 to 260 yd"). Approach: "Aim 6 yd left of the flag." then "Water right".
- Move "74% finish in the fairway" and every other percentage or strokes figure to the caddie detail sheet.
- The note starts on its own line when it wraps; use a gap, not a leading space.
- Nothing on the play screen ends in an ellipsis.

**Why it matters on the course.** The note is where the hazard is named. A golfer glancing down on the tee reads "38..." as information and gets none; on SE they never learn how wide the fairway is.

## 3. Plan from a spot and the target point: the app is right, DESIGN.md was wrong, and the target readout needs a label fix

- **Severity:** moderate
- **Owner:** ui-engineer
- **DESIGN.md changed:** yes (V1-3: caddie panel yardage row rewritten as two separate ideas, map layer table, do and don't)
- **Screens:** play. `*-06b-plan-hint`, `*-06c-plan-spot` (all eight). The target point (tap with no tool on) has no screenshot.

**What I checked.** The original app has two ideas, and app.js still keeps them apart:
- Plan from a spot (`mode === 'me'`, sets `simPos`): the origin moves to the tapped spot. In 06c the panel reads 30, Back 47, Front 13, measured from the spot beside the right bunker, the golfer marker turns yellow on the spot, and the GPS slot shows a chip. That is correct.
- Target point (tap with no tool, sets `target`): distance to the point and on to the pin, drawn as a white ring with two leg distances, and the panel switches to "To pin".

**What is wrong.**
- DESIGN.md merged them. Its caddie panel rule said "Plan from a spot: the centre number becomes the distance to the spot and the column becomes To pin", and its map table called the target ring "Spot target (Plan from a spot)". That describes the target point, not Plan from a spot. The code even copied the wrong name into a comment ("spot target (Plan from a spot)"). Left alone, a later pass could "fix" the app to match and merge two features the golfer uses differently. I have corrected DESIGN.md.
- My original target rule was also wrong in a second way: it changed what the big centre number means. In target mode the centre number becomes the distance to the target, and the only clue is "To pin" in the small column.
- The Plan from a spot chip, "Planning from a spot", wraps to two lines on both phones.

**Apply.**
- Target point: the centre number stays the distance to the middle of the green. The Back and Front column becomes "Target 182" over "To pin 46" (label fs-small muted, number fs-num ink). The map drawing stays as it is. Cause: `renderPlay` in app.js, the `if (target)` line.
- Plan from a spot: chip copy "From a spot", one line, no wrapping (accent fill, on-accent text, radius-s). Everything else stays.
- Screenshot script: dismiss the toast before 06b and 06c, so the club and advice row from the spot can be judged (it is hidden under the toast in every 06c). Add a 06e state that taps the map with no tool on, so the target readout gets reviewed in round 2.

**Why it matters on the course.** The golfer glances at the biggest number for half a second and takes it as the distance to the green. If a tap on the map silently swaps it for the distance to a bunker lip, they hit the wrong club. The chip wrapping pushes a two-line yellow block into the yardage row, which competes with Log shot.

## 4. Hole 2 tee: the 200 disc and the 250 label are both missing

- **Severity:** moderate
- **Owner:** course-cartographer
- **DESIGN.md changed:** yes (V1-4: "Distance markers and labels")
- **Screens:** play, tee shot. `iphone-light-06-play-tee`, `iphone-dark-06-play-tee`, `se-light-06-play-tee`, `se-dark-06-play-tee`.

**What is wrong.** A correction to the note from the brief: no blue disc shows in any of the four shots (I checked the pixels). The 200 disc is skipped entirely because it lies within 15 px of the aim point (`near(A, 15)` in drawMap). What shows with no number is the white 250 tick, just below the oval: its label touched the oval's edge on both sides and was dropped. On SE the oval is barely wider than the aim ring, and the two merge into one yellow blob.

**Apply.**
- The oval no longer forces a label to switch sides. A label that touches the oval's edge slides outward on the same side in 4 px steps, up to 24 px, until it clears; only then does it try the other side. Aim marker, pin and golfer stay hard obstacles.
- Skip a disc or tick only when its centre is within 9 px of the aim point (it would be hidden under the ring), not 15 px.
- No mark without its number: when a label is dropped, drop its disc or tick too.
- When the oval's short radius is under 14 px on screen, draw the aim marker as its centre dot only, no ring.

**Why it matters on the course.** On a par 5 tee, 200 and 250 are the numbers that tell the golfer what a drive leaves and whether to lay up short of trouble. A white tick with no number tells them nothing.

## 5. The Plan from a spot hint sits on top of the OpenStreetMap credit

- **Severity:** moderate
- **Owner:** ui-engineer
- **DESIGN.md changed:** yes (V1-5: "Mode hint" moved from the map to the caddie panel; safe frame bottom now 24 px to match drawMap)
- **Screens:** play with a tool on. `iphone-light-06b-plan-hint`, `iphone-dark-06b-plan-hint`, `se-light-06b-plan-hint`, `se-dark-06b-plan-hint`.

**What is wrong.** The hint lines up with the bottom tool, which is the credit's row, so its plate covers the left half of "© OpenStreetMap contributors" on both phones. On a tee shot, where the golfer marker sits near the bottom of the map, the same plate would cover the golfer.

**Apply.** While Move pin or Plan from a spot is on, the hint takes the place of the club and advice row in the caddie panel: the instruction at fs-body 600 ink ("Tap the green to move the pin", "Tap where you will hit from") with a quiet "Cancel" button at the right end, at least 48 by 48 px, that turns the tool off. Turning a tool on removes any toast. Remove the `.hint` plate from the map. drawMap's tool and credit keep-out zones stay as they are.

**Why it matters on the course.** The map stays fully clear, the credit the licence asks for is always readable, and the instruction moves from white on a translucent plate to ink on the panel (16:1), next to the thumb. The advice it replaces is about to change anyway, since a new pin or a new spot means a new plan.

## 6. Toast: "On the hole 3 tee?" reads awkwardly, and the toast stays after a hole change

- **Severity:** minor
- **Owner:** ui-engineer
- **DESIGN.md changed:** yes (V1-6: "Toast")
- **Screens:** play. `*-06a-toast`, `*-06b-plan-hint`, `*-06c-plan-spot`, `*-06d-par3-tee` (all four variants).

**What is wrong.** "On the hole 3 tee?" is not how golfers talk. In 06d the golfer has moved to hole 3, but the toast still covers the club and advice row for the shot they are about to hit. The 6 second timer ends it on a real course, but a golfer who changes hole within that time loses the advice. Placement, colours and the "Score hole 2" action are right.

**Apply.**
- Message: "On the 3rd tee?". Action stays "Score hole 2". The ordinal is 1st, 2nd, 3rd, then th, with 11th, 12th and 13th as exceptions (also 21st, 22nd, 23rd for longer courses). Cause: `autoHole()` in app.js.
- A hole change calls `toastOff()`, except for the toast the change itself raises ("On to hole 3").

**Why it matters on the course.** Short, golf-shaped words read at a glance while walking. Once on the new tee, the caddie's club is the thing to see.

## 7. The wordmark still reads "cAddle"

- **Severity:** minor
- **Owner:** ui-engineer
- **DESIGN.md changed:** yes (V1-7: "Wordmark", fs-wordmark)
- **Screens:** home. `iphone-light-01-home`, `iphone-dark-01-home`, `se-light-01-home`, `se-dark-01-home`.

**What is wrong.** Confirmed. Colouring the A and I red pairs them, but in Big Shoulders the capital I is a plain stroke the height of the d's stem, so the red letter still reads as an l. My round 0 rule was wrong.

**Apply.** Set the wordmark in font-ui (Atkinson Hyperlegible Next) 700 at 56 px, line height 1, letter spacing -0.01em, ink, with A and I in danger. Keep the whole word in one face. Atkinson was chosen because its capital I has serifs and its l has a tail. Check the render: if the I does not show its serifs, tell me before trying anything else, and do not mix fonts.

**Why it matters on the course.** It does not, which is why it ranks here. But it is the first word the golfer sees, and the AI pun is the name.

## 8. SE home: the search placeholder is cut to "Search a course by n"

- **Severity:** minor
- **Owner:** ui-engineer
- **DESIGN.md changed:** yes (V1-8: search row in "Off-course screens")
- **Screens:** home. `se-light-01-home`, `se-dark-01-home`.

**What is wrong.** Confirmed. The row now fits the margin (R11 fixed), but the 23 character placeholder does not fit a field about 170 px wide inside its padding.

**Apply.** placeholder "Course name". Keep the aria-label "Search a course by name". The Search button beside it already says what the field is for.

**Why it matters on the course.** Search is the way in when GPS search fails in the car park. A cut-off hint looks broken on the smaller phone.

## 9. Map tools peek over the top edge of course sheets

- **Severity:** minor
- **Owner:** ui-engineer
- **DESIGN.md changed:** yes (V1-9: "Map tools")
- **Screens:** caddie detail. `iphone-light-04-caddie-detail`, `iphone-dark-04-caddie-detail`, `se-light-04-caddie-detail`, `se-dark-04-caddie-detail`.

**What is wrong.** With the half-height sheet open, the pressed Green view tool shows in full above the sheet and the Move pin button shows as a dark sliver cut by the sheet edge. The scrim already blocks taps on them.

**Apply.** Hide the tool column (`.mapbtns`) while a course sheet (half or course kind) is open. The refit strip above the sheet then shows only the hole.

**Why it matters on the course.** The strip above the caddie detail is there to show the oval and aim point the text talks about. A half button in that strip draws the eye away from them and looks like a layout fault.

## Checked and fine

- Tee sign: two-line stack never truncates on SE; hole chevrons at opposite ends, 48 px.
- Map clear of panels on every play shot; the green and pin are never covered by the panel; the credit is visible except under the hint (item 5).
- Centre yardage is the bold thing on play; Log shot is the only yellow fill (apart from the chip in item 3).
- Caddie detail opens to half height and the map refits above it, oval and pin in view (fixes R13).
- Toast: full width, docked over the advice row, readable in dark with its border, action 48 px.
- Shot log: preselected club scrolled to the middle, right edge fade, straight lie strips, all strips visible in dark.
- Scorecard: row-current with the accent-deep bar, Leave round moved into the Card sheet.
- Off-course: back bar no longer wraps on SE, settings sentence is body text, dark primary is course green, no boxed cards.
- Writing: Canadian spelling ("centre", "practise this week"), sentence case, no em dashes in the shots. The "Why" text in caddie detail ("averages 2.94 strokes to hole out") is heavy for a golfer; worth a plainer line in round 2, not ranked here.
