// Gobble Run — input: keyboard + mouse, one clear job.
// Tracks held keys, edge-triggered presses (jump / hide / pause), and mouse
// clicks on canvas buttons. No game logic lives here.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // edge-triggered, cleared each frame by consume()
    this.mouse = { x: 0, y: 0, clicked: false, down: false };
    this._down = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    };
    this._up = (e) => this.keys.delete(e.code);
    this._blur = () => { this.keys.clear(); this.pressed.clear(); };
    window.addEventListener('keydown', this._down);
    window.addEventListener('keyup', this._up);
    window.addEventListener('blur', this._blur);
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      this.mouse.down = true;
      this.mouse.clicked = true;
    });
    window.addEventListener('pointerup', () => { this.mouse.down = false; });
  }

  held(...codes) { return codes.some((c) => this.keys.has(c)); }
  wasPressed(...codes) { return codes.some((c) => this.pressed.has(c)); }
  consume() { this.pressed.clear(); this.mouse.clicked = false; }

  get left() { return this.held('ArrowLeft', 'KeyA'); }
  get right() { return this.held('ArrowRight', 'KeyD'); }
  get jump() { return this.wasPressed('Space', 'ArrowUp', 'KeyW'); }
  get jumpHeld() { return this.held('Space', 'ArrowUp', 'KeyW'); }
  get hide() { return this.held('ArrowDown', 'KeyS', 'KeyH'); }
  get hidePressed() { return this.wasPressed('ArrowDown', 'KeyS', 'KeyH'); }
  get dash() { return this.held('ShiftLeft', 'ShiftRight'); }
  get pause() { return this.wasPressed('KeyP', 'Escape'); }
  get mute() { return this.wasPressed('KeyM'); }
  get restart() { return this.wasPressed('KeyR', 'Enter', 'Space'); }
  get start() { return this.wasPressed('Enter', 'Space'); }
}
