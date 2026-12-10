# Phase 3 — manual QA checklist

Run the GitHub Pages build in landscape orientation. Test on desktop Safari/Chrome and at least one iPhone/iPad browser.

## Combat
- [ ] Start Survival and Training from the menu.
- [ ] Move left/right; jump; use light and heavy attacks.
- [ ] Land three light attacks within the combo window and confirm the combo indicator.
- [ ] Confirm light/heavy hits add energy and the skill consumes 40 energy.
- [ ] Confirm dodge consumes 18 energy and grants a short invulnerability window.
- [ ] Hold block while facing the opponent and confirm reduced incoming damage.
- [ ] Confirm enemy AI attacks, wave progression, pause, restart, and return-to-menu.

## Touch and layout
- [ ] Confirm the virtual joystick is fixed on the left side.
- [ ] Confirm jump, dodge, block, weapon/heavy, skill, and light attack buttons are grouped on the right in a 3 × 2 layout.
- [ ] Confirm the primary light-attack button sits at the lower-right thumb position.
- [ ] Use the virtual joystick and every action button in landscape.
- [ ] Confirm controls remain inside the safe area on iPhone/iPad.
- [ ] Swipe over the arena and confirm the page does not scroll.
- [ ] Confirm double-tap zoom and browser context menu do not interrupt gameplay.
- [ ] Rotate between portrait and landscape and confirm the layout recovers cleanly.

## Asset fallback
- [ ] With no sprite files present, confirm both fighters render as silhouettes.
- [ ] Add a correctly formatted 1024 × 1024 sprite sheet and confirm animation rows load.
- [ ] Test a missing or invalid sprite path and confirm the game still runs.

## Known scope boundary
Online multiplayer is not part of Phase 3. Do not treat local AI combat as network play.


## Phase 4 — Mobile and combat feel regression checks
- [ ] iPhone/iPad landscape: every action control stays above the home-indicator safe area.
- [ ] Joystick left/right moves; pushing upward triggers one jump per upward gesture.
- [ ] Slide replaces the old jump button, travels forward, and stuns the opponent on contact.
- [ ] Jump, slide, heavy attack, and character skill show independent cooldown feedback.
- [ ] Basic light attack remains free of a cooldown timer.
- [ ] Wave intro sequence completes before combat resumes; victory/defeat cinematic remains intact.
- [ ] Verify touch controls with both portrait rotation prompt and landscape gameplay.
