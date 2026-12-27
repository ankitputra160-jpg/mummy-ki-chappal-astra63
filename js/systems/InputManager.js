/**
 * Unified PC & Mobile Action Input Manager:
 * - PC: WASD/Arrows Move+Aim, L-Click/E Thali Parry, Space Jump, Shift Dash, R-Click/F Super
 * - Mobile: Left Virtual Joystick + Right Cluster (PARRY, JUMP, DASH, SUPER)
 */
export class InputManager {
  constructor(canvas, touchUI, callbacks) {
    this.canvas = canvas;
    this.touchUI = touchUI; // { root, joyZone, joyBase, joyThumb, btnParry, btnJump, btnDash, btnSuper }
    this.callbacks = callbacks; // { onParry, onJump, onDash, onSuper, onPause, onMute, isPlaying }

    this.keys = new Set();
    this.tapHold = new Map();
    this.joyTouchId = null;
    this.joyOrigin = { x: 0, y: 0 };
    this.joyVec = { x: 0, y: 0 };
    this.moveVec = { x: 0, z: 0 };

    this.isTouchEnabled =
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth <= 920;

    this._bindEvents();
    this.syncTouchVisibility();
  }

  _bindEvents() {
    this._onKeyDown = (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        if (e.code === 'KeyM') {
          this.callbacks.onMute?.();
          return;
        }
        if (e.code === 'KeyP' || e.code === 'Escape') {
          this.callbacks.onPause?.();
          return;
        }
        if (this.callbacks.isPlaying?.()) {
          if (e.code === 'KeyE') {
            this.callbacks.onParry?.();
          } else if (e.code === 'Space') {
            this.callbacks.onJump?.();
          } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
            this.callbacks.onDash?.();
          } else if (e.code === 'KeyF') {
            this.callbacks.onSuper?.();
          }
        }
      }
      this.keys.add(e.code);
      if (['KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight', 'KeyW', 'ArrowUp', 'KeyS', 'ArrowDown'].includes(e.code)) {
        this.tapHold.set(e.code, performance.now() + 90);
      }
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onMouseDown = (e) => {
      if (!this.callbacks.isPlaying?.()) return;
      if (e.target.closest('.hud-interactive') || e.target.closest('.touch-btn')) return;
      if (e.button === 0) {
        this.callbacks.onParry?.();
      } else if (e.button === 2) {
        this.callbacks.onSuper?.();
      }
    };

    this._onContextMenu = (e) => {
      if (this.callbacks.isPlaying?.()) e.preventDefault();
    };

    this._onJoyStart = (e) => {
      if (!this.callbacks.isPlaying?.() || this.joyTouchId !== null) return;
      const t = e.changedTouches[0];
      if (!t) return;
      e.preventDefault();
      this.joyTouchId = t.identifier;
      this.joyOrigin.x = t.clientX;
      this.joyOrigin.y = t.clientY;
      this.joyVec.x = 0;
      this.joyVec.y = 0;

      this.touchUI.joyBase.style.left = `${t.clientX}px`;
      this.touchUI.joyBase.style.top = `${t.clientY}px`;
      this.touchUI.joyBase.classList.add('active');
      this.touchUI.joyThumb.style.transform = 'translate(-50%, -50%)';
    };

    this._onJoyMove = (e) => {
      if (this.joyTouchId === null) return;
      let found = false;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === this.joyTouchId) {
          found = true;
          e.preventDefault();
          const dx = t.clientX - this.joyOrigin.x;
          const dy = t.clientY - this.joyOrigin.y;
          const maxR = 46;
          const dist = Math.hypot(dx, dy);
          if (dist < 10) {
            this.joyVec.x = 0;
            this.joyVec.y = 0;
            this.touchUI.joyThumb.style.transform = 'translate(-50%, -50%)';
          } else {
            const clamped = Math.min(dist, maxR);
            const nx = dx / dist;
            const ny = dy / dist;
            const scale = clamped / maxR;
            this.joyVec.x = nx * scale;
            this.joyVec.y = ny * scale;
            this.touchUI.joyThumb.style.transform = `translate(calc(-50% + ${nx * clamped}px), calc(-50% + ${ny * clamped}px))`;
          }
          break;
        }
      }
      if (!found && e.touches) {
        let stillDown = false;
        for (let i = 0; i < e.touches.length; i++) {
          if (e.touches[i].identifier === this.joyTouchId) stillDown = true;
        }
        if (!stillDown) this.resetJoystick();
      }
    };

    this._onJoyEnd = (e) => {
      if (this.joyTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.joyTouchId) {
          this.resetJoystick();
          break;
        }
      }
    };

    const bindActionBtn = (el, fn) => {
      if (!el) return;
      el.addEventListener('touchstart', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.callbacks.isPlaying?.()) fn?.();
      }, { passive: false });
      el.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        if (this.callbacks.isPlaying?.()) fn?.();
      });
    };

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    this.canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('contextmenu', this._onContextMenu);

    this.touchUI.joyZone.addEventListener('touchstart', this._onJoyStart, { passive: false });
    window.addEventListener('touchmove', this._onJoyMove, { passive: false });
    window.addEventListener('touchend', this._onJoyEnd);
    window.addEventListener('touchcancel', this._onJoyEnd);

    bindActionBtn(this.touchUI.btnParry, this.callbacks.onParry);
    bindActionBtn(this.touchUI.btnJump, this.callbacks.onJump);
    bindActionBtn(this.touchUI.btnDash, this.callbacks.onDash);
    bindActionBtn(this.touchUI.btnSuper, this.callbacks.onSuper);
  }

  toggleTouchOverlay() {
    this.isTouchEnabled = !this.isTouchEnabled;
    this.syncTouchVisibility();
    return this.isTouchEnabled;
  }

  syncTouchVisibility() {
    const show = this.isTouchEnabled && this.callbacks.isPlaying?.();
    this.touchUI.root.classList.toggle('hidden', !show);
  }

  _isKeyActive(code, now) {
    if (this.keys.has(code)) return true;
    const until = this.tapHold.get(code);
    if (until && now < until) return true;
    if (until) this.tapHold.delete(code);
    return false;
  }

  getMoveInput() {
    const now = performance.now();
    let x = 0;
    let z = 0;
    if (this._isKeyActive('KeyA', now) || this._isKeyActive('ArrowLeft', now)) x -= 1;
    if (this._isKeyActive('KeyD', now) || this._isKeyActive('ArrowRight', now)) x += 1;
    if (this._isKeyActive('KeyW', now) || this._isKeyActive('ArrowUp', now)) z -= 1;
    if (this._isKeyActive('KeyS', now) || this._isKeyActive('ArrowDown', now)) z += 1;

    x += this.joyVec.x;
    z += this.joyVec.y;

    const len = Math.hypot(x, z);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    this.moveVec.x = x;
    this.moveVec.z = z;
    return this.moveVec;
  }

  resetJoystick() {
    this.joyTouchId = null;
    this.joyVec.x = 0;
    this.joyVec.y = 0;
    this.touchUI.joyBase.classList.remove('active');
    this.touchUI.joyThumb.style.transform = 'translate(-50%, -50%)';
  }

  reset() {
    this.keys.clear();
    this.tapHold.clear();
    this.resetJoystick();
  }
}
