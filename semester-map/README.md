# My Life, Mapped

An interactive map of my life so far: home in Rhode Island, and Harvard, with the most detail on college and this semester. Final project portfolio for TDM 155AI (Fall 2026).

- Click a place, or use the arrow keys, to open its card: what happened there, photos, links to the project.
- Five places have a mini-game (Yawgoo ski run, Mignone rugby, Del's, titration, CPR).
- The map is a single static page: open `index.html` in a browser, no build step.

## Files
- `index.html`: the map, cards and map data (inlined).
- `games.js`: the mini-games.
- `assets/`: images and clips. `assets/places/` are free Wikimedia Commons photos; each card credits its author and license.
- `tools/`: scripts that built the map data, and `serve.js`, a small local server (`node tools/serve.js`, then open http://127.0.0.1:5178/semester-map/).

## Note
Some card links point to other project folders next to this one (`../beat-stage`, `../tdm155ai-week-10`, ...). They work from the full course folder on my laptop, not from this repository alone.
