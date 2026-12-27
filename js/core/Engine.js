import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/**
 * High-Performance 60 FPS Over-The-Shoulder Action Engine:
 * - preserveDrawingBuffer: false + high-performance + mobile DPR cap (<= 1.25)
 * - RoomEnvironment IBL + EffectComposer UnrealBloomPass + OutputPass
 * - Dynamic Auto-Quality: disables bloom & lowers DPR to 1.0 if mobile FPS < 45 for > 1s
 * - Zero-GC pre-allocated camera scratch vectors
 */
export class Engine {
  constructor(canvas, onVisibilityPause) {
    this.canvas = canvas;
    this.onVisibilityPause = onVisibilityPause;

    this.isMobile =
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth <= 900;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1b1429);
    this.scene.fog = new THREE.Fog(0x1b1429, 16, 42);

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.aspect = this.width / Math.max(1, this.height);

    this.baseFov = 62;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, this.aspect, 0.1, 75);
    this.fovOffset = 0;
    this.dutchAngle = 0;
    this.matrixTiltTarget = 0;
    this.shakeTrauma = 0;

    // Pre-allocated zero-GC scratch vectors
    this._camTarget = new THREE.Vector3(1.05, 2.55, 6.65);
    this._lookTarget = new THREE.Vector3(0, 1.55, -5.0);
    this._curCam = new THREE.Vector3(1.05, 2.55, 6.65);
    this._curLook = new THREE.Vector3(0, 1.55, -5.0);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isMobile,
      alpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.dprCap = this.isMobile ? 1.25 : 1.75;
    this.renderer.setPixelRatio(this._getSafeDpr());
    this.renderer.setSize(this.width, this.height, false);

    // Image-Based Lighting (IBL) via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.45;
    pmrem.dispose();

    // Post-Processing Pipeline (disableable dynamically for 60 FPS mobile guarantee)
    this.bloomEnabled = true;
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(this._getSafeDpr());
    this.composer.setSize(this.width, this.height);

    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(this.width, this.height),
      0.24,
      0.28,
      1.04
    );
    this.composer.addPass(this.bloomPass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);

    this.baseBloomStrength = 0.24;
    this.bloomBoost = 0;

    // Rolling FPS monitor for dynamic auto-quality
    this.fpsFrames = 0;
    this.fpsAccum = 0;
    this.lowFpsStreak = 0;
    this.currentFps = 60;

    this.isHidden = false;
    this._onResize = this._handleResize.bind(this);
    this._onVisibility = this._handleVisibilityChange.bind(this);
    this._onBlur = this._handleBlur.bind(this);

    window.addEventListener('resize', this._onResize);
    document.addEventListener('visibilitychange', this._onVisibility);
    window.addEventListener('blur', this._onBlur);

    this._updateCameraLayout();
  }

  _getSafeDpr() {
    return Math.min(window.devicePixelRatio || 1, this.dprCap);
  }

  _updateCameraLayout() {
    this.aspect = this.width / Math.max(1, this.height);
    if (this.aspect < 0.85) {
      this.baseFov = 68;
    } else if (this.aspect < 1.25) {
      this.baseFov = 64;
    } else {
      this.baseFov = 62;
    }
    this.camera.aspect = this.aspect;
    this.camera.fov = this.baseFov + this.fovOffset;
    this.camera.updateProjectionMatrix();
  }

  _handleResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    const dpr = this._getSafeDpr();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.width, this.height, false);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(this.width, this.height);
    this._updateCameraLayout();
  }

  _handleVisibilityChange() {
    this.isHidden = document.hidden;
    if (this.isHidden && typeof this.onVisibilityPause === 'function') {
      this.onVisibilityPause();
    }
  }

  _handleBlur() {
    if (typeof this.onVisibilityPause === 'function') {
      this.onVisibilityPause();
    }
  }

  monitorFps(rawDt, isRealRaf = true) {
    if (!isRealRaf || rawDt <= 0 || rawDt > 0.2) return;
    this.fpsFrames += 1;
    this.fpsAccum += rawDt;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = this.fpsFrames / this.fpsAccum;
      this.fpsFrames = 0;
      this.fpsAccum = 0;
      if (this.isMobile && this.bloomEnabled) {
        if (this.currentFps < 45) {
          this.lowFpsStreak += 0.5;
          if (this.lowFpsStreak >= 1.0) {
            this.bloomEnabled = false;
            this.dprCap = 1.0;
            this._handleResize();
          }
        } else {
          this.lowFpsStreak = 0;
        }
      }
    }
  }

  addShake(amount) {
    this.shakeTrauma = Math.min(1.0, this.shakeTrauma + amount);
  }

  pulseFov(deltaFov) {
    this.fovOffset = deltaFov;
  }

  triggerMatrixCamera(playerX) {
    this.fovOffset = -6.5;
    this.matrixTiltTarget = (playerX >= 0 ? -1 : 1) * 0.055;
    this.bloomBoost = 0.24;
  }

  setUvBloom(isUvMode) {
    this.baseBloomStrength = isUvMode ? 0.52 : 0.24;
    this.scene.environmentIntensity = isUvMode ? 0.06 : 0.45;
  }

  updateCamera(rawDt, playerPos, isTitleMode, elapsedTime) {
    const smoothFast = 1 - Math.exp(-10 * rawDt);

    this.fovOffset = THREE.MathUtils.lerp(this.fovOffset, 0, smoothFast);
    if (Math.abs(this.camera.fov - (this.baseFov + this.fovOffset)) > 0.02) {
      this.camera.fov = this.baseFov + this.fovOffset;
      this.camera.updateProjectionMatrix();
    }

    this.matrixTiltTarget = THREE.MathUtils.lerp(this.matrixTiltTarget, 0, 1 - Math.exp(-6 * rawDt));
    this.dutchAngle = THREE.MathUtils.lerp(this.dutchAngle, this.matrixTiltTarget, smoothFast);

    this.bloomBoost = THREE.MathUtils.lerp(this.bloomBoost, 0, 1 - Math.exp(-7 * rawDt));
    this.bloomPass.strength = this.baseBloomStrength + this.bloomBoost;

    this.shakeTrauma = Math.max(0, this.shakeTrauma - rawDt * 2.8);
    const shakeMag = this.shakeTrauma * this.shakeTrauma * 0.35;
    const sx = (Math.random() - 0.5) * 2 * shakeMag;
    const sy = (Math.random() - 0.5) * 2 * shakeMag;

    if (isTitleMode) {
      this._camTarget.set(
        Math.sin(elapsedTime * 0.42) * 2.4,
        3.2,
        6.2 + Math.cos(elapsedTime * 0.35) * 0.8
      );
      this._lookTarget.set(0, 1.5, -4.5);
    } else {
      // Over-The-Shoulder 3D Action Camera (low behind Chintu's right shoulder, slight upward tilt)
      const shoulderOffset = this.aspect < 0.85 ? 0.75 : 1.05;
      const distBack = this.aspect < 0.85 ? 5.1 : 4.25;
      this._camTarget.set(
        playerPos.x * 0.78 + shoulderOffset,
        2.55 + playerPos.y * 0.45,
        playerPos.z + distBack
      );
      this._lookTarget.set(
        playerPos.x * 0.48,
        1.58 + playerPos.y * 0.2,
        -5.2
      );
    }

    const followAlpha = 1 - Math.exp(-9 * rawDt);
    this._curCam.lerp(this._camTarget, followAlpha);
    this._curLook.lerp(this._lookTarget, followAlpha);

    this.camera.position.set(this._curCam.x + sx, this._curCam.y + sy, this._curCam.z);
    this.camera.lookAt(this._curLook);
    if (Math.abs(this.dutchAngle) > 0.001) {
      this.camera.rotateZ(this.dutchAngle);
    }
  }

  render() {
    if (this.bloomEnabled) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  resetJuice() {
    this.shakeTrauma = 0;
    this.fovOffset = 0;
    this.dutchAngle = 0;
    this.matrixTiltTarget = 0;
    this.bloomBoost = 0;
    this.setUvBloom(false);
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
  }

  destroy() {
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibility);
    window.removeEventListener('blur', this._onBlur);
    this.composer.dispose();
    this.envRT?.dispose();
    this.renderer.dispose();
  }
}
