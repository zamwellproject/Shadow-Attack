# SHADOW ARENA

A cinematic 2D shadow-combat web prototype built for GitHub Pages.

## Run
Open the published GitHub Pages site or serve this repository with any static
HTTP server. The entry point is `index.html`.

## Project layout
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the folder contract and
[assets/README.md](assets/README.md) for asset naming rules.

## Status
- Current game runtime: Phase 3 single-player combat engine (combo, energy, character-specific skills, dodge, block, hit stun, waves), with a data-driven character selector.
- Sprite-sheet playback is connected to fighter states; the game uses silhouette rendering until real character sheets are added.
- Online multiplayer is not implemented yet; server-authoritative rooms, reconnect, rematch, and spectator remain Phase 5 work.

## Adding a character
Add its assets under `assets/characters/<id>/`, then register its stats and
animation rows in `src/js/data/characters.js`. Follow the 1024 × 1024, 8-column × 8-row sheet contract in `assets/README.md`. See the Wraith and Revenant definitions as examples.
