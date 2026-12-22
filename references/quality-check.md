# Before you show it

## With your eyes: every picture in shots/, day and night

- Every room bright enough to read a sign, no burnt-out white area larger than a window.
- No black stains, no flickering or doubled surfaces, no thin light lines along edges.
- Nothing hovering, sunk in, or standing in a doorway. Lamps, mirrors and switches sit in front of the wall, not inside it.
- Textures at real size; the pattern runs the right way; no visible repeats.
- Signs readable, not mirrored, right spelling, on the side where people arrive.
- Doors, steps and seats in human size. Compare with the eye height of 1.66 m.
- From the windows you see a world, not emptiness. Same for the street toward both ends.
- Mirrors and metals show the room.
- It matches the person's photos and the plan. Put the plan next to the plan panel of the viewer and compare door by door.

## With the test

`node build.js test` ends with `all good`. If something fails:

| message | usual reason |
|---|---|
| no way in | no door, furniture in front of it, or a passage under 0.7 m |
| out: outside every room | gap between rooms, or a missing outdoor area |
| jumps from ... to ... | stair and floor do not meet; never raise the 0.3 m limit to silence it |
| a route fails with "stay separate" | a door or gap connects two areas that must not meet |
| walk stopped short | a corner too narrow between furniture; move it 10 cm |
| no button | level titles equal, or the room is not a `stair` or `lift` |

## By hand, once

Open the final HTML by double click, walk in from the street, take a stair and a lift, switch to night, start the tour. Then on a phone if the person will use one; the test cannot cover that.
