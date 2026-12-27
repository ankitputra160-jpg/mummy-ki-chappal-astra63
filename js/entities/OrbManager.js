import * as THREE from 'three';
import { CONFIG } from '../config.js';

const ORB_TYPES = [
  { label: 'WIFI', color: 0x00f0ff },
  { label: 'REEL', color: 0xff2a85 },
  { label: 'RANKED', color: 0x9b5de5 },
  { label: 'GAME', color: 0xffd166 },
];

/**
 * Manages 4 Distraction Orbs + 3-Stage Report Card Boss + Directional Aim Assist
 */
export class OrbManager {
  constructor(scene) {
    this.scene = scene;
    this.orbs = [];
    this.bossActive = false;
    this.bossHp = 100;
    this.bossStage = 1;
    this.bossPos = new THREE.Vector3(0, 3.05, -4.6);

    this._tmpDir = new THREE.Vector3();
    this._outDir = new THREE.Vector3();
    this._initOrbs();
  }

  _initOrbs() {
    this._dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    // Single InstancedMesh for all 4 orbital rings (-3 draw calls!)
    const ringGeo = new THREE.TorusGeometry(0.76, 0.04, 6, 22);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
    this.ringsInst = new THREE.InstancedMesh(ringGeo, ringMat, 4);
    this.ringsInst.frustumCulled = false;
    this.scene.add(this.ringsInst);

    // Single InstancedMesh for all 4 Orb cores (-3 draw calls!)
    const coreGeo = new THREE.OctahedronGeometry(0.54, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.2,
      metalness: 0.4,
      emissive: 0x222233,
      emissiveIntensity: 0.5,
    });
    this.coresInst = new THREE.InstancedMesh(coreGeo, coreMat, 4);
    this.coresInst.frustumCulled = false;
    this.scene.add(this.coresInst);

    for (let i = 0; i < 4; i++) {
      const cfg = ORB_TYPES[i];
      this.coresInst.setColorAt(i, tmpCol.setHex(cfg.color));
      const group = new THREE.Group();
      group.visible = false;

      const lc = document.createElement('canvas');
      lc.width = 160;
      lc.height = 52;
      const lctx = lc.getContext('2d');
      lctx.fillStyle = 'rgba(11, 13, 24, 0.88)';
      lctx.fillRect(4, 4, 152, 44);
      lctx.strokeStyle = '#' + cfg.color.toString(16).padStart(6, '0');
      lctx.lineWidth = 4;
      lctx.strokeRect(4, 4, 152, 44);
      lctx.fillStyle = '#ffffff';
      lctx.font = 'bold 24px Arial, sans-serif';
      lctx.textAlign = 'center';
      lctx.fillText(cfg.label, 80, 35);
      const lTex = new THREE.CanvasTexture(lc);
      lTex.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: lTex, transparent: true }));
      sprite.position.y = 0.98;
      sprite.scale.set(1.3, 0.44, 1);
      group.add(sprite);

      this.scene.add(group);
      this.orbs.push({
        active: false,
        label: cfg.label,
        color: cfg.color,
        basePos: new THREE.Vector3(),
        pos: new THREE.Vector3(),
        phase: i * 1.3,
        coreAngle: 0,
        ringAngle: 0,
        group,
      });
    }
    if (this.coresInst.instanceColor) this.coresInst.instanceColor.needsUpdate = true;
  }

  spawnAllOrbs() {
    const xs = [-3.1, -1.1, 1.1, 3.1];
    const zs = [-2.2, -2.9, -2.9, -2.2];
    for (let i = 0; i < this.orbs.length; i++) {
      const o = this.orbs[i];
      o.active = true;
      o.basePos.set(xs[i], 1.55, zs[i]);
      o.pos.copy(o.basePos);
      o.group.position.copy(o.pos);
      o.group.visible = true;
    }
  }

  getActiveOrbCount() {
    let n = 0;
    for (let i = 0; i < this.orbs.length; i++) {
      if (this.orbs[i].active) n++;
    }
    return n;
  }

  startBoss() {
    this.bossActive = true;
    this.bossHp = 100;
    this.bossStage = 1;
  }

  damageBoss(amount) {
    if (!this.bossActive) return false;
    this.bossHp = Math.max(0, this.bossHp - amount);
    if (this.bossHp > 66) this.bossStage = 1;
    else if (this.bossHp > 33) this.bossStage = 2;
    else this.bossStage = 3;

    if (this.bossHp <= 0) {
      this.bossActive = false;
      return true;
    }
    return false;
  }

  /**
   * Directional Aim Deflect:
   * Checks if Boss or any active Orb falls within Chintu's aimed directional cone.
   * If yes, snaps cleanly onto that target; otherwise flies along player's aim vector!
   */
  computeDeflectDir(fromPos, aimDir, outVec) {
    let bestDot = CONFIG.COMBAT.AIM_ASSIST_DOT;
    let bestTarget = null;

    if (this.bossActive) {
      this._tmpDir.subVectors(this.bossPos, fromPos).normalize();
      const d = this._tmpDir.x * aimDir.x + this._tmpDir.z * aimDir.z;
      if (d > bestDot * 0.85) {
        bestDot = d;
        bestTarget = this.bossPos;
      }
    }

    for (let i = 0; i < this.orbs.length; i++) {
      const o = this.orbs[i];
      if (!o.active) continue;
      this._tmpDir.subVectors(o.pos, fromPos).normalize();
      const d = this._tmpDir.x * aimDir.x + this._tmpDir.z * aimDir.z;
      if (d > bestDot) {
        bestDot = d;
        bestTarget = o.pos;
      }
    }

    if (bestTarget) {
      outVec.subVectors(bestTarget, fromPos).normalize();
      return outVec;
    }

    outVec.set(aimDir.x, 0.08, aimDir.z).normalize();
    return outVec;
  }

  checkDeflectedHit(proj, mummyX) {
    if (this.bossActive && proj.pos.distanceTo(this.bossPos) <= 2.1) {
      return { hit: 'BOSS' };
    }

    for (let i = 0; i < this.orbs.length; i++) {
      const o = this.orbs[i];
      if (!o.active) continue;
      if (proj.pos.distanceTo(o.pos) <= 1.25) {
        o.active = false;
        o.group.visible = false;
        return { hit: 'ORB', orb: o };
      }
    }

    // Direct hit on Mummy pacing along z ~ -4.55!
    if (Math.abs(proj.pos.z - (-4.55)) <= 0.9 && Math.abs(proj.pos.x - mummyX) <= 1.1) {
      return { hit: 'MUMMY' };
    }

    return null;
  }

  update(dt, elapsed) {
    for (let i = 0; i < this.orbs.length; i++) {
      const o = this.orbs[i];
      if (!o.active) {
        this._dummy.position.set(0, -100, 0);
        this._dummy.scale.setScalar(0.0001);
        this._dummy.updateMatrix();
        this.ringsInst.setMatrixAt(i, this._dummy.matrix);
        this.coresInst.setMatrixAt(i, this._dummy.matrix);
        continue;
      }
      o.pos.y = o.basePos.y + Math.sin(elapsed * 2.6 + o.phase) * 0.2;
      o.group.position.copy(o.pos);
      o.coreAngle += dt * 2.0;
      o.ringAngle += dt * 2.5;

      this._dummy.position.copy(o.pos);
      this._dummy.rotation.set(0, o.coreAngle, 0);
      this._dummy.scale.setScalar(1);
      this._dummy.updateMatrix();
      this.coresInst.setMatrixAt(i, this._dummy.matrix);

      this._dummy.rotation.set(Math.PI / 3, 0, o.ringAngle);
      this._dummy.updateMatrix();
      this.ringsInst.setMatrixAt(i, this._dummy.matrix);
    }
    this.ringsInst.instanceMatrix.needsUpdate = true;
    this.coresInst.instanceMatrix.needsUpdate = true;
  }

  reset() {
    this.bossActive = false;
    this.bossHp = 100;
    this.bossStage = 1;
    for (let i = 0; i < this.orbs.length; i++) {
      this.orbs[i].active = false;
      this.orbs[i].group.visible = false;
      this._dummy.position.set(0, -100, 0);
      this._dummy.scale.setScalar(0.0001);
      this._dummy.updateMatrix();
      this.ringsInst.setMatrixAt(i, this._dummy.matrix);
      this.coresInst.setMatrixAt(i, this._dummy.matrix);
    }
    this.ringsInst.instanceMatrix.needsUpdate = true;
    this.coresInst.instanceMatrix.needsUpdate = true;
  }
}
