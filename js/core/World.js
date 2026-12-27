import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { AssetFactory } from './AssetFactory.js';

/**
 * Rich Stylized 3D Indian Living Room Diorama:
 * - Marble PBR floor + embroidered Desi rug with fringe
 * - Tufted sofa + sculpted Mummy launcher
 * - Animated "Live Stream / Ranked Match" TV + Showcase + Family Photo + Ticking Clock
 * - Flickering Wall Tubelight + UV Power-Cut Twist
 * - Sculpted Report Card Boss with animated angry eyebrows & aura
 */
export class World {
  constructor(scene) {
    this.scene = scene;
    this.isUvMode = false;
    this.uvBlend = 0;
    this.flickerTimer = 0;
    this.mummyThrowAnim = 0;
    this.tvFrameTimer = 0;

    this._createLights();
    this._createFloorAndRug();
    this._createWallsAndDecor();
    this._createMummySofa();
    this._createBossTablet();
  }

  _createTVCanvas() {
    this.tvCanvas = document.createElement('canvas');
    this.tvCanvas.width = 320;
    this.tvCanvas.height = 180;
    this.tvCtx = this.tvCanvas.getContext('2d');
    this.tvTex = new THREE.CanvasTexture(this.tvCanvas);
    this.tvTex.colorSpace = THREE.SRGBColorSpace;
    this._drawTVFrame(0);
    return this.tvTex;
  }

  _drawTVFrame(t) {
    const ctx = this.tvCtx;
    const w = 320;
    const h = 180;
    ctx.fillStyle = '#090d1c';
    ctx.fillRect(0, 0, w, h);

    // Live Stream Header
    ctx.fillStyle = '#ff2a55';
    ctx.fillRect(10, 10, 56, 20);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('● LIVE', 38, 24);

    ctx.fillStyle = '#00f5d4';
    ctx.textAlign = 'left';
    ctx.fillText('RANKED MATCH • 1.4M VIEWERS', 74, 24);

    // Animated arena/match bars
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    ctx.fillStyle = '#182442';
    ctx.fillRect(12, 40, 200, 95);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 40, 200, 95);

    ctx.fillStyle = '#00f5d4';
    ctx.fillRect(24, 58, 70 + pulse * 45, 14);
    ctx.fillStyle = '#ff2a85';
    ctx.fillRect(24, 82, 130 - pulse * 30, 14);

    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 14px Arial, sans-serif';
    ctx.fillText('SHARMA JI: 99.8%', 24, 120);

    // Scrolling chat sidebar
    ctx.fillStyle = '#12182b';
    ctx.fillRect(220, 40, 90, 95);
    ctx.fillStyle = '#e0fbfc';
    ctx.font = '10px Arial, sans-serif';
    const msgs = ['OP PARRY!', 'CHAPPAL DODGE!', 'EK AUR!', 'CARRY OP!', 'NOOB PING!'];
    for (let i = 0; i < 4; i++) {
      const idx = (Math.floor(t * 1.5) + i) % msgs.length;
      ctx.fillText(msgs[idx], 226, 58 + i * 20);
    }

    // Ticker bar
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(0, 148, w, 32);
    ctx.fillStyle = '#140c1c';
    ctx.font = 'bold 14px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BREAKING: MUMMY CHARGING GOLDEN CHAPPAL!', 160, 169);

    this.tvTex.needsUpdate = true;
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
    ctx.strokeStyle = '#2b1d3a';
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
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 3.5;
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

    const grad = ctx.createLinearGradient(0, 0, 0, 320);
    grad.addColorStop(0, '#221036');
    grad.addColorStop(1, '#11081c');
    ctx.fillStyle = grad;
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
    ctx.fillText('MATHS: 34 / 100  (FAIL!)', 256, 118);

    ctx.fillStyle = '#00f5d4';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('SHARMA JI KA BETA: 99.8%', 256, 162);

    ctx.save();
    ctx.translate(256, 236);
    ctx.rotate(-0.08);
    ctx.strokeStyle = '#ff2a55';
    ctx.lineWidth = 6;
    ctx.strokeRect(-146, -30, 292, 58);
    ctx.fillStyle = '#ff2a55';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillText(hpPct <= 0 ? 'REJECTED!' : 'PARENTS CALLED!', 0, 10);
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createLights() {
    this.hemiLight = new THREE.HemisphereLight(0xffe4c4, 0x382442, 0.72);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff0d4, 1.45);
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

    // UV Torch SpotLight (tight dramatic cone during Power-Cut!)
    this.uvSpot = new THREE.SpotLight(0x00f5d4, 0, 22, Math.PI / 5.2, 0.65, 1.3);
    this.uvSpot.position.set(0, 7, 5);
    this.uvSpot.target.position.set(0, 0, -2);
    this.scene.add(this.uvSpot);
    this.scene.add(this.uvSpot.target);

    // Dramatic rim accent above sofa/boss
    this.accentLight = new THREE.PointLight(0xff2a85, 0.85, 18);
    this.accentLight.position.set(0, 4.3, -5.2);
    this.scene.add(this.accentLight);
  }

  _createFloorAndRug() {
    const marble = AssetFactory.createMarblePBR();
    this.floorMat = new THREE.MeshStandardMaterial({
      map: marble.map,
      roughnessMap: marble.roughnessMap,
      roughness: 0.72,
      metalness: 0.14,
      envMapIntensity: 0.9,
    });

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(CONFIG.ARENA.FLOOR_WIDTH, CONFIG.ARENA.FLOOR_DEPTH),
      this.floorMat
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = 2.0;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Embroidered Desi Rug + Beveled Edge + Woven Fringe
    const rugPbr = AssetFactory.createDesiRugPBR();
    this.rugMat = new THREE.MeshStandardMaterial({
      map: rugPbr.map,
      bumpMap: rugPbr.bumpMap,
      bumpScale: 0.025,
      roughness: 0.88,
      metalness: 0.04,
      emissive: new THREE.Color(0x004466),
      emissiveIntensity: 0.0,
    });
    const rug = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.05, 6.2), this.rugMat);
    rug.position.set(0, 0.025, 1.2);
    rug.receiveShadow = true;
    this.scene.add(rug);

    // Woven tassels along left & right rug edges
    const fringeMat = new THREE.MeshStandardMaterial({ color: 0xf4e3c1, roughness: 0.9 });
    const fringeGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.24, 6);
    fringeGeo.rotateZ(Math.PI / 2);
    for (let z = -1.7; z <= 4.1; z += 0.36) {
      for (const side of [-1, 1]) {
        const tassel = new THREE.Mesh(fringeGeo, fringeMat);
        tassel.position.set(side * 4.92, 0.025, z);
        this.scene.add(tassel);
      }
    }

    // Glowing Arena Playable Boundary Frame
    const bw = CONFIG.ARENA.MAX_X - CONFIG.ARENA.MIN_X + 0.8;
    const bd = CONFIG.ARENA.MAX_Z - CONFIG.ARENA.MIN_Z + 0.8;
    const centerZ = (CONFIG.ARENA.MIN_Z + CONFIG.ARENA.MAX_Z) * 0.5;
    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(bw, 0.05, bd));
    this.borderMat = new THREE.LineBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.65 });
    const border = new THREE.LineSegments(edgeGeo, this.borderMat);
    border.position.set(0, 0.04, centerZ);
    this.scene.add(border);
  }

  _createWallsAndDecor() {
    const wallTex = AssetFactory.createWallTexture();
    this.wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.82,
      metalness: 0.04,
    });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(24.4, 7.6, 0.4), this.wallMat);
    backWall.position.set(0, 3.8, -7.1);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    const sideGeo = new THREE.BoxGeometry(0.4, 2.2, 24);
    const leftWall = new THREE.Mesh(sideGeo, this.wallMat);
    leftWall.position.set(-8.0, 1.1, 2.0);
    leftWall.receiveShadow = true;
    const rightWall = new THREE.Mesh(sideGeo, this.wallMat);
    rightWall.position.set(8.0, 1.1, 2.0);
    rightWall.receiveShadow = true;
    this.scene.add(leftWall, rightWall);

    // Glowing Side Windows
    this.winMat = new THREE.MeshStandardMaterial({
      color: 0x3b2f63,
      emissive: 0x4cc9f0,
      emissiveIntensity: 0.5,
      roughness: 0.2,
    });
    for (const side of [-1, 1]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.3, 2.6), this.winMat);
      win.position.set(side * 7.78, 1.45, -1.5);
      this.scene.add(win);
    }

    // Flickering Wall Tubelight above Sofa
    const fixtureMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, metalness: 0.6, roughness: 0.3 });
    const fixture = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 0.18), fixtureMat);
    fixture.position.set(0, 5.2, -6.82);
    this.scene.add(fixture);

    this.tubeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff8e7,
      emissiveIntensity: 1.4,
      roughness: 0.1,
    });
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.9, 12), this.tubeMat);
    tube.rotation.z = Math.PI / 2;
    tube.position.set(0, 5.14, -6.74);
    this.scene.add(tube);

    // Wood Texture for Showcase & TV Unit
    const woodMat = new THREE.MeshStandardMaterial({
      map: AssetFactory.createWoodTexture('#6e3f24', '#3b1d0b'),
      roughness: 0.55,
      metalness: 0.08,
    });

    // TV Stand + Animated Live Stream TV (Right Back)
    const tvStand = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.95, 0.85), woodMat);
    tvStand.position.set(4.8, 0.48, -6.2);
    tvStand.castShadow = true;
    tvStand.receiveShadow = true;
    this.scene.add(tvStand);

    const tvBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.45, 1.45, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x161622, roughness: 0.25, metalness: 0.65 })
    );
    tvBody.position.set(4.8, 1.72, -6.3);
    tvBody.castShadow = true;
    this.scene.add(tvBody);

    const tvTex = this._createTVCanvas();
    this.tvScreenMat = new THREE.MeshStandardMaterial({
      map: tvTex,
      emissiveMap: tvTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.78,
    });
    const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.22), this.tvScreenMat);
    tvScreen.position.set(4.8, 1.72, -6.22);
    this.scene.add(tvScreen);

    // Wooden Showcase Shelf + Trophy + Books + Chai Cup (Left Back)
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.9, 0.7), woodMat);
    shelf.position.set(-4.8, 0.95, -6.35);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    this.scene.add(shelf);

    // Golden Trophy on Shelf
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.85, roughness: 0.2 });
    const trophyCup = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.08, 0.36, 14), goldMat);
    trophyCup.position.set(-5.3, 2.12, -6.3);
    const trophyBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), woodMat);
    trophyBase.position.set(-5.3, 1.96, -6.3);
    this.scene.add(trophyCup, trophyBase);

    // Stack of Books on Shelf
    const bookColors = [0xe63946, 0x457b9d, 0x2a9d8f];
    bookColors.forEach((col, idx) => {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.11, 0.34),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 })
      );
      book.position.set(-4.35, 1.96 + idx * 0.11, -6.3);
      book.rotation.y = idx * 0.12;
      this.scene.add(book);
    });

    // Framed Family Photo on Wall
    const photoFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 1.12, 0.08),
      goldMat
    );
    photoFrame.position.set(-4.8, 3.1, -6.86);
    const photoFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 0.94),
      new THREE.MeshBasicMaterial({ map: AssetFactory.createFamilyPhotoTexture() })
    );
    photoFace.position.set(-4.8, 3.1, -6.81);
    this.scene.add(photoFrame, photoFace);

    // Ticking Wall Clock (Left Upper Wall)
    const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.1, 24), goldMat);
    clockRim.rotation.x = Math.PI / 2;
    clockRim.position.set(-3.1, 4.35, -6.85);
    const clockFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.49, 24),
      new THREE.MeshBasicMaterial({ map: this._createClockTexture() })
    );
    clockFace.position.set(-3.1, 4.35, -6.79);
    this.secondHand = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.36, 0.02),
      new THREE.MeshBasicMaterial({ color: 0xff2a55 })
    );
    this.secondHand.position.set(-3.1, 4.35, -6.77);
    this.scene.add(clockRim, clockFace, this.secondHand);

    // Sculpted Ceiling Fan with Curved Blades
    this.fanGroup = new THREE.Group();
    this.fanGroup.position.set(0, 5.45, -1.1);
    const tealMat = new THREE.MeshStandardMaterial({ color: 0x2a9d8f, metalness: 0.55, roughness: 0.3 });
    const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.24, 18), tealMat);
    const fanRod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 10), tealMat);
    fanRod.position.y = 0.65;
    this.fanGroup.add(fanHub, fanRod);

    const bladeGeo = new THREE.BoxGeometry(2.35, 0.045, 0.32);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe9c46a, metalness: 0.35, roughness: 0.4 });
    for (let i = 0; i < 3; i++) {
      const bladePivot = new THREE.Group();
      bladePivot.rotation.y = (i * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.position.x = 1.35;
      blade.rotation.x = 0.16; // pitched fan blade
      blade.castShadow = true;
      bladePivot.add(blade);
      this.fanGroup.add(bladePivot);
    }
    this.scene.add(this.fanGroup);
  }

  _createMummySofa() {
    const sofaGroup = new THREE.Group();
    sofaGroup.position.set(0, 0, -5.65);

    const sofaMat = new THREE.MeshStandardMaterial({
      map: AssetFactory.createFabricTexture('#d97724', '#b05110'),
      roughness: 0.78,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      map: AssetFactory.createWoodTexture('#5c3317', '#351a08'),
      roughness: 0.55,
    });
    const cushionMat = new THREE.MeshStandardMaterial({
      map: AssetFactory.createFabricTexture('#e8993a', '#c9761c'),
      roughness: 0.75,
    });

    // Sofa Frame + 3 Tufted Cushions + Throw Pillows
    const base = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.42, 1.75), trimMat);
    base.position.y = 0.22;
    base.castShadow = true;
    base.receiveShadow = true;
    sofaGroup.add(base);

    for (let i = -1; i <= 1; i++) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.36, 1.55), cushionMat);
      seat.position.set(i * 1.62, 0.58, 0.04);
      seat.castShadow = true;
      seat.receiveShadow = true;
      const backCush = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.05, 0.42), sofaMat);
      backCush.position.set(i * 1.62, 1.12, -0.58);
      backCush.castShadow = true;
      sofaGroup.add(seat, backCush);
    }

    // Accent Throw Pillows
    const pillowMat = new THREE.MeshStandardMaterial({ color: 0x00b4d8, roughness: 0.8 });
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.08, 1.75), trimMat);
      arm.position.set(s * 2.65, 0.56, 0);
      arm.castShadow = true;
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.22), pillowMat);
      pillow.position.set(s * 2.15, 0.92, -0.22);
      pillow.rotation.z = s * 0.25;
      pillow.rotation.y = -s * 0.4;
      sofaGroup.add(arm, pillow);
    }

    // Sculpted Mummy Launcher Character (Lathe Saree + Angry Eyebrows + Pallu Sash)
    this.mummyRig = new THREE.Group();
    this.mummyRig.position.set(0, 0.78, 0.08);

    const sareeMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.55 });
    const palluMat = new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.45, metalness: 0.15 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1b288, roughness: 0.55 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1d1a24, roughness: 0.85 });

    const sareePts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.56, 0.02),
      new THREE.Vector2(0.46, 0.55),
      new THREE.Vector2(0.36, 0.92),
      new THREE.Vector2(0.40, 1.25),
      new THREE.Vector2(0.24, 1.38),
      new THREE.Vector2(0.01, 1.40),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(sareePts, 20), sareeMat);
    torso.castShadow = true;
    this.mummyRig.add(torso);

    const pallu = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 10, 20), palluMat);
    pallu.position.set(0, 0.98, 0.02);
    pallu.rotation.set(0.5, 0.2, 0.65);
    this.mummyRig.add(pallu);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 18), skinMat);
    head.position.y = 1.66;
    head.castShadow = true;
    this.mummyRig.add(head);

    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
    hairCap.position.set(0, 1.70, -0.02);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 14), hairMat);
    bun.position.set(0, 1.92, -0.22);
    this.mummyRig.add(hairCap, bun);

    // Angry Eyebrows & Glowing Specs
    const browMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const browL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.05), browMat);
    browL.position.set(-0.12, 1.76, 0.32);
    browL.rotation.z = -0.35;
    const browR = browL.clone();
    browR.position.x = 0.12;
    browR.rotation.z = 0.35;
    this.mummyRig.add(browL, browR);

    const specsMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    const leftLens = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.05), specsMat);
    leftLens.position.set(-0.11, 1.66, 0.33);
    const rightLens = leftLens.clone();
    rightLens.position.x = 0.11;
    this.mummyRig.add(leftLens, rightLens);

    // Throwing Arm Pivot
    this.mummyArm = new THREE.Group();
    this.mummyArm.position.set(0.46, 1.24, 0.08);
    const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.48, 6, 10), skinMat);
    armMesh.position.y = 0.22;
    this.mummyArm.add(armMesh);
    this.mummyRig.add(this.mummyArm);

    sofaGroup.add(this.mummyRig);
    this.scene.add(sofaGroup);
  }

  _createBossTablet() {
    this.bossGroup = new THREE.Group();
    this.bossGroup.position.set(0, 2.75, -4.4);
    this.bossGroup.visible = false;

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(3.9, 2.45, 0.28),
      new THREE.MeshStandardMaterial({
        color: 0xffd166,
        metalness: 0.78,
        roughness: 0.22,
        emissive: 0xff2a55,
        emissiveIntensity: 0.28,
      })
    );
    frame.castShadow = true;
    this.bossGroup.add(frame);

    this.bossScreenMat = new THREE.MeshBasicMaterial({
      map: this._createReportCardTexture(100),
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.55, 2.1), this.bossScreenMat);
    screen.position.z = 0.15;
    this.bossGroup.add(screen);

    // Animated Angry 3D Eyebrows + Glowing Eyes above Boss Tablet
    const browMat = new THREE.MeshStandardMaterial({
      color: 0xff2a55,
      emissive: 0xff0044,
      emissiveIntensity: 0.85,
    });
    this.bossBrowL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.2), browMat);
    this.bossBrowL.position.set(-0.9, 1.48, 0.18);
    this.bossBrowL.rotation.z = -0.32;
    this.bossBrowR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.2), browMat);
    this.bossBrowR.position.set(0.9, 1.48, 0.18);
    this.bossBrowR.rotation.z = 0.32;
    this.bossGroup.add(this.bossBrowL, this.bossBrowR);

    // Orbiting Red F-Stamp Badges
    this.bossStamps = new THREE.Group();
    const stampMat = new THREE.MeshStandardMaterial({
      color: 0xff2a55,
      emissive: 0xff2a55,
      emissiveIntensity: 0.9,
    });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), stampMat);
      st.position.set(Math.cos(a) * 2.45, Math.sin(a) * 1.45, 0.1);
      this.bossStamps.add(st);
    }
    this.bossGroup.add(this.bossStamps);

    this.scene.add(this.bossGroup);
  }

  triggerMummyThrow() {
    this.mummyThrowAnim = 1.0;
  }

  setUvMode(enabled) {
    if (this.isUvMode !== enabled && enabled) {
      this.flickerTimer = 0.65; // Trigger tubelight flicker on Power-Cut!
    }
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

  update(rawDt, elapsedTime, fanSpeedBoost = 1, playerPos = null) {
    this.fanGroup.rotation.y += rawDt * 4.8 * fanSpeedBoost;
    this.secondHand.rotation.z = -elapsedTime * 0.8;

    // Live animated TV screen (~10 FPS refresh)
    this.tvFrameTimer += rawDt;
    if (this.tvFrameTimer >= 0.1) {
      this.tvFrameTimer = 0;
      this._drawTVFrame(elapsedTime);
    }

    // Mummy throw animation & idle sway
    if (this.mummyThrowAnim > 0) {
      this.mummyThrowAnim = Math.max(0, this.mummyThrowAnim - rawDt * 4.2);
      this.mummyArm.rotation.x = -Math.sin(this.mummyThrowAnim * Math.PI) * 1.9;
    } else {
      this.mummyArm.rotation.x = Math.sin(elapsedTime * 2.5) * 0.15;
    }
    this.mummyRig.position.y = 0.78 + Math.sin(elapsedTime * 3.0) * 0.04;

    // Boss hover & angry eyebrows pulse
    if (this.bossGroup.visible) {
      this.bossGroup.position.y = 2.75 + Math.sin(elapsedTime * 2.8) * 0.22;
      this.bossGroup.rotation.y = Math.sin(elapsedTime * 1.4) * 0.14;
      this.bossStamps.rotation.z += rawDt * 1.6;
      const browBob = Math.sin(elapsedTime * 8) * 0.06;
      this.bossBrowL.position.y = 1.48 + browBob;
      this.bossBrowR.position.y = 1.48 + browBob;
    }

    // Tubelight flicker transition into Power-Cut UV mode
    let flickerMul = 1.0;
    if (this.flickerTimer > 0) {
      this.flickerTimer = Math.max(0, this.flickerTimer - rawDt);
      flickerMul = Math.sin(this.flickerTimer * 65) > 0 ? 1.0 : 0.12;
    }

    const targetUv = this.isUvMode ? 1 : 0;
    this.uvBlend = THREE.MathUtils.lerp(this.uvBlend, targetUv, 1 - Math.exp(-5 * rawDt));

    const effectiveUv = this.flickerTimer > 0 ? 1 - flickerMul * 0.92 : this.uvBlend;
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.72, 0.06, effectiveUv);
    this.dirLight.intensity = THREE.MathUtils.lerp(1.45, 0.04, effectiveUv);
    this.tubeMat.emissiveIntensity = THREE.MathUtils.lerp(1.35, 0.02, effectiveUv);
    this.uvSpot.intensity = THREE.MathUtils.lerp(0, 7.5, this.uvBlend);
    this.accentLight.intensity = THREE.MathUtils.lerp(0.85, 3.0, this.uvBlend);
    this.rugMat.emissiveIntensity = THREE.MathUtils.lerp(0.0, 0.85, this.uvBlend);
    this.winMat.emissiveIntensity = THREE.MathUtils.lerp(0.5, 1.65, this.uvBlend);

    // Track player flashlight SpotLight during UV Power-Cut
    if (playerPos) {
      this.uvSpot.position.set(playerPos.x, 2.6, playerPos.z + 0.4);
      this.uvSpot.target.position.set(playerPos.x * 0.7, 0.4, playerPos.z - 5.5);
    }

    const bgNormal = new THREE.Color(CONFIG.COLORS.NORMAL_BG);
    const bgUv = new THREE.Color(CONFIG.COLORS.UV_BG);
    this.scene.background.copy(bgNormal).lerp(bgUv, effectiveUv);
    this.scene.fog.color.copy(this.scene.background);
  }

  reset() {
    this.setUvMode(false);
    this.setBossVisible(false);
    this.mummyThrowAnim = 0;
    this.flickerTimer = 0;
    this.uvBlend = 0;
  }
}
