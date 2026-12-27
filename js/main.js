import * as THREE from 'three';
import { CONFIG } from './config.js';
import { Engine } from './core/Engine.js';
import { World } from './core/World.js';
import { AudioManager } from './core/AudioManager.js';
import { Player } from './entities/Player.js';
import { ProjectilePool } from './entities/ProjectilePool.js';
import { OrbManager } from './entities/OrbManager.js';
import { InputManager } from './systems/InputManager.js';
import { ParticleSystem } from './systems/ParticleSystem.js';
import { RoastSystem } from './systems/RoastSystem.js';

/**
 * Mummy Ki Chappal: Matrix Parry — Complete Flagship Static 3D Game
 * Combines Step 1 (Engine/World/Lighting), Step 2 (Player/Physics/PC+Mobile Controls),
 * Step 3 (Waves/UV Twist/Boss/Combos), and Step 4 (4-Channel Audio/Particles/Roasts/UI).
 */
class GameApp {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.titleOverlay = document.getElementById('title-overlay');
    this.pauseOverlay = document.getElementById('pause-overlay');
    this.gameoverOverlay = document.getElementById('gameover-overlay');
    this.hudTop = document.getElementById('hud-top');
    this.hudHearts = document.getElementById('hud-hearts');
    this.hudWave = document.getElementById('hud-wave');
    this.hudScore = document.getElementById('hud-score');
    this.feverFill = document.getElementById('fever-fill');
    this.bossBarWrap = document.getElementById('boss-bar-wrap');
    this.bossFill = document.getElementById('boss-fill');
    this.tutorialHint = document.getElementById('tutorial-hint');
    this.titleBestEl = document.getElementById('title-best');

    this.finalScoreEl = document.getElementById('final-score');
    this.finalBestEl = document.getElementById('final-best');
    this.finalStatsEl = document.getElementById('final-stats');
    this.gameoverRoastEl = document.getElementById('gameover-roast');

    this.btnStart = document.getElementById('btn-start');
    this.btnPlayAgain = document.getElementById('btn-play-again');
    this.btnTouchToggle = document.getElementById('btn-touch-toggle');
    this.btnMute = document.getElementById('btn-mute');
    this.btnPause = document.getElementById('btn-pause');
    this.btnResume = document.getElementById('btn-resume');
    this.btnRestartPause = document.getElementById('btn-restart-pause');
    this.btnMutePause = document.getElementById('btn-mute-pause');

    this.state = 'TITLE'; // TITLE | PLAYING | PAUSED | GAME_OVER
    this.elapsed = 0;
    this.runTime = 0;
    this.accumulator = 0;
    this.lastTime = performance.now();

    // Gameplay & Combo state
    this.score = 0;
    this.bestScore = Number(localStorage.getItem('mkc_best_score') || 0);
    this.combo = 0;
    this.maxCombo = 0;
    this.parriesLanded = 0;
    this.orbsShattered = 0;
    this.bossesDefeated = 0;
    this.comboTimer = 0;
    this.feverCharge = 0;
    this.wave = 1;
    this.spawnTimer = 0.6;
    this.hazardTimer = 6.0;
    this.firstChappalSpawned = false;
    this.tutorialActive = true;
    this.gameOverTimestamp = 0;

    // Time dilation & hitstop
    this.timeScale = 1.0;
    this.slowMoTimer = 0;
    this.hitstopTimer = 0;

    this.audio = new AudioManager();
    this.engine = new Engine(this.canvas, () => {
      this.lastTime = performance.now();
      this.accumulator = 0;
      this.input?.reset();
      this.audio.setTabPaused(this.engine.isHidden);
      if (this.engine.isHidden && this.state === 'PLAYING') {
        this.pauseGame();
      }
    });

    this.world = new World(this.engine.scene);
    this.player = new Player(this.engine.scene);
    this.projectiles = new ProjectilePool(this.engine.scene);
    this.orbs = new OrbManager(this.engine.scene);
    this.particles = new ParticleSystem(this.engine.scene);
    this.roasts = new RoastSystem(
      document.getElementById('roast-toast'),
      document.getElementById('float-layer'),
      this.audio
    );

    this.input = new InputManager(
      this.canvas,
      {
        root: document.getElementById('touch-controls'),
        joyZone: document.getElementById('joy-zone'),
        joyBase: document.getElementById('joy-base'),
        joyThumb: document.getElementById('joy-thumb'),
        btnParry: document.getElementById('btn-touch-parry'),
        btnDash: document.getElementById('btn-touch-dash'),
      },
      {
        isPlaying: () => this.state === 'PLAYING',
        onParry: () => this._handleParryPress(),
        onDash: () => {
          const mv = this.input.getMoveInput();
          if (this.player.triggerDash(mv.x, mv.z)) {
            this.audio.playDash();
            this.particles.emitBurst(this.player.pos, CONFIG.COLORS.CYAN, 10, 4.5);
            this.engine.addShake(0.14);
          }
        },
        onPause: () => this._togglePause(),
        onMute: () => this._toggleMute(),
      }
    );

    this._bindUIEvents();
    this._syncTitleBest();
    this._syncMuteUI();

    window.__GAME_DEBUG__ = () => ({
      state: this.state,
      runTime: Number(this.runTime.toFixed(2)),
      wave: this.wave,
      hp: this.player.hp,
      score: this.score,
      bestScore: this.bestScore,
      combo: this.combo,
      maxCombo: this.maxCombo,
      multiplier: this.getMultiplier(),
      feverCharge: Math.round(this.feverCharge),
      uvMode: this.world.isUvMode,
      bossActive: this.orbs.bossActive,
      bossHp: this.orbs.bossHp,
      isMuted: this.audio.isMuted,
      activeProjectiles: this.projectiles.items.filter((p) => p.active).length,
      activeOrbs: this.orbs.orbs.filter((o) => o.active).length,
      activeParticles: this.particles.particles.filter((p) => p.active).length,
      playerPos: {
        x: Number(this.player.pos.x.toFixed(2)),
        z: Number(this.player.pos.z.toFixed(2)),
      },
      parriesLanded: this.parriesLanded,
      orbsShattered: this.orbsShattered,
      bossesDefeated: this.bossesDefeated,
    });

    // Synchronous Frame-0 render + hybrid rAF/watchdog loop
    this.engine.updateCamera(0.016, this.player.pos.x, true, 0);
    this.engine.render();
    this._rafId = null;
    this._fallbackTimer = null;
    this._scheduleNextFrame();
  }

  _bindUIEvents() {
    this.btnStart.addEventListener('click', () => {
      this.audio.unlockNow();
      this.audio.playUI();
      this.startGame();
    });

    this.btnPlayAgain.addEventListener('click', () => {
      this.audio.unlockNow();
      this.audio.playUI();
      this.startGame();
    });

    this.btnTouchToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      this.audio.playUI();
      this.input.toggleTouchOverlay();
    });

    this.btnMute.addEventListener('click', (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      this._toggleMute();
    });

    this.btnPause.addEventListener('click', (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      this._togglePause();
    });

    this.btnResume.addEventListener('click', () => {
      this.audio.playUI();
      this.resumeGame();
    });

    this.btnRestartPause.addEventListener('click', () => {
      this.audio.playUI();
      this.startGame();
    });

    this.btnMutePause.addEventListener('click', () => {
      this._toggleMute();
    });

    // Resume visibility audio cleanly when returning to tab
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        this.audio.setTabPaused(false);
      }
    });

    // Quick Space/Enter restart on Game Over (with 600ms anti-accidental-tap guard)
    window.addEventListener('keydown', (e) => {
      if (this.state === 'GAME_OVER' && (e.code === 'Space' || e.code === 'Enter')) {
        if (performance.now() - this.gameOverTimestamp > 600) {
          e.preventDefault();
          this.audio.unlockNow();
          this.audio.playUI();
          this.startGame();
        }
      }
    });
  }

  _scheduleNextFrame() {
    if (this._rafId !== null) cancelAnimationFrame(this._rafId);
    if (this._fallbackTimer !== null) clearTimeout(this._fallbackTimer);
    this._rafId = requestAnimationFrame((t) => this._onFrame(t));
    this._fallbackTimer = setTimeout(() => this._onFrame(performance.now()), 40);
  }

  _onFrame(now) {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (this._fallbackTimer !== null) {
      clearTimeout(this._fallbackTimer);
      this._fallbackTimer = null;
    }
    this._loop(now);
    this._scheduleNextFrame();
  }

  _syncTitleBest() {
    this.titleBestEl.textContent = `BEST SCORE: ${this.bestScore.toLocaleString()}`;
  }

  _syncMuteUI() {
    const muted = this.audio.isMuted;
    this.btnMute.textContent = muted ? '🔇' : '🔊';
    this.btnMutePause.textContent = muted ? 'AUDIO: MUTED' : 'AUDIO: ON';
  }

  _toggleMute() {
    this.audio.unlockNow();
    this.audio.toggleMute();
    this._syncMuteUI();
  }

  _togglePause() {
    if (this.state === 'PLAYING') {
      this.pauseGame();
    } else if (this.state === 'PAUSED') {
      this.resumeGame();
    }
  }

  pauseGame() {
    if (this.state !== 'PLAYING') return;
    this.state = 'PAUSED';
    this.pauseOverlay.classList.remove('hidden');
    this.input.syncTouchVisibility();
    this.input.reset();
    this.audio.setTabPaused(true);
  }

  resumeGame() {
    if (this.state !== 'PAUSED') return;
    this.state = 'PLAYING';
    this.lastTime = performance.now();
    this.pauseOverlay.classList.add('hidden');
    this.input.syncTouchVisibility();
    this.audio.setTabPaused(false);
  }

  getMultiplier() {
    return Math.min(CONFIG.SCORE.MAX_MULTIPLIER, 1 + Math.floor(this.combo / 2));
  }

  startGame() {
    this.resetRunState();
    this.state = 'PLAYING';
    this.titleOverlay.classList.add('hidden');
    this.pauseOverlay.classList.add('hidden');
    this.gameoverOverlay.classList.add('hidden');
    this.hudTop.classList.remove('hidden');
    this.input.syncTouchVisibility();
    this.audio.setTabPaused(false);
    this.audio.startBGM(false);
    this._syncHUD();
  }

  resetRunState() {
    this.runTime = 0;
    this.accumulator = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.parriesLanded = 0;
    this.orbsShattered = 0;
    this.bossesDefeated = 0;
    this.comboTimer = 0;
    this.feverCharge = 0;
    this.wave = 1;
    this.spawnTimer = 0.55;
    this.hazardTimer = 6.5;
    this.firstChappalSpawned = false;
    this.tutorialActive = true;
    this.timeScale = 1.0;
    this.slowMoTimer = 0;
    this.hitstopTimer = 0;

    this.player.reset();
    this.projectiles.reset();
    this.orbs.reset();
    this.orbs.spawnWaveOrbs(3);
    this.particles.reset();
    this.roasts.reset();
    this.world.reset();
    this.engine.resetJuice();
    this.input.reset();
    this.bossBarWrap.classList.add('hidden');
    this.tutorialHint.classList.add('hidden');
  }

  _handleParryPress() {
    if (this.player.triggerParry()) {
      this.audio.playParrySwing();
      this.engine.pulseFov(-1.5);
    }
  }

  _updateWaveProgression(dt) {
    this.runTime += dt;

    if (this.tutorialActive) {
      let near = false;
      for (const p of this.projectiles.items) {
        if (p.active && p.state === 'INCOMING' && p.pos.distanceTo(this.player.pos) < 3.4) {
          near = true;
          break;
        }
      }
      this.tutorialHint.classList.toggle('hidden', !near);
      if (this.runTime > 6.5) {
        this.tutorialActive = false;
        this.tutorialHint.classList.add('hidden');
      }
    }

    const prevWave = this.wave;
    if (!this.orbs.bossActive) {
      if (this.runTime < 12) this.wave = 1;
      else if (this.runTime < 28) this.wave = 2;
      else if (this.runTime < 52) this.wave = 3;
      else if (this.runTime < 88 && this.bossesDefeated === 0) this.wave = 4;
      else {
        this.wave = 5 + Math.floor(Math.max(0, this.runTime - 88) / 22);
      }
    }

    if (this.wave !== prevWave) {
      if (this.wave === 3) {
        this.world.setUvMode(true);
        this.engine.setUvBloom(true);
        this.audio.playPowerCut();
        this.audio.setTenseBGM(true);
        this.roasts.showRoast('POWER_CUT', 1.0);
        this.engine.addShake(0.45);
      }
      if (this.wave === 4 || (this.wave >= 7 && this.wave % 3 === 1)) {
        this.world.setUvMode(false);
        this.engine.setUvBloom(false);
        this.orbs.startBoss();
        this.world.setBossVisible(true, 100);
        this.bossBarWrap.classList.remove('hidden');
        this.audio.playBossAlert();
        this.audio.setTenseBGM(true);
        this.roasts.showRoast('BOSS_SPAWN', 1.0);
        this.engine.addShake(0.55);
      }
      this.orbs.ensureMinimumOrbs(3);
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this._spawnWaveAttack();
      const baseInterval = this.orbs.bossActive
        ? 0.92
        : Math.max(0.58, 1.32 - (this.wave - 1) * 0.14);
      this.spawnTimer = baseInterval;
    }

    if (this.wave >= 2) {
      this.hazardTimer -= dt;
      if (this.hazardTimer <= 0) {
        this.projectiles.spawnHazard(
          THREE.MathUtils.clamp(this.player.pos.x + (Math.random() - 0.5) * 2.2, -5.2, 5.2),
          THREE.MathUtils.clamp(this.player.pos.z + (Math.random() - 0.5) * 1.4, -0.8, 3.8),
          1.15
        );
        this.hazardTimer = this.orbs.bossActive ? 3.2 : Math.max(3.6, 6.2 - this.wave * 0.5);
      }
    }
  }

  _spawnWaveAttack() {
    this.world.triggerMummyThrow();
    const speedScale = 1 + (this.wave - 1) * 0.11;

    if (!this.firstChappalSpawned) {
      this.firstChappalSpawned = true;
      this.projectiles.spawnProjectile(
        'chappal',
        new THREE.Vector3(0, 1.5, -5.1),
        new THREE.Vector3(0, 0.95, 2.4),
        9.2,
        this.world.isUvMode
      );
      return;
    }

    let startPos;
    if (this.world.isUvMode && Math.random() < 0.35) {
      const side = Math.random() < 0.5 ? -1 : 1;
      startPos = new THREE.Vector3(side * 6.8, 1.45, -1.5);
    } else {
      startPos = new THREE.Vector3((Math.random() - 0.5) * 2.6, 1.55, -5.0);
    }

    const targetPos = new THREE.Vector3(
      this.player.pos.x + (Math.random() - 0.5) * 1.4,
      0.95,
      this.player.pos.z
    );

    let type = 'chappal';
    if (this.orbs.bossActive) {
      type = Math.random() < 0.68 ? 'golden' : 'belan';
    } else if (this.wave >= 2) {
      const r = Math.random();
      if (r < 0.42) type = 'chappal';
      else if (r < 0.76) type = 'belan';
      else type = 'tiffin';
    }

    const baseSpeed = type === 'golden' ? 13.8 : type === 'belan' ? 12.2 : type === 'tiffin' ? 10.6 : 11.2;
    this.projectiles.spawnProjectile(type, startPos, targetPos, baseSpeed * speedScale, this.world.isUvMode);
  }

  _onParryProjectile(proj, isPerfect) {
    this.tutorialActive = false;
    this.tutorialHint.classList.add('hidden');
    this.player.markParrySuccess(isPerfect);

    this.parriesLanded += 1;
    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboTimer = CONFIG.SCORE.COMBO_DECAY_TIME;

    if (this.combo > 0 && this.combo % 10 === 0) {
      if (this.player.healOne()) {
        this.roasts.spawnFloatingText(
          this.player.pos,
          'SANSKAAR RESTORED! +1♥',
          '#ffd166',
          this.engine.camera,
          this.engine.width,
          this.engine.height
        );
      }
    }

    const uvMult = this.world.isUvMode ? 2 : 1;
    const basePts = isPerfect ? CONFIG.SCORE.PERFECT_PARRY : CONFIG.SCORE.STANDARD_PARRY;
    const pts = basePts * this.getMultiplier() * uvMult;
    this.score += pts;

    this.audio.playParryHit(isPerfect);
    this.particles.emitBurst(
      proj.pos,
      isPerfect ? CONFIG.COLORS.ACID_LIME : CONFIG.COLORS.GOLD,
      isPerfect ? 22 : 14,
      isPerfect ? 8.5 : 6
    );
    this.particles.emitRing(
      proj.pos,
      isPerfect ? CONFIG.COLORS.CYAN : CONFIG.COLORS.GOLD,
      isPerfect ? 5.2 : 3.4
    );

    this.roasts.spawnFloatingText(
      proj.pos,
      isPerfect ? `MATRIX PARRY! +${pts}` : `PARRY! +${pts}`,
      isPerfect ? '#b5ff00' : '#ffd166',
      this.engine.camera,
      this.engine.width,
      this.engine.height
    );

    if (this.parriesLanded === 1 && isPerfect) {
      this.roasts.showRoast('FIRST_PARRY', 0);
    } else if (isPerfect && this.combo >= 4) {
      this.roasts.showRoast('PERFECT_STREAK', 4.5);
    }

    if (this.player.feverTimer <= 0) {
      this.feverCharge = Math.min(100, this.feverCharge + (isPerfect ? 18 : 10));
      if (this.feverCharge >= 100) {
        this.feverCharge = 0;
        this.player.activateFever();
        this.audio.playFever();
        this.roasts.showRoast('FEVER', 2.0);
        this.engine.addShake(0.35);
      }
    }

    if (isPerfect) {
      this.hitstopTimer = CONFIG.JUICE.HITSTOP_DURATION;
      this.slowMoTimer = CONFIG.JUICE.SLOWMO_DURATION;
      this.timeScale = CONFIG.JUICE.SLOWMO_SCALE;
      this.engine.triggerMatrixCamera(this.player.pos.x);
      this.engine.addShake(0.32);
    } else {
      this.hitstopTimer = 0.02;
      this.engine.addShake(0.16);
    }

    const target = this.orbs.getBestDeflectTarget(proj.pos);
    this.projectiles.deflectProjectile(proj, target.pos, isPerfect);
    this._syncHUD();
  }

  _onDeflectedFlight(proj, pool) {
    const res = this.orbs.checkDeflectedHit(proj);
    if (!res) return;

    const uvMult = this.world.isUvMode ? 2 : 1;
    if (res.hit === 'BOSS') {
      const dmg = proj.type === 'golden' ? 20 : 15;
      const pts = CONFIG.SCORE.BOSS_HIT * this.getMultiplier() * uvMult;
      this.score += pts;
      const defeated = this.orbs.damageBoss(dmg);
      this.world.setBossVisible(!defeated, this.orbs.bossHp);
      this.particles.emitBurst(this.orbs.bossPos, CONFIG.COLORS.MAGENTA, 28, 9);
      this.particles.emitRing(this.orbs.bossPos, CONFIG.COLORS.GOLD, 5.5);
      this.roasts.spawnFloatingText(
        this.orbs.bossPos,
        `REPORT CARD CRACKED! +${pts}`,
        '#ff2a85',
        this.engine.camera,
        this.engine.width,
        this.engine.height
      );
      this.engine.addShake(0.42);
      if (defeated) {
        this.bossesDefeated += 1;
        this.score += CONFIG.SCORE.BOSS_DEFEAT_BONUS;
        this.player.healOne();
        this.bossBarWrap.classList.add('hidden');
        this.audio.playBossDefeat();
        this.audio.setTenseBGM(false);
        this.roasts.showRoast('BOSS_DEFEATED', 1.0);
        this.particles.emitBurst(this.orbs.bossPos, CONFIG.COLORS.GOLD, 42, 11);
        this.orbs.spawnWaveOrbs(3);
      }
    } else if (res.hit === 'ORB') {
      this.orbsShattered += 1;
      const pts = CONFIG.SCORE.ORB_SHATTER * this.getMultiplier() * uvMult;
      this.score += pts;
      this.comboTimer = CONFIG.SCORE.COMBO_DECAY_TIME;
      this.audio.playOrbShatter();
      this.particles.emitBurst(res.orb.pos, res.orb.color, 24, 8);
      this.particles.emitRing(res.orb.pos, res.orb.color, 4.0);
      this.roasts.spawnFloatingText(
        res.orb.pos,
        `${res.orb.label} SHATTERED! +${pts}`,
        '#00f5d4',
        this.engine.camera,
        this.engine.width,
        this.engine.height
      );
      this.roasts.showRoast('ORB_SHATTER', 3.5);

      if (this.player.feverTimer <= 0) {
        this.feverCharge = Math.min(100, this.feverCharge + 25);
        if (this.feverCharge >= 100) {
          this.feverCharge = 0;
          this.player.activateFever();
          this.audio.playFever();
          this.roasts.showRoast('FEVER', 2.0);
        }
      }
      this.engine.addShake(0.28);
      this.orbs.ensureMinimumOrbs(3);
    } else if (res.hit === 'SOFA') {
      const pts = CONFIG.SCORE.COUNTER_SOFA * this.getMultiplier() * uvMult;
      this.score += pts;
      this.particles.emitBurst(proj.pos, CONFIG.COLORS.GOLD, 12, 5);
      this.engine.addShake(0.18);
    }

    pool.deactivate(proj);
    this._syncHUD();
  }

  _onPlayerHit() {
    this.combo = 0;
    this.comboTimer = 0;
    this.audio.playPlayerHit();
    this.particles.emitBurst(this.player.pos, CONFIG.COLORS.DANGER_RED, 20, 7);
    this.roasts.showRoast('PLAYER_HIT', 2.0);
    this.roasts.spawnFloatingText(
      this.player.pos,
      'OUCH! [BEEP!]',
      '#ff2a55',
      this.engine.camera,
      this.engine.width,
      this.engine.height
    );
    this.engine.addShake(0.55);
    this._syncHUD();

    if (this.player.hp <= 0) {
      this._triggerGameOver();
    }
  }

  _getRankTitle(score) {
    if (score >= 25000) return 'SHARMA JI SLAYER';
    if (score >= 12000) return 'DESI NEO';
    if (score >= 5000) return 'PARRY NINJA';
    if (score >= 1500) return 'CHAPPAL DODGER';
    return 'BACKBENCHER';
  }

  _triggerGameOver() {
    this.state = 'GAME_OVER';
    this.gameOverTimestamp = performance.now();
    this.audio.stopBGM();
    this.audio.playGameOver();

    const isRecord = this.score > this.bestScore;
    if (isRecord) {
      this.bestScore = this.score;
      localStorage.setItem('mkc_best_score', String(this.bestScore));
      this._syncTitleBest();
    }

    const rank = this._getRankTitle(this.score);
    const quotes = [
      '"Chappal dodge nahi hua, Miami kaise jayega?"',
      '"Sharma Ji ka beta toh blindfold mein parry karta hai!"',
      '"Mummy accuracy 100%, tera ping [BEEP!] 999ms!"',
    ];
    this.gameoverRoastEl.textContent = quotes[Math.floor(Math.random() * quotes.length)];
    this.finalScoreEl.textContent = `SCORE: ${this.score.toLocaleString()}`;
    this.finalBestEl.textContent = `${isRecord ? 'NEW RECORD! ' : ''}BEST: ${this.bestScore.toLocaleString()} • RANK: ${rank}`;
    this.finalStatsEl.textContent = `Parries: ${this.parriesLanded} • Max Combo: ${this.maxCombo}x • Orbs: ${this.orbsShattered} • Bosses: ${this.bossesDefeated}`;

    this.tutorialHint.classList.add('hidden');
    this.bossBarWrap.classList.add('hidden');
    this.gameoverOverlay.classList.remove('hidden');
    this.input.syncTouchVisibility();
    this.input.reset();
  }

  _syncHUD() {
    const filled = '♥ '.repeat(this.player.hp).trim();
    const empty = '♡ '.repeat(Math.max(0, CONFIG.PLAYER.MAX_HP - this.player.hp)).trim();
    this.hudHearts.textContent = `${filled}${filled && empty ? ' ' : ''}${empty}`;

    if (this.orbs.bossActive) {
      this.hudWave.textContent = 'BOSS: REPORT CARD!';
      this.bossFill.style.width = `${this.orbs.bossHp}%`;
    } else if (this.world.isUvMode) {
      this.hudWave.textContent = `WAVE ${this.wave} • 2X UV!`;
    } else {
      this.hudWave.textContent = `WAVE ${this.wave}`;
    }

    this.hudScore.textContent = `${this.score.toLocaleString()} • ${this.getMultiplier()}x`;
    const feverPct = this.player.feverTimer > 0
      ? (this.player.feverTimer / CONFIG.JUICE.FEVER_DURATION) * 100
      : this.feverCharge;
    this.feverFill.style.width = `${Math.round(feverPct)}%`;
  }

  _loop(now) {
    if (this.engine.isHidden) {
      this.lastTime = now;
      return;
    }

    const rawDt = Math.min(CONFIG.MAX_RAW_DT, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += rawDt;

    if (this.state === 'PLAYING') {
      this.roasts.update(rawDt);

      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
        this.particles.update(rawDt * 0.35);
      } else {
        if (this.slowMoTimer > 0) {
          this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
          if (this.slowMoTimer === 0) this.timeScale = 1.0;
        } else {
          this.timeScale = THREE.MathUtils.lerp(this.timeScale, 1.0, 1 - Math.exp(-10 * rawDt));
        }

        if (this.combo > 0) {
          this.comboTimer -= rawDt;
          if (this.comboTimer <= 0) {
            this.combo = 0;
            this._syncHUD();
          }
        }

        const simDt = rawDt * this.timeScale;
        this.accumulator += simDt;
        let substeps = 0;
        const mv = this.input.getMoveInput();

        while (this.accumulator >= CONFIG.FIXED_DT && substeps < CONFIG.MAX_SUBSTEPS) {
          this._updateWaveProgression(CONFIG.FIXED_DT);
          this.player.step(CONFIG.FIXED_DT, mv.x, mv.z, this.world.isUvMode);
          this.orbs.update(CONFIG.FIXED_DT, this.elapsed);
          this.particles.update(CONFIG.FIXED_DT);
          this.projectiles.step(CONFIG.FIXED_DT, this.player, {
            onParryProjectile: (p, perf) => this._onParryProjectile(p, perf),
            onDeflectedFlight: (p, pool) => this._onDeflectedFlight(p, pool),
            onPlayerHit: () => this._onPlayerHit(),
            onBounce: (pos) => {
              this.audio.playBounce();
              this.particles.emitBurst(pos, 0xdbe4ee, 8, 4);
            },
            onHazardSlam: (hz) => {
              this.engine.addShake(0.24);
              this.particles.emitRing(new THREE.Vector3(hz.x, 0.08, hz.z), CONFIG.COLORS.DANGER_RED, 3.6);
            },
          });
          this.accumulator -= CONFIG.FIXED_DT;
          substeps++;
        }
        if (substeps >= CONFIG.MAX_SUBSTEPS) this.accumulator %= CONFIG.FIXED_DT;
      }

      if (this.player.feverTimer > 0) this._syncHUD();
    } else {
      this.particles.update(rawDt);
    }

    const fanBoost = this.player.feverTimer > 0 || this.orbs.bossActive ? 2.2 : 1.0;
    this.world.update(rawDt, this.elapsed, fanBoost, this.player.pos);
    this.engine.updateCamera(rawDt, this.player.pos.x, this.state === 'TITLE', this.elapsed);
    this.engine.render();
  }
}

new GameApp();
