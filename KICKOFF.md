# Kickoff prompts for Claude Code

Copy the CLAUDE.md file and the .claude and scripts folders into the root of your caddie-web repo. Open the repo in Claude Code, then paste these one at a time. Check the result of each before moving on.

1. Setup
Read CLAUDE.md. Install playwright as a dev dependency and its webkit browser. Then use the caddie-logic-reviewer subagent to fetch a fixture course with scripts/fetch-course.cjs. To find candidates, query Overpass for way and relation leisure=golf_course within 25 km of Aurora, Ontario, then count golf=hole ways inside each. Pick a well-mapped course that has hole lines, greens, bunkers and water, and tell me which one you chose, its OSM type and id, and its feature counts.

2. Baseline
Use the visual-qa subagent to capture screenshots and write shots/REPORT.md. Summarize the top five problems for me.

3. Design system
Use the design-lead subagent to write DESIGN.md from the baseline screenshots and REPORT.md. Show me the palette, type choices and the three biggest changes it proposes before anyone writes code.

4. Build, in parallel
Commit everything first. Use the ui-engineer subagent to apply DESIGN.md to every screen except the hole map, and at the same time run the course-cartographer subagent in its own git worktree (isolation: worktree) to redesign the hole map. When both finish, merge the cartographer's branch, fix any conflicts in app.js or index.html, and take one screenshot pass. Only ui-engineer bumps sw.js.

5. Review loop
Use visual-qa to screenshot again, then design-lead to review the new PNGs against DESIGN.md. Send the ranked fixes to ui-engineer or course-cartographer. Repeat until design-lead has no issue above minor, at most three rounds.

6. Logic
Use the caddie-logic-reviewer subagent to write the test suite in tests/, fix any bugs it finds with a failing test first, and report plan timings per hole.

7. Ship
Run all tests and a final screenshot pass, bump sw.js, and give me a short changelog. Do not push until I say so.
