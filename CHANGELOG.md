# Changes

## 1.1 — 2026-12-16
- Repository arranged for continuing work: `CONTRIBUTING.md`, `dev/architecture.md`, `dev/status.md`, `prompts/`, `tools/`.
- Every code file starts with a line saying what it does.
- `tools/release.js` makes the skill and the agent zip from this repository; `tools/demo.js` updates the demo; `tools/try.js` makes a test copy.

## 1.0 — 2026-12-16
- First public version: engine, instructions for any agent, Claude skill, tests, live demo.
- Fixes found while generalising: slits at corners of walls with different thickness, light bleeding between surfaces, walls drawn twice, white gap around non-rectangular buildings, full-quality render not running after a fast one, render not resuming after a cut.
