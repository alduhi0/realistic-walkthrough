# From the plan to layout.py

Contents: coordinates, project.json, rooms, walls and openings, stairs and lifts, outside, furniture, signs, content.js, changing the building later.

## Coordinates

Metres. `x` runs left to right, `y` from the back of the plot toward the street, heights `h` from each floor. Level 0 is the entrance level, -1 a basement. The street is toward +y. If the street is on another side of the plan, turn the plan first, on paper, before you write a number.

Take one written dimension from the plan, measure it in the picture, and compute the scale. Check it with a second dimension far away and with a door (0.8 to 1.0 m). If the checks disagree by more than 3 %, the picture is distorted: use written dimensions only.

A drawing made of vectors (HTML, SVG, PDF) contains exact numbers. Read them from the file; do not estimate from a screenshot.

## project.json

`name` becomes the file name. `floor_height` is floor to floor and applies to all levels. `sun` is the direction to the sun in plan axes (x, y, up). Each level has a `unit` (a short name such as B, G, F1), a `title` shown to visitors (must be different for every level) and `day`, the strength of daylight in the viewer. Leave `day` out for a level without windows, and no daylight is rendered for it.

## Rooms

`room(level, name, (x0,y0,x1,y1) or [(x,y),...], title=..., ...)`

Rooms meet on the centre lines of walls, without gaps or overlaps: a gap is a place without a floor, and people stop there. Useful options:

| option | meaning |
|---|---|
| `floor wall ceil` | material names from materials.json |
| `h` | clear height, default storey minus 0.4 |
| `wains=True` | wood panelling to 0.9 m |
| `tray=(x0,y0,x1,y1)` | raised ceiling part with hidden light |
| `kind` | `'hall'` adds a sit-down button, `'outdoor'` open to the sky (`ceil=None`), `'covered'` a roofed yard |
| `lamp` | strength of ceiling spots in this room, 1 for dim, 3.4 normal |
| `gain` | makes the lamps stronger after rendering, see light.md |
| `dark=True` | a room without daylight: cleans up stray light |
| `closed=True` | nobody is meant to enter (shaft); the test accepts it |
| `color` | colour on the plan |
| `probe=(x,y)` | from where reflections are captured, for odd shapes |

## Walls and openings

`H(level, y, x0, x1, [openings], t=.14)` runs along x, `V(level, x, y0, y1, [openings], t=.14)` along y. `wall(level, ax,ay, bx,by, ops, t)` is for slanted walls (opening positions are then measured from its start). Walls are placed by their centre line. Draw each wall once, also when it separates two rooms; a wall drawn twice flickers, and `check` refuses it.

- `op(centre, width, kind, height)`: `'double'`, `'single'`, `'slide'` (lift) or `'open'` (no door). `swing=-1` opens to the other side, `style='plain'` is a white door, `style='oak'` a carved one, `case='steel'` the frame.
- `win(centre, width, sill, top)`, with `lattice=True` for a pattern screen.
- `awin(centre, width, sill, spring, top)` is an arched lattice window.

Doors open by themselves when somebody comes near. Leave 0.9 m free in front of them.

## Stairs and lifts

`stair(name, x0,y0,x1,y1, side, from_level, to_level, title=...)` makes a two-flight stair with a half landing: steps, rails, light, collision and the up/down buttons. `side` (`'+x' '-x' '+y' '-y'`) is the side you enter from, the same on every level. It needs at least 2.3 m across and about 5.5 m along; it stops with a message if steps would be too steep. Draw its walls and doors like those of any room, on every level.

`lift(name, x0,y0,x1,y1, side, [levels], title=...)` makes the cab, mirror and buttons. Add `op(centre, 1.1, 'slide', 2.1, case='steel')` to the wall on that side on every level.

For another shape (straight, spiral, ramp), extend `stair` in `model/scene.py`, and `ground`, `stairHit` and `stairAt` in the viewer together, then run the test. A stair that exists in only one of them makes people fall.

Call `finish(facade=..., parapet=...)` once after all rooms, walls, stairs and lifts. Furniture, lamps and signs come after it.

## Outside

`from outside import *`: `street(y, x0, x1)` gives pavement, road, houses opposite and beside, and ground around the building, where `y` is the line of the front wall. Also `house`, `tree`, `lamp`, `ground`, `fence`. People may only walk where there is a room or an `outdoor` rectangle.

## Furniture

`bookcase shoes bench plant desk counter tap sconce ring down line`, all starting with the part (`u_(level)`) and most with the level. They bring their own collision. For anything else combine `box`, `cyl`, `lathe`, `obox`, `quad` from `geo.py` and add `col(level,x0,y0,x1,y1)` so people cannot walk through it. Round edges and small gaps (5 to 10 mm) between parts look real; perfect cubes do not.

Heights that people notice when wrong: seat 0.45, table 0.74, counter 0.90, door handle 1.05, switch 1.10, light on a wall 1.9 to 2.1, eye 1.66.

`from mosque import *` adds `mihrab minbar rihal wudu`. They expect the qibla wall on the +y side.

New random furniture changes the random numbers of everything after it, and then parts need rendering that you did not touch. Add it at the end, or wrap it in `s=R.getstate()` ... `R.setstate(s)`.

## Signs

`sign(part, 'key', (x,y,h), reads(direction), width, height)`: the direction is the side the reader stands on, for example `reads((0,-1))` for a reader who stands at smaller y. The text of `'key'` is in `signs` in content.js. `'exit'` is built in.

## content.js

Texts, the starting point, signs, tour, notes and routes. Places are plan metres. `look` is the side the visitor faces. For Arabic set `lang:'ar'`; the page turns right to left. For another language add one block in `words.js`.

## Changing the building later

`node build.js check` says which parts need rendering. Keep the person's own plan drawing in step: a door that moved in the model must move in their plan too, or the two contradict each other in front of the audience.
