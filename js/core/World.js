import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Procedural 3D Desi Living Room Diorama, Lighting Rig & UV Power-Cut Environment
 */
export class World {
  constructor(scene) {
    this.scene = scene;
    this.isUvMode = false;
    this.uvBlend = 0;
    this.mummyThrowAnim = 0;

    this._createLights();
    this._createFloorAndRug();
    this._createWallsAndDecor();
    this._createMummySofa();
    this._createBossTablet();
  }

  _createMarbleTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#eadbc5';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle tile grid
    ctx.strokeStyle = 'rgba(130, 105, 85, 0.28)';
    ctx.lineWidth = 3;
    const step = 128;
    for (let i = 0; i <= 512; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    // Subtle marble veins
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      let x = (i * 73) % 512;
      let y = (i * 41) % 512;
      ctx.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += Math.sin(i + s) * 45;
        y += 38;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 6);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createRugTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 384;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#a62639';
    ctx.fillRect(0, 0, 512, 384);

    // Gold ornamental border
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 18;
    ctx.strokeRect(18, 18, 476, 348);

    ctx.strokeStyle = '#f77f00';
    ctx.lineWidth = 6;
    ctx.strokeRect(36, 36, 440, 312);

    // Center mandala diamond
    ctx.save();
    ctx.translate(256, 192);
    ctx.fillStyle = '#6b1525';
    ctx.beginPath();
    ctx.moveTo(0, -110);
    ctx.lineTo(150, 0);
    ctx.lineTo(0, 110);
    ctx.lineTo(-150, 0);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#00f5d4';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createTVTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 144;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 144);
    ctx.fillStyle = '#ff2a55';
    ctx.fillRect(0, 0, 256, 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BREAKING DESI NEWS', 128, 21);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText('SHARMA JI: 99.8%', 128, 76);
    ctx.fillStyle = '#00f5d4';
    ctx.font = 'bold 14px Arial, sans-serif';
    ctx.fillText('CHINTU STILL GAMING!', 128, 110);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createClockTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fffdf7';
    ctx.beginPath();
    ctx.arc(64, 64, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 4;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48);
      ctx.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56);
      ctx.stroke();
    }
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.lineTo(64, 28);
    ctx.stroke();
    ctx.strokeStyle = '#ff2a55';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.lineTo(94, 64);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createReportCardTexture(hpPct = 100) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#18102b';
    ctx.fillRect(0, 0, 512, 320);

    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 300);

    ctx.fillStyle = '#ff2a55';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ANNUAL REPORT CARD', 256, 62);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText('MATHS: 34 / 100  (FAIL!)', 256, 120);

    ctx.fillStyle = '#00f5d4';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('SHARMA JI KA BETA: 99.8%', 256, 168);

    // Big Red Stamp
    ctx.save();
    ctx.translate(256, 238);
    ctx.rotate(-0.08);
    ctx.strokeStyle = '#ff2a55';
    ctx.lineWidth = 6;
    ctx.strokeRect(-140, -30, 280, 58);
    ctx.fillStyle = '#ff2a55';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillText(hpPct <= 0 ? 'REJECTED!' : 'PARENTS CALLED!', 0, 10);
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createLights() {
    this.hemiLight = new THREE.HemisphereLight(0xffe6c7, 0x3b2640, 1.35);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    this.dirLight.position.set(8, 16, 10);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 38;
    this.dirLight.shadow.camera.left = -10;
    this.dirLight.shadow.camera.right = 10;
    this.dirLight.shadow.camera.top = 10;
    this.dirLight.shadow.camera.bottom = -10;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);

    // UV Torch SpotLight (active during Power-Cut)
    this.uvSpot = new THREE.SpotLight(0x00f5d4, 0, 26, Math.PI / 4, 0.45, 1.2);
    this.uvSpot.position.set(0, 8, 7);
    this.uvSpot.target.position.set(0, 0, -1);
    this.scene.add(this.uvSpot);
    this.scene.add(this.uvSpot.target);

    // Dramatic rim accent over sofa/boss
    this.accentLight = new THREE.PointLight(0xff2a85, 0.8, 18);
    this.accentLight.position.set(0, 4.2, -5.2);
    this.scene.add(this.accentLight);
  }

  _createFloorAndRug() {
    const floorMat = new THREE.MeshStandardMaterial({
      map: this._createMarbleTexture(),
      roughness: 0.42,
      metalness: 0.08,
    });
    this.floorMat = floorMat;

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(CONFIG.ARENA.FLOOR_WIDTH, CONFIG.ARENA.FLOOR_DEPTH),
      floorMat
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = 2.0;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Center Desi Rug
    const rugMat = new THREE.MeshStandardMaterial({
      map: this._createRugTexture(),
      roughness: 0.88,
      metalness: 0.04,
      emissive: new THREE.Color(0x003344),
      emissiveIntensity: 0.0,
    });
    this.rugMat = rugMat;
    const rug = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.04, 6.2), rugMat);
    rug.position.set(0, 0.02, 1.2);
    rug.receiveShadow = true;
    this.scene.add(rug);

    // Glowing Arena Playable Boundary Frame
    const bw = CONFIG.ARENA.MAX_X - CONFIG.ARENA.MIN_X + 0.8;
    const bd = CONFIG.ARENA.MAX_Z - CONFIG.ARENA.MIN_Z + 0.8;
    const centerZ = (CONFIG.ARENA.MIN_Z + CONFIG.ARENA.MAX_Z) * 0.5;
    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(bw, 0.06, bd));
    this.borderMat = new THREE.LineBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.65 });
    const border = new THREE.LineSegments(edgeGeo, this.borderMat);
    border.position.set(0, 0.04, centerZ);
    this.scene.add(border);
  }

  _createWallsAndDecor() {
    this.wallMat = new THREE.MeshStandardMaterial({
      color: 0xe6cbb3,
      roughness: 0.8,
      metalness: 0.05,
    });

    // Back wall
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(24.4, 7.6, 0.4), this.wallMat);
    backWall.position.set(0, 3.8, -7.1);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    // Side low walls
    const sideGeo = new THREE.BoxGeometry(0.4, 2.2, 24);
    const leftWall = new THREE.Mesh(sideGeo, this.wallMat);
    leftWall.position.set(-8.0, 1.1, 2.0);
    leftWall.receiveShadow = true;
    const rightWall = new THREE.Mesh(sideGeo, this.wallMat);
    rightWall.position.set(8.0, 1.1, 2.0);
    rightWall.receiveShadow = true;
    this.scene.add(leftWall, rightWall);

    // Side Glowing Windows (flank entry cues)
    const winMat = new THREE.MeshStandardMaterial({
      color: 0x3b2f63,
      emissive: 0x4cc9f0,
      emissiveIntensity: 0.45,
      roughness: 0.2,
    });
    this.winMat = winMat;
    for (const side of [-1, 1]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.3, 2.6), winMat);
      win.position.set(side * 7.78, 1.45, -1.5);
      this.scene.add(win);
    }

    // TV Stand + Meme Screen (Right Back)
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6e3f24, roughness: 0.65 });
    const tvStand = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.8), woodMat);
    tvStand.position.set(4.8, 0.45, -6.2);
    tvStand.castShadow = true;
    tvStand.receiveShadow = true;
    this.scene.add(tvStand);

    const tvBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 1.35, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x161622, roughness: 0.3, metalness: 0.5 })
    );
    tvBody.position.set(4.8, 1.65, -6.3);
    this.scene.add(tvBody);

    const tvTex = this._createTVTexture();
    this.tvScreenMat = new THREE.MeshStandardMaterial({
      map: tvTex,
      emissiveMap: tvTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.7,
    });
    const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 1.12), this.tvScreenMat);
    tvScreen.position.set(4.8, 1.65, -6.22);
    this.scene.add(tvScreen);

    // Wall Clock (Left Back)
    const clockRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 0.1, 24),
      new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.3, metalness: 0.6 })
    );
    clockRim.rotation.x = Math.PI / 2;
    clockRim.position.set(-4.8, 3.6, -6.85);
    this.scene.add(clockRim);

    const clockFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 24),
      new THREE.MeshBasicMaterial({ map: this._createClockTexture() })
    );
    clockFace.position.set(-4.8, 3.6, -6.79);
    this.scene.add(clockFace);

    // Overhead Spinning Ceiling Fan
    this.fanGroup = new THREE.Group();
    this.fanGroup.position.set(0, 5.4, -1.0);
    const fanHub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 0.25, 16),
      new THREE.MeshStandardMaterial({ color: 0x2a9d8f, metalness: 0.4, roughness: 0.35 })
    );
    this.fanGroup.add(fanHub);

    const bladeGeo = new THREE.BoxGeometry(2.4, 0.05, 0.28);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe9c46a, metalness: 0.2, roughness: 0.5 });
    for (let i = 0; i < 3; i++) {
      const bladePivot = new THREE.Group();
      bladePivot.rotation.y = (i * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.position.x = 1.35;
      blade.castShadow = true;
      bladePivot.add(blade);
      this.fanGroup.add(bladePivot);
    }
    this.scene.add(this.fanGroup);
  }

  _createMummySofa() {
    const sofaGroup = new THREE.Group();
    sofaGroup.position.set(0, 0, -5.6);

    const sofaMat = new THREE.MeshStandardMaterial({ color: 0xd97724, roughness: 0.72 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.65 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.75, 1.7), sofaMat);
    base.position.y = 0.38;
    base.castShadow = true;
    base.receiveShadow = true;
    sofaGroup.add(base);

    const back = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.45, 0.45), sofaMat);
    back.position.set(0, 1.0, -0.65);
    back.castShadow = true;
    sofaGroup.add(back);

    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.05, 1.7), trimMat);
      arm.position.set(s * 2.55, 0.55, 0);
      arm.castShadow = true;
      sofaGroup.add(arm);
    }

    // Stylized Mummy Launcher Character
    this.mummyRig = new THREE.Group();
    this.mummyRig.position.set(0, 0.8, 0.1);

    const sareeMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.55 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1b288, roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1d1a24, roughness: 0.8 });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 1.3, 14), sareeMat);
    torso.position.y = 0.65;
    torso.castShadow = true;
    this.mummyRig.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 16), skinMat);
    head.position.y = 1.55;
    head.castShadow = true;
    this.mummyRig.add(head);

    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), hairMat);
    bun.position.set(0, 1.82, -0.18);
    this.mummyRig.add(bun);

    // Glowing Angry Specs
    const specsMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    const leftLens = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.06), specsMat);
    leftLens.position.set(-0.12, 1.58, 0.33);
    const rightLens = leftLens.clone();
    rightLens.position.x = 0.12;
    this.mummyRig.add(leftLens, rightLens);

    // Throwing Arm Pivot
    this.mummyArm = new THREE.Group();
    this.mummyArm.position.set(0.5, 1.15, 0.1);
    const armMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.18), skinMat);
    armMesh.position.y = 0.25;
    this.mummyArm.add(armMesh);
    this.mummyRig.add(this.mummyArm);

    sofaGroup.add(this.mummyRig);
    this.scene.add(sofaGroup);
  }

  _createBossTablet() {
    this.bossGroup = new THREE.Group();
    this.bossGroup.position.set(0, 2.7, -4.4);
    this.bossGroup.visible = false;

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 2.35, 0.25),
      new THREE.MeshStandardMaterial({
        color: 0xffd166,
        metalness: 0.7,
        roughness: 0.25,
        emissive: 0xff2a55,
        emissiveIntensity: 0.25,
      })
    );
    frame.castShadow = true;
    this.bossGroup.add(frame);

    this.bossScreenMat = new THREE.MeshBasicMaterial({
      map: this._createReportCardTexture(100),
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.05), this.bossScreenMat);
    screen.position.z = 0.14;
    this.bossGroup.add(screen);

    this.scene.add(this.bossGroup);
  }

  triggerMummyThrow() {
    this.mummyThrowAnim = 1.0;
  }

  setUvMode(enabled) {
    this.isUvMode = enabled;
  }

  setBossVisible(visible, hpPct = 100) {
    this.bossGroup.visible = visible;
    if (visible) {
      if (this.bossScreenMat.map) this.bossScreenMat.map.dispose();
      this.bossScreenMat.map = this._createReportCardTexture(hpPct);
      this.bossScreenMat.needsUpdate = true;
    }
  }

  update(rawDt, elapsedTime, fanSpeedBoost = 1) {
    // Ceiling fan rotation
    this.fanGroup.rotation.y += rawDt * 4.5 * fanSpeedBoost;

    // Mummy throw animation & idle sway
    if (this.mummyThrowAnim > 0) {
      this.mummyThrowAnim = Math.max(0, this.mummyThrowAnim - rawDt * 4.2);
      this.mummyArm.rotation.x = -Math.sin(this.mummyThrowAnim * Math.PI) * 1.9;
    } else {
      this.mummyArm.rotation.x = Math.sin(elapsedTime * 2.5) * 0.15;
    }
    this.mummyRig.position.y = 0.8 + Math.sin(elapsedTime * 3.0) * 0.04;

    // Boss hover
    if (this.bossGroup.visible) {
      this.bossGroup.position.y = 2.75 + Math.sin(elapsedTime * 2.8) * 0.22;
      this.bossGroup.rotation.y = Math.sin(elapsedTime * 1.4) * 0.14;
    }

    // Smooth UV Power-Cut Lighting Blend
    const targetUv = this.isUvMode ? 1 : 0;
    this.uvBlend = THREE.MathUtils.lerp(this.uvBlend, targetUv, 1 - Math.exp(-5 * rawDt));

    this.hemiLight.intensity = THREE.MathUtils.lerp(1.35, 0.22, this.uvBlend);
    this.dirLight.intensity = THREE.MathUtils.lerp(2.2, 0.35, this.uvBlend);
    this.uvSpot.intensity = THREE.MathUtils.lerp(0, 5.2, this.uvBlend);
    this.accentLight.intensity = THREE.MathUtils.lerp(0.8, 2.6, this.uvBlend);
    this.rugMat.emissiveIntensity = THREE.MathUtils.lerp(0.0, 0.55, this.uvBlend);
    this.winMat.emissiveIntensity = THREE.MathUtils.lerp(0.45, 1.35, this.uvBlend);

    const bgNormal = new THREE.Color(CONFIG.COLORS.NORMAL_BG);
    const bgUv = new THREE.Color(CONFIG.COLORS.UV_BG);
    this.scene.background.copy(bgNormal).lerp(bgUv, this.uvBlend);
    this.scene.fog.color.copy(this.scene.background);

    // Subtle TV glow pulse
    this.tvScreenMat.emissiveIntensity = 0.5 + Math.sin(elapsedTime * 8) * 0.15 + this.uvBlend * 0.5;
  }

  reset() {
    this.setUvMode(false);
    this.setBossVisible(false);
    this.mummyThrowAnim = 0;
    this.uvBlend = 0;
  }
}
