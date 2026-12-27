import * as THREE from 'three';
import { CONFIG } from '../config.js';

const ORB_TYPES = [
  { label: 'WIFI', color: 0x00f5d4 },
  { label: 'REEL', color: 0xff2a85 },
  { label: 'RANKED', color: 0x9b5de5 },
  { label: 'TROPHY', color: 0xffd166 },
];

/**
 * Manages Floating Distraction Orbs + Report Card Boss Weakpoint
 */
export class OrbManager {
  constructor(scene) {
    this.scene = scene;
    this.orbs = [];
    this.bossActive = false;
    this.bossHp = 100;
    this.bossPos = new THREE.Vector3(0, 2.7, -4.4);
    this.bossHitFlash = 0;

    this._initOrbs();
  }

  _initOrbs() {
    for (let i = 0; i < 4; i++) {
      const cfg = ORB_TYPES[i % ORB_TYPES.length];
      const group = new THREE.Group();
      group.visible = false;

      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshStandardMaterial({
          color: cfg.color,
          emissive: cfg.color,
          emissiveIntensity: 0.65,
          roughness: 0.2,
          metalness: 0.5,
        })
      );
      core.castShadow = true;
      group.add(core);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.78, 0.045, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
      );
      ring.rotation.x = Math.PI / 3;
      group.add(ring);

      // Crisp Label Sprite above Orb
      const lc = document.createElement('canvas');
      lc.width = 160;
      lc.height = 56;
      const lctx = lc.getContext('2d');
      lctx.fillStyle = 'rgba(12, 8, 24, 0.82)';
      lctx.fillRect(4, 6, 152, 44);
      lctx.strokeStyle = '#' + cfg.color.toString(16).padStart(6, '0');
      lctx.lineWidth = 4;
      lctx.strokeRect(4, 6, 152, 44);
      lctx.fillStyle = '#ffffff';
      lctx.font = 'bold 24px Arial, sans-serif';
      lctx.textAlign = 'center';
      lctx.fillText(cfg.label, 80, 37);
      const lTex = new THREE.CanvasTexture(lc);
      lTex.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: lTex, transparent: true }));
      sprite.position.y = 1.02;
      sprite.scale.set(1.35, 0.48, 1);
      group.add(sprite);

      this.scene.add(group);
      this.orbs.push({
        active: false,
        label: cfg.label,
        color: cfg.color,
        basePos: new THREE.Vector3(),
        pos: new THREE.Vector3(),
        phase: i * 1.4,
        group,
        core,
        ring,
      });
    }
  }

  spawnWaveOrbs(count = 3) {
    const slots = [-4.4, 4.4, -2.5, 2.5];
    let spawned = 0;
    for (let i = 0; i < this.orbs.length && spawned < count; i++) {
      const orb = this.orbs[i];
      if (!orb.active) {
        const x = slots[i % slots.length];
        const z = -2.2 - (spawned % 2) * 0.8;
        orb.active = true;
        orb.basePos.set(x, 1.55, z);
        orb.pos.copy(orb.basePos);
        orb.group.position.copy(orb.pos);
        orb.group.visible = true;
        spawned++;
      }
    }
  }

  ensureMinimumOrbs(minCount = 2) {
    const activeCount = this.orbs.reduce((acc, o) => acc + (o.active ? 1 : 0), 0);
    if (activeCount < minCount) {
      this.spawnWaveOrbs(minCount - activeCount);
    }
  }

  startBoss() {
    this.bossActive = true;
    this.bossHp = 100;
    this.bossHitFlash = 0;
  }

  damageBoss(amount = 20) {
    if (!this.bossActive) return false;
    this.bossHp = Math.max(0, this.bossHp - amount);
    this.bossHitFlash = 0.25;
    if (this.bossHp <= 0) {
      this.bossActive = false;
      return true; // Defeated!
    }
    return false;
  }

  getBestDeflectTarget(fromPos) {
    // 1. Boss takes priority if active
    if (this.bossActive) {
      return { kind: 'BOSS', pos: this.bossPos.clone() };
    }

    // 2. Nearest active Distraction Orb
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < this.orbs.length; i++) {
      const o = this.orbs[i];
      if (!o.active) continue;
      const d = fromPos.distanceToSquared(o.pos);
      if (d < bestDist) {
        bestDist = d;
        best = o;
      }
    }
    if (best) {
      return { kind: 'ORB', orb: best, pos: best.pos.clone() };
    }

    // 3. Fallback: Mummy's Sofa Counter-Hit
    return { kind: 'SOFA', pos: new THREE.Vector3(0, 1.4, -5.2) };
  }

  checkDeflectedHit(proj) {
    // Check Boss Hit
    if (this.bossActive && proj.pos.distanceTo(this.bossPos) <= 1.85) {
      return { hit: 'BOSS' };
    }

    // Check Orb Hit
    for (let i = 0; i < this.orbs.length; i++) {
      const o = this.orbs[i];
      if (!o.active) continue;
      if (proj.pos.distanceTo(o.pos) <= 1.15) {
        o.active = false;
        o.group.visible = false;
        return { hit: 'ORB', orb: o };
      }
    }

    // Check Sofa Counter-Hit
    if (proj.pos.z <= -4.8 && Math.abs(proj.pos.x) <= 2.4) {
      return { hit: 'SOFA' };
    }

    return null;
  }

  update(dt, elapsed) {
    if (this.bossHitFlash > 0) {
      this.bossHitFlash = Math.max(0, this.bossHitFlash - dt);
    }
    for (let i = 0; i < this.orbs.length; i++) {
      const o = this.orbs[i];
      if (!o.active) continue;
      o.pos.y = o.basePos.y + Math.sin(elapsed * 2.8 + o.phase) * 0.22;
      o.group.position.copy(o.pos);
      o.core.rotation.y += dt * 2.1;
      o.core.rotation.x += dt * 1.1;
      o.ring.rotation.z += dt * 2.8;
    }
  }

  reset() {
    this.bossActive = false;
    this.bossHp = 100;
    this.bossHitFlash = 0;
    for (let i = 0; i < this.orbs.length; i++) {
      this.orbs[i].active = false;
      this.orbs[i].group.visible = false;
    }
  }
}
