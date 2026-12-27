import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/**
 * Studio-Grade WebGL Engine:
 * - RoomEnvironment + PMREMGenerator IBL reflections
 * - EffectComposer + RenderPass + UnrealBloomPass + OutputPass
 * - ACESFilmicToneMapping & PCFSoftShadowMap
 * - Matrix Camera Juice (FOV zoom + Dutch tilt + trauma shake)
 */
export class Engine {
  constructor(canvas, onVisibilityPause) {
    this.canvas = canvas;
    this.onVisibilityPause = onVisibilityPause;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x2b1d3a);
    this.scene.fog = new THREE.Fog(0x2b1d3a, 18, 44);

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.aspect = this.width / Math.max(1, this.height);

    this.camera = new THREE.PerspectiveCamera(46, this.aspect, 0.1, 80);
    this.baseCamPos = new THREE.Vector3(0, 9.2, 11.2);
    this.baseCamLook = new THREE.Vector3(0, 0.8, -0.8);
    this.baseFov = 46;
    this.fovOffset = 0;
    this.dutchAngle = 0;
    this.matrixTiltTarget = 0;

    // Camera juice state
    this.shakeTrauma = 0;
    this.camOffset = new THREE.Vector3();
    this.lookTarget = new THREE.Vector3();

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setPixelRatio(this._getSafeDpr());
    this.renderer.setSize(this.width, this.height, false);

    // Image-Based Lighting (IBL) via RoomEnvironment + PMREMGenerator
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();

    // Post-Processing Pipeline: RenderPass -> UnrealBloomPass -> OutputPass
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(this._getSafeDpr());
    this.composer.setSize(this.width, this.height);

    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(this.width, this.height),
      0.26, // crisp controlled strength
      0.30, // tight radius
      1.02  // HDR threshold > 1.0 so ONLY emissive neon/FX bloom, never floor/walls!
    );
    this.composer.addPass(this.bloomPass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);

    this.baseBloomStrength = 0.26;
    this.bloomBoost = 0;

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
    const rawDpr = window.devicePixelRatio || 1;
    const area = this.width * this.height;
    return area > 1300000 ? Math.min(rawDpr, 1.25) : Math.min(rawDpr, 2);
  }

  _updateCameraLayout() {
    this.aspect = this.width / Math.max(1, this.height);
    if (this.aspect < 0.85) {
      this.baseFov = 57;
      this.baseCamPos.set(0, 11.2, 13.4);
      this.baseCamLook.set(0, 0.35, -0.35);
    } else if (this.aspect < 1.25) {
      this.baseFov = 49;
      this.baseCamPos.set(0, 9.8, 12.0);
      this.baseCamLook.set(0, 0.6, -0.6);
    } else {
      this.baseFov = 45;
      this.baseCamPos.set(0, 9.0, 11.0);
      this.baseCamLook.set(0, 0.85, -0.85);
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

  addShake(amount) {
    this.shakeTrauma = Math.min(1.0, this.shakeTrauma + amount);
  }

  pulseFov(deltaFov) {
    this.fovOffset = deltaFov;
  }

  triggerMatrixCamera(playerX) {
    this.fovOffset = -6.8;
    this.matrixTiltTarget = (playerX >= 0 ? -1 : 1) * 0.068; // Snappy Dutch tilt!
    this.bloomBoost = 0.24;
  }

  setUvBloom(isUvMode) {
    this.baseBloomStrength = isUvMode ? 0.56 : 0.26;
    this.scene.environmentIntensity = isUvMode ? 0.06 : 0.42;
  }

  updateCamera(rawDt, playerX, isTitleMode, elapsedTime) {
    const smoothFast = 1 - Math.exp(-9 * rawDt);

    this.fovOffset = THREE.MathUtils.lerp(this.fovOffset, 0, smoothFast);
    if (Math.abs(this.camera.fov - (this.baseFov + this.fovOffset)) > 0.01) {
      this.camera.fov = this.baseFov + this.fovOffset;
      this.camera.updateProjectionMatrix();
    }

    this.matrixTiltTarget = THREE.MathUtils.lerp(this.matrixTiltTarget, 0, 1 - Math.exp(-6 * rawDt));
    this.dutchAngle = THREE.MathUtils.lerp(this.dutchAngle, this.matrixTiltTarget, smoothFast);

    this.bloomBoost = THREE.MathUtils.lerp(this.bloomBoost, 0, 1 - Math.exp(-7 * rawDt));
    this.bloomPass.strength = this.baseBloomStrength + this.bloomBoost;

    this.shakeTrauma = Math.max(0, this.shakeTrauma - rawDt * 2.6);
    const shakeMag = this.shakeTrauma * this.shakeTrauma * 0.42;
    const sx = (Math.random() - 0.5) * 2 * shakeMag;
    const sy = (Math.random() - 0.5) * 2 * shakeMag;

    if (isTitleMode) {
      const swayX = Math.sin(elapsedTime * 0.45) * 1.45;
      const swayZ = Math.cos(elapsedTime * 0.35) * 0.65;
      this.camOffset.set(
        this.baseCamPos.x + swayX,
        this.baseCamPos.y + 0.3,
        this.baseCamPos.z + swayZ
      );
      this.lookTarget.set(0, 1.15, -1.35);
    } else {
      const followX = THREE.MathUtils.clamp(playerX * 0.2, -1.3, 1.3);
      this.camOffset.set(
        THREE.MathUtils.lerp(this.camera.position.x, this.baseCamPos.x + followX, 1 - Math.exp(-6.5 * rawDt)),
        this.baseCamPos.y,
        this.baseCamPos.z
      );
      this.lookTarget.set(followX * 0.55, this.baseCamLook.y, this.baseCamLook.z);
    }

    this.camera.position.set(this.camOffset.x + sx, this.camOffset.y + sy, this.camOffset.z);
    this.camera.lookAt(this.lookTarget);
    if (Math.abs(this.dutchAngle) > 0.001) {
      this.camera.rotateZ(this.dutchAngle);
    }
  }

  render() {
    this.composer.render();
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
