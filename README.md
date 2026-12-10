# SHADOW ARENA

A cinematic 2D shadow-combat web prototype built for GitHub Pages.

## Run
Open the published GitHub Pages site or serve this repository with any static
HTTP server. The entry point is `index.html`.

## Project layout
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the folder contract and
[assets/README.md](assets/README.md) for asset naming rules.

## Status
- Current game runtime: Phase 2 single-player combat prototype.
- Architecture groundwork: character registry and cached image/sprite-sheet loader.
- Not yet implemented: integrated sprite animation playback and online multiplayer.

## Adding a character
Add its assets under `assets/characters/<id>/`, then register its stats and
animation rows in `src/js/data/characters.js`. See the Wraith and Revenant
definitions as examples.
