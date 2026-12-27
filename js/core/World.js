import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from '../config.js';
import { AssetFactory } from './AssetFactory.js';

/**
 * Rich Stylized 3D Indian Living Room Diorama (Draw-Call & Mobile Shadow Optimized):
 * - InstancedMesh rug tassels (1 draw call) + 512px mobile shadow map
 * - Alive Mummy pacing across the room with 0.35s glowing-hand telegraph wind-up
 * - Flickering tubelight + Power-Cut UV Blackout + Report Card Boss
 */
export class World {
  constructor(scene, isMobile = false) {
    this.scene = scene;
    this.isMobile = isMobile;
    this.isUvMode = false;
    this.uvBlend = 0;
    this.flickerTimer = 0;
    this.tvFrameTimer = 0;

    // Alive Mummy pacing & telegraph state
    this.mummyX = 0;
    this.mummyTargetX = 0;
    this.mummyPaceTimer = 0;
    this.mummyTelegraph = 0;
    this.mummyThrowAnim = 0;

    // Pre-allocated colors (Zero-GC)
    this._bgNormal = new THREE.Color(CONFIG.COLORS.NORMAL_BG);
    this._bgUv = new THREE.Color(CONFIG.COLORS.UV_BG);
    this._dummy = new THREE.Object3D();

    this._createLights();
    this._createFloorAndRug();
    this._createWallsAndDecor();
    this._createLivingRoomSofaAndMummy();
    this._createBossTablet();
  }

  _createTVCanvas() {
    this.tvCanvas = document.createElement('canvas');
    this.tvCanvas.width = 256;
    this.tvCanvas.height = 144;
    this.tvCtx = this.tvCanvas.getContext('2d');
    this.tvTex = new THREE.CanvasTexture(this.tvCanvas);
    this.tvTex.colorSpace = THREE.SRGBColorSpace;
    this._drawTVFrame(0);
    return this.tvTex;
  }

  _drawTVFrame(t) {
    const ctx = this.tvCtx;
    ctx.fillStyle = '#090d1c';
    ctx.fillRect(0, 0, 256, 144);
    ctx.fillStyle = '#ff2a55';
    ctx.fillRect(8, 8, 48, 18);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LIVE', 32, 21);

    ctx.fillStyle = '#00f0ff';
    ctx.textAlign = 'left';
    ctx.fillText('RANKED ARENA', 64, 21);

    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    ctx.fillStyle = '#182442';
    ctx.fillRect(10, 34, 236, 76);
    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(20, 48, 90 + pulse * 60, 12);
    ctx.fillStyle = '#ff2a55';
    ctx.fillRect(20, 72, 160 - pulse * 40, 12);

    ctx.fillStyle = '#ffd166';
    ctx.fillRect(0, 120, 256, 24);
    ctx.fillStyle = '#140c1c';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MUMMY PARRY CHALLENGE', 128, 136);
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
    ctx.fillText('MATHS: 34 / 100', 256, 118);

    ctx.fillStyle = '#00f0ff';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('SHARMA JI: 99.8%', 256, 162);

    ctx.save();
    ctx.translate(256, 236);
    ctx.rotate(-0.08);
    ctx.strokeStyle = '#ff2a55';
    ctx.lineWidth = 6;
    ctx.strokeRect(-146, -30, 292, 58);
    ctx.fillStyle = '#ff2a55';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillText(hpPct <= 0 ? 'REJECTED!' : 'FINAL EXAM!', 0, 10);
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
    this.dirLight.castShadow = !this.isMobile; // Mobile uses fast zero-overhead contact shadow discs (<45 draw calls!)
    if (this.dirLight.castShadow) {
      this.dirLight.shadow.mapSize.set(1024, 1024);
      this.dirLight.shadow.camera.near = 1;
      this.dirLight.shadow.camera.far = 36;
      this.dirLight.shadow.camera.left = -10;
      this.dirLight.shadow.camera.right = 10;
      this.dirLight.shadow.camera.top = 10;
      this.dirLight.shadow.camera.bottom = -10;
      this.dirLight.shadow.bias = -0.0006;
      this.dirLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.dirLight);

    this.uvSpot = new THREE.SpotLight(0x00f0ff, 0, 22, Math.PI / 5.2, 0.65, 1.3);
    this.uvSpot.position.set(0, 7, 5);
    this.uvSpot.target.position.set(0, 0, -3);
    this.scene.add(this.uvSpot, this.uvSpot.target);
  }

  _createFloorAndRug() {
    const marble = AssetFactory.createMarblePBR();
    const floorMat = new THREE.MeshStandardMaterial({
      map: marble.map,
      roughnessMap: marble.roughnessMap,
      roughness: 0.72,
      metalness: 0.14,
      envMapIntensity: 0.85,
    });

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(CONFIG.ARENA.FLOOR_WIDTH, CONFIG.ARENA.FLOOR_DEPTH),
      floorMat
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = 2.0;
    floor.receiveShadow = true;
    this.scene.add(floor);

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

    // InstancedMesh for all 34 rug tassels (1 draw call!)
    const fringeGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.24, 6);
    fringeGeo.rotateZ(Math.PI / 2);
    const fringeMat = new THREE.MeshStandardMaterial({ color: 0xf4e3c1, roughness: 0.9 });
    const zCoords = [];
    for (let z = -1.7; z <= 4.1; z += 0.36) zCoords.push(z);
    const tassels = new THREE.InstancedMesh(fringeGeo, fringeMat, zCoords.length * 2);
    let idx = 0;
    for (let i = 0; i < zCoords.length; i++) {
      for (const side of [-1, 1]) {
        this._dummy.position.set(side * 4.92, 0.025, zCoords[i]);
        this._dummy.updateMatrix();
        tassels.setMatrixAt(idx++, this._dummy.matrix);
      }
    }
    tassels.instanceMatrix.needsUpdate = true;
    this.scene.add(tassels);

    // Playable Arena Boundary Frame
    const bw = CONFIG.ARENA.MAX_X - CONFIG.ARENA.MIN_X + 0.6;
    const bd = CONFIG.ARENA.MAX_Z - CONFIG.ARENA.MIN_Z + 0.6;
    const centerZ = (CONFIG.ARENA.MIN_Z + CONFIG.ARENA.MAX_Z) * 0.5;
    const border = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(bw, 0.05, bd)),
      new THREE.LineBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.55 })
    );
    border.position.set(0, 0.04, centerZ);
    this.scene.add(border);
  }

  _createWallsAndDecor() {
    const wallMat = new THREE.MeshStandardMaterial({
      map: AssetFactory.createWallTexture(),
      roughness: 0.82,
      metalness: 0.04,
    });

    // Merge backWall + ceiling into 1 room shell draw call (-1 draw call)
    const backWallGeo = new THREE.BoxGeometry(24.4, 7.6, 0.4);
    backWallGeo.translate(0, 3.8, -7.1);
    const ceilingGeo = new THREE.PlaneGeometry(24, 24);
    ceilingGeo.rotateX(Math.PI / 2);
    ceilingGeo.translate(0, 6.2, 2.0);
    const roomShell = new THREE.Mesh(mergeGeometries([backWallGeo, ceilingGeo], false), wallMat);
    roomShell.receiveShadow = true;
    this.scene.add(roomShell);

    const sideGeo = new THREE.BoxGeometry(0.4, 2.6, 24);
    const wallsInst = new THREE.InstancedMesh(sideGeo, wallMat, 2);
    this._dummy.position.set(-8.0, 1.3, 2.0);
    this._dummy.rotation.set(0, 0, 0);
    this._dummy.updateMatrix();
    wallsInst.setMatrixAt(0, this._dummy.matrix);
    this._dummy.position.set(8.0, 1.3, 2.0);
    this._dummy.updateMatrix();
    wallsInst.setMatrixAt(1, this._dummy.matrix);
    wallsInst.instanceMatrix.needsUpdate = true;
    this.scene.add(wallsInst);

    // Wall Tubelight
    const fixture = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.14, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xdbe4ee, metalness: 0.6, roughness: 0.3 })
    );
    fixture.position.set(0, 5.2, -6.82);
    this.tubeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff8e7,
      emissiveIntensity: 1.35,
      roughness: 0.1,
    });
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.9, 10), this.tubeMat);
    tube.rotation.z = Math.PI / 2;
    tube.position.set(0, 5.14, -6.74);
    this.scene.add(fixture, tube);

    const woodMat = new THREE.MeshStandardMaterial({
      map: AssetFactory.createWoodTexture('#6e3f24', '#3b1d0b'),
      roughness: 0.55,
      metalness: 0.08,
    });

    // Merge TV Stand + Showcase Shelf + Sofa Base into 1 wood draw call (-2 draw calls)
    const tvStandGeo = new THREE.BoxGeometry(2.7, 0.95, 0.85);
    tvStandGeo.translate(4.8, 0.48, -6.2);
    const shelfGeo = new THREE.BoxGeometry(2.3, 1.9, 0.7);
    shelfGeo.translate(-4.8, 0.95, -6.35);
    const sofaBaseGeo = new THREE.BoxGeometry(5.2, 0.52, 1.45);
    sofaBaseGeo.translate(0, 0.26, -5.85);
    const mergedWood = new THREE.Mesh(mergeGeometries([tvStandGeo, shelfGeo, sofaBaseGeo], false), woodMat);
    this.scene.add(mergedWood);

    const tvBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.45, 1.45, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x161622, roughness: 0.25, metalness: 0.65 })
    );
    tvBody.position.set(4.8, 1.72, -6.3);
    const tvTex = this._createTVCanvas();
    const tvScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.22),
      new THREE.MeshStandardMaterial({ map: tvTex, emissiveMap: tvTex, emissive: 0xffffff, emissiveIntensity: 0.78 })
    );
    tvScreen.position.set(4.8, 1.72, -6.22);
    this.scene.add(tvBody, tvScreen);

    // Merge Gold Trophy + Photo Frame into 1 gold draw call (-1 draw call)
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.85, roughness: 0.2 });
    const trophyGeo = new THREE.CylinderGeometry(0.2, 0.08, 0.42, 10);
    trophyGeo.translate(-5.1, 2.1, -6.3);
    const frameGeo = new THREE.BoxGeometry(1.45, 1.12, 0.08);
    frameGeo.translate(-4.8, 3.1, -6.86);
    const mergedGold = new THREE.Mesh(mergeGeometries([trophyGeo, frameGeo], false), goldMat);
    this.scene.add(mergedGold);

    const photoFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 0.94),
      new THREE.MeshBasicMaterial({ map: AssetFactory.createFamilyPhotoTexture() })
    );
    photoFace.position.set(-4.8, 3.1, -6.81);
    const clockFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.50, 18),
      new THREE.MeshBasicMaterial({ map: this._createClockTexture() })
    );
    clockFace.position.set(-3.1, 4.35, -6.82);
    this.secondHand = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.34, 0.02),
      new THREE.MeshBasicMaterial({ color: 0xff2a55 })
    );
    this.secondHand.position.set(-3.1, 4.35, -6.79);
    this.scene.add(photoFace, clockFace, this.secondHand);

    // Ceiling Fan (merge hub + rod = 1 draw call)
    this.fanGroup = new THREE.Group();
    this.fanGroup.position.set(0, 5.45, -1.1);
    const tealMat = new THREE.MeshStandardMaterial({ color: 0x2a9d8f, metalness: 0.55, roughness: 0.3 });
    const hubGeo = new THREE.CylinderGeometry(0.32, 0.38, 0.24, 14);
    const rodGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8);
    rodGeo.translate(0, 0.65, 0);
    this.fanGroup.add(new THREE.Mesh(mergeGeometries([hubGeo, rodGeo], false), tealMat));

    const bladeGeo = new THREE.BoxGeometry(2.35, 0.045, 0.32);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe9c46a, metalness: 0.35, roughness: 0.4 });
    const bladesInst = new THREE.InstancedMesh(bladeGeo, bladeMat, 3);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      this._dummy.position.set(Math.cos(a) * 1.35, 0, -Math.sin(a) * 1.35);
      this._dummy.rotation.set(0.16, a, 0);
      this._dummy.updateMatrix();
      bladesInst.setMatrixAt(i, this._dummy.matrix);
    }
    bladesInst.instanceMatrix.needsUpdate = true;
    this.fanGroup.add(bladesInst);
    this.scene.add(this.fanGroup);
  }

  _createLivingRoomSofaAndMummy() {
    // Sofa cushions merged (1 draw call instead of 3!)
    const sofaMat = new THREE.MeshStandardMaterial({
      map: AssetFactory.createFabricTexture('#d97724', '#b05110'),
      roughness: 0.78,
    });
    const backCushGeo = new THREE.BoxGeometry(4.9, 1.15, 0.42);
    backCushGeo.translate(0, 0.92, -6.30);
    const seatCushGeo = new THREE.BoxGeometry(4.9, 0.28, 1.15);
    seatCushGeo.translate(0, 0.58, -5.75);
    this.scene.add(new THREE.Mesh(mergeGeometries([backCushGeo, seatCushGeo], false), sofaMat));

    // Alive Mummy Character pacing in front of the sofa (z = -4.6)
    this.mummyRig = new THREE.Group();
    this.mummyRig.position.set(0, 0, -4.55);

    const sareeMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.55 });
    const palluMat = new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.45, metalness: 0.15 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1b288, roughness: 0.55 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1d1a24, roughness: 0.85 });

    const sareePts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.56, 0.02),
      new THREE.Vector2(0.45, 0.65),
      new THREE.Vector2(0.36, 1.05),
      new THREE.Vector2(0.40, 1.38),
      new THREE.Vector2(0.24, 1.52),
      new THREE.Vector2(0.01, 1.54),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(sareePts, 18), sareeMat);
    torso.castShadow = true;
    this.mummyRig.add(torso);

    const pallu = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.085, 8, 18), palluMat);
    pallu.position.set(0, 1.08, 0.02);
    pallu.rotation.set(0.5, 0.2, 0.65);
    this.mummyRig.add(pallu);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 16), skinMat);
    head.position.y = 1.80;
    // Merge hairCap + bun into 1 draw call
    const hairCapGeo = new THREE.SphereGeometry(0.35, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
    hairCapGeo.translate(0, 1.84, -0.02);
    const bunGeo = new THREE.SphereGeometry(0.20, 12, 12);
    bunGeo.translate(0, 2.04, -0.20);
    this.mummyRig.add(head, new THREE.Mesh(mergeGeometries([hairCapGeo, bunGeo], false), hairMat));

    const specs = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.08, 0.05),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff })
    );
    specs.position.set(0, 1.80, 0.32);
    this.mummyRig.add(specs);

    // Throwing Arm + Glowing Telegraph Hand Orb
    this.mummyArm = new THREE.Group();
    this.mummyArm.position.set(0.46, 1.38, 0.08);
    const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.50, 6, 8), skinMat);
    armMesh.position.y = 0.24;
    this.mummyArm.add(armMesh);

    this.telegraphMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0,
    });
    this.telegraphOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), this.telegraphMat);
    this.telegraphOrb.position.set(0, 0.58, 0.12);
    this.mummyArm.add(this.telegraphOrb);

    this.mummyRig.add(this.mummyArm);
    this.scene.add(this.mummyRig);
  }

  _createBossTablet() {
    this.bossGroup = new THREE.Group();
    this.bossGroup.position.set(0, 3.05, -4.6);
    this.bossGroup.visible = false;

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 2.45, 0.28),
      new THREE.MeshStandardMaterial({
        color: 0xffd166,
        metalness: 0.78,
        roughness: 0.22,
        emissive: 0xff2a55,
        emissiveIntensity: 0.32,
      })
    );
    frame.castShadow = true;
    this.bossGroup.add(frame);

    this.bossScreenMat = new THREE.MeshBasicMaterial({ map: this._createReportCardTexture(100) });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.65, 2.1), this.bossScreenMat);
    screen.position.z = 0.15;
    this.bossGroup.add(screen);

    const browMat = new THREE.MeshStandardMaterial({
      color: 0xff2a55,
      emissive: 0xff0044,
      emissiveIntensity: 0.9,
    });
    this.bossBrowL = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.18, 0.2), browMat);
    this.bossBrowL.position.set(-0.92, 1.48, 0.18);
    this.bossBrowL.rotation.z = -0.32;
    this.bossBrowR = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.18, 0.2), browMat);
    this.bossBrowR.position.set(0.92, 1.48, 0.18);
    this.bossBrowR.rotation.z = 0.32;
    this.bossGroup.add(this.bossBrowL, this.bossBrowR);

    this.scene.add(this.bossGroup);
  }

  startMummyTelegraph(colorHex) {
    this.mummyTelegraph = 0.35;
    this.telegraphMat.color.setHex(colorHex);
    this.telegraphMat.opacity = 0.95;
  }

  triggerMummyThrow() {
    this.mummyTelegraph = 0;
    this.telegraphMat.opacity = 0;
    this.mummyThrowAnim = 1.0;
  }

  setUvMode(enabled) {
    if (this.isUvMode !== enabled && enabled) {
      this.flickerTimer = 0.65;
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

  getMummyLaunchPos(outVec) {
    outVec.set(this.mummyX + 0.45, 1.65, -4.25);
    return outVec;
  }

  update(rawDt, elapsedTime, fanSpeedBoost = 1, playerPos = null, mummyPaceSpeed = 2.6) {
    this.fanGroup.rotation.y += rawDt * 4.8 * fanSpeedBoost;
    this.secondHand.rotation.z = -elapsedTime * 0.8;

    this.tvFrameTimer += rawDt;
    if (this.tvFrameTimer >= 0.14) {
      this.tvFrameTimer = 0;
      this._drawTVFrame(elapsedTime);
    }

    // Alive Mummy pacing across the room
    this.mummyPaceTimer -= rawDt;
    if (this.mummyPaceTimer <= 0) {
      this.mummyTargetX = (Math.random() * 2 - 1) * 4.1;
      this.mummyPaceTimer = 1.4 + Math.random() * 1.1;
    }
    const dx = this.mummyTargetX - this.mummyX;
    if (Math.abs(dx) > 0.08) {
      const step = Math.sign(dx) * Math.min(Math.abs(dx), mummyPaceSpeed * rawDt);
      this.mummyX += step;
      this.mummyRig.rotation.y = Math.atan2(dx * 0.15, 1);
    } else {
      this.mummyRig.rotation.y = THREE.MathUtils.lerp(this.mummyRig.rotation.y, 0, rawDt * 6);
    }
    this.mummyRig.position.x = this.mummyX;
    this.mummyRig.position.y = Math.abs(Math.sin(elapsedTime * 5.2)) * (Math.abs(dx) > 0.15 ? 0.06 : 0.015);

    // Wind-up telegraph vs follow-through throw
    if (this.mummyTelegraph > 0) {
      this.mummyTelegraph = Math.max(0, this.mummyTelegraph - rawDt);
      this.mummyArm.rotation.x = -2.35; // cocked back high!
      this.mummyRig.rotation.x = -0.14;
      this.telegraphOrb.scale.setScalar(0.8 + Math.sin(elapsedTime * 30) * 0.25);
    } else if (this.mummyThrowAnim > 0) {
      this.mummyThrowAnim = Math.max(0, this.mummyThrowAnim - rawDt * 4.8);
      this.mummyArm.rotation.x = Math.sin(this.mummyThrowAnim * Math.PI) * 1.5;
      this.mummyRig.rotation.x = Math.sin(this.mummyThrowAnim * Math.PI) * 0.16;
      this.telegraphMat.opacity = 0;
    } else {
      this.mummyArm.rotation.x = Math.sin(elapsedTime * 2.5) * 0.15;
      this.mummyRig.rotation.x = THREE.MathUtils.lerp(this.mummyRig.rotation.x, 0, rawDt * 8);
      this.telegraphMat.opacity = 0;
    }

    if (this.bossGroup.visible) {
      this.bossGroup.position.y = 3.05 + Math.sin(elapsedTime * 2.8) * 0.2;
      this.bossGroup.rotation.y = Math.sin(elapsedTime * 1.4) * 0.12;
      const browBob = Math.sin(elapsedTime * 8) * 0.06;
      this.bossBrowL.position.y = 1.48 + browBob;
      this.bossBrowR.position.y = 1.48 + browBob;
    }

    let flickerMul = 1.0;
    if (this.flickerTimer > 0) {
      this.flickerTimer = Math.max(0, this.flickerTimer - rawDt);
      flickerMul = Math.sin(this.flickerTimer * 65) > 0 ? 1.0 : 0.1;
    }

    const targetUv = this.isUvMode ? 1 : 0;
    this.uvBlend = THREE.MathUtils.lerp(this.uvBlend, targetUv, 1 - Math.exp(-5 * rawDt));

    const effectiveUv = this.flickerTimer > 0 ? 1 - flickerMul * 0.92 : this.uvBlend;
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.72, 0.06, effectiveUv);
    this.dirLight.intensity = THREE.MathUtils.lerp(1.45, 0.04, effectiveUv);
    this.tubeMat.emissiveIntensity = THREE.MathUtils.lerp(1.35, 0.02, effectiveUv);
    this.uvSpot.intensity = THREE.MathUtils.lerp(0, 7.5, this.uvBlend);
    this.rugMat.emissiveIntensity = THREE.MathUtils.lerp(0.0, 0.85, this.uvBlend);

    if (playerPos) {
      this.uvSpot.position.set(playerPos.x, 2.5, playerPos.z + 0.4);
      this.uvSpot.target.position.set(playerPos.x * 0.7, 0.4, playerPos.z - 5.5);
    }

    this.scene.background.copy(this._bgNormal).lerp(this._bgUv, effectiveUv);
    this.scene.fog.color.copy(this.scene.background);
  }

  reset() {
    this.setUvMode(false);
    this.setBossVisible(false);
    this.mummyX = 0;
    this.mummyTargetX = 0;
    this.mummyPaceTimer = 0.8;
    this.mummyTelegraph = 0;
    this.mummyThrowAnim = 0;
    this.telegraphMat.opacity = 0;
    this.flickerTimer = 0;
    this.uvBlend = 0;
    this.mummyRig.position.set(0, 0, -4.55);
  }
}
