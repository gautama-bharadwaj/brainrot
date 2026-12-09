# brainrot

Playable versions of the mini games from Instagram/mobile game ads. Plain HTML, CSS and JS: no build step, no dependencies besides Google Fonts. Progress is saved in the browser's localStorage.

- **Fish Shop** (`js/fish.js`): scrape the scales, slice along the dotted lines, sell to customers. Upgrade knives and scalers, and unlock Sea Bream, Salmon, Tuna and the risky Golden Puffer.
- **Pull the Pin** (`js/pin.js`): 15 physics levels. Gray balls only count if they touch color before reaching the cup.
- **Ball Sort** (`js/sort.js`): tap a tube, then another. Has undo and one bonus empty tube per level.
- **Crowd Runner** (`js/runner.js`): steer through `+ × − ÷` gates, dodge saws and spikes, fight red crowds, then tap to beat the boss (mega boss every 5th level).
- **Stack Tower** (`js/stack.js`): isometric stacker. 3+ perfect drops in a row grow the block back.
- **Bridge Builder** (`js/bridge.js`): draw lines that turn into solid beams, tap Go, and a car drives across on real physics. 20 levels with spikes, boulders, no-draw zones, weight buttons, a lift and two-car levels; ink is tight and less ink earns more stars. `node tests/bridge.js` (Playwright) replays every level's stored solution.

Open `index.html` locally or serve the folder with GitHub Pages. Deep links: `#fish`, `#pin`, `#sort`, `#run`, `#stack`, `#hole`, `#bridge`.
