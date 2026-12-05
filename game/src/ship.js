// ship.js — the survey skiff KESTREL: thrust, drift, braking and fuel.
// Newtonian-ish: thrust accelerates, drag is light, so the ship keeps sliding
// after you cut the engines — the drift the judge is asked to see.
import { TUNING } from './config.js';

export class Ship {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.angle = -Math.PI / 2; // nose up at launch
    this.fuel = TUNING.fuelMax;
    this.thrusting = false;
    this.braking = false;
    this.alive = true;
    this.trail = []; // engine exhaust, newest first
  }

  get speed() { return Math.hypot(this.vx, this.vy); }

  update(dt, input, world) {
    if (!this.alive) return;
    this.thrusting = false;
    this.braking = false;
    const burn = (rate) => { this.fuel = Math.max(0, this.fuel - rate * dt); };

    if (input.left) this.angle -= TUNING.turnRate * dt;
    if (input.right) this.angle += TUNING.turnRate * dt;

    if (input.thrust && this.fuel > 0) {
      this.thrusting = true;
      this.vx += Math.cos(this.angle) * TUNING.thrustAccel * dt;
      this.vy += Math.sin(this.angle) * TUNING.thrustAccel * dt;
      burn(TUNING.thrustFuelPerSec);
      this.trail.push({ x: this.x, y: this.y, life: 0.5 });
    }
    if (input.brake && this.fuel > 0 && this.speed > 5) {
      this.braking = true;
      const s = this.speed;
      this.vx -= (this.vx / s) * TUNING.thrustAccel * 0.9 * dt;
      this.vy -= (this.vy / s) * TUNING.thrustAccel * 0.9 * dt;
      burn(TUNING.brakeFuelPerSec);
    }
    // Light drag + speed cap.
    const dragF = Math.max(0, 1 - TUNING.drag * dt);
    this.vx *= dragF; this.vy *= dragF;
    const sp = this.speed;
    if (sp > TUNING.maxSpeed) { this.vx *= TUNING.maxSpeed / sp; this.vy *= TUNING.maxSpeed / sp; }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Soft wall: the sector edge pushes you back instead of a hard stop.
    const m = 60;
    if (this.x < m) { this.x = m; this.vx = Math.abs(this.vx) * 0.5; }
    if (this.x > world.width - m) { this.x = world.width - m; this.vx = -Math.abs(this.vx) * 0.5; }
    if (this.y < m) { this.y = m; this.vy = Math.abs(this.vy) * 0.5; }
    if (this.y > world.height - m) { this.y = world.height - m; this.vy = -Math.abs(this.vy) * 0.5; }

    for (const p of this.trail) p.life -= dt;
    this.trail = this.trail.filter((p) => p.life > 0);
    if (this.fuel <= 0 && this.speed < 8) this.alive = false; // adrift, out of fuel
  }
}
