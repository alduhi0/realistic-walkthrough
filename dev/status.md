# Where the project stands

Keep this file current: whoever continues (a person or any AI model) starts here. Write dates as YYYY-MM-DD.

## Done (version 1.0, 2026-12-16)

- Engine made general from a real four-level building: any number of levels, basements, stairs in any direction, lifts, irregular footprints.
- Real light baked in Blender Cycles, day and lamp light apart, night mode without a render.
- 15 generated textures; import of downloaded textures with normal-map detection and seam test.
- Checks before rendering and browser tests after (routes, every spot, random walks, every button, pictures).
- Render resumes after a cut; a fast render is replaced by full quality on the next `update`.
- Instructions for any agent (`AGENTS.md`) and as a Claude skill (`SKILL.md`).
- Live demo in `docs/`, published with GitHub Pages.
- `docs/mosque/`: the real project the engine came from, anonymous (no name, city or street). It is made in that project's private repository, not here; `tools/demo.js` leaves it alone.

## Tested

- Windows 10, Blender 4.2, Node 24, Edge.
- Sample two-storey house: full quality, all tests `all good`.
- Second layout: three levels with a basement, stairs facing all four sides, a lift, a non-rectangular footprint: fast quality, all tests `all good`.
- From a folder with an Arabic name, and after cutting a render half way.

## Not tested yet

- macOS and Linux (Blender path finding is written for them, never run).
- A real phone or tablet (only emulated sizes).
- Other agents than Claude Code: Codex, Antigravity, Cursor.
- A plan made by someone else, from start to end, without help.

## Known flaws

- Sample house: a thin line on the facade, visible from far away.
- Sitting views and lift views are checked by tests but only looked at on two buildings.

## Ideas, in order of value

1. Try the agent with another model (Codex or Antigravity) on a small new plan and write down where it got lost.
2. Run on macOS.
3. A GitHub Action that runs `node --check` on the JavaScript files and a Python syntax check, so a broken file is seen on every push.
4. More furniture types (kitchen, bathroom, office) in `scene.py`.
