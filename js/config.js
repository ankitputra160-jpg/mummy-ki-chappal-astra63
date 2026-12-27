// Core tuning constants for 3-Phase Action Combat & 60 FPS Mobile Performance

export const CONFIG = {
  FIXED_DT: 1 / 60,
  MAX_RAW_DT: 0.05,
  MAX_SUBSTEPS: 4,

  ARENA: {
    MIN_X: -5.8,
    MAX_X: 5.8,
    MIN_Z: -1.4,
    MAX_Z: 4.4,
    FLOOR_WIDTH: 24,
    FLOOR_DEPTH: 24,
  },

  PLAYER: {
    RADIUS: 0.54,
    MOVE_SPEED: 8.6,
    ACCEL: 70,
    DAMPING: 14,
    JUMP_VEL: 11.4,
    GRAVITY: 30,
    DASH_SPEED: 20.5,
    DASH_DURATION: 0.18,
    DASH_COOLDOWN: 0.80,
    PARRY_RADIUS: 2.35,
    PARRY_ACTIVE: 0.24,
    PERFECT_WINDOW: 0.12,
    WHIFF_COOLDOWN: 0.42, // Anti-spam guard recovery
    MAX_HP: 3,
    HIT_IFRAMES: 1.15,
  },

  COMBAT: {
    SLOWMO_SCALE: 0.24,
    SLOWMO_DURATION: 0.26,
    HITSTOP_DURATION: 0.16, // Snappy 0.16-0.2s Perfect Parry freeze
    AIM_ASSIST_DOT: 0.72, // ~44 deg directional cone for manual aim
    SUPER_CHARGES_NEEDED: 3, // 3 Perfect Parries -> Super Thali Smash
  },

  SCORE: {
    STANDARD_PARRY: 150,
    PERFECT_PARRY: 350,
    ORB_SHATTER: 500,
    BOSS_HIT: 600,
    SUPER_SMASH: 1500,
    VICTORY_BONUS: 5000,
    COMBO_DECAY: 6.0,
    MAX_MULTIPLIER: 10,
  },

  COLORS: {
    NORMAL_BG: 0x1b1429,
    UV_BG: 0x050713,
    GOLD: 0xffd166,
    CYAN: 0x00f0ff,
    DANGER_RED: 0xff2a55,
    LIME: 0xb5ff00,
  },
};
