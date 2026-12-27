# Phase 0: GitHub Reference Architecture Research

This document summarizes the exact production-grade patterns inspected across the five reference repositories and defines how we will adopt them into a zero-build, pure-static, 60 FPS browser game (with `./` relative paths for GitHub Pages).

---

## 1. `NafisRayan/3D-Game-Template-Ultimate`
- **No-Build ES Module Architecture (`index.html` + `importmap`)**:
  - Uses `<script type="importmap">` pointing `"three"` and `"three/addons/"` to a pinned Three.js CDN (`unpkg`), paired with `<script type="module" src="./js/main.js">` — zero bundler, zero Node.js backend, 100% static-host compatible.
- **Renderer, Tone Mapping & Shadows (`js/core/sceneSetup.js`)**:
  - `THREE.WebGLRenderer({ antialias: true })` with `THREE.ACESFilmicToneMapping`, `renderer.shadowMap.enabled = true`, and `renderer.shadowMap.type = THREE.VSMShadowMap` (or `PCFSoftShadowMap` for broad mobile GPU stability).
  - Dual-light rig: `THREE.HemisphereLight(0x8dc1de, 0x00668d, 1.5)` for ambient fill + `THREE.DirectionalLight(0xffffff, 2.5)` with tightly bounded orthographic shadow frustum (`±30`, `mapSize = 1024`, `shadow.bias = -0.00006`) + `THREE.Fog` matching `scene.background`.
- **Sub-stepped Physics & Delta Clamping (`js/main.js`, `js/physics/physics.js`)**:
  - Clamps frame delta `Math.min(0.05, clock.getDelta()) / STEPS_PER_FRAME` (`STEPS_PER_FRAME = 5`) so tab lag or frame hitches never cause tunneling.
  - Uses `Capsule` + `Octree` (`sphereIntersect`) with exponential damping (`Math.exp(-1.5 * dt) - 1`) and out-of-bounds respawn guard (`teleportPlayerIfOob`).
  - Camera uses `rotation.order = 'YXZ'` with clamped pitch (`THREE.MathUtils.clamp`) and third-person/first-person offset vectors.

---

## 2. `SahilK-027/threejs-gamedev-template`
- **Modular Singleton & Lifecycle Architecture (`src/Game/Game.class.js`)**:
  - Clean separation into `Core/` (`Camera`, `Renderer`), `World/`, `Entities/`, `Input/`, `Managers/` (`AudioManager`, `VisibilityManager`), `Systems/` (`PhysicsSystem`), and `UI/`.
  - Explicit `destroy()` lifecycle that unregisters event listeners and traverses the Three.js scene to dispose geometries, materials, and textures — guaranteeing zero memory leaks across restarts.
- **4-Channel `AudioManager` + `VisibilityManager` Auto-Pause (`src/Game/Managers/`)**:
  - Organizes audio into `bgm`, `ambient`, `narration`, and `sfx` channels with independent volume scaling (`category * master`) and smooth `linearRampToValueAtTime` fade-in/fade-out.
  - Unlocks `AudioContext` (`audioContext.resume()`) cleanly on the first user gesture (`click` / `keydown` / `touchstart`).
  - `VisibilityManager` listens to `document.visibilitychange`, `beforeunload`, and `pagehide` to automatically pause simulation delta accumulation and suspend/pause audio on tab switch, then resume cleanly on return.
- **Renderer Calibration (`src/Game/Core/Renderer.class.js`)**:
  - Uses `powerPreference: 'high-performance'`, pixel ratio capped at `Math.min(window.devicePixelRatio, 2)` (essential for mobile FPS), and calibrated tone mapping exposure.

---

## 3. `pmndrs/cannon-es`
- **Fixed-Timestep Accumulator with Spiral-of-Death Guard (`src/world/World.ts`)**:
  - `fixedStep(dt = 1 / 60, maxSubSteps = 10)` tracks `performance.now() / 1000` and steps physics at a deterministic `1 / 60` s rate.
  - Guards against slow frames ("spiral of death") by capping `substeps < maxSubSteps` and bailing early if wall-clock execution exceeds `dt * 1000`, discarding excess remainder via `accumulator %= dt`.
  - Computes interpolation factor `t = accumulator / dt` to smoothly `lerp` positions and `slerp` quaternions between physics ticks for butter-smooth rendering on 60Hz/120Hz displays.
  - Demonstrates `ContactMaterial` tuning (`friction`, `restitution`) for crisp, bouncy impacts.

---

## 4. `JarSeal/threejs-rapier`
- **Unified Multi-Device Input Architecture (`src/_engine/kernel/input/TouchInput.ts`, `MainLoop.ts`)**:
  - Separates raw device listeners (`KeyboardInput`, `MouseInput`, `TouchInput`) from high-level gameplay actions.
  - `TouchInput` isolates canvas gestures from HUD taps (preventing UI button clicks from triggering movement), tracks `touch.identifier` per finger so multi-touch (virtual stick + action button) never conflicts, distinguishes tap vs. drag using `maxDurationMs` (250ms) and `maxMoveDistancePx` (10px), and reuses zero-allocation delta objects inside `touchmove`.
- **Deterministic Loop & Zero-Allocation Hot Paths (`src/_engine/kernel/loop/MainLoop.ts`)**:
  - Tracks `isWindowHidden`, `isLoadingScene`, and pause flags cleanly before ticking simulation.
  - Pre-allocates reusable vectors and pools rather than allocating objects per frame.

---

## 5. `tathagatamishra/Threejs-Journey`
- **Shadow Frustum & Mobile Pixel-Ratio Discipline (`16-shadows/src/script.js`)**:
  - Caps `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))` so high-DPR phones maintain 60 FPS.
  - Uses tight shadow camera frustums (`near`, `far`, `left/right/top/bottom`) for sharp shadows + lightweight ground contact shadow planes (modulated by height for instant spatial depth perception).
- **Physics & Material Response (`21-physics/src/script.js`)**:
  - Separates physics state from visual meshes, syncing transforms each tick and tuning `metalness`, `roughness`, and `restitution` for tactile collisions.

---

## Adopted Technical Stack & Patterns for Our Game
1. **Zero-Build Static Web**: Pure `HTML5 + CSS3 + ES Modules (Vanilla JS + Three.js via pinned ImportMap)` with strictly `./` relative paths so it runs identically on `localhost` and GitHub Pages.
2. **Deterministic Fixed-Timestep Loop**: `1/60s` physics accumulator with `dt <= 0.05s` clamp, `maxSubSteps = 5`, and `VisibilityManager` auto-pause on `visibilitychange` / `blur`.
3. **Visual Polish**: `ACESFilmicToneMapping`, `HemisphereLight` + shadow-casting `DirectionalLight` with tight shadow frustum + ground contact shadow cues + procedural canvas textures + pooled particles.
4. **4-Channel Procedural Web Audio Engine**: 100% Web Audio API synthesis (`bgm`, `sfx`, `roastBeep`, `ui`) unlocked on first user gesture, auto-paused on tab switch, with a single-tap Mute toggle.
5. **Unified PC + Mobile Input Layer**: Simultaneous Keyboard/Mouse + identifier-tracked Multi-Touch controls that isolate HUD touches from canvas gameplay across Desktop (`1280x720`) and Mobile (`390x844` portrait & landscape).
6. **Zero-Leak Reset Architecture**: Single `resetRunState()` lifecycle resetting entities, pools, timers, combos, boss phases, camera shake, and audio cleanly across consecutive "Play Again" runs.
