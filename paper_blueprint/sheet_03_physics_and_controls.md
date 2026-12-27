# Sheet 03 — Physics, Collisions, Controls & Difficulty Curve

## 1. Fixed-Timestep Simulation Architecture
- **Physics Timestep**: `FIXED_DT = 1 / 60` (`0.016667s`) with frame delta clamped `rawDt = Math.min(0.05, clockDelta)` and `MAX_SUBSTEPS = 5`.
- **Time Dilation (`timeScale`)**:
  - Normal gameplay: `1.0`
  - Matrix Perfect Parry slow-mo: drops to `0.22` for `0.35s` real-time, then smoothly eases back to `1.0` over `0.15s`.
  - Hitstop freeze: `0.045s` (`45ms`) pause on heavy parry / orb shatter / boss hit (camera shake + particles still render!).
  - **Pause / Tab-Blur Guard**: When `document.hidden === true` or game state !== `'PLAYING'`, `accumulator = 0` and simulation pauses cleanly (zero teleportation on tab return).

---

## 2. Physics Constants & Collision Rules
- **Arena Bounds**: `X ∈ [-6.2, 6.2]`, `Z ∈ [-1.8, 4.6]` (clamped smoothly with soft bounce-zero on walls).
- **Player ("Chintu")**:
  - Collision Cylinder Radius: `0.58m`, Height: `1.7m`
  - Base Move Speed: `8.6 m/s` (snappy acceleration `65 m/s²`, ground damping `14` so stopping feels razor-sharp, zero ice-skating).
  - **Dash**: Speed `21 m/s`, Duration `0.18s`, Cooldown `0.85s`, Grants i-frames during dash (`0.18s`) to dodge Red Unblockable Hazard zones.
  - **Parry Action**:
    - Active Parry Arc Radius: `2.15m` (expanded to `2.95m` during *Sanskari Fever*).
    - Active Window: `0.30s` total (`0.00s–0.12s` = **PERFECT MATRIX PARRY**, `0.12s–0.30s` = Standard Parry).
    - Cooldown if whiffed: `0.22s` (fast enough for intense multi-projectile rhythm parries, punishes blind button-mashing).
- **Projectiles**:
  - **Hawaii Chappal**: Speed `10.5 -> 16.5 m/s`, slight arc + spiral spin, radius `0.45m`, **Parryable**.
  - **Wooden Belan**: Speed `11.5 -> 17.5 m/s`, fast horizontal boomerang wobble, radius `0.50m`, **Parryable** (gives double knockback!).
  - **Steel Tiffin**: Heavy lob arc (`GRAVITY = 22 m/s²`), bounces once on floor with metallic clang, radius `0.55m`, **Parryable** (extra AoE blast on deflect!).
  - **Red Report-Card Stamp / Slam Ring (Unblockable)**: Telegraph circle fills over `1.1s` on floor (`radius 1.7m`) -> must **DASH / MOVE** out! (Cannot be parried; teaches dash + parry synergy).
  - **Golden Boss Chappal**: High-speed (`15 m/s`) glowing projectile during Boss Phase; **Parry-deflecting it chunks `20%` of Boss Ego Shield!**
- **Deflected Projectile Targeting**:
  - On Parry, projectile switches to `state = 'DEFLECTED'`, speed becomes `24 m/s`, and direction snaps toward:
    1. Nearest active **Boss Weakpoint** (if Boss alive & in front), else
    2. Nearest **Distraction Orb** (`WiFi`, `Reel`, `Game`, `Trophy`), else
    3. Back toward **Mummy's Sofa** for `+150` direct counter-hit bonus!
- **Collision Detection**:
  - Analytical `distanceXZ` + `|dy|` checks against pre-allocated entity pools (zero per-frame heap allocations, zero Octree overhead for dynamic open-arena projectiles).

---

## 3. Unified PC + Mobile Controls (On-Screen & Ergonomic)

### PC Controls (Keyboard + Mouse)
- **Move**: `W A S D` or `Arrow Keys`
- **Parry / Deflect**: `Space` or `Left Mouse Click` (also `J` / `Enter` fallback)
- **Dash / Dodge**: `Shift` or `Right Mouse Click` (prevent context menu on canvas) or `K`
- **Mute Audio**: `M` key or top-right Mute button
- **Pause**: `P` or `Escape`

### Mobile Touch Controls (Responsive Portrait & Landscape)
- **Left Half of Screen — Floating Virtual Joystick**:
  - Touching anywhere on the left control zone anchors a translucent cyan ring (`110px`) + thumb puck (`46px`) tracked strictly by `touch.identifier`.
  - Deadzone `10px`, full tilt at `48px`, automatically releases on `touchend`/`touchcancel`.
- **Right Bottom Corner — Ergonomic Action Buttons**:
  - **PARRY Button (`84×84px` / `92×92px`)**: Bright Gold/Cyan pulsing button with clear `"PARRY"` icon/label and subtle cooldown ring.
  - **DASH Button (`64×64px`)**: Offset top-left of Parry button with `"DASH"` label and cooldown fill.
- **HUD Isolation Rule**: Buttons in the top HUD (`Mute`, `Pause`, `Restart`) call `e.stopPropagation()` so tapping UI never triggers joystick or parry!
- **Device Compatibility Badge**: Start screen & pause drawer explicitly display *"Desktop (WASD/Arrows + Space/Click) • Mobile (Touch Joystick + Parry/Dash)"*.

---

## 4. Difficulty Curve & Pacing (First 2 Minutes)
| Time | Wave / Phase | Spawn Interval | Speed Mult | Key Mechanic / Twist |
|---|---|---|---|---|
| `0s – 15s` | Wave 1: *Morning Warmup* | `1.35s` | `1.00×` | Single Chappals + 1st Distraction Orb (instant hook!) |
| `15s – 40s` | Wave 2: *Kitchen Arsenal* | `1.05s` | `1.12×` | Belans + Bouncing Steel Tiffins + 2-shot bursts |
| `40s – 70s` | **Wave 3: `LIGHT CHALI GAYI!`** | `0.85s` | `1.22×` | **Power-Cut Neon UV Mode**, `2×` score, side-window swoops |
| `70s – 105s`| **Wave 4: `REPORT CARD BOSS`** | Boss Patterns | `1.25×` | Giant Report Card (`100%` HP) + Golden Chappal volleys + Red `F-Stamp` hazards |
| `105s+` | **Wave 5+: `CHAI OVERDRIVE`** | `0.70s` (scales) | `1.35×+` | Endless escalating chaos + repeat Boss every `3` waves |
