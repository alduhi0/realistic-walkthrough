# Mistakes that already happened, and what prevents them now

Read this before changing the engine. Each line cost somebody time.

1. **Falling through the floor.** A stair area was valid on every level, so people crossing the hall above it dropped to the basement. Now a stair only counts on the levels it joins (`stairHit`), a step of more than 0.3 m is refused, and so is a place without a floor (`step`).
2. **Popping up** onto a flight from underneath. Same rule, plus the choice of the nearest floor height to the visitor.
3. **Tested the rooms, not the ways.** Random tours missed the fall for days. `everywhere.js` visits every reachable spot of 10 cm.
4. **Tested the development version** while the delivered file was broken. The test opens the delivered file.
5. **Black stains** after removing noise, because hidden black points were mixed in. They are filled first (`denoise.py`).
6. **Black lift mirror and steel.** Reflections are captured twice so that metal sees lit metal; flat mirrors are real mirrors, only the nearest one is drawn.
7. **Mirror inside the wall** when a wall was thicker than usual. Fittings ask for the wall thickness (`Frame.inset`).
8. **Blank sign**, because it looked into the wall. Now building stops with a message.
9. **Two doors to one room** that the plan did not have, seen first by the owner. Compare door by door.
10. **Door moved in the model only.** The plan showed something else.
11. **Everything rendered again** after adding one shelf, because random numbers shifted. See `R.getstate()` in plan-to-model.md.
12. **Nobody could walk.** Keyboard and captured mouse are for gamers. Click to walk, arrows on the screen, a help card at the start.
13. **Too dark.** What looks moody to a designer looks gloomy to the owner.
14. **Emptiness outside.** The sky reached below the horizon beside the building. `street()` lays ground all around.
15. **The page was too large for the host.** `online-site/` uses small files; the single file is for sending.
16. **Slits at corners** where walls of different thickness meet. Wall ends now have their own face (`build_walls`).
17. **Bright line along a corner**, because the light of a neighbouring surface bled over in the light picture. `GAP` in `build.py` keeps them apart.
18. **One building tested only.** Stairs worked in the direction of the first building. The engine has now been tried with stairs facing all four sides, with a basement and with a footprint that is not a rectangle. If you extend it, try it on a second, different layout too.
19. **The good render never ran.** After a fast render the tool said nothing had changed, so the rough light stayed. `update` now remembers the quality of each part, and `test` says when light is still rough.
