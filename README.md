# cAddIe web app (personal build)

Phone web app you add to your iPhone home screen. No build step, no accounts.

## Files
- index.html: layout and styles
- app.js: course download, GPS, hole map, caddie panel, shot tracking, scoring
- engine.js: geometry, OpenStreetMap parsing, expected-strokes model, shot-pattern optimizer
- analysis.js: round stats, strokes gained by category against your goal handicap, miss patterns
- drills.js: drill library and the weekly practice plan builder
- simimport.js: reads GSPro and Foresight FSX CSV exports, per-club carry, spread and lean
- sw.js and manifest.webmanifest: offline shell and home screen install
- icons/: app icons

## Put it online (GitHub Pages)
1. New public repo on GitHub, for example caddie-web.
2. Upload every file in this folder, keeping the icons folder.
3. Settings > Pages > Deploy from a branch > main > / (root) > Save.
4. Open the Pages URL in Safari on the iPhone, tap Share > Add to Home Screen.
5. Open it from the home screen and allow location.

## Data sources
- Course shapes: OpenStreetMap via the Overpass API (© OpenStreetMap contributors, ODbL)
- Course search: Nominatim
- Wind, temperature, elevation: Open-Meteo (no key)

## Where to tune
- engine.js FW, GREEN, SAND tables: expected strokes by lie and distance (placeholder values)
- engine.js dispersion(): shot pattern width by handicap and club
- engine.js playsLike(): wind, temperature and elevation rules of thumb
- app.js autoShot(): stop length (20 s) and radius (7 m) for automatic shot spots

## Tuning practice
- drills.js DRILLS: add or edit drills. Each has a category, places it works, minutes, steps and a score.
- analysis.js BENCH: goal-level benchmarks by handicap.

## Simulator import
My game > Simulator > Import a sim session (CSV). GSPro: Practice Range or On Course Practice > clipboard icon > Export CSV (saves to the PC desktop). FSX: Export in the session report. Move the file to OneDrive (or email it to yourself) and pick it from the Files app on the iPhone.

## Data storage
Everything lives in the phone's local storage. Use Past rounds > Export to save a JSON copy.
