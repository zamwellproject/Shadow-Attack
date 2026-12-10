# Asset library

Keep all visual and audio resources in this directory. Use lowercase kebab-case
file names and WebP for raster art where practical.

- `characters/<character-id>/`: portrait, preview, sprite sheet.
- `skills/<skill-id>/`: skill icon, projectile, impact art.
- `weapons/<weapon-id>/`: weapon sprites.
- `effects/<effect-id>/`: transparent VFX sprites or sprite sheets.
- `audio/music/` and `audio/sfx/`: music and sound effects.

Do not commit placeholder files with fake image extensions. Add real assets only
when they are ready; code should gracefully fall back to silhouette rendering.

## Character sprite-sheet contract

The current runtime reads a uniform **8-column × 8-row** sprite sheet. Each cell is **128 × 128 px**, so the full sheet is **1024 × 1024 px**. Rows are indexed from zero:

| Row | Animation | Frames | Playback |
|---:|---|---:|---|
| 0 | idle | 6 | loop |
| 1 | run | 8 | loop |
| 2 | jump | 6 | once |
| 3 | attack / light | 6 | once |
| 4 | heavy | 8 | once |
| 5 | hurt | 3 | once |
| 6 | block | 4 | loop |
| 7 | skill | 8 | once |

Keep every frame aligned to the same cell size with transparent backgrounds. Add new character IDs through `src/js/data/characters.js`; missing files automatically use the procedural silhouette renderer.
