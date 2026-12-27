import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Stylized 3D Player ("Chintu"):
 * - Lathe hoodie + collar + drawstrings + curved TubeGeometry headphones + shades
 * - Smooth procedural run, dash squash/stretch, & Matrix Parry backward-lean + high-kick pose
 * - Volumetric-style UV Flashlight Cone during Power-Cut mode
 */
export class Player {
  constructor(scene) {
    this.scene = scene;
    this.pos = new THREE.Vector3(0, 0, 2.4);
    this.vel = new THREE.Vector3(0, 0, 0);
    this.facingYaw = Math.PI;

    this.hp = CONFIG.PLAYER.MAX_HP;
    this.iFrames = 0;

    this.parryTimer = 0;
    this.parryCooldown = 0;
    this.parryLandedThisSwing = false;
    this.matrixPoseTimer = 0;
    this.parryKickTimer = 0;

    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashDir = new THREE.Vector3(0, 0, -1);

    this.feverTimer = 0;
    this.uvBeamBlend = 0;
    this.walkPhase = 0;
    this._buildMesh();
  }

  _buildMesh() {
    this.root = new THREE.Group();
    this.root.position.copy(this.pos);

    this.rig = new THREE.Group();
    this.root.add(this.rig);

    this.hoodieMat = new THREE.MeshStandardMaterial({
      color: 0x00b4ff,
      roughness: 0.48,
      metalness: 0.12,
      emissive: 0x004466,
      emissiveIntensity: 0.3,
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4be96, roughness: 0.55 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x161420, roughness: 0.85 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1f2238, roughness: 0.7 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      metalness: 0.6,
      roughness: 0.25,
      emissive: 0xffa200,
      emissiveIntensity: 0.45,
    });

    // Sculpted Lathe Hoodie Torso
    const torsoPts = [
      new THREE.Vector2(0.01, 0.42),
      new THREE.Vector2(0.36, 0.44),
      new THREE.Vector2(0.38, 0.68),
      new THREE.Vector2(0.35, 1.05),
      new THREE.Vector2(0.24, 1.24),
      new THREE.Vector2(0.01, 1.26),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 18), this.hoodieMat);
    torso.castShadow = true;
    this.rig.add(torso);

    // Hood Collar + Drawstrings
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.075, 10, 20), this.hoodieMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.22, -0.02);
    this.rig.add(collar);

    for (const s of [-0.07, 0.07]) {
      const string = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 6), trimMat);
      string.position.set(s, 1.05, 0.33);
      this.rig.add(string);
    }

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 20), skinMat);
    head.position.y = 1.50;
    head.castShadow = true;
    this.rig.add(head);

    // Hair + Stylish Spiky Fringe
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.295, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hair.position.set(0, 1.54, -0.02);
    this.rig.add(hair);

    // Cool Sunglasses Visor
    const shadeMat = new THREE.MeshStandardMaterial({
      color: 0x0b0b18,
      metalness: 0.9,
      roughness: 0.1,
      emissive: 0x00f5d4,
      emissiveIntensity: 0.35,
    });
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.10), shadeMat);
    shades.position.set(0, 1.51, 0.24);
    this.rig.add(shades);

    // Curved TubeGeometry Headphones + Earcups
    const bandCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.30, 1.50, 0),
      new THREE.Vector3(-0.24, 1.80, 0),
      new THREE.Vector3(0, 1.86, 0),
      new THREE.Vector3(0.24, 1.80, 0),
      new THREE.Vector3(0.30, 1.50, 0),
    ]);
    const headband = new THREE.Mesh(new THREE.TubeGeometry(bandCurve, 16, 0.032, 8, false), goldMat);
    this.rig.add(headband);

    const earGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.09, 14);
    earGeo.rotateZ(Math.PI / 2);
    const earL = new THREE.Mesh(earGeo, goldMat);
    earL.position.set(-0.30, 1.50, 0);
    const earR = earL.clone();
    earR.position.x = 0.30;
    this.rig.add(earL, earR);

    // Capsule Arms with Hands
    this.armL = new THREE.Group();
    this.armL.position.set(-0.40, 1.14, 0);
    const armMeshL = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.38, 6, 10), this.hoodieMat);
    armMeshL.position.y = -0.22;
    armMeshL.castShadow = true;
    const handL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), skinMat);
    handL.position.y = -0.45;
    this.armL.add(armMeshL, handL);

    this.armR = this.armL.clone();
    this.armR.position.x = 0.40;
    this.rig.add(this.armL, this.armR);

    // Capsule Legs with Styled Sneakers
    this.legL = new THREE.Group();
    this.legL.position.set(-0.15, 0.48, 0);
    const legMeshL = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.32, 6, 10), pantsMat);
    legMeshL.position.y = -0.20;
    legMeshL.castShadow = true;
    const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.30), trimMat);
    shoeL.position.set(0, -0.41, 0.05);
    const soleL = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.04, 0.31), new THREE.MeshBasicMaterial({ color: 0x00f5d4 }));
    soleL.position.set(0, -0.46, 0.05);
    this.legL.add(legMeshL, shoeL, soleL);

    this.legR = this.legL.clone();
    this.legR.position.x = 0.15;
    this.rig.add(this.legL, this.legR);

    // Volumetric Flashlight Cone (for Power-Cut UV mode)
    this.coneMat = new THREE.MeshBasicMaterial({
      color: 0x00f5d4,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const coneGeo = new THREE.ConeGeometry(1.75, 6.0, 24, 1, true);
    coneGeo.translate(0, -3.0, 0);
    coneGeo.rotateX(-Math.PI / 2);
    this.uvCone = new THREE.Mesh(coneGeo, this.coneMat);
    this.uvCone.position.set(0, 1.05, 0.25);
    this.uvCone.visible = false;
    this.rig.add(this.uvCone);

    // Contact Shadow Disc
    this.shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.58, 24),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.36, depthWrite: false })
    );
    this.shadowDisc.rotation.x = -Math.PI / 2;
    this.shadowDisc.position.y = 0.03;
    this.root.add(this.shadowDisc);

    // Parry Aura Ring around Chintu
    this.parryRingMat = new THREE.MeshBasicMaterial({
      color: CONFIG.COLORS.GOLD,
      transparent: true,
      opacity: 0.42,
    });
    this.parryRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.05, 12, 46), this.parryRingMat);
    this.parryRing.rotation.x = -Math.PI / 2;
    this.parryRing.position.y = 0.09;
    this.root.add(this.parryRing);

    // Active Parry Burst Ring
    this.burstMat = new THREE.MeshBasicMaterial({
      color: CONFIG.COLORS.CYAN,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    this.burstRing = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.48, 36), this.burstMat);
    this.burstRing.rotation.x = -Math.PI / 2;
    this.burstRing.position.y = 0.14;
    this.root.add(this.burstRing);

    this.scene.add(this.root);
  }

  getParryRadius() {
    return this.feverTimer > 0 ? CONFIG.PLAYER.FEVER_PARRY_RADIUS : CONFIG.PLAYER.PARRY_RADIUS;
  }

  isParryActive() {
    return this.parryTimer > 0;
  }

  isPerfectWindow() {
    if (this.parryTimer <= 0) return false;
    const elapsedInParry = CONFIG.PLAYER.PARRY_WINDOW - this.parryTimer;
    return elapsedInParry <= CONFIG.PLAYER.PERFECT_WINDOW;
  }

  isInvulnerable() {
    return this.iFrames > 0 || this.dashTimer > 0 || this.feverTimer > 0;
  }

  triggerParry() {
    if (this.parryTimer > 0 || this.parryCooldown > 0) return false;
    this.parryTimer = CONFIG.PLAYER.PARRY_WINDOW;
    this.parryKickTimer = 0.24;
    this.parryLandedThisSwing = false;
    return true;
  }

  markParrySuccess(isPerfect) {
    this.parryLandedThisSwing = true;
    this.parryCooldown = 0.05;
    if (isPerfect) {
      this.matrixPoseTimer = 0.42;
      this.parryKickTimer = 0.36;
    }
  }

  triggerDash(inputX, inputZ) {
    if (this.dashTimer > 0 || this.dashCooldown > 0) return false;
    this.dashTimer = CONFIG.PLAYER.DASH_DURATION;
    this.dashCooldown = CONFIG.PLAYER.DASH_COOLDOWN;

    if (Math.hypot(inputX, inputZ) > 0.15) {
      this.dashDir.set(inputX, 0, inputZ).normalize();
    } else if (this.vel.lengthSq() > 0.4) {
      this.dashDir.copy(this.vel).setY(0).normalize();
    } else {
      this.dashDir.set(Math.sin(this.facingYaw), 0, Math.cos(this.facingYaw)).normalize();
    }
    this.vel.copy(this.dashDir).multiplyScalar(CONFIG.PLAYER.DASH_SPEED);
    return true;
  }

  takeDamage() {
    if (this.isInvulnerable()) return false;
    this.hp = Math.max(0, this.hp - 1);
    this.iFrames = CONFIG.PLAYER.HIT_IFRAMES;
    return true;
  }

  healOne() {
    if (this.hp < CONFIG.PLAYER.MAX_HP) {
      this.hp += 1;
      return true;
    }
    return false;
  }

  activateFever() {
    this.feverTimer = CONFIG.JUICE.FEVER_DURATION;
  }

  step(dt, inputX, inputZ, isUvMode = false) {
    if (this.iFrames > 0) this.iFrames = Math.max(0, this.iFrames - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.matrixPoseTimer > 0) this.matrixPoseTimer = Math.max(0, this.matrixPoseTimer - dt);
    if (this.parryKickTimer > 0) this.parryKickTimer = Math.max(0, this.parryKickTimer - dt);
    if (this.feverTimer > 0) this.feverTimer = Math.max(0, this.feverTimer - dt);

    this.uvBeamBlend = THREE.MathUtils.lerp(this.uvBeamBlend, isUvMode ? 1 : 0, 1 - Math.exp(-6 * dt));
    this.uvCone.visible = this.uvBeamBlend > 0.02;
    this.coneMat.opacity = this.uvBeamBlend * 0.105;

    if (this.parryTimer > 0) {
      this.parryTimer = Math.max(0, this.parryTimer - dt);
      if (this.parryTimer === 0 && !this.parryLandedThisSwing) {
        this.parryCooldown = CONFIG.PLAYER.PARRY_WHIFF_COOLDOWN;
      }
    } else if (this.parryCooldown > 0) {
      this.parryCooldown = Math.max(0, this.parryCooldown - dt);
    }

    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      this.vel.copy(this.dashDir).multiplyScalar(CONFIG.PLAYER.DASH_SPEED);
    } else {
      const mag = Math.hypot(inputX, inputZ);
      if (mag > 0.05) {
        const nx = inputX / Math.max(1, mag);
        const nz = inputZ / Math.max(1, mag);
        this.vel.x += nx * CONFIG.PLAYER.ACCEL * dt;
        this.vel.z += nz * CONFIG.PLAYER.ACCEL * dt;
      }
      const damp = Math.exp(-CONFIG.PLAYER.DAMPING * dt);
      this.vel.x *= damp;
      this.vel.z *= damp;

      const speed = Math.hypot(this.vel.x, this.vel.z);
      if (speed > CONFIG.PLAYER.MOVE_SPEED) {
        const s = CONFIG.PLAYER.MOVE_SPEED / speed;
        this.vel.x *= s;
        this.vel.z *= s;
      }
    }

    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;

    if (this.pos.x < CONFIG.ARENA.MIN_X) {
      this.pos.x = CONFIG.ARENA.MIN_X;
      this.vel.x = 0;
    } else if (this.pos.x > CONFIG.ARENA.MAX_X) {
      this.pos.x = CONFIG.ARENA.MAX_X;
      this.vel.x = 0;
    }
    if (this.pos.z < CONFIG.ARENA.MIN_Z) {
      this.pos.z = CONFIG.ARENA.MIN_Z;
      this.vel.z = 0;
    } else if (this.pos.z > CONFIG.ARENA.MAX_Z) {
      this.pos.z = CONFIG.ARENA.MAX_Z;
      this.vel.z = 0;
    }

    this._updateVisuals(dt);
  }

  _updateVisuals(dt) {
    this.root.position.copy(this.pos);

    const speed = Math.hypot(this.vel.x, this.vel.z);
    if (speed > 0.6) {
      const targetYaw = Math.atan2(this.vel.x, this.vel.z);
      let diff = targetYaw - this.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingYaw += diff * Math.min(1, dt * 16);
    } else {
      let diff = Math.PI - this.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingYaw += diff * Math.min(1, dt * 6);
    }
    this.rig.rotation.y = this.facingYaw;

    // Dramatic Matrix Kick + Neo Lean Pose on Parry!
    if (this.parryKickTimer > 0) {
      this.legR.rotation.x = -1.35; // High kick forward!
      this.legL.rotation.x = 0.25;
      this.armL.rotation.x = -0.8;
      this.armR.rotation.x = 0.65;
    } else if (speed > 0.5 && this.dashTimer <= 0) {
      this.walkPhase += dt * speed * 2.1;
      const swing = Math.sin(this.walkPhase) * 0.68;
      this.legL.rotation.x = swing;
      this.legR.rotation.x = -swing;
      this.armL.rotation.x = -swing * 0.85;
      this.armR.rotation.x = swing * 0.85;
      this.rig.position.y = Math.abs(Math.cos(this.walkPhase)) * 0.09;
    } else {
      // Subtle idle breathing bounce
      this.legL.rotation.x *= 0.8;
      this.legR.rotation.x *= 0.8;
      this.armL.rotation.x *= 0.8;
      this.armR.rotation.x *= 0.8;
      this.rig.position.y = Math.sin(performance.now() * 0.004) * 0.03;
    }

    if (this.matrixPoseTimer > 0) {
      this.rig.rotation.x = -0.52; // Dramatic Matrix backward lean
      this.rig.scale.set(1.08, 0.94, 1.08);
    } else if (this.dashTimer > 0) {
      this.rig.rotation.x = 0.30;
      this.rig.scale.set(0.84, 1.12, 1.22);
    } else {
      this.rig.rotation.x = THREE.MathUtils.lerp(this.rig.rotation.x, 0, Math.min(1, dt * 14));
      this.rig.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 14));
    }

    if (this.iFrames > 0) {
      this.rig.visible = Math.floor(this.iFrames * 20) % 2 === 0;
    } else {
      this.rig.visible = true;
    }

    const ringScale = this.getParryRadius() / 1.15;
    this.parryRing.scale.setScalar(ringScale);

    if (this.isParryActive()) {
      const perfect = this.isPerfectWindow();
      this.parryRingMat.color.setHex(perfect ? CONFIG.COLORS.ACID_LIME : CONFIG.COLORS.CYAN);
      this.parryRingMat.opacity = 0.98;
      this.burstMat.opacity = perfect ? 0.72 : 0.4;
      this.burstMat.color.setHex(perfect ? CONFIG.COLORS.ACID_LIME : CONFIG.COLORS.CYAN);
      const pProg = 1 - this.parryTimer / CONFIG.PLAYER.PARRY_WINDOW;
      this.burstRing.scale.setScalar(0.85 + pProg * 0.7);
    } else if (this.feverTimer > 0) {
      this.parryRingMat.color.setHex(CONFIG.COLORS.GOLD);
      this.parryRingMat.opacity = 0.9;
      this.burstMat.opacity = 0.25;
      this.burstMat.color.setHex(CONFIG.COLORS.GOLD);
      this.burstRing.scale.setScalar(1.3);
    } else {
      this.parryRingMat.color.setHex(this.parryCooldown > 0 ? 0x666688 : CONFIG.COLORS.GOLD);
      this.parryRingMat.opacity = this.parryCooldown > 0 ? 0.2 : 0.42;
      this.burstMat.opacity = 0;
    }

    this.hoodieMat.emissive.setHex(this.feverTimer > 0 ? 0xffa200 : 0x004466);
    this.hoodieMat.emissiveIntensity = this.feverTimer > 0 ? 0.95 : 0.3;
  }

  reset() {
    this.pos.set(0, 0, 2.4);
    this.vel.set(0, 0, 0);
    this.facingYaw = Math.PI;
    this.hp = CONFIG.PLAYER.MAX_HP;
    this.iFrames = 0;
    this.parryTimer = 0;
    this.parryCooldown = 0;
    this.parryLandedThisSwing = false;
    this.matrixPoseTimer = 0;
    this.parryKickTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.feverTimer = 0;
    this.uvBeamBlend = 0;
    this.uvCone.visible = false;
    this.rig.visible = true;
    this.rig.rotation.set(0, Math.PI, 0);
    this.rig.scale.set(1, 1, 1);
    this.root.position.copy(this.pos);
    this._updateVisuals(0.016);
  }
}
