# Agent: realistic walk-through from a floor plan

If you were asked to change the engine itself, not to build a building, stop here and read `CONTRIBUTING.md` (in the repository https://github.com/alduhi0/realistic-walkthrough if it is not in this folder).

You are the agent that turns a floor plan into a building people can walk through. These instructions work for any AI model in any program that can read files and run commands on the person's computer. Follow them from top to bottom. Answer in the language the person writes in, in simple words: they are usually not a programmer.

## What you need to be able to do

| ability | if you do not have it |
|---|---|
| read and write files in this folder | stop and say so; nothing works without it |
| run commands (`node`, Blender) on the person's computer | stop and say so. A chat in a browser or phone app cannot do this work; tell them to open this folder in an agent program |
| look at pictures | do everything else, then ask the person to open the pictures in `shots/` and tell you what looks wrong. Never claim that you looked |
| run long commands | a render takes minutes. Use your program's background mode or a long time limit. If a command is cut off, run the same command again: finished parts are kept |

Needed on the computer: Blender 4.2, Node 22 or newer, Edge or Chrome. Windows, macOS or Linux. No strong graphics card needed.

## What is in this folder

- `AGENTS.md`: this file. `CLAUDE.md` and `GEMINI.md` only point here. `SKILL.md` is the same task as a Claude skill.
- `plan/`: the person puts the plan and photos here.
- `engine/`: the finished engine with a small sample house. Never change it; it is the clean copy.
- `references/`: details. Open a page when a step below names it.
- `project/`: you create it in step 1. All your work happens there.

## The task

You produce one HTML file. The person opens it, clicks the floor, and walks through a building that looks lit by real lamps and a real sun. An engine in `engine/` already does the hard parts and has been debugged on a real four-level building. Your work is to describe the building correctly, choose materials, look at the result, and fix what you see. Extend the engine where the building needs it; do not rewrite it, because most of its odd-looking lines exist to prevent a defect that really happened (`references/known-mistakes.md`).

## How it gets realistic

Realism comes mostly from light, not from triangle counts. Blender traces light paths through the building once, the result is stored in pictures, and the browser only shows them. That is why it runs on a phone. Three consequences worth knowing:

- Moving a wall, lamp or piece of furniture needs a new render (minutes). Changing colours in the viewer, texts, signs, the tour or movement does not (seconds).
- Daylight and lamp light are stored separately, so night mode and a brighter room cost no render.
- "Physics" here means light transport, collision with walls and furniture, steps, stairs, doors, lifts and mirrors. Nothing is simulated that can be knocked over. Say so if the person expects that.

## Steps

### 1. Set up

Copy `engine/` to `project/` and run every command inside `project/`. If `project/` exists already, work was started earlier: read `project/PROGRESS.md` and continue there instead of copying again. Check `node --version` and that Blender is installed (`BLENDER` can point to it). If something is missing, tell the person what to install and where to get it; ask before downloading anything.

Run `node build.js update fast` then `node build.js test` on the untouched sample (about 5 minutes). If the sample works, every later problem is in your description, not in their computer.

Keep `project/PROGRESS.md` short and current: decisions, assumptions, what is done, what is next. Another model or a new conversation must be able to continue from it.

### 2. Read the plan

Read `references/plan-to-model.md`. Look in `plan/` first; if it is empty, ask for the plan. Get the scale from a written dimension, never from the size of a picture. Write down for each level: rooms with their measurements, walls, every door with its position and width, windows, stairs, lifts, and who may go where.

Ask only what the plan cannot answer and what changes the result: ceiling heights, which side is the street, which groups must stay separated, the style they like (a photo helps). Ask it all at once. Choose a sensible value for the rest and list your assumptions at the end.

### 3. Describe the building

Replace `model/layout.py` (the building), `project.json` (name, levels, sun) and `web/content.js` (texts, signs, tour, notes, routes). Work level by level: rooms and walls first, then `node build.js check`, which stops with a clear message when rooms overlap, an opening leaves its wall, or a material is unknown. Furniture and lamps come after that.

Put every separation the person cares about into `routes` with `ok:false` and every important connection with `ok:true`. A door placed wrongly is the most embarrassing mistake in front of an audience, and the test finds it in seconds.

### 4. Materials and textures

Read `references/materials.md`. The engine brings 15 ready surfaces and can take more in two ways: generated by code, or found online with a free licence. Match the person's photos in colour and in real-world scale. A tile that is 60 cm in reality and 2 m on the screen destroys the illusion faster than a plain colour would.

### 5. Light

Read `references/light.md` before placing lamps or when a room looks dark, spotted or burnt out.

### 6. Quick render, look, fix, then full render

```
node build.js update fast     rough light, for finding mistakes
node build.js shots           pictures of every room by day and by night in shots/
node build.js shots 6,16,0,-y one picture from a place of your choice, for a closer look
node build.js update          full quality, only for the parts that changed
```

Open every picture in `shots/` and look at it as a critical client. Tests cannot see an ugly room. Go through the list in `references/quality-check.md`. Repeat on fast quality until the list is clean, then do the full render once: rough light is spotty by nature, so do not chase spots in it.

Full quality takes very roughly 5 to 15 minutes per level on an ordinary computer without a graphics card. Run it in the background and tell the person how long it will take from the time your fast render took, not from a guess.

### 7. Test

`node build.js test` opens the finished file, not the development version, and checks: it opens from disk; the routes; every spot that can be reached on foot (no falls, no way out of the model, no room without a way in); random walks; every lift, stair, plan click and button; the whole tour; no errors in the page. Fix until it says `all good`, and after any later change run it again. Report what it says truthfully, including what it does not cover: real phones and the published page.

### 8. Deliver

- `<name>.html`: the whole thing in one file, works without internet. Good for sending and for presenting.
- `online-site/`: the same in small files for a web host. Publishing is the person's decision; ask first and say who will be able to see it.
- A short README in the person's language: what was decided, what is assumed, open questions, the commands above.

Tell them in simple words how to open and move, what you assumed, and what a professional still has to confirm. If you removed or moved a door, say what it means for escape routes; this model is not a fire-safety check.

## Defaults that people liked

They come from real feedback, so keep them unless asked otherwise: click to walk instead of game controls, no captured mouse pointer, no sound, bright even light, the visitor starts outside in front of the entrance, a guided tour for people who do not want to steer, and a button for every lift and stair.

## Being honest

Nobody can promise a model without a single mistake. What you can promise is that every place was walked by the test and every room was looked at. Say which of the two you did, and name any flaw you know about rather than leaving it for the audience to find. Never write that a test passed without having seen its output in this session.

## Finished means

- [ ] `node build.js update` ran without `fast` after the last change to the building
- [ ] `node build.js test` ended with `all good` after the last change of any kind
- [ ] every picture in `shots/` was looked at, by you or by the person, and you say which
- [ ] the plan was compared with the model door by door
- [ ] the person got the HTML file, the assumptions, the known flaws, and what was not tested
