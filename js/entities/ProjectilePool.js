import * as THREE from 'three';
import { CONFIG } from '../config.js';

const POOL_SIZE = 40;
const HAZARD_POOL_SIZE = 8;

/**
 * Pre-allocated Pool of 3D Projectiles (Chappal, Belan, Steel Tiffin, Golden Chappal)
 * + Unblockable Red F-Stamp Floor Hazards. Zero per-frame heap allocations.
 */
export class ProjectilePool {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
    this.hazards = [];
    this._tmpVec = new THREE.Vector3();

    this._initProjectiles();
    this._initHazards();
  }

  _buildChappalMesh(isGold) {
    const g = new THREE.Group();
    const soleMat = new THREE.MeshStandardMaterial({
      color: isGold ? 0xffd166 : 0x1d9bf0,
      roughness: 0.35,
      metalness: isGold ? 0.7 : 0.1,
      emissive: isGold ? 0xff8800 : 0x004488,
      emissiveIntensity: isGold ? 0.6 : 0.25,
    });
    const strapMat = new THREE.MeshStandardMaterial({
      color: isGold ? 0xff2a85 : 0xffffff,
      roughness: 0.4,
      emissive: isGold ? 0xff2a85 : 0x111111,
      emissiveIntensity: isGold ? 0.5 : 0.1,
    });

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.86), soleMat);
    sole.castShadow = true;
    g.add(sole);

    const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.45), strapMat);
    strapL.position.set(-0.08, 0.08, 0.06);
    strapL.rotation.y = 0.32;
    const strapR = strapL.clone();
    strapR.position.x = 0.08;
    strapR.rotation.y = -0.32;
    g.add(strapL, strapR);
    return g;
  }

  _buildBelanMesh() {
    const g = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xc68642,
      roughness: 0.5,
      emissive: 0x3b1f00,
      emissiveIntensity: 0.25,
    });
    const handleMat = new THREE.MeshStandardMaterial({
      color: 0xef233c,
      roughness: 0.4,
      emissive: 0x550011,
      emissiveIntensity: 0.3,
    });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.85, 12), woodMat);
    body.rotation.z = Math.PI / 2;
    body.castShadow = true;
    g.add(body);

    for (const s of [-1, 1]) {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.26, 10), handleMat);
      handle.rotation.z = Math.PI / 2;
      handle.position.x = s * 0.54;
      g.add(handle);
    }
    return g;
  }

  _buildTiffinMesh() {
    const g = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      metalness: 0.85,
      roughness: 0.22,
      emissive: 0xffa200,
      emissiveIntensity: 0.25,
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.62, 16), steelMat);
    body.castShadow = true;
    g.add(body);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.33, 0.04, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.22;
    g.add(rim);
    return g;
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

      // Glow aura ring so projectiles read crisply in UV & normal modes
      const auraMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.55 });
      const aura = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.48, 20), auraMat);
      aura.rotation.x = -Math.PI / 2;
      root.add(aura);

      // Ground contact shadow disc
      const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false });
      const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16), shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.visible = false;

      this.scene.add(root, shadow);

      this.items.push({
        active: false,
        state: 'INCOMING', // INCOMING | DEFLECTED
        type: 'chappal', // chappal | belan | tiffin | golden
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        radius: 0.46,
        bounced: false,
        targetObj: null,
        age: 0,
        root,
        meshes: { chappal: chappalMesh, golden: goldMesh, belan: belanMesh, tiffin: tiffinMesh },
        aura,
        auraMat,
        shadow,
        shadowMat,
      });
    }
  }

  _initHazards() {
    for (let i = 0; i < HAZARD_POOL_SIZE; i++) {
      const group = new THREE.Group();
      group.visible = false;

      const outer = new THREE.Mesh(
        new THREE.RingGeometry(1.52, 1.72, 32),
        new THREE.MeshBasicMaterial({ color: CONFIG.COLORS.DANGER_RED, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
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
        new THREE.BoxGeometry(1.2, 0.45, 1.2),
        new THREE.MeshStandardMaterial({
          color: 0xff2a55,
          emissive: 0xff0033,
          emissiveIntensity: 0.7,
          roughness: 0.3,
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
    p.targetObj = null;
    p.age = 0;

    // Velocity toward target
    this._tmpVec.subVectors(targetPos, startPos);
    const dist = Math.max(0.1, this._tmpVec.length());
    const travelTime = dist / speed;

    if (type === 'tiffin') {
      // Lob arc with gravity = 22
      p.vel.x = this._tmpVec.x / travelTime;
      p.vel.z = this._tmpVec.z / travelTime;
      p.vel.y = (targetPos.y - startPos.y + 0.5 * 22 * travelTime * travelTime) / travelTime;
      p.radius = 0.55;
    } else {
      this._tmpVec.normalize().multiplyScalar(speed);
      p.vel.copy(this._tmpVec);
      p.radius = type === 'belan' ? 0.52 : 0.48;
    }

    // Toggle exact sub-mesh
    for (const k of Object.keys(p.meshes)) {
      p.meshes[k].visible = k === type;
    }
    p.auraMat.color.setHex(
      type === 'golden'
        ? CONFIG.COLORS.GOLD
        : isUvMode
        ? CONFIG.COLORS.MAGENTA
        : CONFIG.COLORS.CYAN
    );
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
    p.targetObj = null;
    const speed = isPerfect ? 26 : 20;
    this._tmpVec.subVectors(targetPos, p.pos).normalize().multiplyScalar(speed);
    p.vel.copy(this._tmpVec);
    p.auraMat.color.setHex(isPerfect ? CONFIG.COLORS.ACID_LIME : CONFIG.COLORS.GOLD);
    p.auraMat.opacity = 0.9;
  }

  deactivate(p) {
    p.active = false;
    p.root.visible = false;
    p.shadow.visible = false;
  }

  step(dt, player, callbacks) {
    // 1. Update Projectiles
    const parryRadius = player.getParryRadius();
    const parryActive = player.isParryActive();

    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      p.age += dt;

      // Gravity for Tiffin lob
      if (p.state === 'INCOMING' && p.type === 'tiffin') {
        p.vel.y -= 22 * dt;
      }

      p.pos.addScaledVector(p.vel, dt);

      // Tiffin bounce once on marble floor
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

      // Spin visuals
      p.root.position.copy(p.pos);
      p.root.rotation.y += dt * (p.state === 'DEFLECTED' ? 22 : 12);
      p.root.rotation.x += dt * (p.type === 'belan' ? 14 : 6);

      // Contact shadow disc
      const h = Math.max(0, p.pos.y);
      p.shadow.position.set(p.pos.x, 0.025, p.pos.z);
      const sc = Math.max(0.28, 1 - h * 0.14);
      p.shadow.scale.setScalar(sc);
      p.shadowMat.opacity = Math.max(0.1, 0.38 * sc);

      // Out of bounds cleanup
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

      // Collision checks
      if (p.state === 'INCOMING') {
        const dx = p.pos.x - player.pos.x;
        const dz = p.pos.z - player.pos.z;
        const distXZ = Math.hypot(dx, dz);

        // Check Parry Radius first!
        if (parryActive && distXZ <= parryRadius + p.radius && p.pos.y <= 2.6) {
          const isPerfect = player.isPerfectWindow() || player.feverTimer > 0;
          callbacks.onParryProjectile?.(p, isPerfect);
          continue;
        }

        // Check Player Body Hit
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

    // 2. Update Red F-Stamp Floor Hazards
    for (let i = 0; i < this.hazards.length; i++) {
      const hz = this.hazards[i];
      if (!hz.active) continue;

      if (!hz.detonated) {
        hz.timer += dt;
        const prog = Math.min(1, hz.timer / hz.duration);
        hz.fill.scale.setScalar(0.08 + prog * 0.92);
        hz.fillMat.opacity = 0.2 + prog * 0.45;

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
