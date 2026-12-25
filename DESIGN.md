# cAddIe design system

Owner: design lead. Written 24 December 2026 from the 40 screenshots in shots/ (taken after the issue 1 fix), shots/REPORT.md and the stylesheet in index.html.

Revised 24 December 2026 after review round 1 (shots/REVIEW-1.md). Rules changed by that review are marked "V1" with the item number, for example "V1-3".

Revised again 24 December 2026 after review round 2 (shots/REVIEW-2.md). Rules changed by that review are marked "V2" with the item number, for example "V2-1".

Revised a third time 24 December 2026 after review round 3 (shots/REVIEW-3.md). Rules changed by that review are marked "V3" with the item number.

**Target phone (V3).** cAddIe is built for an iPhone 15 Pro size phone (393 by 852 points). The iPhone SE is not supported. The SE limits that remain below (320 px widths, "56 at 340 px wide or less", character counts for the advice column) are kept as safe margins for short strings, not as requirements; never trade iPhone layout for an SE fix.

This file is the source of truth for how cAddIe looks. ui-engineer maps it to CSS; nothing here is code. Where a rule fixes an issue in shots/REPORT.md, the issue number is given as "fixes R2" (REPORT.md issue 2).

**Token names.** Every token below is written without its CSS prefix, the same way REPORT.md does it. Each one becomes a custom property of the same name in the one `:root` block in index.html, with the dark values in the `prefers-color-scheme: dark` block. Example: the token `surface` is the custom property surface, read with `var()`. Map tokens are used by drawMap in app.js the same way.

## The idea: a yardage book on a tee sign

Golfers already trust three printed things on the course: the yardage book (cream paper, black numbers, a plain hole drawing), the scorecard (ruled grid, condensed numerals, a pencil circle for a birdie) and the tee sign (a dark green board with cream routed lettering: hole number, par, yards, handicap). cAddIe borrows from all three and from nothing else.

- **Paper and ink.** Off-course screens and the caddie panel are warm cream with near-black green ink, like a yardage book page. In sun, dark ink on light paper is the most readable pair there is.
- **The tee sign.** The play screen header is a solid dark green board with cream lettering. It is a real sign, not a gradient laid over the map.
- **Scorecard numbers.** Big condensed numerals (Big Shoulders Display, drawn from city signage) for every yardage, score and club. Everything else is set in a face built for legibility.
- **One flag yellow.** Yellow means "do this" or "aim here": the Log shot button, the aim marker, the shot pattern oval, pressed map tools. It is never decoration.
- **Course marker colours.** Distance markers on the map use the colours North American courses already paint on sprinkler heads and posts: red 100, white 150, blue 200.

Priority order for every decision: sunlight contrast, then hierarchy, then beauty. Spend boldness in one place per screen (see "One bold thing per screen").

## Colour tokens

All text pairs are measured in the contrast table at the end of this file. Every pair passes its target.

### Surfaces

| Token | Light | Dark | Role |
|:-|:-|:-|:-|
| paper | `#F5F3EA` | `#0E1511` | Screen ground. Yardage book cream in light, night green in dark. |
| surface | `#FDFCF8` | `#17211B` | Caddie panel and every sheet. One step lighter than paper in dark so a sheet always reads as on top (fixes R10). |
| card | `#FFFFFF` | `#213028` | Controls: quiet buttons, fields, chips, result buttons, steppers. |
| sign | `#1E3B2B` | `#162A1F` | Tee sign header on the play screen, and the resume round card on home. |
| primary | `#1E3B2B` | `#2A5039` | Fill of the primary button. Course green, not ink, so dark mode has no white slab (fixes R18). |
| row-current | `#FBEDBB` | `#2E3A22` | Scorecard row for the hole you are on (fixes R10, the muddy olive). |

### Text and lines

| Token | Light | Dark | Role |
|:-|:-|:-|:-|
| ink | `#13201A` | `#EDF0E7` | All main text and every number. |
| muted | `#45524A` | `#B3BEB4` | Secondary text. At least 7:1 on paper, surface and card in both schemes, so it is safe on course screens (fixes R4: was 5.2:1). |
| on-sign | `#F5F3EA` | `#F5F3EA` | Hole number and par on the tee sign, text on the resume card. |
| on-sign-muted | `#C6D2C6` | `#C6D2C6` | Second line of the tee sign (yards and handicap). |
| on-primary | `#F5F3EA` | `#F5F3EA` | Primary button label. |
| line | `#D9DCCF` | `#2C3A31` | Hairline rules between list rows and table rows. Decorative only. |
| line-strong | `#7D877B` | `#728377` | Borders of fields and quiet buttons, and the top edge of a sheet in dark. At least 3:1 against what it sits on. |

### Accent and status

| Token | Light | Dark | Role |
|:-|:-|:-|:-|
| accent | `#F2C12E` | `#F2C12E` | Flag yellow. Log shot, Start timer, pressed map tool, aim marker, shot pattern oval, toast action text, GPS warning chip. Replaces the old flag token. |
| on-accent | `#2E2400` | `#2E2400` | Text and icons on accent (9.1:1). Replaces flag-ink. |
| accent-deep | `#9A7400` | `#F2C12E` | Yellow that must show on a light ground: the current hole bar on the scorecard, the Holed strip. |
| danger | `#A8321F` | `#FF9580` | Error text, strokes lost bar, Out of bounds strip, timer over time, the A and I of the wordmark. The old value `#C8432B` was 4.40:1 on paper and failed 4.5:1. |
| ok | `#2E7347` | `#6CC48A` | Strokes gained bar. |
| focus | `#13201A` | `#F2C12E` | 3 px focus ring with 2 px offset. Yellow on cream was 1.6:1, so light mode uses ink. |

### Overlays

| Token | Light | Dark | Role |
|:-|:-|:-|:-|
| overlay | `rgba(19,32,26,.90)` | same | Plate behind the map tools. (The map credit uses a lighter plate of map-ink at 70%.) White text on it is at least 12.5:1 even over white map features. |
| on-overlay | `#FFFFFF` | same | Text and icons on overlay. |
| toast | `#13201A` | `#13201A` | Toast background. Fixed dark in both schemes; in dark it gets a 1 px line-strong border (fixes R3: was near-white in dark). |
| on-toast | `#F5F3EA` | same | Toast message. The toast action uses accent (10:1). |
| scrim | `rgba(14,21,17,.45)` | `rgba(0,0,0,.60)` | Behind sheets. Lighter on course sheets, see "Sheets". |

### Lie colours (shot result strips)

These colour the strip on each result button in the shot log and the chips in the hole summary. They echo the map, but each is tuned to at least 3:1 against card so it never vanishes (fixes R10: Trees and Rough disappeared in dark). The label always carries the meaning; colour is a second cue.

| Token | Light | Dark |
|:-|:-|:-|
| lie-fairway | `#6E9B3A` | `#A6C76F` |
| lie-rough | `#4E6B3A` | `#86A86A` |
| lie-sand | `#A88732` | `#E3D3A0` |
| lie-green | `#2E8A55` | `#7FD39A` |
| lie-trees | `#2F4A2B` | `#5E8C55` |
| lie-water | `#2F6FA8` | `#6FAEDB` |
| lie-ob | `#A8321F` | `#FF9580` |
| lie-holed | `#9A7400` | `#F2C12E` |

### Map colours

See "The hole map" for how each is drawn. The dark set is the same course at dusk: lower in brightness so it does not glare in a dim simulator bay or before sunrise, with the same order of light to dark so nothing changes meaning.

| Token | Light | Dark | Role |
|:-|:-|:-|:-|
| map-rough | `#6B8C4F` | `#4A673A` | Base fill of the whole map. |
| map-fairway | `#A6C76F` | `#789A50` | Fairway, 2:1 brighter than rough. |
| map-mow | `rgba(255,255,255,.07)` | `rgba(255,255,255,.05)` | Mowing stripes on fairways. |
| map-green | `#C8E79A` | `#9EC474` | Putting surface, the brightest grass. |
| map-fringe | `#6E9A4A` | `#557D3B` | 3 px ring round every green, and fill of greens that are not this hole's. |
| map-tee | `#B4D27E` | `#86A85C` | Tee boxes. |
| map-sand | `#F1E7C6` | `#CDBF96` | Bunkers. 3:1 against rough. |
| map-sand-edge | `#8A7440` | `#6E5E36` | 1 px bunker outline so sand still shows on a fairway. |
| map-water | `#235B88` | `#1D4A6E` | Ponds, lakes and streams. Darker than the old `#4E86A6`, which had the same brightness as rough and only differed by hue, which washes out in glare. |
| map-water-edge | `rgba(255,255,255,.45)` | same | 1.5 px shoreline. |
| map-woods | `#34522F` | `#263B22` | Trees, with the dot pattern on top. |
| map-path | `#DAD4C2` | `#9F9A8B` | Cart paths. |
| map-line | `rgba(255,255,255,.55)` | same | Dashed centre line of the hole. |
| map-ink | `#0E1511` | `#0E1511` | Rings and outlines on markers. Fixed in both schemes. drawMap must use this, not ink: ink turns near-white in dark and the golfer marker loses its ring (visible in iphone-dark-02). |
| map-halo | `rgba(14,21,17,.55)` | same | Dark stroke drawn under every yellow mark and behind every map label. |
| map-label | `#FFFFFF` | same | Map text. |
| map-pin | `#B8241A` | `#B8241A` | Pin flag. 4.6:1 on the light green, 3.2:1 on the dark green. |
| map-oval-fill | `rgba(242,193,46,.18)` | same | Inside of the shot pattern oval. |
| marker-100 | `#D7372B` | same | 100 yd marker disc. |
| marker-150 | `#FFFFFF` | same | 150 yd marker disc. |
| marker-200 | `#2F6FD0` | same | 200 yd marker disc. |

## Type

Two families, both on Google Fonts, so sw.js keeps caching them as it does now. Replace the font link with one request for `Atkinson Hyperlegible Next` (400, 600, 700) and `Big Shoulders Display` (700, 800). Figtree is dropped. Bump the sw.js cache version when this ships.

| Token | Value | Why |
|:-|:-|:-|
| font-num | `"Big Shoulders Display", "Arial Narrow", sans-serif` | Condensed signage numerals: a three digit yardage fits big in a small width. Like the numbers in a yardage book. |
| font-ui | `"Atkinson Hyperlegible Next", "Atkinson Hyperlegible", -apple-system, system-ui, sans-serif` | Designed by the Braille Institute for low vision. Every letter is built to be told apart: capital I has serifs, l has a tail, 0 and O differ. Glare is a temporary low vision condition. |

Rules:
- font-num only at 22 px and up. Below that, numbers use font-ui with tabular numerals. Condensed faces fall apart when small (the old 12 px map labels).
- Every number in the UI uses tabular numerals so yardages do not jump in width as you walk.
- No text on course screens (the play screen and its sheets) below 15 px. fine and credit sizes are for off-course screens and the map credit only.
- Weights: font-num 800 for display sizes, 700 for table cells. font-ui 400 for reading, 600 for labels and meta, 700 for buttons and headings.
- Section headings are ink, not muted. A bold grey heading reads as a disabled row.

### Scale

| Token | Size / line height | Family and weight | Role |
|:-|:-|:-|:-|
| fs-timer | 96 / 1 | num 800 | Practice timer. |
| fs-yardage | 64 / .9 (56 at 340 px wide or less) | num 800 | Centre of the green yardage in the caddie panel. The one bold thing on the play screen. |
| fs-wordmark | 56 / 1 | ui 700 | Wordmark on home (V1-7: was num 800). |
| fs-hole | 44 / .85 | num 800 | Hole number on the tee sign, stepper values. |
| fs-title | 34 / 1 (30 at 340 px wide or less) | num 800 | Screen titles (My game, Bag and settings) and sheet titles (Hole 1, par 4). Fixes R12 on SE. |
| fs-club | 32 / .95 | num 800 | Club in the caddie panel. |
| fs-num | 24 / 1 | num 700 | Back and front yardages, scorecard cells, shot distances, strokes gained values |
| fs-heading | 19 / 1.3 | ui 700 | Section headings (Start a round, Downloaded courses). |
| fs-body | 17 / 1.4 | ui 400 | Caddie advice, body copy, list titles (600). |
| fs-button | 17 / 1.2 | ui 700 | Every button label. |
| fs-small | 15 / 1.35 | ui 400 or 600 | Secondary text, tee sign second line, GPS status, map labels (700), table headers on course sheets. |
| fs-fine | 13 / 1.35 | ui 400 | Off-course fine print only (settings notes, data credits). |
| fs-credit | 11 / 1.2 | ui 400 | The OpenStreetMap credit on the map. Nothing else. |

### Wordmark (fixes R15)

"cAddIe" in font-ui 700 at fs-wordmark, letter spacing -0.01em, ink, with the A and the I set in danger (V1-7). Atkinson Hyperlegible Next draws the capital I with serifs and the l with a tail, which is the reason it was chosen for the UI; that is what makes the I read as an I. Colour alone did not do it: in round 1 the Big Shoulders I was still a plain stroke the height of the d, and the word still read "cAddle" (iphone-light-01-home). Set the whole word in one face; do not mix a second font in for the I alone, because the cap heights do not match. Big Shoulders stays for numbers.

## Spacing

A 4 px base. Use only these values for padding, gaps and margins.

| Token | Value | Typical use |
|:-|:-|:-|
| space-1 | 4 px | Between a number and its label. |
| space-2 | 8 px | Between buttons in a row, between stacked map tools. |
| space-3 | 12 px | Map overlay inset from the map edge, toast inset, inside the caddie panel between rows. |
| space-4 | 16 px | Caddie panel side padding, sheet side padding on SE. |
| space-5 | 20 px | Page side margin (page-x), sheet side padding. |
| space-6 | 24 px | Between a heading and the block above it. |
| space-7 | 32 px | Between sections on off-course screens. |
| space-8 | 48 px | Top of home before the wordmark. |

Layout tokens:
- page-x: 20 px, 16 px at 340 px wide or less.
- tap-min: 48 px. Every tappable thing is at least 48 by 48 px, including the visible box, not only an invisible hit area (fixes R5: topbar buttons 44, map buttons 37, club chips 38, segments 42, steppers 46, toast action 41, small buttons 38).
- tap-primary: 56 px. Height of the Log shot, Score and Card row and of result buttons.
- Two tappable things that do different jobs never sit closer than space-2. Two that change the hole never sit side by side (see the tee sign).

## Radius by level

Four values. Pick by what the thing is, never by taste (fixes R17: seven radii today).

| Token | Value | Level | Applies to |
|:-|:-|:-|:-|
| radius-0 | 0 | Frame: things fixed to the screen | Tee sign header, map, caddie panel, screens, table rows, list rows, the scorecard row highlight. Like the edge of a printed page. |
| radius-s | 4 px | Small marks inside a control | GPS status chip, the strokes gained bars, the club chip count badge if added. |
| radius-m | 10 px | Controls | Every button, field, chip, segment, stepper, map tool, result button, the toast. |
| radius-l | 16 px | Moving layers | Top corners of sheets only. |

Circles are kept for points on the map (golfer, aim marker, pin cup, distance markers, tracked shots). Buttons are never round; the old 22 px round header buttons and 23 px steppers become radius-m squares. Containers on a page do not get rounded boxes at all: a group is a heading and ruled rows, like a scorecard (see "Off-course screens").

**Colour strips** on result buttons and chips are a straight 6 px bar (4 px on chips) along the left inside edge, painted as part of the background so the button's corner clips only its outer corners. Never an inset shadow, which bends into a crescent (fixes R17).

## The play screen

The play screen is three bands stacked top to bottom with no overlap between them. The map in the middle is clear of panels: nothing solid sits over it except one narrow tool column and the credit.

From the top:

1. **Tee sign header**, sign fill, safe area + 64 px.
2. **Map**, everything left over. Only the tool column (bottom left) and the credit (bottom right) sit on it.
3. **Caddie panel**, surface fill, about 214 px + safe area: the yardage row, the club and advice row, then Log shot, Score and Card.

On iPhone 15 Pro this leaves the map about 380 px tall and fully clear; on SE about 290 px. Today the map is taller but its top 200 px on the right and its bottom left third are covered, so the clear area is about the same, and now the green is never under anything (fixes R2).

### Tee sign header

- Solid sign fill, height safe area + 64 px, radius-0. Not a gradient over the map: the old hole line sat on fairway and green at 1.5:1 to 3.3:1 (fixes R4).
- Layout, left to right: previous hole button, the hole block centred in the remaining width, next hole button. 12 px side padding.
- Previous and next hole: 48 by 48, radius-m, fill white at 14% over sign, cream chevron icon. They sit at opposite ends of the sign, so a slip can never change the hole the wrong way (fixes R5).
- Hole block: hole number at fs-hole in on-sign, then a two line stack at its right: line 1 "Par 4" at fs-small 700 on-sign, line 2 "406 yd · Hcp 5" at fs-small 400 on-sign-muted. Two lines means it never truncates on SE and "4 406" can no longer read as one number (fixes R8). Use "yd", never "yds".
- The exit button leaves the header. It becomes a quiet "Leave round" button in the Card sheet, next to Finish round. Leaving a round is rare; changing holes is not. This removes the tap hazard where Green view landed on Back to home (R1) and frees the width R8 needs on SE.

### Map

- Fills the space between the header and the caddie panel. Square corners. The caddie panel no longer overlaps it (the old minus 14 px margin goes), so the golfer marker, the tools and the credit are never tucked under the panel (fixes R7).
- **Safe frame.** computeViewBox fits the green, the pin, the aim marker, the shot pattern oval and the golfer inside the map rectangle inset by 16 px top, 16 px right, 24 px bottom and 72 px left (12 px inset, 48 px tool column, 12 px gap). The bottom is 24, not 16, so a mark never lands under the credit (V1: matches what drawMap does). Nothing it must show can land under the tool column or the credit (fixes R2).
- Only these things may sit on the map:
  1. **Map tools**, bottom left, inset 12 px. Three 48 by 48 buttons stacked with space-2 gaps (160 px tall, 48 px wide; the old block was 120 by 127 px). Each is overlay fill, radius-m, a 24 px on-overlay icon, an aria-label with the full name. Pressed: accent fill, on-accent icon. Order from the top: Green view (toggles to Whole hole), Move pin, Plan from a spot. While a course sheet is open the tool column is hidden: the scrim blocks it anyway, and a half-covered button peeking over the sheet edge is clutter (V1-9).
  2. **Map credit**, bottom right, inset 4 px: "© OpenStreetMap contributors" at fs-credit, on-overlay on a plate of map-ink at 70%, radius-s, 2 px by 6 px padding. Always visible during play; the licence asks for it (fixes R7).
- Nothing else goes on the map. The yardage box, the GPS badge, the target readout and the mode hint all live in the caddie panel.
- **Mode hint (V1-5).** While Move pin or Plan from a spot is on, the hint takes the place of the club and advice row in the caddie panel, not a plate on the map. In round 1 the map plate sat on top of the credit (06b) and, on a tee shot, would have covered the golfer. The row shows the instruction at fs-body 600 ink, "Tap the green to move the pin" or "Tap where you will hit from", and a quiet "Cancel" button at its right end, at least 48 by 48 px, which turns the tool off. The advice it hides is about to change anyway, because a new pin or a new spot means a new plan. Turning a tool on removes any toast. The pressed tool (accent fill) marks the mode on the map, so the tool icons still need no text.

### Caddie panel

Solid surface, radius-0, a 1 px line along the top edge, 12 px top padding, 16 px side padding, safe area + 12 px bottom padding. No shadow. Three rows:

1. **Yardage row**, 64 px tall.
   - Left: the centre yardage at fs-yardage in ink. This is the number a golfer looks for first, so it gets the strongest pair in the app (16:1 in light) and the bottom third of the screen, near the thumb and next to the club.
   - Beside it, space-3 gap, a two line column: "Back" over "Front", each label at fs-small muted with the number at fs-num ink after it. Back is on top, the way the green is drawn.
   - Right edge: GPS status at fs-small muted, top aligned: "GPS ±4 yd". When accuracy is worse than 15 yd or the fix is lost, it becomes a chip: accent fill, on-accent text, radius-s, "Weak GPS ±25 yd" or "No GPS". When the fix is older than 30 seconds the centre yardage turns muted so a stale number never looks live. This replaces the map badge (fixes R4 and the buried badge in R1). Every chip is one line (no wrapping).
   - **Weather status (V2-1).** When the plays-like setting is on and no adjustment (wind, temperature, elevation) had data, a second line under the GPS status, right aligned, reads "No weather data" at fs-small muted. It is a status, like GPS, so it lives with GPS. In round 1 it sat under the club, where it was wider than the club name and squeezed the advice onto three and four lines on SE.
   - **The centre number always means the same thing (V1-3):** the distance from where you are planning to the middle of the green. It never silently switches to another distance. A golfer glances at it for half a second; if its meaning can change, it will be misread.
   - The app has two separate ideas here, and they must stay separate (V1-3; the first version of this file merged them by mistake):
     - **Plan from a spot** (the third map tool). Moves the golfer's origin to a tapped spot, as if you were standing there; the caddie plans from it. The yardage row reads exactly as it does on GPS (centre, Back, Front), measured from the spot. The GPS status becomes the chip "From a spot" (accent fill, on-accent text, one line). The club and advice row is the plan from the spot. On the map the golfer marker turns accent and sits on the spot. The pressed tool turns into "Use GPS" (aria-label, GPS icon); tapping it returns to the real position.
     - **Target point** (tap the map with no tool on). A rangefinder check: how far to that point, and from there to the pin. It does not move the origin or change the plan. The centre number and the GPS status stay as they are. The Back and Front column becomes "Target" with the distance from the origin to the target, over "To pin" with the distance from the target to the pin, each label at fs-small muted with its number at fs-num ink. On the map: the target ring and the two leg distances (see "The hole map"). Tapping the target again, or changing hole, clears it.
     - Both can be on at once: the target legs then start at the spot.
2. **Club and advice row.** Club at fs-club ink with one line under it at fs-small muted. To its right the advice at fs-body ink and the hazard note in muted. The full text lives in the caddie detail sheet; tapping the row opens it. space-3 above and below.
   - **Fixed height (V2-1).** The row is always the height of the club and its sub-line (about 50 px), which holds two fs-body lines (2 × 17 × 1.4, about 48 px), on both phones and for every shot. Line 1 is the aim, line 2 is the note. Neither wraps. The panel therefore keeps one height from shot to shot and the map never shrinks because a sentence was long. In round 2 the row grew to three lines on SE approaches, four on the SE par 3 tee (the map lost 40 px, about 15%), and three on both phones from a spot.
   - **Under the club (V1-1, changed V2-1):** "plays 163" only when at least one plays-like adjustment had data. Otherwise "to 158", the distance the club is aimed at, whether the setting is off or the data is missing. The sub-line is never wider than the club name above it, so the advice column always starts right after the club. Missing data is named once, as "No weather data" under the GPS status (see the yardage row), not here. Never show a plays-like number the app did not measure: "plays 158" next to 158 reads as "conditions checked, no change".
   - **Advice wording (V1-2, changed V2-1).** Each line must fit on one line in the advice column at SE width (320 px). Next to "8 iron" that column is about 205 px, about 26 characters of fs-body; next to "Soft 60°" about 185 px, about 24 characters. Write to those limits; never wrap, never use an ellipsis.
     - Line 1, the aim, without the word "Aim" (the column is the aim, and the detail sheet labels it): "6 yd left of the flag.", "3 yd long of the flag.", "6 yd left, 3 yd long.", "Go at the flag.", and for tee shots where the ball finishes: "Finish: fairway middle.", "Finish: 12 yd left of middle.", and where no fairway is mapped at the finish, "Finish: 12 yd left of the hole line." On tee shots, line 2 says how far to aim off the finish for wind or lean when it is 3 yd or more: "Aim 33 yd right for the wind", "Aim 8 yd left for your lean", "Aim 20 yd right for wind and lean"; otherwise the fairway width.
     - Line 2, the note, in muted, short form, sentence case (only the first word capitalized): one hazard as kind and side, "Water right", "Bunker short left". Two of the same kind are named once in the plural: "Bunkers long and right"; on opposite sides of the aim, "Bunkers both sides". Two different kinds: "Water right, bunker left". If that does not fit, show only the one nearer the aim line, water first. Fairway notes: "Fairway 38 yd wide", "Widest 220 to 260 yd". Never "Bunker long, Bunker right".
     - The detail sheet keeps the full list of hazards and every number. Percentages and strokes ("74% finish in the fairway") belong there, not here.
     - Nothing on the play screen ends in an ellipsis; a cut-off number ("38…") is worse than no number.
3. **Actions.** Log shot (accent), Score and Card (quiet), grid 1.4fr 1fr 1fr, space-2 gaps, tap-primary tall, radius-m. Log shot is the only yellow button on the screen; the only other yellow fill allowed is a one-line status chip (weak GPS, From a spot).

### Toast (fixes R3)

- Fill toast, text on-toast at fs-small, radius-m, 12 px padding, min height 56 px. The action is a real button: accent text at fs-button, at least 48 by 48 px, 12 px side padding. Message and action sit on one line where they fit; the toast uses the full width, never half.
- On the play screen the toast docks over the club and advice row of the caddie panel, inset 12 px left and right, and covers that row from its top edge to its bottom edge, so no advice text shows above or below it (V2-1: on SE in round 2 the top half of "Go at the flag." showed above the toast). That row is the only place it may go: it never covers the map, the green or the yardage row, and its action lands in the bottom third under the thumb. The advice it hides is for a shot you are not ready to hit yet (you are walking to the next tee).
- On every other screen it sits at the bottom, inset 12 px, above the safe area.
- It belongs to the screen that raised it: it is removed on any screen change, and it never shows above an open sheet or scrim.
- Copy: the action says what happens, "Score hole 1", not "Score this hole" (see R16). The message uses the golfer's own words for where they are: "On the 3rd tee?" (ordinal, the way golfers say it), not "On the hole 3 tee?" (V1-6).
- A hole change removes the toast, unless the toast is the one the hole change itself raised ("On to hole 3"). Once the golfer is on a new hole, the club and advice row under the toast is for the shot they are about to hit (V1-6).

### Sheets

- Fill surface, top corners radius-l, grab handle 40 by 5 px in muted (8:1; the old handle was 1.4:1, fixes R10), 20 px side padding (16 px on SE). In dark, a 1 px line-strong top edge so the sheet is clearly the top layer over a dimmed panel of the same family (fixes R10).
- Shadow in light only: 0 -4 px 16 px at 12% black. No shadows in dark; lightness and the edge do the work.
- **Course sheets** (caddie detail, shot log, score, scorecard) use the lighter scrim of 25% so the map stays readable, and their top edge never rises above the header bottom + 96 px, so a strip of the hole stays in view as context.
- **Caddie detail** opens at most to half the screen height, and computeViewBox refits the visible strip above it so the aim point and oval the text refers to stay in view (fixes R13). Its section labels (Distance, Aim, Why) are fs-small 600 muted, its text fs-body ink.
- **Why wording (V2-3).** Say what the aim gains in shots a golfer can picture, not decimals of strokes. First the oval: "The yellow oval holds about 9 of your 10 shots from here." Then the gain against aiming at the flag, as "about 1 shot in N", where N is 1 divided by the difference in average strokes, rounded: 2.94 against 2.99 is "Aiming here saves about 1 shot in 20 over aiming at the flag." Under a 0.02 difference: "Aiming here and at the flag score about the same; this aim keeps more balls on the green." Then where the shots finish, in tens: "About 8 in 10 finish on the green. No sand or water in range." A hazard at 0% is "no sand in range", never "sand 0%". No numbers with two decimals anywhere in the sheet. Round 2 still read "averages 2.94 strokes to hole out. Aiming at the flag averages 2.99. Green 81%, sand 0%, water or out 0%."
- **Tee-shot wording (V3-1).** The Why rule above covers every number in the sheet, tee shots included. Plan: "Leaves about 152 yd in." then the gain of the chosen club over the next best one, worded like Why: "Driver saves about 1 shot in 25 over 3 wood." Under a 0.02 difference: "Driver and 3 wood score about the same from here." Club by club table: rows sorted best first; the last column is headed "Vs best" (not "Avg") and reads "Best" in the first row, "Same" when a club is less than 0.02 behind, otherwise "+1 in N" with N worked out as in Why. One line under the table at fs-small muted: "+1 in 20 means about one extra shot every 20 times you play that club from here." Fairway and Trouble stay as whole percentages. After round 2 the Plan still read "Averages" a number of strokes to two decimals, and the table had an Avg column to two decimals (the tee-shot branch of the caddie detail in app.js).
- **Distance wording (V1-1).** "Off" only ever means the setting is off. Missing data is named as missing, once, in one short sentence, never as "off" and never as "+0". With plays-like on: list the adjustments that had data, then name what is missing. "158 to your aim point. Plays 163: wind +4 (18 km/h, into you), temperature +1 (12°C). No elevation data." With no data at all: "158 to your aim point. No weather or elevation data yet, so no plays-like change." With the setting off: "158 to your aim point. Plays-like yardage is off in Settings."
- Table headers on course sheets use fs-small 600 muted (7:1 or better), not 12 px.
- Off-course sheets use the full scrim and may rise to 88% of the screen.

### Shot log specifics

- Club row: one scrolling row of chips, each at least 48 px tall, radius-m, card fill, line-strong border, fs-small 600 ink. Selected: ink fill, paper text. On open, the preselected club is scrolled into the middle of the row, and the row's right edge fades over its last 24 px so it is plain that more clubs follow (fixes R6).
- Result buttons: tap-primary tall, radius-m, card fill, 6 px straight lie strip, label fs-button ink. Four-across putt buttons use font-num at 30 px.

## The hole map

The style is a yardage book drawn in colour: flat fills, no gradients, no 3D, no satellite texture. Shapes read by brightness first and hue second, because glare kills hue before it kills brightness. Draw order, bottom to top, and the look of each layer (widths are screen pixels, multiply by drawMap's metres per pixel):

| Layer | Fill | Edge | Notes |
|:-|:-|:-|:-|
| Rough | map-rough | none | Base rectangle under everything. |
| Woods | map-woods | none | Tree dots on top: two dots per 9 px tile, map-ink at 18% and 14%. |
| Fairway | map-fairway | none | Mowing stripes in map-mow, bands 42 px wide, across the line of play. |
| Tee | map-tee | 1 px map-ink at 20% | |
| Cart path | none | 2.5 px map-path at 80%, round caps | |
| Water | map-water | 1.5 px map-water-edge | Streams: map-water line, at least 3 px. |
| Sand | map-sand | 1 px map-sand-edge | The edge keeps sand visible on fairway, where its brightness is close. |
| Green | map-green (this hole), map-fringe (other holes) | 3 px map-fringe ring | The ring, not the fill, separates green from fairway. |
| Out of bounds, if drawn later | none | 2 px white, dashed 2 on 6, over a 4 px map-halo line | Like white stakes. |
| Centre line | none | 1.5 px map-line, dashed 6 on 5 | |
| Tracked shots | 4 px radius white dots | 1.5 px map-ink ring, joined by a 1.5 px white line | |
| Aim line | none | 2 px accent over 4 px map-halo | From the golfer to the aim point. |
| Shot pattern oval | map-oval-fill | 2 px accent, dashed 5 on 4, over a 4 px solid map-halo | The halo keeps yellow visible on the light green, where plain yellow is 1.2:1. |
| Distance markers (discs and the 250 tick) | see below | | Drawn after the oval and before the aim marker (V2-2). In round 2 the oval's halo and dashes cut across the blue 200 disc on hole 2. |
| Aim marker | none | 7 px radius ring, 2.5 px accent over 4.5 px map-halo, 2 px centre dot in accent | Drawn over any disc it touches: the aim marker always wins. |
| Pin | | | 2 px white staff with a 1 px map-halo outline, 13 by 9 px map-pin flag with a 1 px white edge, 2.5 px white cup dot with a map-ink ring. Red pin, yellow aim: the two targets never get confused. |
| Target point (tap with no tool on) | white at 25% | 9 px radius, 2 px white | White legs from the golfer to the target to the pin, 2 px over a 4 px map-halo. Distances on the two legs at 17 px font-ui 700, map-label with halo. Each leg label sits beside its leg on the side away from the other leg, placed like a marker label: the aim line, the oval, the aim marker, the pin, the golfer and the marker labels are obstacles, and a label slides away from its leg in 4 px steps, up to 24 px, before it tries the other side (V2-5: in round 2 the "64" sat on the yellow aim line). Not part of Plan from a spot (V1-3). |
| Golfer | white (GPS) or accent (Plan from a spot: the marker sits on the chosen spot) | 8 px radius, 3 px map-ink ring | GPS accuracy circle: white at 15% with a 1 px white edge at 40%, GPS only. Drawn last, always on top. |

### Distance markers and labels (fixes R9)

- Markers sit on the centre line at 100, 150 and 200 yd from the pin, as 5 px radius discs with a 1.5 px map-ink ring: marker-100 red, marker-150 white, marker-200 blue. 250 is a short white tick with no disc. Golfers know these colours from the course itself. No markers in green view.
- Labels are font-ui 700 at 15 px, tabular numerals, map-label with a map-halo stroke a quarter of the font size wide, painted under the fill. No Big Shoulders on the map: it is too condensed below 22 px.
- A label goes 10 px to the side of its marker away from the aim point. A label never touches the aim marker, the pin, the golfer, another mark or another label. The aim marker always wins.
- **Sliding (V1-4, changed V2-2).** Two things may push a label outward on the same side instead of to the other side: the oval's edge, and the aim marker when the label is already on the side of its mark away from the aim point (so sliding can only move it further from the aim marker). In those cases the label slides outward in 4 px steps until it clears. Both share one budget: at most 24 px past the 10 px gap, so a label is never more than 34 px from its mark and still reads as that mark's number. Anything else it touches (the pin, the golfer, another mark or label), or the aim marker when the label is on the aim point's side, sends it to the other side. If both sides fail, it is dropped. This is the round 2 ruling on the cartographer's change: it keeps the 200 on the iPhone hole 2 tee, and a label sliding away from the aim marker can never cover it.
- **The oval does not push labels off the map (V1-4).** On a tee shot the 200 and 250 marks fall in or beside the drive's oval, and those are the numbers a golfer wants there. In round 1 the 250 label was dropped on both phones because it touched a 40 px oval on both sides; the sliding rule above fixed it.
- **Skipping a mark (V1-4, changed V2-2).** A disc or tick is skipped only when the aim marker would hide it, or it would sit under the golfer. With the full aim marker (ring) that means its centre is within 9 px of the aim point. With the centre dot only (small oval, below) it means within 4 px, because the dot and its halo are 3 px across in radius; a disc 7 px away still shows. The disc is drawn first and the aim dot over it. Round 2 skipped the 200 on the SE hole 2 tee at 7 px, under the 9 px rule, although no ring was drawn to hide it.
- **No mark without its number (V1-4).** If a label is dropped, its disc or tick is dropped too. A blue disc or a white tick with no number is a question the golfer cannot answer.
- **Small oval (V1-4).** When the oval's short radius is under 14 px on screen (a long hole on SE), the aim marker is drawn as its centre dot only, without the ring. Otherwise the ring and the oval's dashes merge into one yellow blob (se-light-06-play-tee).
- Labels draw after the oval, so the oval never hides a number.

### Dark map

The dark map tokens replace the light ones in the dark block; drawMap changes nothing. All markers, halos and labels stay the same, which keeps every mark at full contrast on the dimmer ground.

## Iconography

- Inline SVG, 24 by 24 view box, 2.25 px stroke, round caps and joins, no fill except the pin flag and dots, colour from currentColor. Displayed at 24 px inside 48 px buttons, 20 px for list chevrons.
- Replace the text glyphs ‹ › ◂ ▸ with drawn chevrons. Glyph arrows change size and weight from font to font and look like decoration.
- The set: chevron left, chevron right, chevron down (list and sheet), green view (a flag inside a circle), whole hole (a hole outline from tee to green), move pin (a flag with a small four way arrow), plan from a spot (a crosshair), close (a cross), GPS (a dot in a ring).
- Draw icons from golf objects where one fits: a flag, a tee line, a crosshair from a rangefinder. No generic app icons such as gears, sparkles or hamburgers.
- An icon alone is allowed only for the hole chevrons and the three map tools, and each has an aria-label. Every other button has a text label; an icon may sit before it.

## Motion

The golfer is between shots and looking at the course, not the phone. Motion only explains where a layer came from.

- Sheets slide up in 220 ms, ease out; down in 180 ms, ease in. The scrim fades in 160 ms.
- Toast fades in and rises 8 px in 160 ms; fades out in 120 ms.
- The map never animates. Zooming to the green, moving the pin or changing hole redraws at once. An animated pan hides the number you are waiting for.
- Pressed states change colour at once. No scale bounces, no ripples, no shimmer loaders: show "Reading the hole" as plain text.
- Yardages update in place without counting up.
- With reduced motion on, every transition is instant.

## Off-course screens

Home, My game, practice session, settings, past rounds. Same tokens, quieter.

- Page: paper ground, page-x margins, space-8 above the first item.
- Back bar: a quiet back button with a chevron icon and "Back" (or "End"), 48 px tall, never shrinks or wraps; the title at fs-title next to it, wrapping onto a second line if it must, never hidden (fixes R12).
- Sections: an fs-heading ink heading, then ruled rows. No boxed cards. Sessions on My game become scorecard blocks: a 2 px ink rule on top, the heading row, ruled drill rows, then the button. This replaces the identical rounded cards.
- Lists: a line rule between rows and under the last row only, never above an empty list. Every list has a heading (fixes R14: the orphan rules on home). Rows are at least 56 px, title fs-body 600, sub-line fs-small muted, chevron icon in muted at the right.
- One primary button per screen: on My game only the first session's Start button is primary, the rest are quiet.
- Search row: the field must be allowed to shrink in its row (min-width 0) so the Search button stays inside the margin on SE (fixes R11). Its placeholder is "Course name" (V1-8): the button beside it already says Search, and the old "Search a course by name" was cut to "Search a course by n" on SE. The aria-label keeps the full "Search a course by name". Placeholders must fit the field at SE width, like every other string.
- Settings: the line "Club distances in yards. Carry is in the air, roll is extra on the fairway." is body text in muted, not a heading (R16).
- Resume round card on home: sign fill, on-sign text, accent button. It is the bold thing on home when a round is open.
- Practice timer: fs-timer ink; when over time it turns danger.
- Practice session buttons (V2-4): Start timer is the accent button and the one bold action. Next drill is a quiet button (card fill, line-strong border, ink label), not primary. In round 2 Next drill was a filled primary button, so two filled buttons stacked one above the other on the session screen.

## One bold thing per screen

| Screen | The bold thing | Everything else |
|:-|:-|:-|
| Home | The resume card if a round is open, else the wordmark | Find courses near me is primary green, the rest quiet. |
| Play | Centre yardage, fs-yardage, ink on surface | Log shot is the only yellow button; a status chip is the only other yellow fill. The tee sign is dark but quiet: small cream type. |
| Caddie detail | The club, fs-title | Plain text. |
| Shot log | The grid of result buttons with their lie strips | Chips and the title stay neutral. |
| Score sheet | The stroke count at fs-hole | |
| Scorecard | The current hole row (row-current with a 4 px accent-deep bar) | Numbers in ink, no other colour. |
| My game | The largest strokes lost bar | Headings in ink, no tinted boxes. |
| Session | The timer | Start timer in accent, Next drill quiet. |
| Settings | Nothing. It is a form. | |

## Do and don't

Do:
- Check every new text colour against its ground with the contrast script and add the pair to the table below.
- Put the number first. A golfer reads "158" before any word.
- Keep the map clear. New map controls go in the tool column; new information goes in the caddie panel.
- Use the course's own language: tee sign, yardage book, scorecard, marker colours.
- Use one yellow, for actions and aim only.
- Use sentence case, Canadian spelling and "yd" in every string.
- Test every screen at iPhone 15 Pro size (393 px wide), light and dark. SE width is not required (V3).

Don't:
- Don't lay text on a gradient or straight on the map. Text sits on a solid fill or on overlay.
- Don't use opacity to make text secondary. Use muted, which is measured.
- Don't put anything over the green, the pin or the yardage row, including toasts and hints.
- Don't add a fourth radius or a drop shadow in dark mode.
- Don't use ink as a button fill in dark mode, or any near-white fill on a dark screen. The one exception is a small pressed state inside a control row: the selected club chip and the selected segment (ink fill, paper text). It marks a choice, it is not a button.
- Don't use Big Shoulders below 22 px or Atkinson for big numbers.
- Don't use rounded boxes to group content. Use a heading and rules.
- Don't use all caps eyebrow labels, gradient washes, emoji or icon-only buttons outside the tool column and hole chevrons.
- Don't animate the map or the numbers.
- Don't cut text with an ellipsis on the play screen or its sheets. Shorten the words instead.
- Don't let the caddie panel change height with its text. The club and advice row is two lines, always (V2-1).
- Don't show strokes to two decimals to the golfer. Say "about 1 shot in 20" (V2-3).
- Don't change what the centre yardage means. Other distances go in the column beside it.
- Don't say a feature is "off" when it is on and only the data is missing.
- Don't reuse the map's light fairway green for text or strips on white; use the lie tokens.

## Issue index

| REPORT.md issue | Fixed by |
|:-|:-|
| R2 green covered | Play screen bands, safe frame, yardage moved to the caddie panel, badge removed from the map |
| R3 toast | Toast token pair, docking rule, full width, 48 px action, removed on screen change |
| R4 contrast on play | muted at 7:1+, solid tee sign, Back and Front labels at fs-small muted on surface, map labels with halo at 15 px |
| R5 tap targets | tap-min 48 on every control, hole buttons at opposite ends of the sign |
| R6 club row | Preselected chip scrolled to the middle, right edge fade, 48 px chips |
| R7 caddie panel overlap | Panel no longer overlaps the map, credit always visible |
| R8 hole line | Two line tee sign stack, "yd" |
| R9 label collisions | Marker discs, label placement and drop rules |
| R10 dark separation | surface above paper, sheet edge, darker scrim, grab handle in muted, lie tokens, row-current |
| R11 search row | Field min-width 0 |
| R12 back bar on SE | Back button never shrinks, fs-title 30 on SE |
| R13 caddie detail | Half height, lighter scrim, map refit above the sheet |
| R14 home rules | Lists draw rules between and under rows only, every list has a heading |
| R15 wordmark | A and I in danger, set in font-ui (V1-7) |
| R16 strings | Toast action copy, settings line as body text, "yd" (other wording is for ui-engineer) |
| R17 radii and strips | Four radius levels, straight strips |
| R18 dark primary | primary token in course green |

| REVIEW-1.md item | Changed rule |
|:-|:-|
| V1-1 plays-like wording | "Under the club" in the caddie panel, "Distance wording" in Sheets |
| V1-2 advice cut off | "Advice wording" in the caddie panel, do and don't |
| V1-3 spot and target merged | Caddie panel yardage row (two separate ideas, centre number fixed), map layer table |
| V1-4 tee marks dropped | Distance markers and labels |
| V1-5 mode hint over the credit | Mode hint moves to the caddie panel, safe frame bottom 24 |
| V1-6 toast copy and lifetime | Toast |
| V1-7 wordmark | Wordmark, fs-wordmark |
| V1-8 search placeholder | Off-course screens, search row |
| V1-9 tools over sheets | Map tools |

| REVIEW-2.md item | Changed rule |
|:-|:-|
| V2-1 advice row grows and moves the map | Caddie panel: weather status in the yardage row, "Fixed height", "Under the club", "Advice wording"; Toast; do and don't |
| V2-2 200 mark on the SE tee, discs under the oval, label sliding ruling | Map layer table (distance markers after the oval), Distance markers and labels ("Sliding", "Skipping a mark") |
| V2-3 Why text in decimals | Sheets, "Why wording"; do and don't |
| V2-4 two filled buttons on the session screen | Off-course screens, "Practice session buttons" |
| V2-5 target leg label on the aim line | Map layer table, target point row |

| REVIEW-3.md item | Changed rule |
|:-|:-|
| V3 target phone | Target phone note at the top; do list (test at iPhone 15 Pro size) |
| V3-1 tee-shot sheet in decimals | Sheets, "Tee-shot wording" |

New findings while writing this file, not in REPORT.md:
- The old danger `#C8432B` was 4.40:1 on paper, below the 4.5:1 floor. The new danger passes at 6.0:1.
- drawMap rings the golfer marker and tracked shots with ink, which turns near-white in dark, so the golfer loses its ring (iphone-dark-02). Use map-ink.
- drawMap hard-codes the oval fill, halo, label stroke and pin flag colours; they become the map tokens above.

## Contrast table

Computed with the WCAG 2 relative luminance formula by a Node script, not estimated. Targets: 7:1 for text on course screens, 4.5:1 for text off course, 3:1 for non-text marks (borders, bars, strips, focus, map marks). For translucent fills the ratio is taken over the worst map colour behind them (white). Every pair passes.

| Scheme | Foreground | Background | Ratio | Target | Result | Where |
|:-|:-|:-|:-|:-|:-|:-|
| Light | ink `#13201A` | paper `#F5F3EA` | 15.12:1 | 7:1 | Pass | Body text, titles on every screen |
| Light | ink `#13201A` | surface `#FDFCF8` | 16.38:1 | 7:1 | Pass | Caddie panel, sheets: yardage, club, advice |
| Light | ink `#13201A` | card `#FFFFFF` | 16.81:1 | 7:1 | Pass | Quiet button labels, chips, result buttons |
| Light | muted `#45524A` | paper `#F5F3EA` | 7.38:1 | 7:1 | Pass | Secondary text off course |
| Light | muted `#45524A` | surface `#FDFCF8` | 7.99:1 | 7:1 | Pass | Panel and sheet secondary text, Back/Front labels, hazard note |
| Light | muted `#45524A` | card `#FFFFFF` | 8.21:1 | 7:1 | Pass | Placeholders, chip sub-labels |
| Light | on-primary `#F5F3EA` | primary `#1E3B2B` | 11.01:1 | 7:1 | Pass | Primary buttons (Find courses near me, Finish round) |
| Light | on-sign `#F5F3EA` | sign `#1E3B2B` | 11.01:1 | 7:1 | Pass | Tee sign header: hole number, par |
| Light | on-sign-muted `#C6D2C6` | sign `#1E3B2B` | 7.83:1 | 7:1 | Pass | Tee sign header: yards and stroke index line |
| Light | on-sign `#F5F3EA` | sign button `#3E5649` | 7.18:1 | 3:1 | Pass | Prev and next hole glyphs (non-text) |
| Light | on-accent `#2E2400` | accent `#F2C12E` | 9.09:1 | 7:1 | Pass | Log shot, Start timer, pressed map tool, GPS warning |
| Light | pin `#A8321F` | paper `#F5F3EA` | 6.01:1 | 4.5:1 | Pass | Error text, wordmark A and I, timer over time (off course) |
| Light | pin `#A8321F` | surface `#FDFCF8` | 6.51:1 | 4.5:1 | Pass | Error text in sheets |
| Light | ink `#13201A` | row-current `#FBEDBB` | 14.36:1 | 7:1 | Pass | Scorecard current hole row |
| Light | paper (pressed text) `#F5F3EA` | ink (pressed fill) `#13201A` | 15.12:1 | 7:1 | Pass | Selected club chip, selected segment |
| Light | line-strong `#7D877B` | card `#FFFFFF` | 3.73:1 | 3:1 | Pass | Field and quiet button borders (non-text) |
| Light | line-strong `#7D877B` | surface `#FDFCF8` | 3.64:1 | 3:1 | Pass | Borders on sheets, dark sheet top edge (non-text) |
| Light | muted (grab) `#45524A` | surface `#FDFCF8` | 7.99:1 | 3:1 | Pass | Sheet grab handle (non-text) |
| Light | ok `#2E7347` | paper `#F5F3EA` | 5.16:1 | 3:1 | Pass | Strokes gained bar, gaining (non-text) |
| Light | pin (danger bar) `#A8321F` | paper `#F5F3EA` | 6.01:1 | 3:1 | Pass | Strokes gained bar, losing (non-text) |
| Light | flag-deep `#9A7400` | row-current `#FBEDBB` | 3.68:1 | 3:1 | Pass | Current hole bar on scorecard (non-text) |
| Light | focus (ink) `#13201A` | paper `#F5F3EA` | 15.12:1 | 3:1 | Pass | Focus ring (non-text) |
| Light | lie-fairway `#6E9B3A` | card `#FFFFFF` | 3.27:1 | 3:1 | Pass | Shot result strip, fairway (non-text) |
| Light | lie-green `#2E8A55` | card `#FFFFFF` | 4.30:1 | 3:1 | Pass | Shot result strip, green (non-text) |
| Light | lie-rough `#4E6B3A` | card `#FFFFFF` | 6.02:1 | 3:1 | Pass | Shot result strip, rough (non-text) |
| Light | lie-sand `#A88732` | card `#FFFFFF` | 3.40:1 | 3:1 | Pass | Shot result strip, sand (non-text) |
| Light | lie-trees `#2F4A2B` | card `#FFFFFF` | 9.83:1 | 3:1 | Pass | Shot result strip, trees (non-text) |
| Light | lie-water `#2F6FA8` | card `#FFFFFF` | 5.30:1 | 3:1 | Pass | Shot result strip, water (non-text) |
| Light | lie-ob `#A8321F` | card `#FFFFFF` | 6.69:1 | 3:1 | Pass | Shot result strip, ob (non-text) |
| Light | lie-holed `#9A7400` | card `#FFFFFF` | 4.31:1 | 3:1 | Pass | Shot result strip, holed (non-text) |
| Dark | ink `#EDF0E7` | paper `#0E1511` | 16.07:1 | 7:1 | Pass | Body text, titles on every screen |
| Dark | ink `#EDF0E7` | surface `#17211B` | 14.35:1 | 7:1 | Pass | Caddie panel, sheets: yardage, club, advice |
| Dark | ink `#EDF0E7` | card `#213028` | 12.00:1 | 7:1 | Pass | Quiet button labels, chips, result buttons |
| Dark | muted `#B3BEB4` | paper `#0E1511` | 9.65:1 | 7:1 | Pass | Secondary text off course |
| Dark | muted `#B3BEB4` | surface `#17211B` | 8.62:1 | 7:1 | Pass | Panel and sheet secondary text, Back/Front labels, hazard note |
| Dark | muted `#B3BEB4` | card `#213028` | 7.21:1 | 7:1 | Pass | Placeholders, chip sub-labels |
| Dark | on-primary `#F5F3EA` | primary `#2A5039` | 8.20:1 | 7:1 | Pass | Primary buttons (Find courses near me, Finish round) |
| Dark | on-sign `#F5F3EA` | sign `#162A1F` | 13.64:1 | 7:1 | Pass | Tee sign header: hole number, par |
| Dark | on-sign-muted `#C6D2C6` | sign `#162A1F` | 9.70:1 | 7:1 | Pass | Tee sign header: yards and stroke index line |
| Dark | on-sign `#F5F3EA` | sign button `#37483E` | 8.75:1 | 3:1 | Pass | Prev and next hole glyphs (non-text) |
| Dark | on-accent `#2E2400` | accent `#F2C12E` | 9.09:1 | 7:1 | Pass | Log shot, Start timer, pressed map tool, GPS warning |
| Dark | pin `#FF9580` | paper `#0E1511` | 8.70:1 | 4.5:1 | Pass | Error text, wordmark A and I, timer over time (off course) |
| Dark | pin `#FF9580` | surface `#17211B` | 7.77:1 | 4.5:1 | Pass | Error text in sheets |
| Dark | ink `#EDF0E7` | row-current `#2E3A22` | 10.44:1 | 7:1 | Pass | Scorecard current hole row |
| Dark | paper (pressed text) `#0E1511` | ink (pressed fill) `#EDF0E7` | 16.07:1 | 7:1 | Pass | Selected club chip, selected segment |
| Dark | line-strong `#728377` | card `#213028` | 3.44:1 | 3:1 | Pass | Field and quiet button borders (non-text) |
| Dark | line-strong `#728377` | surface `#17211B` | 4.12:1 | 3:1 | Pass | Borders on sheets, dark sheet top edge (non-text) |
| Dark | muted (grab) `#B3BEB4` | surface `#17211B` | 8.62:1 | 3:1 | Pass | Sheet grab handle (non-text) |
| Dark | ok `#6CC48A` | paper `#0E1511` | 8.73:1 | 3:1 | Pass | Strokes gained bar, gaining (non-text) |
| Dark | pin (danger bar) `#FF9580` | paper `#0E1511` | 8.70:1 | 3:1 | Pass | Strokes gained bar, losing (non-text) |
| Dark | flag-deep `#F2C12E` | row-current `#2E3A22` | 7.13:1 | 3:1 | Pass | Current hole bar on scorecard (non-text) |
| Dark | focus (accent) `#F2C12E` | paper `#0E1511` | 10.97:1 | 3:1 | Pass | Focus ring (non-text) |
| Dark | lie-fairway `#A6C76F` | card `#213028` | 7.26:1 | 3:1 | Pass | Shot result strip, fairway (non-text) |
| Dark | lie-green `#7FD39A` | card `#213028` | 7.70:1 | 3:1 | Pass | Shot result strip, green (non-text) |
| Dark | lie-rough `#86A86A` | card `#213028` | 5.15:1 | 3:1 | Pass | Shot result strip, rough (non-text) |
| Dark | lie-sand `#E3D3A0` | card `#213028` | 9.28:1 | 3:1 | Pass | Shot result strip, sand (non-text) |
| Dark | lie-trees `#5E8C55` | card `#213028` | 3.53:1 | 3:1 | Pass | Shot result strip, trees (non-text) |
| Dark | lie-water `#6FAEDB` | card `#213028` | 5.77:1 | 3:1 | Pass | Shot result strip, water (non-text) |
| Dark | lie-ob `#FF9580` | card `#213028` | 6.50:1 | 3:1 | Pass | Shot result strip, ob (non-text) |
| Dark | lie-holed `#F2C12E` | card `#213028` | 8.20:1 | 3:1 | Pass | Shot result strip, holed (non-text) |
| Both | white `#FFFFFF` | overlay over white `#2B3631` | 12.54:1 | 7:1 | Pass | Map tool buttons (worst case) |
| Both | cream `#F5F3EA` | toast `#13201A` | 15.12:1 | 7:1 | Pass | Toast message |
| Both | accent `#F2C12E` | toast `#13201A` | 9.96:1 | 7:1 | Pass | Toast action button text |
| Both | map-label `#FFFFFF` | halo over white `#3E4441` | 9.96:1 | 7:1 | Pass | Map distance labels, target leg distances (worst case) |
| Both | white `#FFFFFF` | credit plate over sand `#525447` | 7.73:1 | 4.5:1 | Pass | OpenStreetMap credit (worst case) |
| Both | map-halo `#0E1511` | accent `#F2C12E` | 10.97:1 | 3:1 | Pass | Halo under aim marker and oval stroke (non-text) |
| Both | map-pin `#B8241A` | green (light map) `#C8E79A` | 4.64:1 | 3:1 | Pass | Pin flag on the green, light map (non-text) |
| Both | map-pin `#B8241A` | green (dark map) `#9EC474` | 3.21:1 | 3:1 | Pass | Pin flag on the green, dark map (non-text) |
| Both | white `#FFFFFF` | map-ink `#0E1511` | 18.52:1 | 3:1 | Pass | Golfer marker fill against its ring (non-text) |

