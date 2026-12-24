# cAddIe web app

Personal golf app: iPhone home-screen web app with GPS yardages, a strategy caddie, a quick shot log, stats, practice plans and simulator import. Built for one golfer (8 handicap, goal 5, Ontario, plays outdoors May to October, simulator in winter).

Target phone: iPhone 15 Pro size (393 by 852 points). The iPhone SE is not supported, so do not trade iPhone layout for SE fixes.

## Files
- index.html: layout and all CSS
- app.js: screens, GPS, hole map (drawMap), caddie panel, shot log, My game, practice sessions, sim import UI
- engine.js: geometry, OpenStreetMap parsing, expected strokes, shot-pattern optimizer
- analysis.js: stats, strokes gained, patterns, practice weights
- drills.js: drill library and plan builder
- simimport.js: GSPro and Foresight CSV reader
- sw.js, manifest.webmanifest, icons/: offline and install
- DESIGN.md: the visual system (owned by the design-lead subagent)

## Hard constraints
- No build step, no framework, no npm runtime dependencies. Plain JS files loaded by script tags. Must run on GitHub Pages.
- Works offline once a course is downloaded. Data lives in localStorage.
- Bump the cache version in sw.js whenever a shipped file changes, and add new files to its SHELL list.
- engine.js, analysis.js, drills.js and simimport.js must keep working under Node (module.exports) for tests.

## On-course design principles
- Readable in direct sunlight: body text contrast 7:1 on course screens, never below 4.5:1 anywhere.
- One-handed: primary actions in the bottom third, tap targets at least 48 px.
- Logging a hole takes under 30 seconds. Never add a required step to the shot log.
- The map is the hero on the play screen. Panels never cover the green.

## Writing rules for every string in the UI and every doc
- Canadian spelling (centre, colour, metre, practise as a verb, practice as a noun), except "organize".
- Never use em dashes or double dashes. Use commas, colons or periods.
- Sentence case for buttons and headings. Buttons say exactly what happens ("Save session", not "Submit").
- Plain words, no hype, no filler.

## Testing
- Logic tests: `node --test tests/`
- Screenshots: `node scripts/screenshot.cjs` (writes PNGs to shots/, iPhone 15 Pro size; add `SE=1` for the iPhone SE too). Needs `npm i -D playwright` and `npx playwright install webkit` once (on Linux add `--with-deps`).
- Fixture course: `node scripts/fetch-course.cjs <way|relation> <osm id> "<name>"` writes fixtures/course.json.

## Workflow for visual work
Screenshot first, change second, screenshot again. Every visual change is judged from the PNGs, not from reading CSS.
