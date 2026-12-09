# brainrot

Playable versions of the mini games from Instagram/mobile game ads. Static site served by GitHub Pages from `main` (root). No build step, no dependencies besides Google Fonts.

## Layout

- `index.html`: menu, all CSS, play-screen shell, script tags.
- `js/core.js`: shared `window.AA` helpers (sound, haptics, messages, canvas + loop, confetti, localStorage `load`/`save`).
- One file per game, each registers itself on `AA.games.<id>` with `name`, `start(stage)`, `stop()`, `restart()`:
  - `js/fish.js` (`#fish`) Fish Shop: scrape, slice, sell, upgrades.
  - `js/pin.js` (`#pin`) Pull the Pin: 15 levels in the `PL` array; helpers `C` (chamber), `PH` (pin), `BG` (ball group), `LID`.
  - `js/sort.js` (`#sort`) Ball Sort.
  - `js/runner.js` (`#run`) Crowd Runner: gates, coins, saws, spikes, enemy crowds (clash resolves instantly), boss: tap to hit, drag out of its red slam zone (tapping alone loses). Stars compare crowd at boss with `calcPar`; coins and upgrades in `aa-run-x`.
  - `js/stack.js` (`#stack`) Stack Tower.
  - `js/hole.js` (`#hole`) Hole Eater: steer a growing hole around a generated town; levels from `spec(L)` (time, goal %), best scores per level.
  - `js/bridge.js` (`#bridge`) Bridge Builder: drawn strokes become rigid beams (particles + shape matching, fixed 1/120 s steps so replays are exact), car drives on Go. Levels in the `LV` array, each with a `sol` solution; ink defaults to 1.3x the solution, 3 stars need about the solution's ink. Optional `bad` holds wrong answers the test expects to fail; `wait` marks levels where lines must fall into place before Go.
- `js/main.js`: menu wiring and hash deep links. Load order in `index.html` matters: core, games, main.

## Conventions

- Plain JS, no frameworks or bundlers. Each game file is wrapped in a block `{ ... }` so one game's error can't break the others.
- Canvas games use `AA.mkCanvas` + `AA.loop` (object with `upd(dt)` and `draw()`).
- Progress keys in localStorage are prefixed `aa-` (`aa-pin`, `aa-run`, `aa-fish`, `aa-stack`, `aa-hole`, `aa-run-x`, `aa-bridge`, `aa-snd`).
- Mobile first: test at 390x780 with touch and mouse. Must work in light and dark color schemes.

## Testing

Open `index.html` directly, or run headless with Playwright: load `index.html#<id>`, drive the game through `AA.games.<id>` (for example set `lvl`, call `restart()`, `pull(pin)` in Pull the Pin), and check for page errors. New Pull the Pin levels must be verified winnable in the intended pin order and failing in a wrong order. Bridge Builder: `node tests/bridge.js` must print `all good` (each `sol` wins with 3 stars, no lines and each `bad` answer fail, shifted solutions mostly win, mouse drawing works in both themes).

## Git

- Never add AI or Claude attribution anywhere: no `Co-Authored-By` trailers, session links, or "Generated with" lines in commits, PRs, code, or docs.
- Commits are authored as the repo owner.
