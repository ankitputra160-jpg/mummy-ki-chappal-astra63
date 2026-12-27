import * as THREE from 'three';

/**
 * Core WebGL Engine:
 * - ACESFilmicToneMapping & PCFSoftShadowMap
 * - DPR capped at 2 for crisp 60 FPS mobile performance
 * - Responsive camera framing for Desktop (1280x720), Mobile Portrait (390x844), & Landscape
 * - Tab-blur / visibilitychange auto-pause guard
 */
export class Engine {
  constructor(canvas, onVisibilityPause) {
    this.canvas = canvas;
    this.onVisibilityPause = onVisibilityPause;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x2b1d3a);
    this.scene.fog = new THREE.Fog(0x2b1d3a, 18, 42);

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.aspect = this.width / Math.max(1, this.height);

    this.camera = new THREE.PerspectiveCamera(46, this.aspect, 0.1, 80);
    this.baseCamPos = new THREE.Vector3(0, 9.2, 11.2);
    this.baseCamLook = new THREE.Vector3(0, 0.8, -0.8);
    this.baseFov = 46;
    this.fovOffset = 0;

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
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setPixelRatio(this._getSafeDpr());
    this.renderer.setSize(this.width, this.height, false);

    this.isHidden = false;
    this._onResize = this._handleResize.bind(this);
    this._onVisibility = this._handleVisibilityChange.bind(this);
    this._onBlur = this._handleBlur.bind(this);

    window.addEventListener('resize', this._onResize);
    document.addEventListener('visibilitychange', this._onVisibility);
    window.addEventListener('blur', this._onBlur);

    this._updateCameraLayout();
  }

  _updateCameraLayout() {
    this.aspect = this.width / Math.max(1, this.height);
    if (this.aspect < 0.85) {
      // Mobile portrait: widen FOV & pull back so all X lanes stay above touch controls
      this.baseFov = 58;
      this.baseCamPos.set(0, 11.4, 13.6);
      this.baseCamLook.set(0, 0.3, -0.2);
    } else if (this.aspect < 1.25) {
      // Tablet / square
      this.baseFov = 50;
      this.baseCamPos.set(0, 10.0, 12.2);
      this.baseCamLook.set(0, 0.6, -0.6);
    } else {
      // Desktop / landscape
      this.baseFov = 46;
      this.baseCamPos.set(0, 9.2, 11.2);
      this.baseCamLook.set(0, 0.8, -0.8);
    }
    this.camera.aspect = this.aspect;
    this.camera.fov = this.baseFov + this.fovOffset;
    this.camera.updateProjectionMatrix();
  }

  _getSafeDpr() {
    const rawDpr = window.devicePixelRatio || 1;
    const area = this.width * this.height;
    return area > 1300000 ? Math.min(rawDpr, 1.25) : Math.min(rawDpr, 2);
  }

  _handleResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.renderer.setPixelRatio(this._getSafeDpr());
    this.renderer.setSize(this.width, this.height, false);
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

  updateCamera(rawDt, playerX, isTitleMode, elapsedTime) {
    // Smoothly decay FOV punch & screen shake
    this.fovOffset = THREE.MathUtils.lerp(this.fovOffset, 0, 1 - Math.exp(-10 * rawDt));
    if (Math.abs(this.camera.fov - (this.baseFov + this.fovOffset)) > 0.01) {
      this.camera.fov = this.baseFov + this.fovOffset;
      this.camera.updateProjectionMatrix();
    }

    this.shakeTrauma = Math.max(0, this.shakeTrauma - rawDt * 2.6);
    const shakeMag = this.shakeTrauma * this.shakeTrauma * 0.42;
    const sx = (Math.random() - 0.5) * 2 * shakeMag;
    const sy = (Math.random() - 0.5) * 2 * shakeMag;

    if (isTitleMode) {
      const swayX = Math.sin(elapsedTime * 0.45) * 1.4;
      const swayZ = Math.cos(elapsedTime * 0.35) * 0.6;
      this.camOffset.set(
        this.baseCamPos.x + swayX,
        this.baseCamPos.y + 0.4,
        this.baseCamPos.z + swayZ
      );
      this.lookTarget.set(0, 1.1, -1.2);
    } else {
      const followX = THREE.MathUtils.clamp(playerX * 0.18, -1.2, 1.2);
      this.camOffset.set(
        THREE.MathUtils.lerp(this.camera.position.x, this.baseCamPos.x + followX, 1 - Math.exp(-6 * rawDt)),
        this.baseCamPos.y,
        this.baseCamPos.z
      );
      this.lookTarget.set(followX * 0.5, this.baseCamLook.y, this.baseCamLook.z);
    }

    this.camera.position.set(this.camOffset.x + sx, this.camOffset.y + sy, this.camOffset.z);
    this.camera.lookAt(this.lookTarget);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  resetJuice() {
    this.shakeTrauma = 0;
    this.fovOffset = 0;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
  }

  destroy() {
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibility);
    window.removeEventListener('blur', this._onBlur);
    this.renderer.dispose();
  }
}
