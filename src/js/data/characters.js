/* Character definitions live here so new fighters can be added without
   editing combat logic. Asset paths are relative to the repository root. */
(function (global) {
  "use strict";
  const characters = {
    wraith: {
      id: "wraith",
      name: "Wraith",
      frameWidth: 128,
      frameHeight: 128,
      faction: "Veil",
      description: "A balanced shadow fighter.",
      stats: { health: 100, speed: 260, power: 1 },
      skill: { id: "shadow-burst", name: "Shadow Burst", cost: 40, damage: 28, reach: 158, cooldown: 0.8, color: "#b59af7" },
      assets: {
        portrait: "assets/characters/wraith/portrait.webp",
        sprite: "assets/characters/wraith/spritesheet.webp",
        preview: "assets/characters/wraith/preview.webp"
      },
      animations: {
        idle: { row: 0, frames: 6, fps: 8, loop: true },
        run: { row: 1, frames: 8, fps: 12, loop: true },
        jump: { row: 2, frames: 6, fps: 10, loop: false },
        attack: { row: 3, frames: 6, fps: 14, loop: false },
        heavy: { row: 4, frames: 8, fps: 12, loop: false },
        hurt: { row: 5, frames: 3, fps: 10, loop: false },
        block: { row: 6, frames: 4, fps: 8, loop: true },
        skill: { row: 7, frames: 8, fps: 12, loop: false },
        skill: { row: 7, frames: 8, fps: 12, loop: false }
      }
    },
    revenant: {
      id: "revenant",
      name: "Revenant",
      frameWidth: 128,
      frameHeight: 128,
      faction: "Hollow",
      description: "A relentless arena rival.",
      stats: { health: 110, speed: 185, power: 1.08 },
      skill: { id: "crimson-wave", name: "Crimson Wave", cost: 40, damage: 30, reach: 166, cooldown: 0.9, color: "#ef7180" },
      assets: {
        portrait: "assets/characters/revenant/portrait.webp",
        sprite: "assets/characters/revenant/spritesheet.webp",
        preview: "assets/characters/revenant/preview.webp"
      },
      animations: {
        idle: { row: 0, frames: 6, fps: 8, loop: true },
        run: { row: 1, frames: 8, fps: 12, loop: true },
        jump: { row: 2, frames: 6, fps: 10, loop: false },
        attack: { row: 3, frames: 6, fps: 14, loop: false },
        heavy: { row: 4, frames: 8, fps: 12, loop: false },
        hurt: { row: 5, frames: 3, fps: 10, loop: false },
        block: { row: 6, frames: 4, fps: 8, loop: true }
      }
    }
  };
  global.SHADOW_CHARACTERS = Object.freeze(characters);
})(window);
