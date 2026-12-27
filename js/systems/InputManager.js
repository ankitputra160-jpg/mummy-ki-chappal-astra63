/**
 * Unified PC (Keyboard + Mouse) & Mobile Multi-Touch Input Manager
 * Grounded in JarSeal/threejs-rapier TouchInput isolation & identifier tracking.
 */
export class InputManager {
  constructor(canvas, touchUI, callbacks) {
    this.canvas = canvas;
    this.touchUI = touchUI; // { root, joyZone, joyBase, joyThumb, btnParry, btnDash }
    this.callbacks = callbacks; // { onParry, onDash, onPause, onMute, isPlaying }

    this.keys = new Set();
    this.tapHold = new Map(); // Ensures rapid key taps register at least 1-3 frames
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
          if (e.code === 'Space' || e.code === 'KeyJ') {
            this.callbacks.onParry?.();
          } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK') {
            this.callbacks.onDash?.();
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
        this.callbacks.onDash?.();
      }
    };

    this._onContextMenu = (e) => {
      if (this.callbacks.isPlaying?.()) e.preventDefault();
    };

    // Virtual Joystick Touch Handlers (tracked by touch.identifier)
    this._onJoyStart = (e) => {
      if (!this.callbacks.isPlaying?.()) return;
      if (this.joyTouchId !== null) return;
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
          const maxR = 48;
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

    this._onParryTouch = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.callbacks.isPlaying?.()) this.callbacks.onParry?.();
    };

    this._onDashTouch = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.callbacks.isPlaying?.()) this.callbacks.onDash?.();
    };

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    this.canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('contextmenu', this._onContextMenu);

    const { joyZone, btnParry, btnDash } = this.touchUI;
    joyZone.addEventListener('touchstart', this._onJoyStart, { passive: false });
    window.addEventListener('touchmove', this._onJoyMove, { passive: false });
    window.addEventListener('touchend', this._onJoyEnd);
    window.addEventListener('touchcancel', this._onJoyEnd);

    btnParry.addEventListener('touchstart', this._onParryTouch, { passive: false });
    btnParry.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      if (this.callbacks.isPlaying?.()) this.callbacks.onParry?.();
    });

    btnDash.addEventListener('touchstart', this._onDashTouch, { passive: false });
    btnDash.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      if (this.callbacks.isPlaying?.()) this.callbacks.onDash?.();
    });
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
