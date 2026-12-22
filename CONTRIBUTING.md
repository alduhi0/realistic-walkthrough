# Continuing this project

For people and for any AI model (Claude, ChatGPT/Codex, Gemini/Antigravity, Cursor and others).

## First decide what you were asked

| the request | read |
|---|---|
| make a walk-through of a building from a plan | `AGENTS.md` (or `SKILL.md` in Claude Code), and do not change `engine/` |
| change, fix or extend the engine itself | this file, then `dev/status.md`, then `dev/architecture.md` |

## Working on the engine

1. Read `dev/status.md` (what is done, open and planned) and `dev/architecture.md` (what each file does).
2. Try your change in a copy: `node tools/try.js` copies `engine/` to `project/` (ignored by git). Change `engine/`, copy again, test.
3. Test on the sample, in `project/`:
   ```
   node build.js update fast
   node build.js test          must end with: all good
   node build.js shots         then look at every picture in shots/
   ```
   For a change to geometry or light, also test a second, different layout and a full-quality `update`.
4. Write down what you learnt: a new mistake in `references/known-mistakes.md`, the state in `dev/status.md`, the change in `CHANGELOG.md`.
5. If the change shows in the demo, update it: `node tools/demo.js` (copies `project/online-site` into `docs/`).
6. Make the shareable files: `node tools/release.js` writes `dist/realistic-walkthrough.skill` and `dist/realistic-walkthrough-agent.zip`.

## Rules

- Never claim a test passed without having seen its output. Say what you could not test.
- No private data in this repository: no names of real clients, addresses, plans or e-mail addresses. It is public.
- Generated files are never edited by hand (see `.gitignore`).
- Commit small steps with a clear message; one change, one commit.
- Engine instructions (`AGENTS.md`, `SKILL.md`, `references/`) and code must agree. When you change a command, change the text that names it.

## Get it, keep it in step

```
git clone https://github.com/alduhi0/realistic-walkthrough.git
git pull                      before you start
git add -A && git commit -m "what changed" && git push      when it is tested
```
