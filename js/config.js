// Central configuration & tuning constants (matches paper_blueprint/sheets 01–05)

export const CONFIG = {
  // Simulation & Fixed Timestep
  FIXED_DT: 1 / 60,
  MAX_RAW_DT: 0.05,
  MAX_SUBSTEPS: 5,

  // Arena Bounds
  ARENA: {
    MIN_X: -6.1,
    MAX_X: 6.1,
    MIN_Z: -1.6,
    MAX_Z: 4.5,
    FLOOR_WIDTH: 24,
    FLOOR_DEPTH: 24,
  },

  // Player Physics & Combat
  PLAYER: {
    RADIUS: 0.58,
    MOVE_SPEED: 8.8,
    ACCEL: 68,
    DAMPING: 14,
    DASH_SPEED: 21.5,
    DASH_DURATION: 0.18,
    DASH_COOLDOWN: 0.85,
    PARRY_RADIUS: 2.2,
    FEVER_PARRY_RADIUS: 3.05,
    PARRY_WINDOW: 0.30,
    PERFECT_WINDOW: 0.125,
    PARRY_WHIFF_COOLDOWN: 0.22,
    MAX_HP: 3,
    HIT_IFRAMES: 1.25,
  },

  // Time Dilation & Juice
  JUICE: {
    SLOWMO_SCALE: 0.22,
    SLOWMO_DURATION: 0.36,
    HITSTOP_DURATION: 0.045,
    FEVER_DURATION: 5.5,
  },

  // Scoring
  SCORE: {
    STANDARD_PARRY: 100,
    PERFECT_PARRY: 250,
    ORB_SHATTER: 400,
    COUNTER_SOFA: 150,
    BOSS_HIT: 500,
    BOSS_DEFEAT_BONUS: 5000,
    COMBO_DECAY_TIME: 6.5,
    MAX_MULTIPLIER: 10,
  },

  // Lighting Modes
  COLORS: {
    NORMAL_BG: 0x2b1d3a,
    UV_BG: 0x07091a,
    GOLD: 0xffd166,
    CYAN: 0x00f5d4,
    MAGENTA: 0xff2a85,
    DANGER_RED: 0xff2a55,
    ACID_LIME: 0xb5ff00,
  },

  // Clean, YouTube-safe CarryMinati-style Desi Roasts with [BEEP!] cues
  ROASTS: {
    FIRST_PARRY: [
      { text: 'MATRIX [BEEP!] EDITION! Carry bhi shocked!', beep: true },
    ],
    PERFECT_STREAK: [
      { text: 'CHAPPAL BENDER! Sharma Ji ka beta RONE laga!', beep: false },
      { text: 'NEO WHO?! Desi Matrix [BEEP!] unlocked!', beep: true },
      { text: '100% SANSKAAR REFLEX! Mummy shook!', beep: false },
    ],
    ORB_SHATTER: [
      { text: 'WiFi toot gaya! Ab [BEEP!] rank push cancel!', beep: true },
      { text: '5-Min Reel DELETED! Padhai pe dhyan de!', beep: false },
      { text: 'Distraction [BEEP!] KHATAM! Focus bhai!', beep: true },
    ],
    PLAYER_HIT: [
      { text: 'Mummy 100% accuracy! Tera reflex [BEEP!] ping pe hai!', beep: true },
      { text: 'Dodge button showpiece hai kya [BEEP!]?!', beep: true },
      { text: 'Arey bhai bhai! Chappal ne [BEEP!] headshot maara!', beep: true },
      { text: 'Belan se pit gaya! Ab bartan bhi dho!', beep: false },
    ],
    POWER_CUT: [
      { text: 'LIGHT CHALI GAYI! Bill kisne [BEEP!] nahi bhara?!', beep: true },
    ],
    BOSS_SPAWN: [
      { text: 'PAPA + MUMMY COLLAB! Report Card 34/100—BHAG [BEEP!]!', beep: true },
    ],
    BOSS_DEFEATED: [
      { text: 'REPORT CARD REJECTED! MIAMI TICKET CONFIRMED!', beep: false },
    ],
    FEVER: [
      { text: 'THALI SHIELD MODE! Ab kuch nahi [BEEP!] touch karega!', beep: true },
    ],
  },
};
