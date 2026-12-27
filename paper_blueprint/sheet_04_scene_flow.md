# Sheet 04 — Scene Flow, UI Layout & Zero-Leak State Machine

## 1. Finite State Machine (Strict Single Source of Truth)
```
[TITLE] ──(Start Click / Space / Enter)──▶ [PLAYING]
   ▲                                           │
   │                                    (Pause / Tab Blur)
   │                                           ▼
   │                                       [PAUSED] ──(Resume)──▶ [PLAYING]
   │                                           │
   │                                    (HP == 0 in PLAYING)
   │                                           ▼
   └──────────(Play Again / Space / Enter)── [GAME_OVER]
```

## 2. Screen-by-Screen UI Contract (Zero Overlap on 1280×720 & 390×844)
1. **Title / Start Screen (`[TITLE]`)**:
   - Live animated 3D living room diorama rotates gently in background (`camera orbit sway`, fan spinning, chappal floating).
   - Compact glassmorphic center card (`max-width: 520px`, `max-height: 92vh`, `overflow-y: auto` for tiny landscape viewports):
     - Title + Astra 6.3 Badge
     - **Game Goal** (1 crisp sentence)
     - **Controls Grid**: Side-by-side **PC (Keyboard/Mouse)** & **Mobile (Touch Stick + Parry/Dash)** + **Device Compatibility** pill
     - High Score badge + Primary CTA **"START PARRYING!"**
2. **Active Gameplay + HUD (`[PLAYING]`)**:
   - **Top-Left**: `3` Chappal/Heart icons + Fever Meter bar (`0–100%`)
   - **Top-Center**: Wave / Phase pill (`WAVE 1`, `LIGHT CHALI GAYI! 2X`, `BOSS: REPORT CARD`) + transient Roast / `[BEEP!]` toast (`pointer-events: none` so it never blocks clicks!)
   - **Top-Right**: Score + Combo badge (`6x`) + **Mute Toggle (`🔊/🔇`)** + **Pause (`⏸`)**
   - **Boss Overlay (only during Boss Wave)**: Compact top-center Boss Ego HP Bar (`100% -> 0%`) positioned cleanly below the wave pill.
   - **Mobile Touch Layer**: Automatically visible on touch devices OR toggleable via `"Touch HUD"` toggle (great for testing on desktop & phones); bottom-left joystick zone + bottom-right `PARRY` & `DASH` buttons.
3. **Paused Overlay (`[PAUSED]`)**:
   - Triggered by `P` / `Esc` / `⏸` button OR automatically when `document.hidden` becomes `true` (so tab-switching never causes an unfair hit!).
   - Buttons: **RESUME**, **RESTART RUN**, **MUTE/UNMUTE**.
4. **Game Over Overlay (`[GAME_OVER]`)**:
   - Displays Funny `[BEEP!]` Roast Headline, Final Score, Best Score (`NEW RECORD!` badge if beaten), Rank Title, Parries / Max Combo / Orbs Shattered / Bosses Defeated, and prominent **"EK AUR ROUND! (PLAY AGAIN)"** button.

## 3. Zero-Leak Reset Contract (`resetRunState()`)
Every transition from `[GAME_OVER]` or `[PAUSED]` -> `[PLAYING]` executes `resetRunState()`:
1. Clears all active projectiles, hazard rings, orbs, and particle bursts back into pre-allocated pools (`active = false`, `mesh.visible = false`) — zero orphan meshes left in `scene`.
2. Resets `player.pos(0, 0, 2.5)`, `vel(0,0,0)`, `hp = 3`, `iFrames = 0`, `parryTimer = 0`, `dashTimer = 0`, `fever = 0`, `combo = 0`, `score = 0`, `wave = 1`, `elapsed = 0`.
3. Restores Mode A lighting (`HemisphereLight = 1.35`, `DirectionalLight = 2.2`, `torchSpot = 0`, warm background `#2b1d3a`), hides Boss mesh/bar, resets `timeScale = 1.0`, `hitstop = 0`, `shake = 0`.
4. Never re-attaches `window` / `document` / `canvas` event listeners (listeners are bound once in `Engine` / `InputManager` init).
