// Cherry Blossom Tokyo Street GP — keyboard and touch input.
// One file, one job: read the player's controls and hand the game a single
// { up, down, steer, drift } object each frame, plus edge-triggered keys
// (pause, mute, restart) the main loop consumes.
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'drift',
};

export function createInput() {
  const input = {
    held: { up: false, down: false, left: false, right: false, drift: false },
    pressed: { pause: false, mute: false, restart: false },
    touch: { up: false, down: false, left: false, right: false, drift: false },
    usingTouch: false,

    attach(onFirstGesture) {
      let gestured = false;
      const gesture = () => {
        if (!gestured) { gestured = true; onFirstGesture(); }
      };
      window.addEventListener('keydown', (e) => {
        gesture();
        const action = KEYMAP[e.code];
        if (action) {
          this.held[action] = true;
          e.preventDefault();
          return;
        }
        if (e.code === 'KeyP') this.pressed.pause = true;
        if (e.code === 'KeyM') this.pressed.mute = true;
        if (e.code === 'KeyR') this.pressed.restart = true;
        // Block the page from scrolling on Space when it is not driving.
        if (e.code === 'Space') e.preventDefault();
      });
      window.addEventListener('keyup', (e) => {
        const action = KEYMAP[e.code];
        if (action) this.held[action] = false;
      });
      window.addEventListener('pointerdown', gesture);
      this.buildTouchButtons();
    },

    // Big touch buttons, only on touch devices, so the game stays playable
    // on a phone without covering the road on desktop.
    buildTouchButtons() {
      if (!('ontouchstart' in window)) return;
      this.usingTouch = true;
      const bar = document.createElement('div');
      bar.id = 'touch-controls';
      bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;display:flex;justify-content:space-between;padding:10px;pointer-events:none;z-index:5;';
      const mkBtn = (label, key) => {
        const b = document.createElement('button');
        b.textContent = label;
        b.style.cssText = 'pointer-events:auto;width:64px;height:64px;border-radius:50%;border:2px solid rgba(255,183,213,.7);background:rgba(8,12,26,.6);color:#fff;font-size:22px;';
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.touch[key] = true; });
        b.addEventListener('pointerup', () => { this.touch[key] = false; });
        b.addEventListener('pointerleave', () => { this.touch[key] = false; });
        return b;
      };
      const left = document.createElement('div');
      left.style.cssText = 'display:flex;gap:10px;';
      left.append(mkBtn('◀', 'left'), mkBtn('▶', 'right'));
      const right = document.createElement('div');
      right.style.cssText = 'display:flex;gap:10px;';
      right.append(mkBtn('DRIFT', 'drift'), mkBtn('▼', 'down'), mkBtn('▲', 'up'));
      bar.append(left, right);
      document.body.appendChild(bar);
    },

    // Current driving input, keyboard and touch merged.
    drive() {
      const up = this.held.up || this.touch.up;
      const down = this.held.down || this.touch.down;
      const steer = (this.held.right || this.touch.right ? 1 : 0) - (this.held.left || this.touch.left ? 1 : 0);
      return { up, down, steer, drift: this.held.drift || this.touch.drift };
    },

    consumePressed() {
      const out = { ...this.pressed };
      this.pressed.pause = false;
      this.pressed.mute = false;
      this.pressed.restart = false;
      return out;
    },
  };
  return input;
}
