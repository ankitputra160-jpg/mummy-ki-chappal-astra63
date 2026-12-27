import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { AssetFactory } from '../core/AssetFactory.js';

const POOL_SIZE = 40;
const HAZARD_POOL_SIZE = 8;
const TRAIL_SEGMENTS = 12;

/**
 * Pre-allocated Pool of Sculpted 3D Projectiles (Contoured Hawai Chappal, Turned Belan,
 * 3-Tier Steel Tiffin, Golden Boss Chappal) + 3D Ribbon Motion Trails + Floor F-Stamp Hazards.
 */
export class ProjectilePool {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
    this.hazards = [];
    this._tmpVec = new THREE.Vector3();

    // Shared sculpted geometries & PBR textures (created once, zero runtime allocation)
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
    this.tiffinHandleGeo = new THREE.TubeGeometry(handleCurve, 14, 0.025, 8, false);

    this._initProjectiles();
    this._initHazards();
  }

  _buildChappalMesh(isGold) {
    const g = new THREE.Group();
    const soleMat = new THREE.MeshStandardMaterial({
      color: isGold ? 0xffd166 : 0x1d9bf0,
      roughness: isGold ? 0.22 : 0.42,
      metalness: isGold ? 0.85 : 0.08,
      emissive: isGold ? 0xff8800 : 0x0055aa,
      emissiveIntensity: isGold ? 0.65 : 0.3,
    });
    const strapMat = new THREE.MeshStandardMaterial({
      color: isGold ? 0xff2a85 : 0xffffff,
      roughness: 0.35,
      emissive: isGold ? 0xff2a85 : 0x00f5d4,
      emissiveIntensity: isGold ? 0.65 : 0.22,
    });

    const sole = new THREE.Mesh(this.soleGeo, soleMat);
    sole.scale.setScalar(1.08);
    sole.castShadow = true;
    g.add(sole);

    for (const geo of this.strapGeos) {
      const strap = new THREE.Mesh(geo, strapMat);
      strap.scale.setScalar(1.08);
      strap.castShadow = true;
      g.add(strap);
    }

    // Contrasting footbed trim stripe
    const footbed = new THREE.Mesh(
      new THREE.BoxGeometry(0.30, 0.02, 0.68),
      new THREE.MeshStandardMaterial({ color: isGold ? 0xfff3b0 : 0xeaf6ff, roughness: 0.5 })
    );
    footbed.position.y = 0.055;
    g.add(footbed);
    return g;
  }

  _buildBelanMesh() {
    const g = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({
      map: this.woodTex,
      roughness: 0.48,
      metalness: 0.05,
      emissive: 0x3b1f00,
      emissiveIntensity: 0.22,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xef233c,
      roughness: 0.35,
      emissive: 0x660015,
      emissiveIntensity: 0.35,
    });

    const body = new THREE.Mesh(this.belanGeo, woodMat);
    body.castShadow = true;
    g.add(body);

    for (const s of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), capMat);
      cap.position.x = s * 0.61;
      g.add(cap);
    }
    return g;
  }

  _buildTiffinMesh() {
    const g = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xe6eef6,
      metalness: 0.92,
      roughness: 0.14,
      emissive: 0xffa200,
      emissiveIntensity: 0.18,
    });
    const body = new THREE.Mesh(this.tiffinGeo, steelMat);
    body.castShadow = true;
    g.add(body);

    const handle = new THREE.Mesh(this.tiffinHandleGeo, steelMat);
    handle.castShadow = true;
    g.add(handle);

    const latchMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.7, roughness: 0.25 });
    for (const s of [-1, 1]) {
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, 0.08), latchMat);
      latch.position.set(s * 0.32, 0.02, 0);
      g.add(latch);
    }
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
      color: 0x00f5d4,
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
    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      const pt = tr.history[i];
      const halfW = (1 - i / (TRAIL_SEGMENTS - 1)) * 0.24;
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
      const belanMesh = this._buildBelanMesh();
      const tiffinMesh = this._buildTiffinMesh();
      root.add(chappalMesh, goldMesh, belanMesh, tiffinMesh);

      const auraMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.65 });
      const aura = new THREE.Mesh(new THREE.RingGeometry(0.40, 0.52, 22), auraMat);
      aura.rotation.x = -Math.PI / 2;
      root.add(aura);

      const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false });
      const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.48, 16), shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.visible = false;

      this.scene.add(root, shadow);
      const trail = this._createRibbonTrail();

      this.items.push({
        active: false,
        state: 'INCOMING',
        type: 'chappal',
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        radius: 0.48,
        bounced: false,
        age: 0,
        root,
        meshes: { chappal: chappalMesh, golden: goldMesh, belan: belanMesh, tiffin: tiffinMesh },
        aura,
        auraMat,
        shadow,
        shadowMat,
        trail,
      });
    }
  }

  _initHazards() {
    for (let i = 0; i < HAZARD_POOL_SIZE; i++) {
      const group = new THREE.Group();
      group.visible = false;

      const outer = new THREE.Mesh(
        new THREE.RingGeometry(1.52, 1.74, 32),
        new THREE.MeshBasicMaterial({ color: CONFIG.COLORS.DANGER_RED, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
      );
      outer.rotation.x = -Math.PI / 2;
      outer.position.y = 0.04;

      const fillMat = new THREE.MeshBasicMaterial({
        color: CONFIG.COLORS.DANGER_RED,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
      });
      const fill = new THREE.Mesh(new THREE.CircleGeometry(1.52, 32), fillMat);
      fill.rotation.x = -Math.PI / 2;
      fill.position.y = 0.035;
      fill.scale.setScalar(0.05);

      const stampBlock = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.85, 0.45, 18),
        new THREE.MeshStandardMaterial({
          color: 0xff2a55,
          emissive: 0xff0033,
          emissiveIntensity: 0.85,
          roughness: 0.25,
        })
      );
      stampBlock.position.y = 6.5;
      stampBlock.visible = false;

      group.add(outer, fill, stampBlock);
      this.scene.add(group);

      this.hazards.push({
        active: false,
        x: 0,
        z: 0,
        radius: 1.65,
        timer: 0,
        duration: 1.15,
        detonated: false,
        postTimer: 0,
        group,
        fill,
        fillMat,
        stampBlock,
      });
    }
  }

  spawnProjectile(type, startPos, targetPos, speed, isUvMode = false) {
    const p = this.items.find((it) => !it.active);
    if (!p) return null;

    p.active = true;
    p.state = 'INCOMING';
    p.type = type;
    p.pos.copy(startPos);
    p.bounced = false;
    p.age = 0;

    this._tmpVec.subVectors(targetPos, startPos);
    const dist = Math.max(0.1, this._tmpVec.length());
    const travelTime = dist / speed;

    if (type === 'tiffin') {
      p.vel.x = this._tmpVec.x / travelTime;
      p.vel.z = this._tmpVec.z / travelTime;
      p.vel.y = (targetPos.y - startPos.y + 0.5 * 22 * travelTime * travelTime) / travelTime;
      p.radius = 0.55;
    } else {
      this._tmpVec.normalize().multiplyScalar(speed);
      p.vel.copy(this._tmpVec);
      p.radius = type === 'belan' ? 0.52 : 0.48;
    }

    for (const k of Object.keys(p.meshes)) {
      p.meshes[k].visible = k === type;
    }

    const col =
      type === 'golden'
        ? CONFIG.COLORS.GOLD
        : isUvMode
        ? CONFIG.COLORS.MAGENTA
        : CONFIG.COLORS.CYAN;
    p.auraMat.color.setHex(col);
    p.trail.mat.color.setHex(col);
    p.trail.mat.opacity = isUvMode ? 0.72 : 0.48;

    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      p.trail.history[i].copy(startPos);
    }
    p.trail.mesh.visible = true;

    p.root.position.copy(p.pos);
    p.root.visible = true;
    p.shadow.visible = true;
    return p;
  }

  spawnHazard(x, z, duration = 1.15) {
    const h = this.hazards.find((it) => !it.active);
    if (!h) return null;
    h.active = true;
    h.x = x;
    h.z = z;
    h.timer = 0;
    h.duration = duration;
    h.detonated = false;
    h.postTimer = 0;
    h.group.position.set(x, 0, z);
    h.group.visible = true;
    h.fill.scale.setScalar(0.05);
    h.fillMat.opacity = 0.25;
    h.stampBlock.position.y = 6.5;
    h.stampBlock.visible = false;
    return h;
  }

  deflectProjectile(p, targetPos, isPerfect) {
    p.state = 'DEFLECTED';
    const speed = isPerfect ? 26 : 20;
    this._tmpVec.subVectors(targetPos, p.pos).normalize().multiplyScalar(speed);
    p.vel.copy(this._tmpVec);
    const col = isPerfect ? CONFIG.COLORS.ACID_LIME : CONFIG.COLORS.GOLD;
    p.auraMat.color.setHex(col);
    p.auraMat.opacity = 0.95;
    p.trail.mat.color.setHex(col);
    p.trail.mat.opacity = 0.85;
  }

  deactivate(p) {
    p.active = false;
    p.root.visible = false;
    p.shadow.visible = false;
    p.trail.mesh.visible = false;
  }

  step(dt, player, callbacks) {
    const parryRadius = player.getParryRadius();
    const parryActive = player.isParryActive();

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
          p.vel.y = 6.5;
          callbacks.onBounce?.(p.pos);
        } else {
          p.vel.y = 0;
        }
      }

      p.root.position.copy(p.pos);
      p.root.rotation.y += dt * (p.state === 'DEFLECTED' ? 22 : 12);
      p.root.rotation.x += dt * (p.type === 'belan' ? 14 : 6);
      this._updateTrail(p);

      const h = Math.max(0, p.pos.y);
      p.shadow.position.set(p.pos.x, 0.025, p.pos.z);
      const sc = Math.max(0.28, 1 - h * 0.14);
      p.shadow.scale.setScalar(sc);
      p.shadowMat.opacity = Math.max(0.1, 0.38 * sc);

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
        const distXZ = Math.hypot(dx, dz);

        if (parryActive && distXZ <= parryRadius + p.radius && p.pos.y <= 2.6) {
          const isPerfect = player.isPerfectWindow() || player.feverTimer > 0;
          callbacks.onParryProjectile?.(p, isPerfect);
          continue;
        }

        if (distXZ <= CONFIG.PLAYER.RADIUS + p.radius * 0.75 && p.pos.y <= 1.85) {
          if (player.takeDamage()) {
            callbacks.onPlayerHit?.(p);
          }
          this.deactivate(p);
        }
      } else if (p.state === 'DEFLECTED') {
        callbacks.onDeflectedFlight?.(p, this);
      }
    }

    for (let i = 0; i < this.hazards.length; i++) {
      const hz = this.hazards[i];
      if (!hz.active) continue;

      if (!hz.detonated) {
        hz.timer += dt;
        const prog = Math.min(1, hz.timer / hz.duration);
        hz.fill.scale.setScalar(0.08 + prog * 0.92);
        hz.fillMat.opacity = 0.2 + prog * 0.48;

        if (hz.timer >= hz.duration) {
          hz.detonated = true;
          hz.stampBlock.visible = true;
          hz.stampBlock.position.y = 0.25;
          callbacks.onHazardSlam?.(hz);

          const dist = Math.hypot(player.pos.x - hz.x, player.pos.z - hz.z);
          if (dist <= hz.radius + CONFIG.PLAYER.RADIUS * 0.4) {
            if (player.takeDamage()) {
              callbacks.onPlayerHit?.(null);
            }
          }
        }
      } else {
        hz.postTimer += dt;
        hz.fillMat.opacity = Math.max(0, 0.55 * (1 - hz.postTimer / 0.35));
        hz.stampBlock.position.y = 0.25 + hz.postTimer * 1.5;
        if (hz.postTimer >= 0.35) {
          hz.active = false;
          hz.group.visible = false;
        }
      }
    }
  }

  reset() {
    for (let i = 0; i < this.items.length; i++) {
      this.deactivate(this.items[i]);
    }
    for (let i = 0; i < this.hazards.length; i++) {
      this.hazards[i].active = false;
      this.hazards[i].group.visible = false;
    }
  }
}
