// input.js — keyboard + mouse. WASD/arrows fly, Space scans, E (hold) surveys,
// click sets a waypoint the ship steers toward, click a planet to target it.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.waypoint = null;   // {x, y} world coords, or null
    this.mouse = { x: 0, y: 0 };
    this.clicked = false;
    this.canvas = canvas;
    this.onFirstGesture = null;
    this._bind();
  }

  _bind() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      this.keys.add(e.key.toLowerCase());
      this._gesture();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    this.canvas.addEventListener('pointerdown', (e) => {
      const r = this.canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (this.canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (this.canvas.height / r.height);
      this.clicked = true;
      this._gesture();
    });
    this.canvas.addEventListener('pointermove', (e) => {
      const r = this.canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (this.canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (this.canvas.height / r.height);
    });
    window.addEventListener('blur', () => this.keys.clear());
  }

  _gesture() { if (this.onFirstGesture) { const f = this.onFirstGesture; this.onFirstGesture = null; f(); } }

  get left() { return this.keys.has('a') || this.keys.has('arrowleft'); }
  get right() { return this.keys.has('d') || this.keys.has('arrowright'); }
  get thrust() { return this.keys.has('w') || this.keys.has('arrowup'); }
  get brake() { return this.keys.has('s') || this.keys.has('arrowdown'); }
  get survey() { return this.keys.has('e'); }
  get scanPressed() { return this.keys.has(' '); }
  get startPressed() { return this.keys.has('enter'); }
}
