import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Player ("Chintu") 3D Rig, Fixed-Timestep Movement, Dash & Matrix Parry State
 */
export class Player {
  constructor(scene) {
    this.scene = scene;
    this.pos = new THREE.Vector3(0, 0, 2.4);
    this.vel = new THREE.Vector3(0, 0, 0);
    this.facingYaw = 0;

    this.hp = CONFIG.PLAYER.MAX_HP;
    this.iFrames = 0;

    // Parry state
    this.parryTimer = 0;
    this.parryCooldown = 0;
    this.parryLandedThisSwing = false;
    this.matrixPoseTimer = 0;

    // Dash state
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashDir = new THREE.Vector3(0, 0, -1);

    // Fever state
    this.feverTimer = 0;

    this.walkPhase = 0;
    this._buildMesh();
  }

  _buildMesh() {
    this.root = new THREE.Group();
    this.root.position.copy(this.pos);

    this.rig = new THREE.Group();
    this.root.add(this.rig);

    const hoodieMat = new THREE.MeshStandardMaterial({
      color: 0x00c2ff,
      roughness: 0.45,
      metalness: 0.1,
      emissive: 0x004466,
      emissiveIntensity: 0.3,
    });
    this.hoodieMat = hoodieMat;

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4be96, roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x161420, roughness: 0.85 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x22223b, roughness: 0.7 });

    // Torso (Hoodie)
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.82, 14), hoodieMat);
    torso.position.y = 0.86;
    torso.castShadow = true;
    this.rig.add(torso);

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), skinMat);
    head.position.y = 1.48;
    head.castShadow = true;
    this.rig.add(head);

    // Hair + Headphones
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    hair.position.set(0, 1.52, -0.02);
    this.rig.add(hair);

    const bandMat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffa200, emissiveIntensity: 0.4 });
    const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12), bandMat);
    earL.rotation.z = Math.PI / 2;
    earL.position.set(-0.3, 1.48, 0);
    const earR = earL.clone();
    earR.position.x = 0.3;
    this.rig.add(earL, earR);

    // Eyes (facing -Z toward Mummy by default, or facing movement)
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.05), eyeMat);
    eyeL.position.set(-0.09, 1.48, 0.25);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.09;
    this.rig.add(eyeL, eyeR);

    // Arms
    this.armL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.54, 0.14), hoodieMat);
    this.armL.position.set(-0.42, 0.88, 0);
    this.armL.castShadow = true;
    this.armR = this.armL.clone();
    this.armR.position.x = 0.42;
    this.rig.add(this.armL, this.armR);

    // Legs
    this.legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.18), darkMat);
    this.legL.position.set(-0.14, 0.28, 0);
    this.legL.castShadow = true;
    this.legR = this.legL.clone();
    this.legR.position.x = 0.14;
    this.rig.add(this.legL, this.legR);

    const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.26), shoeMat);
    shoeL.position.set(0, -0.22, 0.04);
    this.legL.add(shoeL);
    const shoeR = shoeL.clone();
    this.legR.add(shoeR);

    // Contact Shadow Disc
    this.shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 24),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false })
    );
    this.shadowDisc.rotation.x = -Math.PI / 2;
    this.shadowDisc.position.y = 0.03;
    this.root.add(this.shadowDisc);

    // Parry Aura Ring around Chintu
    this.parryRingMat = new THREE.MeshBasicMaterial({
      color: CONFIG.COLORS.GOLD,
      transparent: true,
      opacity: 0.38,
    });
    this.parryRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.045, 10, 42), this.parryRingMat);
    this.parryRing.rotation.x = -Math.PI / 2;
    this.parryRing.position.y = 0.09;
    this.root.add(this.parryRing);

    // Active Parry Burst Dome Ring
    this.burstMat = new THREE.MeshBasicMaterial({
      color: CONFIG.COLORS.CYAN,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    this.burstRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.45, 36), this.burstMat);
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
    this.parryLandedThisSwing = false;
    return true;
  }

  markParrySuccess(isPerfect) {
    this.parryLandedThisSwing = true;
    this.parryCooldown = 0.05; // Instant chain-parry ready!
    if (isPerfect) {
      this.matrixPoseTimer = 0.35;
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

  step(dt, inputX, inputZ) {
    // Timers
    if (this.iFrames > 0) this.iFrames = Math.max(0, this.iFrames - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.matrixPoseTimer > 0) this.matrixPoseTimer = Math.max(0, this.matrixPoseTimer - dt);
    if (this.feverTimer > 0) this.feverTimer = Math.max(0, this.feverTimer - dt);

    if (this.parryTimer > 0) {
      this.parryTimer = Math.max(0, this.parryTimer - dt);
      if (this.parryTimer === 0 && !this.parryLandedThisSwing) {
        this.parryCooldown = CONFIG.PLAYER.PARRY_WHIFF_COOLDOWN;
      }
    } else if (this.parryCooldown > 0) {
      this.parryCooldown = Math.max(0, this.parryCooldown - dt);
    }

    // Movement Physics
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
      // Exponential ground damping (sharp arcade stop)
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

    // Clamp to Arena Bounds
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

    // Facing direction (default faces Mummy at -Z, turns toward velocity when moving)
    const speed = Math.hypot(this.vel.x, this.vel.z);
    if (speed > 0.6) {
      const targetYaw = Math.atan2(this.vel.x, this.vel.z);
      let diff = targetYaw - this.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingYaw += diff * Math.min(1, dt * 16);
    } else {
      // Gently turn toward Mummy (-Z => yaw = Math.PI)
      let diff = Math.PI - this.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingYaw += diff * Math.min(1, dt * 6);
    }
    this.rig.rotation.y = this.facingYaw;

    // Walk animation
    if (speed > 0.5 && this.dashTimer <= 0) {
      this.walkPhase += dt * speed * 2.1;
      const swing = Math.sin(this.walkPhase) * 0.65;
      this.legL.rotation.x = swing;
      this.legR.rotation.x = -swing;
      this.armL.rotation.x = -swing * 0.8;
      this.armR.rotation.x = swing * 0.8;
      this.rig.position.y = Math.abs(Math.cos(this.walkPhase)) * 0.08;
    } else {
      this.legL.rotation.x *= 0.8;
      this.legR.rotation.x *= 0.8;
      this.armL.rotation.x *= 0.8;
      this.armR.rotation.x *= 0.8;
      this.rig.position.y *= 0.8;
    }

    // Matrix Lean & Dash Squash/Stretch
    if (this.matrixPoseTimer > 0) {
      this.rig.rotation.x = -0.45; // Neo Matrix backward lean!
      this.rig.scale.set(1.08, 0.94, 1.08);
    } else if (this.dashTimer > 0) {
      this.rig.rotation.x = 0.28;
      this.rig.scale.set(0.84, 1.12, 1.2);
    } else {
      this.rig.rotation.x = THREE.MathUtils.lerp(this.rig.rotation.x, 0, Math.min(1, dt * 14));
      this.rig.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 14));
    }

    // i-Frame blink
    if (this.iFrames > 0) {
      this.rig.visible = Math.floor(this.iFrames * 20) % 2 === 0;
    } else {
      this.rig.visible = true;
    }

    // Parry Ring & Fever Aura Feedback
    const ringScale = this.getParryRadius() / 1.15;
    this.parryRing.scale.setScalar(ringScale);

    if (this.isParryActive()) {
      const perfect = this.isPerfectWindow();
      this.parryRingMat.color.setHex(perfect ? CONFIG.COLORS.ACID_LIME : CONFIG.COLORS.CYAN);
      this.parryRingMat.opacity = 0.95;
      this.burstMat.opacity = perfect ? 0.65 : 0.35;
      this.burstMat.color.setHex(perfect ? CONFIG.COLORS.ACID_LIME : CONFIG.COLORS.CYAN);
      const pProg = 1 - this.parryTimer / CONFIG.PLAYER.PARRY_WINDOW;
      this.burstRing.scale.setScalar(0.85 + pProg * 0.65);
    } else if (this.feverTimer > 0) {
      this.parryRingMat.color.setHex(CONFIG.COLORS.GOLD);
      this.parryRingMat.opacity = 0.85;
      this.burstMat.opacity = 0.2;
      this.burstMat.color.setHex(CONFIG.COLORS.GOLD);
      this.burstRing.scale.setScalar(1.3);
    } else {
      this.parryRingMat.color.setHex(this.parryCooldown > 0 ? 0x666688 : CONFIG.COLORS.GOLD);
      this.parryRingMat.opacity = this.parryCooldown > 0 ? 0.18 : 0.35;
      this.burstMat.opacity = 0;
    }

    // Hoodie Fever Glow
    this.hoodieMat.emissive.setHex(this.feverTimer > 0 ? 0xffa200 : 0x004466);
    this.hoodieMat.emissiveIntensity = this.feverTimer > 0 ? 0.85 : 0.3;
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
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.feverTimer = 0;
    this.rig.visible = true;
    this.rig.rotation.set(0, Math.PI, 0);
    this.rig.scale.set(1, 1, 1);
    this.root.position.copy(this.pos);
    this._updateVisuals(0.016);
  }
}
