# Sheet 05 — Procedural Web Audio, Desi Roast Popups & Visual Juice

## 1. 4-Channel Procedural Web Audio API Engine (Zero External Files)
Grounded in `SahilK-027/threejs-gamedev-template` (`AudioManager` + `VisibilityManager`):
- **Master Bus**: `DynamicsCompressorNode` -> `masterGain` -> `audioContext.destination` (prevents clipping during huge multi-parry boss explosions!).
- **Channel 1 (`bgm`)**: Procedural upbeat Desi-Synth groove at `124 BPM` (shifts to `138 BPM` minor-key synthwave during `Light Chali Gayi!` & Boss!). Uses lightweight scheduled Web Audio lookahead (`setInterval` only while unpaused, cleared cleanly on pause/mute/tab-blur).
- **Channel 2 (`sfx`)**:
  - `parryStandard`: Crisp wooden/metal *THWACK* (bandpass noise burst + pitch-drop triangle `520Hz -> 180Hz`).
  - `parryMatrix`: Cinematic **Matrix Bass Drop + Shimmer Ping** (`140Hz -> 48Hz` sub-sweep + harmonic chime `880Hz / 1320Hz`).
  - `orbShatter`: Glass/electronic crystalline arpeggio (`660 -> 880 -> 1320Hz`).
  - `dash`: Airy bandpass noise *swoosh* (`300Hz -> 1200Hz`).
  - `playerHit`: Comic rubber *BOING-SLAP* + low thud.
  - `powerCut`: Descending electrical hum power-down (`440Hz -> 55Hz`).
  - `bossAlert`: Dramatic game-show siren sting.
- **Channel 3 (`roastBeep`)**: Iconic `1000Hz` clean TV censor **`[BEEP!]`** sine tone (`0.16s` crisp envelope) triggered synchronously with censored comic roast popups!
- **Channel 4 (`ui`)**: Tactile click, wave-clear fanfare, and high-score chord.
- **Unlock & Tab-Blur Discipline**:
  - `AudioContext` created lazily & resumed on the very first `pointerdown` / `keydown` / `click`.
  - `visibilitychange` (`document.hidden`) and `window.blur` immediately ramp `masterGain` to `0` (`0.05s`) and pause BGM scheduler; restores cleanly on resume (respecting user's `isMuted` state).

---

## 2. Clean YouTube-Safe CarryMinati-Style Roast & `[BEEP!]` Popup System
All lines are 100% clean, hilarious, relatable Hinglish (zero raw profanity/slurs/hate speech):
- **On First Perfect Parry**: `"MATRIX [BEEP!] EDITION! Carry bhi shocked!"`
- **On 5x+ Streak**: `"CHAPPAL BENDER! Sharma Ji ka beta RONE laga!"`
- **On Orb Shatter (`WiFi`)**: `"WiFi toot gaya! Ab [BEEP!] rank push cancel!"`
- **On Power Cut (`Light Chali Gayi!`)**: `"LIGHT CHALI GAYI! Bill kisne [BEEP!] nahi bhara?!"`
- **On Taking Hit**:
  - `"Mummy 100% accuracy! Tera reflex [BEEP!] ping pe chal raha hai!"`
  - `"Dodge button sirf showpiece ke liye hai kya [BEEP!]?!"`
  - `"Arey bhai bhai! Chappal ne [BEEP!] headshot maar diya!"`
- **On Boss Spawn**: `"PAPA + MUMMY COLLAB! Report Card 34/100—BHAG [BEEP!]!"`
- **On Boss Defeated**: `"REPORT CARD REJECTED! MIAMI TICKET CONFIRMED!"`

---

## 3. Visual Juice, Particles & Hitstop
- **Pooled 3D Particle System (`160` pre-allocated instanced/mesh particles)**:
  - **Parry Spark Burst**: `18` gold/cyan shards radiating from impact point.
  - **Orb Shatter Explosion**: `28` neon cubes/shards + expanding shockwave torus ring.
  - **Chappal Trail**: Ribbon/ghost puffs behind deflected high-speed projectiles.
- **Hitstop + Slow-Mo**: `45ms` impact freeze + `0.35s` bullet-time on Perfect Matrix Parry makes every deflect feel *meaty* and clip-worthy for YouTube Shorts.
- **Floating World-to-Screen Popups**: Crisp comic text (`MATRIX PARRY! +250`, `SHATTERED! +400`) rising & fading in 2D overlay synced to 3D hit coordinates.
- **Player Visual Feedback**:
  - **Parry Ring**: Translucent golden torus around Chintu that flashes white/cyan when Parry is active, glowing bright emerald when inside the `0.12s` Perfect Matrix window!
  - **Squash & Stretch**: Player rig squashes on dash start, leans into movement direction, and tilts backward in slow-mo Matrix pose on Perfect Parry!
