# Development roadmap

## Phase 3 — Combat systems (runtime integrated)
- [x] Standardized keyboard and touch action input.
- [x] Light/heavy attacks, 3-hit combo bonus, energy meter, skill attack, dodge invulnerability, block, hit stun, and wave progression.
- [x] Landscape-first arena layout and touch gesture suppression (browser/OS-level gestures may still vary by device).
- [x] Procedural silhouette fallback and sprite-sheet playback hook for combat states.
- [ ] Cross-device gameplay QA and balance tuning.

## Phase 4 — Character animation and assets
- [x] Connect sprite-sheet animation playback to fighter states when a valid sheet is present.
- [x] Define a fixed sprite-sheet contract and per-character animation rows.
- [ ] Character selection and per-character move data.
- [ ] Dedicated skill VFX, weapon layers, and richer asset preloading/fallbacks.

## Phase 5 — Online foundation
- Server-authoritative match simulation.
- Private room codes, reconnect, rematch, and spectator support.
- Never trust client-reported damage or winner state.
