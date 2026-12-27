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
import { ArcadePop } from './systems/ArcadePop.js';

/**
 * Mummy Ki Chappal: Matrix Parry — Studio-Grade 3-Phase 3D Action Game
 */
class GameApp {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.titleOverlay = document.getElementById('title-overlay');
    this.pauseOverlay = document.getElementById('pause-overlay');
    this.endOverlay = document.getElementById('end-overlay');
    this.hudTop = document.getElementById('hud-top');
    this.hudHearts = document.getElementById('hud-hearts');
    this.hudPhase = document.getElementById('hud-phase');
    this.hudScore = document.getElementById('hud-score');
    this.hudCombo = document.getElementById('hud-combo');
    this.superFill = document.getElementById('super-fill');
    this.bossBarWrap = document.getElementById('boss-bar-wrap');
    this.bossFill = document.getElementById('boss-fill');

    this.endTitleEl = document.getElementById('end-title');
    this.endSubEl = document.getElementById('end-sub');
    this.endScoreEl = document.getElementById('end-score');
    this.endRankEl = document.getElementById('end-rank');
    this.btnEndless = document.getElementById('btn-endless');
    this.btnTouchSuper = document.getElementById('btn-touch-super');

    this.btnStart = document.getElementById('btn-start');
    this.btnPlayAgain = document.getElementById('btn-play-again');
    this.btnMute = document.getElementById('btn-mute');
    this.btnPause = document.getElementById('btn-pause');
    this.btnResume = document.getElementById('btn-resume');
    this.btnRestartPause = document.getElementById('btn-restart-pause');

    this.state = 'TITLE'; // TITLE | PLAYING | PAUSED | VICTORY | GAME_OVER
    this.elapsed = 0;
    this.runTime = 0;
    this.phaseTime = 0;
    this.accumulator = 0;
    this.lastTime = performance.now();

    // Story & Endless state
    this.phase = 1; // 1 = Orbs, 2 = UV Blackout, 3 = Boss, 4+ = Endless
    this.endlessMode = false;
    this.phase2Parries = 0;
    this.score = 0;
    this.bestScore = Number(localStorage.getItem('mkc_best_score') || 0);
    this.combo = 0;
    this.maxCombo = 0;
    this.parriesLanded = 0;
    this.perfectParries = 0;
    this.orbsShattered = 0;
    this.hitsTaken = 0;
    this.comboTimer = 0;

    // Attack Telegraph Queue
    this.spawnCooldown = 0.7;
    this.pendingShot = null; // { type, timer }
    this.firstShotDone = false;

    // Time Dilation & Hitstop
    this.timeScale = 1.0;
    this.slowMoTimer = 0;
    this.hitstopTimer = 0;
    this.endTimestamp = 0;

    // Pre-allocated Zero-GC Scratch Vectors
    this._aimOut = new THREE.Vector3();
    this._launchPos = new THREE.Vector3();
    this._targetPos = new THREE.Vector3();

    // DOM Throttling Cache
    this._hudCache = {
      hearts: '',
      phase: '',
      score: '',
      combo: '',
      comboVisible: false,
      superPct: -1,
      bossPct: -1,
      superReady: false,
    };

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

    this.world = new World(this.engine.scene, this.engine.isMobile);
    this.player = new Player(this.engine.scene);
    this.projectiles = new ProjectilePool(this.engine.scene);
    this.orbs = new OrbManager(this.engine.scene);
    this.particles = new ParticleSystem(this.engine.scene);
    this.pops = new ArcadePop(document.getElementById('float-layer'));

    this.input = new InputManager(
      this.canvas,
      {
        root: document.getElementById('touch-controls'),
        joyZone: document.getElementById('joy-zone'),
        joyBase: document.getElementById('joy-base'),
        joyThumb: document.getElementById('joy-thumb'),
        btnParry: document.getElementById('btn-touch-parry'),
        btnJump: document.getElementById('btn-touch-jump'),
        btnDash: document.getElementById('btn-touch-dash'),
        btnSuper: this.btnTouchSuper,
      },
      {
        isPlaying: () => this.state === 'PLAYING',
        onParry: () => this._handleParryPress(),
        onJump: () => {
          if (this.player.triggerJump()) {
            this.audio.playJump();
          }
        },
        onDash: () => {
          const mv = this.input.getMoveInput();
          if (this.player.triggerDash(mv.x, mv.z)) {
            this.audio.playDash();
            this.particles.emitBurst(this.player.pos, CONFIG.COLORS.CYAN, 8, 4.5);
          }
        },
        onSuper: () => this._triggerSuperSmash(),
        onPause: () => this._togglePause(),
        onMute: () => this._toggleMute(),
      }
    );

    this._bindUIEvents();
    this._syncMuteUI();

    window.__GAME_DEBUG__ = () => ({
      state: this.state,
      phase: this.phase,
      endlessMode: this.endlessMode,
      runTime: Number(this.runTime.toFixed(2)),
      hp: this.player.hp,
      score: this.score,
      combo: this.combo,
      superCharges: this.player.superCharges,
      uvMode: this.world.isUvMode,
      bossActive: this.orbs.bossActive,
      bossHp: this.orbs.bossHp,
      bossStage: this.orbs.bossStage,
      activeOrbs: this.orbs.getActiveOrbCount(),
      activeProjectiles: this.projectiles.items.filter((p) => p.active).length,
      activeParticles: this.particles.getActiveCount(),
      playerPos: {
        x: Number(this.player.pos.x.toFixed(2)),
        y: Number(this.player.pos.y.toFixed(2)),
        z: Number(this.player.pos.z.toFixed(2)),
      },
      parryCooldown: Number(this.player.parryCooldown.toFixed(2)),
      parriesLanded: this.parriesLanded,
      orbsShattered: this.orbsShattered,
      fps: Math.round(this.engine.currentFps),
      drawCalls: this.engine.renderer.info.render.calls,
      bloomEnabled: this.engine.bloomEnabled,
      nearestThreat: (() => {
        let best = null;
        let bestD = Infinity;
        for (const p of this.projectiles.items) {
          if (p.active && p.state === 'INCOMING') {
            const d = Math.hypot(p.pos.x - this.player.pos.x, p.pos.z - this.player.pos.z);
            if (d < bestD) {
              bestD = d;
              best = { type: p.type, dist: Number(d.toFixed(2)), x: Number(p.pos.x.toFixed(2)) };
            }
          }
        }
        return best;
      })(),
    });

    // Request synchronous single-frame capture inside render loop (keeps preserveDrawingBuffer: false!)
    window.__CAPTURE_CANVAS__ = () =>
      new Promise((resolve) => {
        this._captureResolve = resolve;
      });

    this.engine.updateCamera(0.016, this.player.pos, true, 0);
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

    this.btnEndless.addEventListener('click', () => {
      this.audio.unlockNow();
      this.audio.playUI();
      this.startEndlessFromVictory();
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

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        this.audio.setTabPaused(false);
      }
    });

    window.addEventListener('keydown', (e) => {
      if ((this.state === 'GAME_OVER' || this.state === 'VICTORY') && (e.code === 'Space' || e.code === 'Enter')) {
        if (performance.now() - this.endTimestamp > 600) {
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
    this._rafId = requestAnimationFrame((t) => this._onFrame(t, true));
    this._fallbackTimer = setTimeout(() => this._onFrame(performance.now(), false), 40);
  }

  _onFrame(now, isRealRaf) {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (this._fallbackTimer !== null) {
      clearTimeout(this._fallbackTimer);
      this._fallbackTimer = null;
    }
    this._loop(now, isRealRaf);
    this._scheduleNextFrame();
  }

  _syncMuteUI() {
    this.btnMute.textContent = this.audio.isMuted ? 'X' : '♪';
  }

  _toggleMute() {
    this.audio.unlockNow();
    this.audio.toggleMute();
    this._syncMuteUI();
  }

  _togglePause() {
    if (this.state === 'PLAYING') this.pauseGame();
    else if (this.state === 'PAUSED') this.resumeGame();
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
    this.endOverlay.classList.add('hidden');
    this.hudTop.classList.remove('hidden');
    this.input.syncTouchVisibility();
    this.audio.setTabPaused(false);
    this.audio.startBGM(false);
    this._syncHUD();
  }

  startEndlessFromVictory() {
    this.endlessMode = true;
    this.phase = 4;
    this.phaseTime = 0;
    this.state = 'PLAYING';
    this.endOverlay.classList.add('hidden');
    this.hudTop.classList.remove('hidden');
    this.orbs.spawnAllOrbs();
    this.world.setUvMode(true);
    this.engine.setUvBloom(true);
    this.audio.startBGM(true);
    this.input.syncTouchVisibility();
    this._syncHUD();
  }

  resetRunState() {
    this.runTime = 0;
    this.phaseTime = 0;
    this.accumulator = 0;
    this.phase = 1;
    this.endlessMode = false;
    this.phase2Parries = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.parriesLanded = 0;
    this.perfectParries = 0;
    this.orbsShattered = 0;
    this.hitsTaken = 0;
    this.comboTimer = 0;
    this.spawnCooldown = 0.7;
    this.pendingShot = null;
    this.firstShotDone = false;
    this.timeScale = 1.0;
    this.slowMoTimer = 0;
    this.hitstopTimer = 0;

    this.player.reset();
    this.projectiles.reset();
    this.orbs.reset();
    this.orbs.spawnAllOrbs();
    this.particles.reset();
    this.pops.reset();
    this.world.reset();
    this.engine.resetJuice();
    this.input.reset();
    this.bossBarWrap.classList.add('hidden');
    this._hudCache.phase = '';
    this._hudCache.hearts = '';
    this._hudCache.score = '';
  }

  _handleParryPress() {
    if (this.player.triggerParry()) {
      this.audio.playParrySwing();
      this.engine.pulseFov(-1.5);
    }
  }

  _triggerSuperSmash() {
    if (!this.player.consumeSuper()) return;
    this.audio.playSuperSmash();
    this.engine.triggerMatrixCamera(this.player.pos.x);
    this.engine.addShake(0.5);
    this.particles.emitRing(this.player.pos, CONFIG.COLORS.GOLD, 7.5, 0.42);
    this.particles.emitBurst(this.player.pos, CONFIG.COLORS.GOLD, 30, 10);
    this.pops.spawn(this.player.pos, 'SUPER!', '#ffd166', this.engine.camera, this.engine.width, this.engine.height);

    // Clear all incoming projectiles & damage Boss / shatter 1 Orb!
    for (let i = 0; i < this.projectiles.items.length; i++) {
      const p = this.projectiles.items[i];
      if (p.active && p.state === 'INCOMING') {
        this.particles.emitBurst(p.pos, CONFIG.COLORS.CYAN, 10, 6);
        this.projectiles.deactivate(p);
      }
    }

    if (this.orbs.bossActive) {
      this.score += CONFIG.SCORE.SUPER_SMASH;
      const defeated = this.orbs.damageBoss(34);
      this.world.setBossVisible(!defeated, this.orbs.bossHp);
      this.particles.emitBurst(this.orbs.bossPos, CONFIG.COLORS.GOLD, 35, 10);
      if (defeated) this._onBossDefeated();
    } else {
      for (let i = 0; i < this.orbs.orbs.length; i++) {
        const o = this.orbs.orbs[i];
        if (o.active) {
          o.active = false;
          o.group.visible = false;
          this.orbsShattered += 1;
          this.score += CONFIG.SCORE.ORB_SHATTER * this.getMultiplier();
          this.particles.emitBurst(o.pos, o.color, 24, 8);
          break;
        }
      }
    }
    this._syncHUD();
  }

  _enterPhase2() {
    this.phase = 2;
    this.phaseTime = 0;
    this.phase2Parries = 0;
    this.world.setUvMode(true);
    this.engine.setUvBloom(true);
    this.audio.playPowerCut();
    this.audio.setTenseBGM(true);
    this.engine.addShake(0.4);
    this.pops.spawn(this.player.pos, 'BLACKOUT!', '#00f0ff', this.engine.camera, this.engine.width, this.engine.height);
    this._syncHUD();
  }

  _enterPhase3Boss() {
    this.phase = 3;
    this.phaseTime = 0;
    this.world.setUvMode(false);
    this.engine.setUvBloom(false);
    this.orbs.startBoss();
    this.world.setBossVisible(true, 100);
    this.bossBarWrap.classList.remove('hidden');
    this.audio.playBossAlert();
    this.audio.setTenseBGM(true);
    this.engine.addShake(0.5);
    this.pops.spawn(this.orbs.bossPos, 'BOSS!', '#ff2a55', this.engine.camera, this.engine.width, this.engine.height);
    this._syncHUD();
  }

  _onBossDefeated() {
    this.bossBarWrap.classList.add('hidden');
    this.world.setBossVisible(false, 0);
    this.particles.emitVictoryConfetti(this.orbs.bossPos);
    this.audio.playBossDefeat();
    this.audio.playVictory();
    this.score += CONFIG.SCORE.VICTORY_BONUS;

    if (this.endlessMode) {
      this.player.healOne();
      this.orbs.spawnAllOrbs();
      this.phase += 1;
      this.pops.spawn(this.orbs.bossPos, 'KO!', '#ffd166', this.engine.camera, this.engine.width, this.engine.height);
      this._syncHUD();
      return;
    }

    // REAL VICTORY FINALE!
    this.state = 'VICTORY';
    this.endTimestamp = performance.now();
    this.audio.stopBGM();
    this._showEndScreen(true);
  }

  _updatePhaseProgression(dt) {
    this.runTime += dt;
    this.phaseTime += dt;

    if (this.phase === 1) {
      // Phase 1 completes when all 4 Distraction Orbs are smashed OR 26s survival
      if (this.orbs.getActiveOrbCount() === 0 || this.phaseTime >= 26) {
        this._enterPhase2();
      }
    } else if (this.phase === 2) {
      // Phase 2 completes after 6 parries OR 24s survival
      if (this.phase2Parries >= 6 || this.phaseTime >= 24) {
        this._enterPhase3Boss();
      }
    } else if (this.endlessMode && !this.orbs.bossActive && this.phaseTime >= 22) {
      this.phaseTime = 0;
      this.orbs.startBoss();
      this.world.setBossVisible(true, 100);
      this.bossBarWrap.classList.remove('hidden');
      this.audio.playBossAlert();
    }

    // Attack Queue with 0.35s Mummy Wind-Up Telegraph
    if (this.pendingShot) {
      this.pendingShot.timer -= dt;
      if (this.pendingShot.timer <= 0) {
        this._executeShot(this.pendingShot.type);
        this.pendingShot = null;
      }
    } else {
      this.spawnCooldown -= dt;
      if (this.spawnCooldown <= 0) {
        this._queueNextShot();
        const interval =
          this.phase === 3
            ? Math.max(0.62, 1.05 - (this.orbs.bossStage - 1) * 0.16)
            : this.phase >= 4
            ? 0.62
            : this.phase === 2
            ? 0.92
            : 1.15;
        this.spawnCooldown = interval;
      }
    }
  }

  _queueNextShot() {
    let type = 'chappal';
    if (!this.firstShotDone) {
      this.firstShotDone = true;
      type = 'chappal';
    } else if (this.phase === 1) {
      type = Math.random() < 0.7 ? 'chappal' : 'tiffin';
    } else if (this.phase === 2) {
      const r = Math.random();
      if (r < 0.34) type = 'sweep'; // Unparryable low Belan sweep -> JUMP!
      else if (r < 0.72) type = 'chappal';
      else type = 'tiffin';
    } else if (this.phase === 3) {
      const st = this.orbs.bossStage;
      const r = Math.random();
      if (st === 1) type = r < 0.65 ? 'golden' : 'tiffin';
      else if (st === 2) type = r < 0.35 ? 'sweep' : r < 0.8 ? 'golden' : 'tiffin';
      else type = r < 0.40 ? 'sweep' : 'golden';
    } else {
      const r = Math.random();
      type = r < 0.35 ? 'sweep' : r < 0.72 ? 'golden' : 'tiffin';
    }

    const teleColor =
      type === 'sweep'
        ? CONFIG.COLORS.DANGER_RED
        : type === 'golden'
        ? CONFIG.COLORS.GOLD
        : CONFIG.COLORS.CYAN;
    this.world.startMummyTelegraph(teleColor);
    this.pendingShot = { type, timer: 0.35 };
  }

  _executeShot(type) {
    this.world.triggerMummyThrow();
    this.world.getMummyLaunchPos(this._launchPos);
    const speedMult = this.phase >= 4 ? 1.32 : this.phase === 3 ? 1.18 : this.phase === 2 ? 1.1 : 1.0;

    if (type === 'sweep') {
      this._targetPos.set(this.player.pos.x, 0.32, this.player.pos.z);
      this.projectiles.spawnProjectile('sweep', this._launchPos, this._targetPos, 11.2 * speedMult);
    } else {
      this._targetPos.set(
        this.player.pos.x + (Math.random() - 0.5) * 0.9,
        1.05,
        this.player.pos.z
      );
      const baseSpeed = type === 'golden' ? 13.5 : type === 'tiffin' ? 10.8 : 11.2;
      this.projectiles.spawnProjectile(type, this._launchPos, this._targetPos, baseSpeed * speedMult);
    }
  }

  _onParryProjectile(proj, isPerfect) {
    this.player.markParrySuccess(isPerfect);
    this.parriesLanded += 1;
    if (isPerfect) this.perfectParries += 1;
    if (this.phase === 2) this.phase2Parries += 1;

    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboTimer = CONFIG.SCORE.COMBO_DECAY;

    if (this.combo > 0 && this.combo % 10 === 0) {
      this.player.healOne();
    }

    const uvMult = this.world.isUvMode ? 2 : 1;
    const basePts = isPerfect ? CONFIG.SCORE.PERFECT_PARRY : CONFIG.SCORE.STANDARD_PARRY;
    this.score += basePts * this.getMultiplier() * uvMult;

    this.audio.playParryHit(isPerfect);
    this.particles.emitBurst(
      proj.pos,
      isPerfect ? CONFIG.COLORS.LIME : CONFIG.COLORS.GOLD,
      isPerfect ? 20 : 12,
      isPerfect ? 8.5 : 6
    );
    this.particles.emitRing(
      proj.pos,
      isPerfect ? CONFIG.COLORS.CYAN : CONFIG.COLORS.GOLD,
      isPerfect ? 5.0 : 3.2
    );

    this.pops.spawn(
      proj.pos,
      isPerfect ? 'PERFECT!' : 'PARRY!',
      isPerfect ? '#b5ff00' : '#00f0ff',
      this.engine.camera,
      this.engine.width,
      this.engine.height
    );

    if (isPerfect) {
      this.hitstopTimer = CONFIG.COMBAT.HITSTOP_DURATION;
      this.slowMoTimer = CONFIG.COMBAT.SLOWMO_DURATION;
      this.timeScale = CONFIG.COMBAT.SLOWMO_SCALE;
      this.engine.triggerMatrixCamera(this.player.pos.x);
      this.engine.addShake(0.32);
    } else {
      this.hitstopTimer = 0.03;
      this.engine.addShake(0.15);
    }

    // Aimed directional deflection!
    this.player.getAimDirection(this._aimOut);
    this.orbs.computeDeflectDir(proj.pos, this._aimOut, this._aimOut);
    this.projectiles.deflectAlongDir(proj, this._aimOut, isPerfect);
    this._syncHUD();
  }

  _onDeflectedFlight(proj, pool) {
    const res = this.orbs.checkDeflectedHit(proj, this.world.mummyX);
    if (!res) return;

    const uvMult = this.world.isUvMode ? 2 : 1;
    if (res.hit === 'BOSS') {
      const dmg = proj.type === 'golden' ? 20 : 14;
      this.score += CONFIG.SCORE.BOSS_HIT * this.getMultiplier() * uvMult;
      const defeated = this.orbs.damageBoss(dmg);
      this.world.setBossVisible(!defeated, this.orbs.bossHp);
      this.particles.emitBurst(this.orbs.bossPos, CONFIG.COLORS.DANGER_RED, 24, 8.5);
      this.pops.spawn(this.orbs.bossPos, 'HIT!', '#ff2a55', this.engine.camera, this.engine.width, this.engine.height);
      this.engine.addShake(0.38);
      if (defeated) this._onBossDefeated();
    } else if (res.hit === 'ORB') {
      this.orbsShattered += 1;
      this.score += CONFIG.SCORE.ORB_SHATTER * this.getMultiplier() * uvMult;
      this.comboTimer = CONFIG.SCORE.COMBO_DECAY;
      this.audio.playOrbShatter();
      this.particles.emitBurst(res.orb.pos, res.orb.color, 22, 8);
      this.particles.emitRing(res.orb.pos, res.orb.color, 4.0);
      this.pops.spawn(res.orb.pos, 'SMASH!', '#00f0ff', this.engine.camera, this.engine.width, this.engine.height);
      this.engine.addShake(0.25);
    } else if (res.hit === 'MUMMY') {
      this.score += 200 * this.getMultiplier() * uvMult;
      this.particles.emitBurst(proj.pos, CONFIG.COLORS.GOLD, 12, 5.5);
      this.pops.spawn(proj.pos, 'STUN!', '#ffd166', this.engine.camera, this.engine.width, this.engine.height);
      this.engine.addShake(0.18);
    }

    pool.deactivate(proj);
    this._syncHUD();
  }

  _onPlayerHit(proj) {
    this.hitsTaken += 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.audio.playPlayerHit();
    this.audio.playBeepCensor();
    this.particles.emitBurst(this.player.pos, CONFIG.COLORS.DANGER_RED, 18, 7);
    this.pops.spawn(
      this.player.pos,
      proj?.type === 'sweep' ? 'JUMP!' : 'OUCH!',
      '#ff2a55',
      this.engine.camera,
      this.engine.width,
      this.engine.height
    );
    this.engine.addShake(0.5);
    this._syncHUD();

    if (this.player.hp <= 0) {
      this.state = 'GAME_OVER';
      this.endTimestamp = performance.now();
      this.audio.stopBGM();
      this.audio.playGameOver();
      this._showEndScreen(false);
    }
  }

  _computeRank() {
    if (this.hitsTaken === 0 && this.perfectParries >= 4) return 'S';
    if (this.score >= 8000 || this.hitsTaken <= 1) return 'A';
    return 'B';
  }

  _showEndScreen(isVictory) {
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      localStorage.setItem('mkc_best_score', String(this.bestScore));
    }
    this.endTitleEl.textContent = isVictory ? 'VICTORY' : 'GAME OVER';
    this.endTitleEl.style.color = isVictory ? '#ffd166' : '#ff2a55';
    this.endSubEl.textContent = isVictory ? 'REPORT CARD REJECTED' : 'MUMMY WINS';
    this.endScoreEl.textContent = this.score.toLocaleString();
    this.endRankEl.textContent = isVictory ? `RANK ${this._computeRank()}` : `BEST ${this.bestScore.toLocaleString()}`;
    this.btnEndless.classList.toggle('hidden', !isVictory);

    this.bossBarWrap.classList.add('hidden');
    this.endOverlay.classList.remove('hidden');
    this.input.syncTouchVisibility();
    this.input.reset();
  }

  _syncHUD() {
    const filled = '♥ '.repeat(this.player.hp).trim();
    const empty = '♡ '.repeat(Math.max(0, CONFIG.PLAYER.MAX_HP - this.player.hp)).trim();
    const heartsStr = `${filled}${filled && empty ? ' ' : ''}${empty}`;
    if (heartsStr !== this._hudCache.hearts) {
      this._hudCache.hearts = heartsStr;
      this.hudHearts.textContent = heartsStr;
    }

    const phaseStr = this.orbs.bossActive
      ? 'BOSS'
      : this.endlessMode
      ? `ENDLESS ${this.phase - 3}`
      : `PHASE ${this.phase}`;
    if (phaseStr !== this._hudCache.phase) {
      this._hudCache.phase = phaseStr;
      this.hudPhase.textContent = phaseStr;
    }

    const scoreStr = this.score.toLocaleString();
    if (scoreStr !== this._hudCache.score) {
      this._hudCache.score = scoreStr;
      this.hudScore.textContent = scoreStr;
    }

    const mult = this.getMultiplier();
    const comboVis = mult > 1;
    if (comboVis !== this._hudCache.comboVisible) {
      this._hudCache.comboVisible = comboVis;
      this.hudCombo.classList.toggle('hidden', !comboVis);
    }
    const comboStr = `x${mult}`;
    if (comboVis && comboStr !== this._hudCache.combo) {
      this._hudCache.combo = comboStr;
      this.hudCombo.textContent = comboStr;
    }

    const superPct = Math.round((this.player.superCharges / CONFIG.COMBAT.SUPER_CHARGES_NEEDED) * 100);
    if (superPct !== this._hudCache.superPct) {
      this._hudCache.superPct = superPct;
      this.superFill.style.width = `${superPct}%`;
    }

    const superReady = this.player.superCharges >= CONFIG.COMBAT.SUPER_CHARGES_NEEDED;
    if (superReady !== this._hudCache.superReady) {
      this._hudCache.superReady = superReady;
      this.btnTouchSuper.classList.toggle('hidden', !superReady);
    }

    if (this.orbs.bossActive && this.orbs.bossHp !== this._hudCache.bossPct) {
      this._hudCache.bossPct = this.orbs.bossHp;
      this.bossFill.style.width = `${this.orbs.bossHp}%`;
    }
  }

  _loop(now, isRealRaf = true) {
    if (this.engine.isHidden) {
      this.lastTime = now;
      return;
    }

    const rawDt = Math.min(CONFIG.MAX_RAW_DT, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += rawDt;
    this.engine.monitorFps(rawDt, isRealRaf);

    if (this.state === 'PLAYING') {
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
          this._updatePhaseProgression(CONFIG.FIXED_DT);
          this.player.step(CONFIG.FIXED_DT, mv.x, mv.z, this.world.isUvMode);
          this.orbs.update(CONFIG.FIXED_DT, this.elapsed);
          this.particles.update(CONFIG.FIXED_DT);
          this.projectiles.step(CONFIG.FIXED_DT, this.player, {
            onParryProjectile: (p, perf) => this._onParryProjectile(p, perf),
            onDeflectedFlight: (p, pool) => this._onDeflectedFlight(p, pool),
            onPlayerHit: (p) => this._onPlayerHit(p),
            onBounce: (pos) => {
              this.audio.playBounce();
              this.particles.emitBurst(pos, 0xdbe4ee, 6, 3.8);
            },
          });
          this.accumulator -= CONFIG.FIXED_DT;
          substeps++;
        }
        if (substeps >= CONFIG.MAX_SUBSTEPS) this.accumulator %= CONFIG.FIXED_DT;
      }
    } else {
      this.particles.update(rawDt);
    }

    const fanBoost = this.orbs.bossActive ? 2.2 : 1.0;
    const mummySpeed = this.phase >= 3 ? 4.2 : this.phase === 2 ? 3.2 : 2.4;
    this.world.update(rawDt, this.elapsed, fanBoost, this.player.pos, mummySpeed);
    this.engine.updateCamera(rawDt, this.player.pos, this.state === 'TITLE', this.elapsed);
    this.engine.render();

    if (this._captureResolve) {
      const resolve = this._captureResolve;
      this._captureResolve = null;
      const tmp = document.createElement('canvas');
      tmp.width = 480;
      tmp.height = Math.round((480 * this.canvas.height) / Math.max(1, this.canvas.width));
      tmp.getContext('2d').drawImage(this.canvas, 0, 0, tmp.width, tmp.height);
      resolve(tmp.toDataURL('image/jpeg', 0.78));
    }
  }
}

new GameApp();
