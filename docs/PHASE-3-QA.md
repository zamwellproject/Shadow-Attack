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


## Phase 4 — Mobile controls, Jump, Slide, cooldown & cinematic QA

- [ ] On touch devices in landscape, joystick stays at lower-left and action cluster stays at lower-right.
- [ ] On short landscape viewports (including height below 360px), all action buttons remain visible above the safe-area inset.
- [ ] Push joystick upward to trigger Jump; return to neutral before triggering another jump.
- [ ] Left/right joystick movement remains independent from the vertical Jump gesture.
- [ ] Slide is available from its dedicated button and Space on keyboard.
- [ ] Slide that connects shows a visible STUN cue, hit particles, and a brief impact pause; the opponent is interrupted for about 0.82 seconds.
- [ ] Jump, Slide, Heavy, and character Skill each show their own cooldown.
- [ ] Basic Attack remains available without a cooldown timer.
- [ ] Wave intro and victory/defeat cinematic complete without hiding the result controls.
- [ ] Repeat on iPhone/iPad Safari and desktop keyboard; verify no browser page scroll or zoom during combat.


## Phase 4.1 — Input regression fixes

- [ ] Confirm joystick is created on iPhone/iPad touch browsers and pointer input moves the fighter left/right.
- [ ] Push joystick upward to jump; release to neutral and verify jump does not repeat continuously.
- [ ] Confirm the Slide control is a newly-created button, not the former Jump button with old listeners.
- [ ] Tap Slide: it must trigger dash/stun logic and must not trigger Jump.
- [ ] Tap Skill once: activation should show the skill name, bright expanding rings, energy arc, particles, and screen feedback.
- [ ] Tap Skill during cooldown or with insufficient energy: show a clear message and do not consume energy.
- [ ] Verify pointer and touch fallback paths, including pointer cancellation and release outside the joystick.
