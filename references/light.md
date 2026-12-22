# Light

## Placing lamps

`down(part,x,y,h,power)` ceiling spot, `line(part,x,y,h,length,'x' or 'y',power)` linear light, `sconce(part,x,y,h,(nx,ny),power)` wall lamp, `ring(part,x,y,h,radius,ceiling,power)` hanging ring, `tray=` hidden light in the ceiling.

People judge a building as "nice" when it is bright and even. Start with linear lights for evenness (about 40 per 1.2 m in a corridor, 70 per 10 m² in a room) and add spots and wall lamps for atmosphere. Only spots give a cave with bright circles. Corridors, toilets, stairs and lift cabs are the places that end up too dark.

A lamp needs a visible body where the light comes from. `h` is the height of the ceiling there, including `level*FH`.

## Repairing without rendering

- One room too dark or too bright: `room(..., gain=1.6)`, then `node build.js export`. Light adds up, so this is physically correct and takes a minute.
- All daylight on one level: `day` in project.json, then `node build.js export`.
- The whole picture: `TUNE` in `web/app.js`, then `node build.js web`.

Beyond a gain of about 3 the noise becomes visible: add a lamp and render.

## What bad light looks like, and why

| you see | reason | do |
|---|---|---|
| cloudy spots everywhere | fast quality | full render |
| black stains at corners or behind furniture | hidden points of the light picture leaking | `denoise.py` fills them; a new one usually means a piece stands inside a wall: move it out |
| thin bright line at floor or ceiling | gap between wall and floor polygons | let rooms meet on wall centre lines |
| sunlight in a room without windows | light leaking through a missing roof or wall | close it, or `dark=True` |
| ceiling with hard patches | lamp too close to the ceiling | lower it, or use `line` |
| black metal or black mirror | reflection captured before the metal was lit | engine handles it; check `probe` if the room has an odd shape |
| steps in shadows on a large wall | light picture too coarse | `dens=2` on that room |

## How the render works

`bake.py` renders lamps and daylight separately into one picture per part (`big` surfaces) and into corner values for small furniture (`prop`). `denoise.py` removes the noise and fills hidden areas. `export.py` joins corners, smooths ceilings and packs for the browser. `fingerprint.py` remembers what was rendered, so that only changed parts run again. Keep `model/out/`: deleting it means rendering everything again.
