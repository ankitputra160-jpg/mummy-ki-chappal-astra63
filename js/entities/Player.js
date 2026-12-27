import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from '../config.js';
import { AssetFactory } from '../core/AssetFactory.js';

/**
 * Stylized 3D Player ("Chintu") with Shiny Metallic Steel Thali, Jump, Dash,
 * Anti-Spam Guard-Recovery Cooldown (0.42s), and Directional Aim Vector.
 */
export class Player {
  constructor(scene) {
    this.scene = scene;
    this.pos = new THREE.Vector3(0, 0, 2.5);
    this.vel = new THREE.Vector3(0, 0, 0);
    this.velY = 0;
    this.grounded = true;
    this.facingYaw = Math.PI;
    this.aimDir = new THREE.Vector3(0, 0, -1);

    this.hp = CONFIG.PLAYER.MAX_HP;
    this.iFrames = 0;

    this.parryTimer = 0;
    this.parryCooldown = 0;
    this.parryLandedThisSwing = false;
    this.matrixPoseTimer = 0;

    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashDir = new THREE.Vector3(0, 0, -1);

    this.superCharges = 0;
    this.uvBeamBlend = 0;
    this.walkPhase = 0;
    this._oneVec = new THREE.Vector3(1, 1, 1);
    this._tmpScale = new THREE.Vector3(1, 1, 1);
    this._forwardVec = new THREE.Vector3(0, 0, -1);

    this._buildMesh();
  }

  _buildMesh() {
    this.root = new THREE.Group();
    this.root.position.copy(this.pos);

    this.rig = new THREE.Group();
    this.root.add(this.rig);

    const hoodieMat = new THREE.MeshStandardMaterial({
      color: 0x00b4ff,
      roughness: 0.45,
      metalness: 0.12,
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4be96, roughness: 0.55 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x161420, roughness: 0.85 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1f2238, roughness: 0.7 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.7, roughness: 0.25 });

    const torsoPts = [
      new THREE.Vector2(0.01, 0.42),
      new THREE.Vector2(0.36, 0.44),
      new THREE.Vector2(0.38, 0.68),
      new THREE.Vector2(0.35, 1.05),
      new THREE.Vector2(0.24, 1.24),
      new THREE.Vector2(0.01, 1.26),
    ];
    // Merge torso + collar (1 draw call instead of 2)
    const torsoGeo = new THREE.LatheGeometry(torsoPts, 16);
    const collarGeo = new THREE.TorusGeometry(0.23, 0.07, 8, 18);
    collarGeo.rotateX(Math.PI / 2);
    collarGeo.translate(0, 1.22, -0.02);
    const mergedBodyGeo = mergeGeometries([torsoGeo, collarGeo], false);
    const torso = new THREE.Mesh(mergedBodyGeo, hoodieMat);
    torso.castShadow = true;
    this.rig.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), skinMat);
    head.position.y = 1.50;
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.295, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hair.position.set(0, 1.54, -0.02);
    const shades = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.11, 0.10),
      new THREE.MeshStandardMaterial({ color: 0x0b0b18, metalness: 0.9, roughness: 0.1, emissive: 0x00f0ff, emissiveIntensity: 0.3 })
    );
    shades.position.set(0, 1.51, 0.24);
    this.rig.add(head, hair, shades);

    // Merge headband + earL + earR (1 draw call instead of 3)
    const bandCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.30, 1.50, 0),
      new THREE.Vector3(-0.22, 1.80, 0),
      new THREE.Vector3(0, 1.86, 0),
      new THREE.Vector3(0.22, 1.80, 0),
      new THREE.Vector3(0.30, 1.50, 0),
    ]);
    const bandGeo = new THREE.TubeGeometry(bandCurve, 12, 0.03, 6, false);
    const earLGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12);
    earLGeo.rotateZ(Math.PI / 2);
    earLGeo.translate(-0.30, 1.50, 0);
    const earRGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12);
    earRGeo.rotateZ(Math.PI / 2);
    earRGeo.translate(0.30, 1.50, 0);
    const headphones = new THREE.Mesh(mergeGeometries([bandGeo, earLGeo, earRGeo], false), goldMat);
    this.rig.add(headphones);

    this.armL = new THREE.Group();
    this.armL.position.set(-0.40, 1.14, 0);
    const armMeshL = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.36, 6, 8), hoodieMat);
    armMeshL.position.y = -0.20;
    this.armL.add(armMeshL);

    this.armR = new THREE.Group();
    this.armR.position.set(0.42, 1.14, 0);
    const armMeshR = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.36, 6, 8), hoodieMat);
    armMeshR.position.y = -0.20;
    this.armR.add(armMeshR);

    // Shiny Metallic Steel Thali (RoomEnvironment IBL reflection!)
    this.thaliMat = new THREE.MeshStandardMaterial({
      color: 0xeef5fc,
      metalness: 0.95,
      roughness: 0.11,
      emissive: 0x00f0ff,
      emissiveIntensity: 0.08,
    });
    this.thaliMesh = new THREE.Mesh(AssetFactory.createSteelThaliGeometry(), this.thaliMat);
    this.thaliMesh.position.set(0.08, -0.34, 0.24);
    this.armR.add(this.thaliMesh);
    this.rig.add(this.armL, this.armR);

    this.legL = new THREE.Group();
    this.legL.position.set(-0.15, 0.48, 0);
    const legGeo = new THREE.CapsuleGeometry(0.09, 0.32, 6, 8);
    legGeo.translate(0, -0.20, 0);
    const shoeGeo = new THREE.BoxGeometry(0.19, 0.12, 0.28);
    shoeGeo.translate(0, -0.41, 0.05);
    const legMeshL = new THREE.Mesh(mergeGeometries([legGeo, shoeGeo], false), pantsMat);
    this.legL.add(legMeshL);

    this.legR = this.legL.clone();
    this.legR.position.x = 0.15;
    this.rig.add(this.legL, this.legR);

    this.coneMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const coneGeo = new THREE.ConeGeometry(1.75, 6.0, 20, 1, true);
    coneGeo.translate(0, -3.0, 0);
    coneGeo.rotateX(-Math.PI / 2);
    this.uvCone = new THREE.Mesh(coneGeo, this.coneMat);
    this.uvCone.position.set(0, 1.05, 0.25);
    this.uvCone.visible = false;
    this.rig.add(this.uvCone);

    this.shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false });
    this.shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.58, 20), this.shadowMat);
    this.shadowDisc.rotation.x = -Math.PI / 2;
    this.shadowDisc.position.set(this.pos.x, 0.03, this.pos.z);
    this.scene.add(this.shadowDisc);

    this.parryArcMat = new THREE.MeshBasicMaterial({
      color: CONFIG.COLORS.CYAN,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    this.parryArc = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 8, 24, Math.PI * 1.1), this.parryArcMat);
    this.parryArc.rotation.x = Math.PI / 2;
    this.parryArc.rotation.z = Math.PI * 0.95;
    this.parryArc.position.set(0, 1.08, -0.35);
    this.parryArc.visible = false;
    this.rig.add(this.parryArc);

    this.parryRingMat = new THREE.MeshBasicMaterial({ color: CONFIG.COLORS.GOLD, transparent: true, opacity: 0.35 });
    this.parryRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.04, 8, 36), this.parryRingMat);
    this.parryRing.rotation.x = -Math.PI / 2;
    this.parryRing.position.y = 0.08;
    this.root.add(this.parryRing);

    this.scene.add(this.root);
  }

  isParryActive() {
    return this.parryTimer > 0;
  }

  isPerfectWindow() {
    if (this.parryTimer <= 0) return false;
    return CONFIG.PLAYER.PARRY_ACTIVE - this.parryTimer <= CONFIG.PLAYER.PERFECT_WINDOW;
  }

  isInvulnerable() {
    return this.iFrames > 0 || this.dashTimer > 0;
  }

  triggerParry() {
    if (this.parryTimer > 0 || this.parryCooldown > 0) return false;
    this.parryTimer = CONFIG.PLAYER.PARRY_ACTIVE;
    this.parryLandedThisSwing = false;
    return true;
  }

  markParrySuccess(isPerfect) {
    this.parryLandedThisSwing = true;
    this.parryCooldown = 0.05;
    if (isPerfect) {
      this.matrixPoseTimer = 0.32;
      this.superCharges = Math.min(CONFIG.COMBAT.SUPER_CHARGES_NEEDED, this.superCharges + 1);
    }
  }

  consumeSuper() {
    if (this.superCharges < CONFIG.COMBAT.SUPER_CHARGES_NEEDED) return false;
    this.superCharges = 0;
    this.matrixPoseTimer = 0.38;
    return true;
  }

  triggerJump() {
    if (!this.grounded) return false;
    this.grounded = false;
    this.velY = CONFIG.PLAYER.JUMP_VEL;
    return true;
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
      this.dashDir.set(0, 0, -1);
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

  getAimDirection(outVec, fallbackTarget) {
    outVec.copy(this.aimDir);
    if (fallbackTarget) {
      outVec.lerp(fallbackTarget, 0.25).normalize();
    }
    return outVec;
  }

  step(dt, inputX, inputZ, isUvMode = false) {
    if (this.iFrames > 0) this.iFrames = Math.max(0, this.iFrames - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.matrixPoseTimer > 0) this.matrixPoseTimer = Math.max(0, this.matrixPoseTimer - dt);

    this.uvBeamBlend = THREE.MathUtils.lerp(this.uvBeamBlend, isUvMode ? 1 : 0, 1 - Math.exp(-6 * dt));
    this.uvCone.visible = this.uvBeamBlend > 0.02;
    this.coneMat.opacity = this.uvBeamBlend * 0.11;

    if (this.parryTimer > 0) {
      this.parryTimer = Math.max(0, this.parryTimer - dt);
      if (this.parryTimer === 0 && !this.parryLandedThisSwing) {
        this.parryCooldown = CONFIG.PLAYER.WHIFF_COOLDOWN;
      }
    } else if (this.parryCooldown > 0) {
      this.parryCooldown = Math.max(0, this.parryCooldown - dt);
    }

    const inputMag = Math.hypot(inputX, inputZ);
    if (inputMag > 0.15) {
      const az = inputZ < 0.1 ? Math.min(-0.45, inputZ) : -0.85;
      this.aimDir.set(inputX, 0, az).normalize();
    } else {
      this.aimDir.lerp(this._forwardVec, Math.min(1, dt * 6)).normalize();
    }

    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      this.vel.copy(this.dashDir).multiplyScalar(CONFIG.PLAYER.DASH_SPEED);
    } else {
      if (inputMag > 0.05) {
        const nx = inputX / Math.max(1, inputMag);
        const nz = inputZ / Math.max(1, inputMag);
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

    if (!this.grounded) {
      this.velY -= CONFIG.PLAYER.GRAVITY * dt;
      this.pos.y += this.velY * dt;
      if (this.pos.y <= 0) {
        this.pos.y = 0;
        this.velY = 0;
        this.grounded = true;
      }
    }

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
    this.shadowDisc.position.set(this.pos.x, 0.03, this.pos.z);
    const shadowScale = Math.max(0.45, 1 - this.pos.y * 0.18);
    this.shadowDisc.scale.setScalar(shadowScale);
    this.shadowMat.opacity = 0.38 * shadowScale;
    this.parryRing.position.y = 0.08 - this.pos.y;

    const targetYaw = Math.PI - THREE.MathUtils.clamp(this.vel.x * 0.06, -0.45, 0.45);
    this.facingYaw = THREE.MathUtils.lerp(this.facingYaw, targetYaw, Math.min(1, dt * 14));
    this.rig.rotation.y = this.facingYaw;

    const speed = Math.hypot(this.vel.x, this.vel.z);
    if (this.parryTimer > 0) {
      const pProg = 1 - this.parryTimer / CONFIG.PLAYER.PARRY_ACTIVE;
      this.armR.rotation.x = -1.45;
      this.armR.rotation.y = THREE.MathUtils.lerp(-1.1, 1.25, pProg);
      this.armL.rotation.x = 0.45;
      this.parryArc.visible = true;
      this.parryArcMat.opacity = (1 - pProg) * 0.92;
      this.parryArcMat.color.setHex(this.isPerfectWindow() ? CONFIG.COLORS.LIME : CONFIG.COLORS.CYAN);
      this.thaliMat.emissiveIntensity = 0.95;
    } else if (this.parryCooldown > 0.12) {
      this.armR.rotation.x = 0.35;
      this.armR.rotation.y = -0.35;
      this.parryArc.visible = false;
      this.thaliMat.emissiveIntensity = 0.02;
    } else {
      this.armR.rotation.x = THREE.MathUtils.lerp(this.armR.rotation.x, -0.55, Math.min(1, dt * 12));
      this.armR.rotation.y = THREE.MathUtils.lerp(this.armR.rotation.y, 0.18, Math.min(1, dt * 12));
      this.parryArc.visible = false;
      const superReady = this.superCharges >= CONFIG.COMBAT.SUPER_CHARGES_NEEDED;
      this.thaliMat.emissiveIntensity = superReady ? 0.85 : 0.1;
      this.thaliMat.emissive.setHex(superReady ? CONFIG.COLORS.GOLD : CONFIG.COLORS.CYAN);
    }

    if (!this.grounded) {
      this.legL.rotation.x = -0.75;
      this.legR.rotation.x = -0.95;
      this.rig.rotation.x = 0.15;
    } else if (this.matrixPoseTimer > 0) {
      this.rig.rotation.x = -0.42;
      this.legL.rotation.x = 0.25;
      this.legR.rotation.x = -0.9;
    } else if (this.dashTimer > 0) {
      this.rig.rotation.x = 0.28;
      this._tmpScale.set(0.86, 1.1, 1.2);
      this.rig.scale.copy(this._tmpScale);
    } else if (speed > 0.5) {
      this.walkPhase += dt * speed * 2.1;
      const swing = Math.sin(this.walkPhase) * 0.62;
      this.legL.rotation.x = swing;
      this.legR.rotation.x = -swing;
      this.armL.rotation.x = -swing * 0.7;
      this.rig.position.y = Math.abs(Math.cos(this.walkPhase)) * 0.07;
      this.rig.rotation.x = THREE.MathUtils.lerp(this.rig.rotation.x, 0.08, Math.min(1, dt * 12));
      this.rig.scale.lerp(this._oneVec, Math.min(1, dt * 12));
    } else {
      this.legL.rotation.x *= 0.8;
      this.legR.rotation.x *= 0.8;
      this.armL.rotation.x *= 0.8;
      this.rig.position.y = Math.sin(performance.now() * 0.004) * 0.025;
      this.rig.rotation.x = THREE.MathUtils.lerp(this.rig.rotation.x, 0, Math.min(1, dt * 12));
      this.rig.scale.lerp(this._oneVec, Math.min(1, dt * 12));
    }

    this.rig.visible = this.iFrames > 0 ? Math.floor(this.iFrames * 20) % 2 === 0 : true;

    const ringScale = CONFIG.PLAYER.PARRY_RADIUS / 1.15;
    this.parryRing.scale.setScalar(ringScale);
    if (this.parryTimer > 0) {
      this.parryRingMat.color.setHex(this.isPerfectWindow() ? CONFIG.COLORS.LIME : CONFIG.COLORS.CYAN);
      this.parryRingMat.opacity = 0.9;
    } else if (this.parryCooldown > 0.12) {
      this.parryRingMat.color.setHex(0x555566);
      this.parryRingMat.opacity = 0.2;
    } else {
      this.parryRingMat.color.setHex(
        this.superCharges >= CONFIG.COMBAT.SUPER_CHARGES_NEEDED ? CONFIG.COLORS.GOLD : CONFIG.COLORS.CYAN
      );
      this.parryRingMat.opacity = 0.32;
    }
  }

  reset() {
    this.pos.set(0, 0, 2.5);
    this.vel.set(0, 0, 0);
    this.velY = 0;
    this.grounded = true;
    this.facingYaw = Math.PI;
    this.aimDir.set(0, 0, -1);
    this.hp = CONFIG.PLAYER.MAX_HP;
    this.iFrames = 0;
    this.parryTimer = 0;
    this.parryCooldown = 0;
    this.parryLandedThisSwing = false;
    this.matrixPoseTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.superCharges = 0;
    this.uvBeamBlend = 0;
    this.uvCone.visible = false;
    this.rig.visible = true;
    this.rig.rotation.set(0, Math.PI, 0);
    this.rig.scale.set(1, 1, 1);
    this.root.position.copy(this.pos);
    this._updateVisuals(0.016);
  }
}
