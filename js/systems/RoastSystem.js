import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Clean CarryMinati-Style Desi Roast Popups + [BEEP!] Trigger +
 * Floating World-to-Screen Combat Numbers
 */
export class RoastSystem {
  constructor(toastEl, floatLayerEl, audio) {
    this.toastEl = toastEl;
    this.floatLayerEl = floatLayerEl;
    this.audio = audio;

    this.toastTimer = 0;
    this._projVec = new THREE.Vector3();
    this.lastCategoryTime = {};
  }

  showRoast(category, cooldownSec = 2.4) {
    const list = CONFIG.ROASTS[category];
    if (!list || list.length === 0) return;

    const now = performance.now() / 1000;
    if (this.lastCategoryTime[category] && now - this.lastCategoryTime[category] < cooldownSec) {
      return;
    }
    this.lastCategoryTime[category] = now;

    const item = list[Math.floor(Math.random() * list.length)];
    this.toastEl.textContent = item.text;
    this.toastEl.classList.remove('hidden', 'roast-pop');
    // Force CSS animation restart cleanly
    void this.toastEl.offsetWidth;
    this.toastEl.classList.add('roast-pop');
    this.toastTimer = 2.4;

    if (item.beep) {
      this.audio?.playBeepCensor();
    }
  }

  spawnFloatingText(worldPos, text, color = '#00f5d4', camera, width, height) {
    this._projVec.copy(worldPos);
    this._projVec.y += 1.1;
    this._projVec.project(camera);

    const sx = (this._projVec.x * 0.5 + 0.5) * width;
    const sy = (-this._projVec.y * 0.5 + 0.5) * height;
    if (sx < 10 || sx > width - 10 || sy < 10 || sy > height - 10) return;

    const el = document.createElement('div');
    el.className = 'float-text';
    el.textContent = text;
    el.style.left = `${Math.round(sx)}px`;
    el.style.top = `${Math.round(sy)}px`;
    el.style.color = color;
    this.floatLayerEl.appendChild(el);

    setTimeout(() => {
      el.remove();
    }, 850);
  }

  update(dt) {
    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
      if (this.toastTimer === 0) {
        this.toastEl.classList.add('hidden');
      }
    }
  }

  reset() {
    this.toastTimer = 0;
    this.lastCategoryTime = {};
    this.toastEl.classList.add('hidden');
    this.floatLayerEl.innerHTML = '';
  }
}
