# Sheet 02 — World, Lighting, Art Direction & Camera

## 1. Visual Identity & Art Direction
- **Style**: Stylized Vibrant 3D Living Room Diorama (clean low-to-mid poly PBR geometry + crisp procedural canvas textures — zero external image dependencies).
- **Spatial Readability Rule**: Floor & background stay warm/desaturated while **Player**, **Incoming Projectiles**, **Parry Ring**, **Hazard Warnings**, and **Distraction Orbs** use high-contrast emissive silhouettes so projectiles read effortlessly at 60 FPS on both a `1280×720` monitor and a `390×844` phone screen.

---

## 2. Color Palette (Two Distinct Mood States)

### Mode A: *Subah Ki Safai* (Warm Desi Living Room)
- **Sky / Backdrop Fog**: `#2b1d3a` (warm evening plum) fading seamlessly behind walls
- **Floor (Marble Tiles + Persian/Desi Rug)**: Cream `#efe2cc` with subtle procedural tile seams + center crimson/gold woven rug `#b83b3b` / `#e8b948`
- **Walls & Furniture**: Warm terracotta-cream `#e6cbb3`, teak wood `#6e3f24`, sofa cushions `#d97724` (saffron orange), ceiling fan teal `#2a9d8f`
- **Player ("Chintu")**: Electric Cyan hoodie `#00d2ff`, white sneakers, glowing gold **Parry Aura Ring** `#ffd166`
- **Projectiles**:
  - *Hawaii Chappal*: Bright Blue/White strap `#1d9bf0` + `#ffffff`
  - *Belan (Rolling Pin)*: Warm wood `#c68642` with red handles `#ef233c` (high-visibility spin)
  - *Steel Tiffin*: Brushed silver `#dbe4ee` with glowing amber rim
  - *Unblockable Red Report Stamp / Mega Drop*: Warning Red `#ff2a55`

### Mode B: *Light Chali Gayi!* (Power-Cut Neon UV Twist)
- **Ambient Drop**: Scene background & fog snap to deep midnight indigo `#080a1a`.
- **UV Neon Highlights**:
  - Rug pattern, Parry Ring, and Player hoodie edges illuminate in UV Cyan `#00f5d4`
  - Projectiles emit hot Magenta `#ff2a85` and Acid Lime `#b5ff00` trails
  - Distraction Orbs pulse Neon Violet `#9b5de5`

---

## 3. Lighting & Shadow Architecture (Grounded in Phase 0 Research)
- **Renderer**: `THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })`
  - `renderer.toneMapping = THREE.ACESFilmicToneMapping`
  - `renderer.toneMappingExposure = 1.15`
  - `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`
  - `renderer.shadowMap.enabled = true`, `renderer.shadowMap.type = THREE.PCFSoftShadowMap` (broad desktop + mobile WebGL stability)
- **3-Point + Twist Lighting Rig**:
  1. `HemisphereLight(0xffe6c7, 0x3b2640, 1.35)` — warm ceiling bounce + purple shadow fill (drops to `0.25` intensity during Power-Cut UV mode).
  2. `DirectionalLight(0xfff1d6, 2.2)` at `(8, 16, 10)` — casts crisp shadows across the `14×10` arena:
     - Tight orthographic shadow frustum: `left = -10, right = 10, top = 10, bottom = -10, near = 1, far = 36`
     - `mapSize = 1024 × 1024`, `shadow.bias = -0.0005`, `shadow.normalBias = 0.02`
  3. `SpotLight(0x00f5d4, 0 -> 4.5)` (Player Emergency Torch / UV Blacklight) — intensity `0` in normal mode, ramps up during `Light Chali Gayi!` pointing forward/down onto the arena.
  4. `PointLight` accent (`#ff2a85`) above Boss / Mummy Launcher for dramatic rim lighting.
- **Contact Shadow Discs**: Every airborne projectile and the player carry a soft circular ground shadow mesh (`y = 0.02`) whose scale & opacity shrink smoothly with height (`1 - height * 0.12`) — giving players razor-sharp 3D depth perception for parry timing!

---

## 4. Environment & Landmarks (Procedural 3D Living Room)
- **Playable Arena**: `14m wide (X: -7 to +7) × 10m deep (Z: -4.5 to +5.5)` bordered by low stylized wall trim & glowing danger edge tape.
- **Background Diorama (`Z = -6.5` to `-8`)**:
  - **Mummy's Launch Sofa** (center-back) with stylized **Mummy Turret Silhouette** (glowing glasses + raised chappal arm animated on every throw!).
  - **TV Unit** showing animated static/meme bars + **Wall Clock** + **Ceiling Fan** rotating overhead (faster during Fever/Boss!).
  - **2 Side Windows** (left/right) where flanking side-projectiles swoop in cleanly inside camera view.

---

## 5. Camera Framing & Responsive Viewport
- **Camera**: `THREE.PerspectiveCamera(46, aspect, 0.1, 80)`
- **Desktop (`aspect >= 1.1`)**: Positioned at `(0, 9.2, 11.2)` looking at `(0, 0.8, -0.8)` — frames the entire sofa launcher, distraction orbs, and player arena cleanly with zero offscreen blind spots.
- **Mobile Portrait (`aspect < 0.9`)**: Dynamically adjusts FOV (`56°`) and pulls camera slightly higher/back `(0, 11.4, 13.4)` looking at `(0, 0.6, -0.5)` so all `X: -7..+7` lanes remain 100% visible above the bottom touch controls!
- **Dynamic Juice**:
  - Subtle `lerp` follow (`player.x * 0.18`) for cinematic parallax.
  - Matrix Parry micro-zoom (`FOV -3.5°` snappy spring back).
  - Decaying trauma screen shake (`shakeOffset`) on hits, parries, and boss slams.
