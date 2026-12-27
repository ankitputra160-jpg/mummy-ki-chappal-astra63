import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { AssetFactory } from '../core/AssetFactory.js';

const POOL_SIZE = 32;
const TRAIL_SEGMENTS = 10;

/**
 * Color-Coded Threat Pool (Zero-GC Hot Loop):
 * - CYAN Air Projectiles ('chappal', 'tiffin'): Thali Parryable!
 * - RED Low Floor Sweep ('sweep'): Unparryable rolling Belan sweep — MUST JUMP!
 * - GOLD Boss Volley ('golden'): Thali Parryable + charges Super Smash!
 */
export class ProjectilePool {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
    this._tmpVec = new THREE.Vector3();

    this.soleGeo = AssetFactory.createChappalSoleGeometry();
    this.strapGeos = AssetFactory.createChappalStrapGeometries();
    this.belanGeo = AssetFactory.createBelanGeometry();
    this.tiffinGeo = AssetFactory.createTiffinBodyGeometry();
    this.woodTex = AssetFactory.createWoodTexture('#c88240', '#7c4518');

    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.33, 0.10, 0),
      new THREE.Vector3(-0.34, 0.45, 0),
      new THREE.Vector3(0, 0.56, 0),
      new THREE.Vector3(0.34, 0.45, 0),
      new THREE.Vector3(0.33, 0.10, 0),
    ]);
    this.tiffinHandleGeo = new THREE.TubeGeometry(handleCurve, 12, 0.025, 6, false);

    this._initProjectiles();
  }

  _buildChappalMesh(isGold) {
    const g = new THREE.Group();
    const soleMat = new THREE.MeshStandardMaterial({
      color: isGold ? 0xffd166 : 0x00b4ff,
      roughness: isGold ? 0.22 : 0.4,
      metalness: isGold ? 0.85 : 0.1,
      emissive: isGold ? 0xff9f1c : 0x00f0ff,
      emissiveIntensity: isGold ? 0.75 : 0.42,
    });
    const strapMat = new THREE.MeshStandardMaterial({
      color: isGold ? 0xffffff : 0xeafaff,
      roughness: 0.3,
      emissive: isGold ? 0xffd166 : 0x00f0ff,
      emissiveIntensity: 0.5,
    });

    const sole = new THREE.Mesh(this.soleGeo, soleMat);
    sole.scale.setScalar(1.08);
    sole.castShadow = true;
    g.add(sole);

    for (const geo of this.strapGeos) {
      const strap = new THREE.Mesh(geo, strapMat);
      strap.scale.setScalar(1.08);
      g.add(strap);
    }
    return g;
  }

  _buildTiffinMesh() {
    const g = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xeef5fc,
      metalness: 0.92,
      roughness: 0.14,
      emissive: 0x00f0ff,
      emissiveIntensity: 0.25,
    });
    const body = new THREE.Mesh(this.tiffinGeo, steelMat);
    body.castShadow = true;
    const handle = new THREE.Mesh(this.tiffinHandleGeo, steelMat);
    g.add(body, handle);
    return g;
  }

  _buildSweepMesh() {
    // Wide glowing RED low floor sweep (Rolling Belan + Crimson Hazard Beam)
    const g = new THREE.Group();
    const belanMat = new THREE.MeshStandardMaterial({
      map: this.woodTex,
      color: 0xff4d6d,
      emissive: 0xff2a55,
      emissiveIntensity: 0.95,
      roughness: 0.35,
    });
    const belan = new THREE.Mesh(this.belanGeo, belanMat);
    belan.scale.set(2.4, 1.3, 1.3);
    belan.castShadow = true;

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.10, 0.10, 3.6, 10),
      new THREE.MeshBasicMaterial({ color: CONFIG.COLORS.DANGER_RED, transparent: true, opacity: 0.78 })
    );
    beam.rotation.z = Math.PI / 2;
    g.add(belan, beam);
    return g;
  }

  _createRibbonTrail() {
    const vertCount = TRAIL_SEGMENTS * 2;
    const positions = new Float32Array(vertCount * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const indices = [];
    for (let i = 0; i < TRAIL_SEGMENTS - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    geo.setIndex(indices);

    const mat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    this.scene.add(mesh);

    const history = [];
    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      history.push(new THREE.Vector3());
    }
    return { mesh, geo, mat, positions, history };
  }

  _updateTrail(p) {
    const tr = p.trail;
    for (let i = TRAIL_SEGMENTS - 1; i > 0; i--) {
      tr.history[i].copy(tr.history[i - 1]);
    }
    tr.history[0].copy(p.pos);

    const posArr = tr.positions;
    const baseHalfW = p.type === 'sweep' ? 0.55 : 0.22;
    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      const pt = tr.history[i];
      const halfW = (1 - i / (TRAIL_SEGMENTS - 1)) * baseHalfW;
      const idx = i * 6;
      posArr[idx] = pt.x - halfW;
      posArr[idx + 1] = pt.y;
      posArr[idx + 2] = pt.z;

      posArr[idx + 3] = pt.x + halfW;
      posArr[idx + 4] = pt.y;
      posArr[idx + 5] = pt.z;
    }
    tr.geo.attributes.position.needsUpdate = true;
  }

  _initProjectiles() {
    for (let i = 0; i < POOL_SIZE; i++) {
      const root = new THREE.Group();
      root.visible = false;

      const chappalMesh = this._buildChappalMesh(false);
      const goldMesh = this._buildChappalMesh(true);
      const tiffinMesh = this._buildTiffinMesh();
      const sweepMesh = this._buildSweepMesh();
      root.add(chappalMesh, goldMesh, tiffinMesh, sweepMesh);

      const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.34, depthWrite: false });
      const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 14), shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.visible = false;

      this.scene.add(root, shadow);
      const trail = this._createRibbonTrail();

      this.items.push({
        active: false,
        state: 'INCOMING',
        type: 'chappal', // chappal | tiffin | golden | sweep
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        radius: 0.48,
        bounced: false,
        age: 0,
        root,
        meshes: { chappal: chappalMesh, golden: goldMesh, tiffin: tiffinMesh, sweep: sweepMesh },
        shadow,
        shadowMat,
        trail,
      });
    }
  }

  spawnProjectile(type, startPos, targetPos, speed) {
    const p = this.items.find((it) => !it.active);
    if (!p) return null;

    p.active = true;
    p.state = 'INCOMING';
    p.type = type;
    p.pos.copy(startPos);
    p.bounced = false;
    p.age = 0;

    if (type === 'sweep') {
      // Floor-level unparryable sweep rushing along Z toward player
      p.pos.y = 0.32;
      this._tmpVec.set(targetPos.x - startPos.x, 0, targetPos.z - startPos.z).normalize().multiplyScalar(speed);
      p.vel.copy(this._tmpVec);
      p.radius = 0.46;
    } else {
      this._tmpVec.subVectors(targetPos, startPos);
      const dist = Math.max(0.1, this._tmpVec.length());
      const travelTime = dist / speed;
      if (type === 'tiffin') {
        p.vel.x = this._tmpVec.x / travelTime;
        p.vel.z = this._tmpVec.z / travelTime;
        p.vel.y = (targetPos.y - startPos.y + 0.5 * 22 * travelTime * travelTime) / travelTime;
        p.radius = 0.54;
      } else {
        this._tmpVec.normalize().multiplyScalar(speed);
        p.vel.copy(this._tmpVec);
        p.radius = 0.48;
      }
    }

    for (const k of Object.keys(p.meshes)) {
      p.meshes[k].visible = k === type;
    }

    const col =
      type === 'sweep'
        ? CONFIG.COLORS.DANGER_RED
        : type === 'golden'
        ? CONFIG.COLORS.GOLD
        : CONFIG.COLORS.CYAN;
    p.trail.mat.color.setHex(col);
    p.trail.mat.opacity = type === 'sweep' ? 0.65 : 0.48;

    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      p.trail.history[i].copy(p.pos);
    }
    p.trail.mesh.visible = true;

    p.root.position.copy(p.pos);
    p.root.rotation.set(0, 0, 0);
    p.root.visible = true;
    p.shadow.visible = true;
    return p;
  }

  deflectAlongDir(p, dirVec, isPerfect) {
    p.state = 'DEFLECTED';
    const speed = isPerfect ? 26 : 21;
    p.vel.copy(dirVec).normalize().multiplyScalar(speed);
    const col = isPerfect ? CONFIG.COLORS.LIME : CONFIG.COLORS.GOLD;
    p.trail.mat.color.setHex(col);
    p.trail.mat.opacity = 0.88;
  }

  deactivate(p) {
    p.active = false;
    p.root.visible = false;
    p.shadow.visible = false;
    p.trail.mesh.visible = false;
  }

  step(dt, player, callbacks) {
    const parryActive = player.isParryActive();
    const parryRadius = CONFIG.PLAYER.PARRY_RADIUS;

    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      p.age += dt;

      if (p.state === 'INCOMING' && p.type === 'tiffin') {
        p.vel.y -= 22 * dt;
      }

      p.pos.addScaledVector(p.vel, dt);

      if (p.state === 'INCOMING' && p.type === 'tiffin' && p.pos.y <= 0.35 && p.vel.y < 0) {
        p.pos.y = 0.35;
        if (!p.bounced) {
          p.bounced = true;
          p.vel.y = 6.2;
          callbacks.onBounce?.(p.pos);
        } else {
          p.vel.y = 0;
        }
      }

      p.root.position.copy(p.pos);
      if (p.type === 'sweep') {
        p.root.rotation.x += dt * 16; // spinning rolling belan sweep
      } else {
        p.root.rotation.y += dt * (p.state === 'DEFLECTED' ? 22 : 12);
        p.root.rotation.x += dt * 5;
      }
      this._updateTrail(p);

      const h = Math.max(0, p.pos.y);
      p.shadow.position.set(p.pos.x, 0.025, p.pos.z);
      const sc = Math.max(0.28, 1 - h * 0.14);
      p.shadow.scale.setScalar(sc);
      p.shadowMat.opacity = Math.max(0.1, 0.34 * sc);

      if (
        p.pos.z > 8.5 ||
        p.pos.z < -8.0 ||
        Math.abs(p.pos.x) > 10.5 ||
        p.pos.y > 10 ||
        p.age > 6.5
      ) {
        this.deactivate(p);
        continue;
      }

      if (p.state === 'INCOMING') {
        const dx = p.pos.x - player.pos.x;
        const dz = p.pos.z - player.pos.z;

        if (p.type === 'sweep') {
          // Wide horizontal sweep bar: UNPARRYABLE! Must JUMP (player.pos.y >= 0.72) or Dash!
          if (Math.abs(dx) <= 1.85 && Math.abs(dz) <= 0.58 && player.pos.y < 0.72) {
            if (player.takeDamage()) {
              callbacks.onPlayerHit?.(p);
            }
            this.deactivate(p);
          }
          continue;
        }

        const distXZ = Math.hypot(dx, dz);
        const dy = Math.abs(p.pos.y - (player.pos.y + 1.0));

        if (parryActive && distXZ <= parryRadius + p.radius && dy <= 1.65) {
          const isPerfect = player.isPerfectWindow();
          callbacks.onParryProjectile?.(p, isPerfect);
          continue;
        }

        if (distXZ <= CONFIG.PLAYER.RADIUS + p.radius * 0.7 && dy <= 1.05) {
          if (player.takeDamage()) {
            callbacks.onPlayerHit?.(p);
          }
          this.deactivate(p);
        }
      } else if (p.state === 'DEFLECTED') {
        callbacks.onDeflectedFlight?.(p, this);
      }
    }
  }

  reset() {
    for (let i = 0; i < this.items.length; i++) {
      this.deactivate(this.items[i]);
    }
  }
}
