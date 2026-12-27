import * as THREE from 'three';

/**
 * Clean Minimal 1-Word Arcade Popups ("PARRY!", "PERFECT!", "JUMP!", "SUPER!", "KO!")
 * Zero multi-word sentences or roast bloat; strictly 0.4s crisp pop.
 */
export class ArcadePop {
  constructor(layerEl) {
    this.layerEl = layerEl;
    this._projVec = new THREE.Vector3();
  }

  spawn(worldPos, word, color, camera, width, height) {
    this._projVec.copy(worldPos);
    this._projVec.y += 1.25;
    this._projVec.project(camera);

    const sx = (this._projVec.x * 0.5 + 0.5) * width;
    const sy = (-this._projVec.y * 0.5 + 0.5) * height;
    if (sx < 16 || sx > width - 16 || sy < 16 || sy > height - 16) return;

    const el = document.createElement('div');
    el.className = 'arcade-pop';
    el.textContent = word;
    el.style.left = `${Math.round(sx)}px`;
    el.style.top = `${Math.round(sy)}px`;
    el.style.color = color;
    this.layerEl.appendChild(el);

    setTimeout(() => el.remove(), 420);
  }

  reset() {
    this.layerEl.innerHTML = '';
  }
}
