# SHADOW ARENA — project architecture

## Current deployment
GitHub Pages serves `index.html` from the repository root. Keep that path stable.

## Directory responsibilities
- `index.html`: application entry point and current prototype shell.
- `src/css/`: shared visual tokens and, as extraction progresses, component styles.
- `src/js/core/`: reusable runtime systems (asset loading, input, animation, audio).
- `src/js/data/`: declarative character, skill, weapon, and stage definitions.
- `assets/`: art, sprite sheets, audio, and visual effects.
- `docs/`: implementation notes and release roadmap.

## Character onboarding
1. Create `assets/characters/<character-id>/`.
2. Add portrait, preview, and sprite sheet when available.
3. Add a definition to `src/js/data/characters.js`, including stats, skill metadata, and animation rows. The menu selector is generated from this registry.
4. Keep animation names consistent: idle, run, jump, attack, heavy, hurt, block, skill. Use the 8 × 8 sprite-sheet contract documented in `assets/README.md`.
5. Missing assets must not prevent the game from loading.

## Engineering rules
- Keep gameplay state and authoritative multiplayer state separate.
- Do not put secrets or private service credentials in browser JavaScript.
- Keep touch controls responsive and prevent page scrolling/zoom gestures over the arena.
- Multiplayer must be server-authoritative; client-side hit results are not trusted.
- Add tests or manual verification notes when changing combat or input behavior.

## Current limitations
The current runtime is a single-player local build. Combo, energy, skill, dodge,
block, hit stun, wave progression, and sprite-sheet playback hooks are integrated.
Until real sprite sheets are supplied, fighters use the procedural silhouette
fallback. Multiplayer rooms, reconnect, rematch, and spectator flow are not
implemented yet.
