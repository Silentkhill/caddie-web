# cAddIe Claude Code kit

Drop these into the root of your caddie-web repo:
- CLAUDE.md: project rules every session and subagent reads
- .claude/agents/: five subagents (design-lead, ui-engineer, visual-qa, course-cartographer, caddie-logic-reviewer)
- scripts/fetch-course.cjs: saves a real course from OpenStreetMap as a test fixture
- scripts/screenshot.cjs: renders every screen on emulated iPhones in light and dark mode
- KICKOFF.md: the prompts to run, in order

The two scripts were written without a browser to test them in. If either fails on first run, ask Claude Code to fix it.

Step 4 of KICKOFF.md runs the map work in a git worktree, so commit before you start it.
