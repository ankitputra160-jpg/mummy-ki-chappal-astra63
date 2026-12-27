# Sheet 01 — Concept, Core Loop, Scoring & Replayability

## 1. Title & Final 1-Line Submission Pitch
- **Title**: **Mummy Ki Chappal: Matrix Parry**
- **Final 1-Line Pitch (Astra 6.3 Submission)**:
  > *"Survive your Desi Mom's chore-rage in a 3D living room by triggering Matrix bullet-time parries to kick-deflect flying chappals, belans, and steel tiffins into distraction orbs—surviving a sudden Power-Cut UV twist and the Papa-Mummy Report Card Boss!"*

---

## 2. Exact Game Goal & Win / Lose Conditions
- **Primary Goal**: Survive escalating waves of flying household projectiles inside a stylized 3D Indian living room, **Parry-Deflect** incoming attacks back at floating **Distraction Orbs** (`WiFi Router`, `Ranked Match`, `5-Min Reel`, `Sharma Ji Trophy`) and **Boss Weakpoints**, and rack up the highest **Sanskari Score** before losing all 3 **Chappal Hearts** (HP).
- **Player HP**: `3 Hearts` (displayed as glowing Desi Chappal / Heart badges).
  - **Hit Penalty**: Taking an unparried hit costs `1 Heart`, triggers `1.2s` invulnerability frames (i-frames) with blink, resets combo multiplier to `1x`, and pops a savage clean `[BEEP!]` roast.
  - **Shield Recharge / Healing**: Reaching a `10x Parry Streak` or clearing a Boss Phase restores `+1 Heart` (up to max `3`) with a hype *"SANSKAAR RESTORED!"* callout.
- **Victory / Endless Progression ("Ek Aur Round!" Design)**:
  - **Wave 1–2 (0–45s)**: *Subah Ki Safai* — Flying **Hawaii Chappals** & **Wooden Belans** + Distraction Orbs.
  - **Wave 3 (45s–75s) — MID-GAME TWIST: `LIGHT CHALI GAYI!` (Power Cut)**: Room lights snap off! Emergency neon-UV blacklight + player torch cone activates. Projectiles glow hyper-neon (`#00f5d4` / `#ff2a85`) with boosted speed & double points (`2x UV Bonus`).
  - **Wave 4 (75s–110s) — BOSS FIGHT: `PAPA + MUMMY REPORT CARD STORM`**: Power flickers back dramatically; Giant floating **Report Card Tablet (`34/100 - SHARMA JI GOT 99`)** + **Mummy's Mega Golden Chappal Turret** descends at the far end of the room. Players must **Parry Golden Chappals & Red F-Stamps back at the Boss** to break its `100%` Ego Shield!
  - **Endless Overdrive (Boss Defeated -> Wave 5+)**: Defeating the Boss awards a massive `+5,000 BONUS`, restores `+1 Heart`, unlocks **Overdrive Crown**, and continues into **Endless Chai-Fueled Chaos (Speed +12% per wave)** for global/local high-score chasing!
- **Lose Condition**: HP hits `0` -> Dramatic slow-mo spinout + *"KAAM KHATAM! MUMMY WINS!"* -> Instant **Game Over Screen** with Score, High Score (`localStorage`), Max Combo, Parries Landed, Rank Title (`Backbencher` -> `Parry Ninja` -> `Sharma Ji Slayer`), and **1-Click "EK AUR ROUND! (Play Again)"**.

---

## 3. Core Loop, Scoring & Combo Multiplier
1. **Read Telegraph**: Incoming projectiles spawn from Mummy's Sofa Launch Zone / Side Windows with a clear glowing **3D Trajectory Line + Target Ring** (`0.85s` telegraph) and rising pitch whoosh.
2. **Position & Time**: Move/Dash inside the 3D living room arena (`14m × 10m`) or stay in lane and press **PARRY** (`Space` / `Left Click` / `Mobile PARRY Button`) during the active parry window (`0.28s` generous window, `0.10s` **PERFECT MATRIX PARRY** core).
3. **Matrix Slow-Mo & Deflect**:
   - **Perfect Parry (`<= 0.10s` before impact)**: Triggers **0.35s Bullet-Time (`timeScale = 0.22`)**, `45ms` hitstop freeze, radial shockwave, camera micro-punch, and fires the projectile back at `2.4x` speed locked onto the nearest **Distraction Orb** or **Boss**!
   - **Standard Parry**: Deflects projectile cleanly with crisp spark burst and `+1 Combo`.
   - **Dash (`Shift` / `Right Click` / `Mobile DASH`)**: Quick burst with brief dodge frames to reposition out of **Belan Sweep / Red Stamp AoE** zones (unblockable attacks marked with bright red hazard rings!).
4. **Scoring Math**:
   - Standard Parry: `+100 × Multiplier`
   - Perfect Matrix Parry: `+250 × Multiplier`
   - Deflected Projectile Shatters Distraction Orb: `+400 × Multiplier` + **Fever Meter `+25%`**
   - Power-Cut UV Multiplier: `×2` on all points during blackout
   - **Combo Multiplier**: Starts at `1x`, increases `+1x` every `2` consecutive parries (caps at `10x`), decays if no parry/orb hit for `6.5s` (paused during slow-mo/transitions).
   - **Sanskari Fever (`100%` Meter)**: Auto-triggers `5s` **Golden Thali Aura** — larger parry radius & auto-homing shockwaves!

---

## 4. Viral Replayability & Creator Hook
- **First 5 Seconds Hook**: Pressing `START` immediately drops the first slow-telegraphed flying chappal right at the player with a huge `"PARRY IT!"` prompt — landing that very first Matrix Slow-Mo *THWACK-BEEP!* hooks creators instantly.
- **Comic CarryMinati-Style Roast Engine**: Every miss, perfect streak, power cut, and boss phase triggers snappy, clean, YouTube-safe Hinglish roasts with comic `[BEEP!]` censor tones (e.g., *"Chappal se dar gaya? [BEEP!] Gamer banega?"*, *"Sharma Ji ke bete ne toh bina slow-mo parry kar diya!"*, *"WiFi toot gaya—ab padhai kar [BEEP!]!"*).
- **Zero-Friction Restart**: One click / `Enter` / `Space` after Game Over resets in `< 100ms` so creators immediately yell *"Ek aur round!"*.
