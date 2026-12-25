# Changelog

## Version 24 (cache caddie-v24)

- Shot log: after each shot, the log works out how far you have left and picks the club for that distance first. A 300 yd drive on a 450 yd hole leaves about 150, so it offers your 150 yd club. It uses your GPS spot when one is saved, and your bag distances otherwise. Tap another club to change it.
- The shot heading shows the distance left, for example "Shot 2 from the fairway, about 150 yd to the pin", or "near the green" when the estimate is under 20 yd.

## Version 23 (cache caddie-v23)

- Tee shots now say where the ball finishes and how far to aim off for wind or lean, on two lines: "Finish: fairway middle." and "Aim 33 yd right for the wind". Before, one number mixed both, so a 33 km/h crosswind could read as "54 yd right of fairway middle".
- Where the ball finishes is measured across the fairway square to your shot, at the finish spot. The hole line can bend in the landing area, which put the fairway middle in the wrong place.
- The club table shows Finish for each club instead of Aim.

## Version 22 (cache caddie-v22)

- Tee shots: when wind or your lean moves the ball, the panel says so under the aim ("Wind: 39 yd left"), and the detail sheet explains the aim: where to aim, how far the ball moves, and where it finishes.
- The plan now says why the better club wins: the trouble the other club finds more often (water or out of bounds, trees, bunkers, missing the fairway) or the distance it leaves.
- "Leaves about" is measured from where the ball finishes, not from the aim point.
- The caddie now counts how often a tee shot ends in the trees.

## Version 21 (cache caddie-v21)

- Tee shot aim is now measured from the middle of the fairway where the ball lands, not from the mapped hole line, which can run along one edge of the fairway. Where no fairway is mapped there, the aim is still measured from the hole line, and the caddie says so.
- The caddie looks for the best aim as far as 100 yd either side, instead of stopping at 36 yd.
- When two clubs score within about one shot in 30, the caddie calls it a tie and picks the one that finds water or out of bounds clearly less often. The club table shows the pick first and marks the tied club Same.

## Version 20 (cache caddie-v20)

- The app opens instantly again. Version 16 made it check the internet for every file on each open, which took up to 3 seconds with weak signal. Now it opens from the saved copy and checks for a new version in the background. When one arrives, the app reloads itself once, only on the home, settings or past rounds screen, never in the middle of a hole.

## Version 19 (cache caddie-v19)

- Backup and restore, in Past rounds and in Settings. Save a backup sends one file with everything (rounds, a round in progress, practice, simulator imports, bag and settings, downloaded courses) to the share sheet, so you can save it to Files or email it. Restore from a backup adds what is missing and never deletes anything; you choose whether to take the backup's bag and settings. Old "Export all rounds" files restore too.
- The caddie and your stats now use Mark Broadie's published tour numbers (Every Shot Counts) for how many strokes it takes to hole out from each distance and lie, adjusted to your handicap: scratch about 2.5 strokes a round behind tour, plus about one stroke per handicap point. The old numbers were placeholders.

## Version 18 (cache caddie-v18)

- Menu button at the top left of the hole map goes straight back to the main menu. The round stays in progress: tap Continue round to pick it up where you left off.

## Version 17 (cache caddie-v17)

- Club by club table: a club that costs three quarters of a shot or more now shows "+1 shot" or "+1.5 shots". Before, anything that bad showed "+1 in 2", which hid how much worse it was.
- The Trouble column is now Penalty (water or out of bounds), and a line under the table explains every column.

## Version 16 (cache caddie-v16)

- Updates show up the next time you open the app with signal. Before, the app opened its saved copy first and could even save old files under a new version, so changes took several opens to appear. With weak or no signal it still opens the saved copy within 3 seconds.
- Settings shows the app version at the bottom, so you can check you have the latest.

## Version 15 (cache caddie-v15)

- Cancel round: in the Card sheet, on the home screen under Continue round, and when starting a round at another course. It asks first, then deletes the round so it does not count in your stats.
- Counts read "1 hole" in place of "1 holes".

## Version 14 (cache caddie-v14)

- Wind yardages now follow TrackMan's measured numbers in place of a straight-line rule. A headwind costs more as it gets stronger, and a tailwind's help levels off. Example on a 150 yd shot: 11 km/h behind takes about 6 yd off, 11 km/h into you adds about 8 yd, 40 km/h into you adds about 41 yd.

## Version 13 (cache caddie-v13)

- The caddie panel shows the wind under the GPS reading, for example "Wind 22 km/h left to right", with an arrow where up points at your target. Under 5 km/h it says "Wind calm".

## Version 12 (cache caddie-v12)

- The yellow oval now sits where your shots land, after wind and your usual lean move them. Before, it sat on the aim point, so in a crosswind it looked like the caddie was aiming away from the green. A short arrow runs from the aim point to the oval.
- In a strong crosswind the caddie can now aim more than 24 yd off the flag, enough to bring the shots back to the green.
- When no hazard note is shown, the panel says why the aim is off the flag, for example "Wind: 18 yd right".

## Version 11 (cache caddie-v11)

- Course downloads no longer stop at "Map server returned 504". The app now tries four map servers, waits 10 seconds and tries them all again, then says plainly that the servers are busy.

## Version 10 (cache caddie-v10)

### New look
- New visual system in DESIGN.md: yardage book colours, a tee sign header, and text contrast of at least 7:1 on course screens, in light and dark mode.
- Fonts: Atkinson Hyperlegible Next for text, Big Shoulders Display for yardages and headings.
- Built for the iPhone 15 Pro size. The iPhone SE is no longer supported.

### Play screen
- Fixed the play screen filling only the top half of the phone.
- The map is bigger, and the caddie panel shows the centre yardage large with back and front beside it.
- Map tools are now icon buttons on the left. Exit moved to the Card sheet as Leave round.
- Messages such as "On the 3rd tee?" show in a bar above the buttons and no longer cover the green.
- Map labels no longer overlap each other or the green.
- The tee shot detail says how much better the best club is in plain words, for example "saves about 1 shot in 7 over 3 wood", in place of decimals.

### Caddie and stats fixes
- Front and back yardages show a dash while you stand on the green, in place of "Front 0".
- Foresight files with units in the headers, such as "Spin Rate (rpm)", now import launch angle and spin.
- Strokes gained without GPS spots no longer counts only the bad shots. Shots are scored only on holes with a spot for every shot.
- A re-tee after out of bounds counts as a tee shot played from the tee.
- Approach plans run about twice as fast, with the same advice.

### For testing
- 54 logic tests in tests/ (`node --test tests/`).
- Screenshot script covering 17 screens in light and dark (`node scripts/screenshot.cjs`).
- A made-up 3-hole test course in fixtures/course.json (scripts/make-test-course.cjs), until a real course can be downloaded.

### Known issues
- If a shot is logged with no saved spot, the app uses where the phone is at that moment as the start point.
- Streams count as about twice their real width on the map.
- Weather and plays-like yardages were not tested here, since the weather service was not reachable.
