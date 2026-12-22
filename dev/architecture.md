# How the engine works

Read this before you change anything inside `engine/`. For *using* the engine on a plan, read `AGENTS.md` instead.

## The pipeline

```
model/layout.py            the building, in metres (the only file a new building really needs)
   │  model/checks.py      stops early on overlapping rooms, openings past a wall end, walls drawn twice
   ▼
model/build.py             geometry of every part, surfaces packed into one light picture per part (GAP)
   ▼
model/bake.py              Blender Cycles: daylight and lamp light, per part, into model/out/
model/denoise.py           noise removal over each light picture
model/fingerprint.py       remembers what was rendered, so only changed parts render again
   ▼
model/export.py            viewer data into web/: index.json, <part>.bin.gz, <part>_day.webp, <part>_lamp.webp
   ▼
build.js web               one HTML file (<name>.html, works offline) and online-site/ (small files for a host)
   ▼
build.js test              headless Edge or Chrome runs tests/*.js inside the page
```

A **part** (unit) is one level of the building, plus `S` for everything outside. Parts are named in `project.json`.

## Files

| file | what it does | change it when |
|---|---|---|
| `build.js` | the one command for everything (the comment at its top lists the commands); finds Blender, runs the steps, remembers the quality of each part in `model/out/quality.json` | a new command or step |
| `project.json` | name, floor height, sun direction, levels | each building |
| `materials.json` | every surface: texture, scale, colour, roughness | a new material |
| **model/** | runs inside Blender's Python | |
| `layout.py` | the building | each building |
| `geo.py` | geometry kernel: `Unit`, `Room`, `wall()`, wall faces, end caps | walls or rooms behave wrongly |
| `scene.py` | pieces used in `layout.py`: openings, doors, stairs, lifts, lamps, furniture, signs, `finish()` | a new kind of piece |
| `outside.py` | street, neighbours, trees, street lamps, ground around the footprint | the surroundings |
| `mosque.py` | optional mihrab, minbar, book stand, ablution room | only for mosques |
| `checks.py` | mistakes found before rendering, each with a message that says what to change | a mistake you met that a rule could have caught |
| `build.py` | builds all parts, packs light pictures | light bleeds between surfaces, picture sizes |
| `bake.py` | Blender scene, lights, render quality per part | light looks wrong, render too slow |
| `denoise.py` | noise removal | noisy or smeared light |
| `fingerprint.py` | change detection | rarely |
| `bakeorder.py` | furniture order shared by bake and export | rarely |
| `export.py` | data for the viewer, room brightness (`gain`) | what the viewer receives |
| `tex.py`, `pat.py` | textures drawn by code, star patterns | a new generated texture |
| `import_texture.py` | `node build.js texture NAME FOLDER`: takes a downloaded texture, finds its normal map, tests seams | texture import |
| **web/** | runs in the browser | |
| `shell.html` | the page: buttons, help, styles | the look of the screen |
| `app.js` | viewer: loading, materials from baked light, mirrors, signs, day and night, collision, main loop | how it renders |
| `move.js` | walking: click to walk, arrows, stairs, lifts, guided tour | how people move |
| `content.js` | every text, sign, tour stop, note and the routes the test must prove | each building |
| `words.js` | interface words in English and Arabic | a new language |
| `three.js` | three.js library (MIT), do not edit | never |
| `tex/` | textures (`name.webp` colour, `name_n.webp` normal) | via `tex.py` or `texture` |
| **tests/** | run inside the page by `build.js test` and `shots` | |
| `routes.js` | places that must be connected or must stay separated (`CONTENT.routes`) | |
| `everywhere.js` | walks to every reachable spot and counts the rooms | |
| `walks.js` | random walks between places on each level | |
| `buttons.js` | presses every button: lifts, stairs, sitting, plan, notes, night, tour; signs have text | a new button |
| `shots.js` | pictures of every room, day and night, into `shots/` | |

## Coordinates

Plan: x to the right, y toward the street, h up, in metres. three.js gets `(x, h, y)`. A view direction `+y` looks toward the street. Floor height from `project.json`; level 0 is the ground floor, negative levels are basements.

## Rules that keep it correct

- Anything that changes geometry or lamps needs a new render of that part. Texts, signs, tour, colours in the viewer and movement do not (`node build.js web`, seconds).
- Never edit generated files (`web/index.json`, `*.bin.gz`, `*_day.webp`, `*_lamp.webp`, the HTML, `online-site/`). They are written again.
- A rule learnt from a mistake goes into `checks.py` (if it can be checked before rendering) or a test, and into `references/known-mistakes.md`.
- Test on the sample and on a second, different layout before you call an engine change done: a change can look right on one building only.
