import * as THREE from 'three';

const MAX_SPARKS = 110;
const MAX_CONFETTI = 80;
const MAX_RINGS = 5;

/**
 * InstancedMesh Particle & Victory Paper Confetti System:
 * - Only 2 InstancedMesh draw calls for up to 190 3D particles/confetti!
 * - Zero-GC Matrix4/Color updates.
 */
export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.sparks = [];
    this.confetti = [];
    this.rings = [];

    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();

    // 1. Instanced Sparks
    const sparkGeo = new THREE.BoxGeometry(0.13, 0.13, 0.13);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.sparkInst = new THREE.InstancedMesh(sparkGeo, sparkMat, MAX_SPARKS);
    this.sparkInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sparkInst.frustumCulled = false;
    this.scene.add(this.sparkInst);

    for (let i = 0; i < MAX_SPARKS; i++) {
      this.sparks.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(),
        life: 0,
        maxLife: 0.45,
      });
      this._hideMatrix(this.sparkInst, i);
      this.sparkInst.setColorAt(i, this._color.setHex(0xffffff));
    }

    // 2. Instanced Victory Paper Confetti (Report Card Shatter!)
    const confGeo = new THREE.PlaneGeometry(0.28, 0.38);
    const confMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    this.confInst = new THREE.InstancedMesh(confGeo, confMat, MAX_CONFETTI);
    this.confInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.confInst.frustumCulled = false;
    this.scene.add(this.confInst);

    for (let i = 0; i < MAX_CONFETTI; i++) {
      this.confetti.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(),
        life: 0,
        maxLife: 2.6,
      });
      this._hideMatrix(this.confInst, i);
      this.confInst.setColorAt(i, this._color.setHex(0xffffff));
    }

    // 3. Expanding Shockwave Rings
    const ringGeo = new THREE.RingGeometry(0.45, 0.65, 24);
    for (let i = 0; i < MAX_RINGS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x00f0ff,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.rings.push({ active: false, life: 0, maxLife: 0.36, maxScale: 4.5, mesh, mat });
    }
  }

  _hideMatrix(inst, index) {
    this._dummy.position.set(0, -100, 0);
    this._dummy.scale.setScalar(0.0001);
    this._dummy.updateMatrix();
    inst.setMatrixAt(index, this._dummy.matrix);
  }

  emitBurst(pos, colorHex, count = 18, speed = 7.5) {
    let spawned = 0;
    this._color.setHex(colorHex);
    for (let i = 0; i < MAX_SPARKS && spawned < count; i++) {
      const p = this.sparks[i];
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.32 + Math.random() * 0.25;
      p.pos.copy(pos);
      const theta = Math.random() * Math.PI * 2;
      const up = 0.35 + Math.random() * 0.85;
      const spd = speed * (0.55 + Math.random() * 0.65);
      p.vel.set(Math.cos(theta) * spd, up * spd * 0.7, Math.sin(theta) * spd);
      p.rot.set(Math.random() * 3, Math.random() * 3, 0);
      this.sparkInst.setColorAt(i, this._color);
      spawned++;
    }
    if (this.sparkInst.instanceColor) this.sparkInst.instanceColor.needsUpdate = true;
  }

  emitVictoryConfetti(origin) {
    const palette = [0xffffff, 0xffd166, 0x00f0ff, 0xff2a55, 0xb5ff00];
    for (let i = 0; i < MAX_CONFETTI; i++) {
      const c = this.confetti[i];
      c.active = true;
      c.life = 0;
      c.maxLife = 2.2 + Math.random() * 1.2;
      c.pos.set(
        origin.x + (Math.random() - 0.5) * 2.6,
        origin.y + (Math.random() - 0.5) * 1.6,
        origin.z
      );
      c.vel.set(
        (Math.random() - 0.5) * 11,
        3.5 + Math.random() * 7.5,
        (Math.random() - 0.2) * 8
      );
      c.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      this._color.setHex(palette[i % palette.length]);
      this.confInst.setColorAt(i, this._color);
    }
    if (this.confInst.instanceColor) this.confInst.instanceColor.needsUpdate = true;
  }

  emitRing(pos, colorHex, maxScale = 4.5, maxLife = 0.36) {
    const r = this.rings.find((it) => !it.active);
    if (!r) return;
    r.active = true;
    r.life = 0;
    r.maxLife = maxLife;
    r.maxScale = maxScale;
    r.mat.color.setHex(colorHex);
    r.mat.opacity = 0.9;
    r.mesh.position.set(pos.x, Math.max(0.08, pos.y), pos.z);
    r.mesh.scale.setScalar(0.4);
    r.mesh.visible = true;
  }

  getActiveCount() {
    let n = 0;
    for (let i = 0; i < MAX_SPARKS; i++) if (this.sparks[i].active) n++;
    for (let i = 0; i < MAX_CONFETTI; i++) if (this.confetti[i].active) n++;
    return n;
  }

  update(dt) {
    let sparkDirty = false;
    for (let i = 0; i < MAX_SPARKS; i++) {
      const p = this.sparks[i];
      if (!p.active) continue;
      sparkDirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this._hideMatrix(this.sparkInst, i);
        continue;
      }
      p.vel.y -= 18 * dt;
      p.pos.addScaledVector(p.vel, dt);
      if (p.pos.y < 0.08) {
        p.pos.y = 0.08;
        p.vel.y *= -0.4;
      }
      p.rot.x += dt * 10;
      p.rot.y += dt * 12;
      const sc = 1 - p.life / p.maxLife;
      this._dummy.position.copy(p.pos);
      this._dummy.rotation.copy(p.rot);
      this._dummy.scale.setScalar(sc);
      this._dummy.updateMatrix();
      this.sparkInst.setMatrixAt(i, this._dummy.matrix);
    }
    if (sparkDirty) this.sparkInst.instanceMatrix.needsUpdate = true;

    let confDirty = false;
    for (let i = 0; i < MAX_CONFETTI; i++) {
      const c = this.confetti[i];
      if (!c.active) continue;
      confDirty = true;
      c.life += dt;
      if (c.life >= c.maxLife) {
        c.active = false;
        this._hideMatrix(this.confInst, i);
        continue;
      }
      c.vel.y -= 8.5 * dt;
      c.vel.x *= Math.exp(-1.5 * dt);
      c.vel.z *= Math.exp(-1.5 * dt);
      c.pos.addScaledVector(c.vel, dt);
      if (c.pos.y < 0.06) {
        c.pos.y = 0.06;
        c.vel.y = 0;
      }
      c.rot.x += dt * 5;
      c.rot.y += dt * 7;
      this._dummy.position.copy(c.pos);
      this._dummy.rotation.copy(c.rot);
      this._dummy.scale.setScalar(1);
      this._dummy.updateMatrix();
      this.confInst.setMatrixAt(i, this._dummy.matrix);
    }
    if (confDirty) this.confInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < MAX_RINGS; i++) {
      const r = this.rings[i];
      if (!r.active) continue;
      r.life += dt;
      if (r.life >= r.maxLife) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const prog = r.life / r.maxLife;
      r.mesh.scale.setScalar(0.4 + prog * r.maxScale);
      r.mat.opacity = 0.9 * (1 - prog);
    }
  }

  reset() {
    for (let i = 0; i < MAX_SPARKS; i++) {
      this.sparks[i].active = false;
      this._hideMatrix(this.sparkInst, i);
    }
    this.sparkInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < MAX_CONFETTI; i++) {
      this.confetti[i].active = false;
      this._hideMatrix(this.confInst, i);
    }
    this.confInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < MAX_RINGS; i++) {
      this.rings[i].active = false;
      this.rings[i].mesh.visible = false;
    }
  }
}
