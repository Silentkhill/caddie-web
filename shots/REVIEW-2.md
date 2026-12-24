# Design review, round 2

Reviewer: design lead. 24 December 2026. Round 2 of at most 3.

Judged from the 60 PNGs in shots/ (iphone and se, light and dark, screens 01 to 10 plus 06a to 06e) against DESIGN.md and CLAUDE.md. before-after-play.png was ignored. Where a cause was unclear I read app.js (renderCaddie, noteLine, toast, drawMap, placeLabel). Chromium rendering, the made-up course and the blocked weather service are expected and not counted against the app, with one exception: with no weather data the panel takes a longer form, and that form is what the golfer sees whenever the weather service is out of reach, so it is judged.

Every rule change is already in DESIGN.md, marked "V2" plus the item number, and indexed in its issue table. Owners work from DESIGN.md, not from this file.

## Round 1 items

| Item | Status | Evidence |
|:-|:-|:-|
| 1. Plays-like said "off" and showed an unmeasured number | Fixed | 04 reads "158 to your aim point. No weather or elevation data yet, so no plays-like change." The panel says "no weather data", never "plays 158". The words now cause item 1 below, but they are honest. |
| 2. Advice cut off with an ellipsis | Partly fixed | No ellipsis anywhere, and the iPhone tee and approach fit two lines. On SE the advice runs to three lines on every approach (02, 03) and four on the par 3 tee (06d, 06e), and from a spot it is three lines on both phones (06c). See item 1. |
| 3. Plan from a spot and target point | Fixed | 06c: "From a spot" chip on one line, yardages from the spot. 06e: centre stays 155, column reads "Target 95" over "To pin 64". |
| 4. Hole 2 tee marks | Fixed on iPhone, ruling on SE | iPhone 06: 100, 150, 200 and 250, each with its number. SE 06: 200 skipped. Ruling below and item 2. |
| 5. Mode hint over the credit | Fixed | 06b: "Tap where you will hit from" with Cancel in the panel; map and credit clear. |
| 6. Toast copy and lifetime | Fixed | 06a: "On the 3rd tee?" with "Score hole 2". 06d: toast gone after the hole change. |
| 7. Wordmark read "cAddle" | Fixed | 01: Atkinson 700, the capital I shows its serifs in both schemes. |
| 8. SE search placeholder cut | Fixed | se 01: "Course name" fits. |
| 9. Tools peek over sheets | Fixed | 04: tool column hidden, the strip shows only the hole. |

## Ruling on the cartographer's change to item 4

**Sliding off the aim marker: accepted.** The rule's purpose was that no label ever covers the aim marker. A label already on the far side of its mark that slides outward moves away from the aim marker, so it can never cover it, and it keeps the 200 on the iPhone tee, which is the number a par 5 tee shot needs. The one risk is a label drifting so far that it reads as another mark's number, so the oval and the aim marker share one slide budget: at most 24 px past the 10 px gap. That is what app.js already does. DESIGN.md "Distance markers and labels" now says so ("Sliding", V2-2).

**Skipping the 200 on SE: not right.** The 9 px skip exists because the 7 px aim ring would hide a disc. On SE the ring is not drawn, only a 2 px dot with a 3 px halo, so a disc 7 px away would show. Skipping it applies a reason that no longer holds. See item 2.

## Remaining changes, ranked

Summary: 5 changes. 1 moderate, 4 minor. Ranked by what costs the golfer most on the course.

### 1. The caddie panel grows with its text, shrinking the map on SE and from a spot

- **Severity:** moderate
- **Owner:** ui-engineer
- **DESIGN.md changed:** yes (V2-1: weather status in the yardage row, "Fixed height", "Under the club", "Advice wording", Toast, do and don't)
- **Screens:** play. `se-light-02-play-approach`, `se-dark-02-play-approach`, `se-*-03-play-green`, `se-*-06d-par3-tee`, `se-*-06e-target` (three and four lines), `iphone-*-06c-plan-spot` and `se-*-06c-plan-spot` (three lines), `se-light-06a-toast`, `se-dark-06a-toast` (text showing above the toast).

**What is wrong.**
- The round 1 fix made the sub-line under the club "no weather data". At 15 px it is about 105 px wide on SE, wider than "8 iron", so the advice column shrinks to about 170 px (about 22 characters). "Aim 6 yd left of the flag." then breaks as "Aim 6 yd left of the / flag." on every SE approach, and the par 3 tee reads "Aim 3 yd long of the / flag. / Bunker long, Bunker / right".
- The panel grows to fit. On the SE par 3 tee the map bottom moves up 40 px (from 339 to 299 in CSS px), about 15% of the SE map, on the screen where the map is the hero. The map height now changes from shot to shot.
- The note from a spot, "Bunker long right, Bunker short left", is three lines on iPhone too, and both notes capitalize "Bunker" mid-line, which breaks sentence case.
- On SE the toast is shorter than the grown row, so the top half of "Go at the flag." shows above it, cut through the letters.

**Apply.**
- The club and advice row is a fixed two lines, the height of the club and its sub-line (about 50 px). Line 1 the aim, line 2 the note; neither wraps.
- Under the club: "plays 163" when an adjustment had data, otherwise "to 158", whether the setting is off or the data is missing. The sub-line is never wider than the club name.
- "No weather data" moves to a second line under the GPS status, right aligned, fs-small muted, shown when plays-like is on and nothing came back. It still tells the golfer the number is not adjusted; it just sits with the other status.
- Aim line without "Aim": "6 yd left of the flag.", "3 yd long of the flag.", "6 yd left, 3 yd long.", "Go at the flag.", "Down the centre line.", "12 yd left of centre."
- Note line, sentence case, one line at SE width: "Water right", "Bunker short left", "Bunkers long and right", "Bunkers both sides", "Water right, bunker left", "Fairway 38 yd wide", "Widest 220 to 260 yd". If two hazards do not fit, show the one nearer the aim line, water first. The detail sheet keeps the full list. (Cause: `noteLine` and `sideWords` in app.js join labels as written.)
- The toast covers the row from its top edge to its bottom edge. With a fixed row this follows, but the toast should read the row's box when it shows and when the row re-renders.

**Why it matters on the course.** Offline is the app's normal state on a course with patchy signal, so "no weather data" is common. A golfer glancing down between shots should find the club, the aim and the hazard in the same three places every time. A sentence broken after "the" takes a second read, and a map that is 40 px shorter on one hole than the last shows less of the trouble the note names.

### 2. Hole 2 tee: the 200 is skipped on SE, and the blue disc sits under the oval on iPhone

- **Severity:** minor
- **Owner:** course-cartographer
- **DESIGN.md changed:** yes (V2-2: map layer table, "Sliding", "Skipping a mark")
- **Screens:** play, tee shot. `se-light-06-play-tee`, `se-dark-06-play-tee` (200 missing), `iphone-light-06-play-tee`, `iphone-dark-06-play-tee` (disc cut by the oval).

**What is wrong.** On SE the aim marker is the centre dot only, yet the 200 mark 7 px from the aim point is still skipped under the 9 px rule meant for the ring. The SE tee shows 100, 150, the dot, then 250. On iPhone the blue 200 disc is drawn before the oval, so the oval's dark halo and yellow dashes cut across it; the 200 label reads well, the disc less so.

**Apply.**
- Skip radius follows what is drawn: 9 px with the ring, 4 px with the centre dot only. The disc is drawn first and the aim dot over it. (Cause: `near(A, 9)` in drawMap.)
- Draw order: oval, then distance discs and the 250 tick, then the aim marker, then labels.
- If the 200 label still finds no room on SE between the 150 and 250 labels, it is dropped with its disc, as the existing rule says.

**Why it matters on the course.** On a par 5 tee the 200 is what the drive leaves and where the lay-up decision starts. Ranked minor because on SE the 150 and 250 bracket the aim dot, so the golfer can work it out; it costs a moment, not a wrong club.

### 3. Caddie detail: the Why text is in decimals of strokes

- **Severity:** minor
- **Owner:** ui-engineer
- **DESIGN.md changed:** yes (V2-3: "Why wording" in Sheets, do and don't)
- **Screens:** caddie detail. `iphone-light-04-caddie-detail`, `iphone-dark-04-caddie-detail`, `se-light-04-caddie-detail`, `se-dark-04-caddie-detail`.

**What is wrong.** Flagged but not ranked in round 1, and unchanged: "averages 2.94 strokes to hole out. Aiming at the flag averages 2.99. Green 81%, sand 0%, water or out 0%." An 8 handicap cannot weigh 0.05 strokes standing over a shot, and "sand 0%" reads like a hazard warning.

**Apply.** "The yellow oval holds about 9 of your 10 shots from here. Aiming here saves about 1 shot in 20 over aiming at the flag. About 8 in 10 finish on the green. No sand or water in range." Gain as "about 1 shot in N" (N = 1 divided by the difference, rounded); under 0.02: "Aiming here and at the flag score about the same; this aim keeps more balls on the green." Shares in tens. No two-decimal numbers.

**Why it matters on the course.** This is the sheet a golfer opens when they doubt the caddie. "1 shot in 20" is a reason they can trust or overrule in a second; "2.94 against 2.99" is a sum.

### 4. Practice session: Next drill is a second filled button

- **Severity:** minor
- **Owner:** ui-engineer
- **DESIGN.md changed:** yes (V2-4: "Practice session buttons" in Off-course screens; the bold-thing table already said "Next drill quiet")
- **Screens:** session. `iphone-light-09-session`, `iphone-dark-09-session`, `se-light-09-session`, `se-dark-09-session`.

**What is wrong.** Start timer is accent and Next drill is a primary green fill directly below it. Two filled buttons of the same size compete, and the bigger dark one draws the eye from the timer.

**Apply.** Next drill becomes a quiet button: card fill, line-strong border, ink label at fs-button, same height. Start timer stays the only filled button.

**Why it matters on the course.** In the simulator bay, with a glove on and a club in the other hand, the golfer should hit the one obvious button. A loud Next drill invites skipping a drill by mistake.

### 5. Target point: a leg distance sits on the yellow aim line

- **Severity:** minor
- **Owner:** course-cartographer
- **DESIGN.md changed:** yes (V2-5: target point row in the map layer table)
- **Screens:** play with a target. `iphone-light-06e-target`, `iphone-dark-06e-target` ("64"), `se-light-06e-target`, `se-dark-06e-target` ("67").

**What is wrong.** The leg labels are placed at the leg midpoint without obstacles. On hole 3 the "64" leg runs beside the aim line, and its label covers the aim line just short of the green.

**Apply.** Place each leg label beside its leg, on the side away from the other leg, with the same placement as marker labels: the aim line, oval, aim marker, pin, golfer and marker labels are obstacles; slide away from the leg in 4 px steps up to 24 px, then try the other side.

**Why it matters on the course.** The target check is a quick rangefinder read. A number sitting on the yellow line makes the golfer look twice to see which line it belongs to.

## Not ranked

- SE mode hint "Tap where you will hit from" wraps, leaving "from" alone on line 2 (`se-*-06b-plan-hint`). It stays inside the panel's height, so it costs nothing. "Tap where you'll hit from" would fit if ui-engineer is in that code anyway.
- "Warm-up ladder" at fs-title: the Big Shoulders hyphen is long and reads close to a dash. It is the typeface's glyph, not a wrong character.
- The 150 label on hole 2 sits across the stream line. The halo keeps it readable.
- The target from 06e is still drawn on the strip above the scorecard in 07. That is the screenshot sequence, and correct: a target clears on a tap or a hole change, not on opening a sheet.

## Checked and fine

- Tee sign, chevrons, header height and the two-line stack on every play screen, both phones, both schemes.
- Centre yardage is the bold thing on play; Log shot is the only yellow button; the "From a spot" chip is the only other yellow fill.
- Map clear of panels on every play shot; the green and pin are never covered; the credit is always readable.
- Toast colours, dark border, docking position and the 48 px action (apart from the SE height in item 1).
- Caddie detail at half height with the map refit above it; Distance wording matches V1-1.
- Shot log: preselected club in the middle, right edge fade, straight lie strips visible in dark. DESIGN.md now states the selected chip's near-white fill in dark is the allowed exception to the "no near-white fill" rule (the two rules disagreed).
- Scorecard: row-current with the accent-deep bar, Leave round beside Finish round.
- Off-course: wordmark, search row, back bars, settings sentence as body text, scorecard blocks on My game, one primary per screen except item 4.
- Writing in the shots: Canadian spelling, sentence case, no em dashes, apart from the capitalized "Bunker" in item 1.
