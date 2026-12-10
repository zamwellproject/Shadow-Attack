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
