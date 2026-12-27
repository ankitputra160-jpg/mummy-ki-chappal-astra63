import * as THREE from 'three';

const MAX_PARTICLES = 130;
const MAX_RINGS = 6;

/**
 * Pooled 3D Spark Particles & Expanding Shockwave Torus Rings
 */
export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.rings = [];

    const geo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5,
        mesh,
        mat,
      });
    }

    const ringGeo = new THREE.RingGeometry(0.4, 0.62, 28);
    for (let i = 0; i < MAX_RINGS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x00f5d4,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.rings.push({
        active: false,
        life: 0,
        maxLife: 0.4,
        maxScale: 4,
        mesh,
        mat,
      });
    }
  }

  emitBurst(pos, colorHex, count = 18, speed = 7) {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.35 + Math.random() * 0.3;
      p.pos.copy(pos);
      const theta = Math.random() * Math.PI * 2;
      const up = 0.35 + Math.random() * 0.9;
      const spd = speed * (0.55 + Math.random() * 0.65);
      p.vel.set(Math.cos(theta) * spd, up * spd * 0.7, Math.sin(theta) * spd);
      p.mat.color.setHex(colorHex);
      p.mat.opacity = 1;
      p.mesh.position.copy(p.pos);
      p.mesh.scale.setScalar(1);
      p.mesh.visible = true;
      spawned++;
    }
  }

  emitRing(pos, colorHex, maxScale = 4.5, maxLife = 0.38) {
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

  update(dt) {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= 16 * dt;
      p.pos.addScaledVector(p.vel, dt);
      if (p.pos.y < 0.08) {
        p.pos.y = 0.08;
        p.vel.y *= -0.45;
      }
      const prog = p.life / p.maxLife;
      p.mesh.position.copy(p.pos);
      p.mesh.rotation.x += dt * 10;
      p.mesh.rotation.y += dt * 12;
      p.mesh.scale.setScalar(1 - prog * 0.7);
      p.mat.opacity = 1 - prog;
    }

    for (let i = 0; i < this.rings.length; i++) {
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
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].active = false;
      this.particles[i].mesh.visible = false;
    }
    for (let i = 0; i < this.rings.length; i++) {
      this.rings[i].active = false;
      this.rings[i].mesh.visible = false;
    }
  }
}
