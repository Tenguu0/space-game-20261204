// main.js — STARLIGHT CHART: state machine (title → playing → end), fixed-step
// loop, camera, waypoint steering, scoring, and the ?shot= staging hook that
// shots.js uses. The probe div reports live state for headless self-tests.
import { WORLD, VIEW, THEMES, TUNING } from './config.js';
import { generateSector } from './starmap.js';
import { Ship } from './ship.js';
import { Survey } from './scan.js';
import { Renderer } from './render.js';
import { Sfx } from './audio.js';
import { Input } from './input.js';
import { stageShot } from './shots.js';

export class Game {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.theme = THEMES[opts.theme] || THEMES.ember;
    this.themeName = opts.theme || 'ember';
    this.sector = generateSector(opts.seed ?? 20261204);
    const st = this.sector.stations[0];
    this.ship = new Ship(st.x, st.y + 150);
    this.survey = new Survey(this.sector);
    this.renderer = new Renderer(canvas);
    this.sfx = new Sfx();
    this.input = new Input(canvas);
    this.input.onFirstGesture = () => this.sfx.unlock();
    this.camera = { x: 0, y: 0 };
    this.state = 'title';
    this.timeLeft = TUNING.solSeconds;
    this.now = 0;
    this.hintUntil = 0;
    this.won = false;
    this.endReason = '';
    this.score = 0;
    this.last = performance.now();
    this.acc = 0;
    this.shotName = opts.shot || null;
    this.probe = document.getElementById('probe');
    if (this.shotName) {
      stageShot(this, this.shotName);
    }
  }

  get scoreNow() {
    return this.survey.data * 10 + this.survey.discoveries * 50 + Math.ceil(this.ship.fuel) * 2 + Math.max(0, Math.ceil(this.timeLeft));
  }

  start() {
    this.state = 'playing';
    this.hintUntil = this.now + 9;
    this.survey.addLog(0, 'KESTREL launched from Harbor Light.', 'info');
    this.survey.addLog(0, 'Sol window open: 6:00. Chart all 9 worlds.', 'info');
    requestAnimationFrame((t) => this.frame(t));
  }

  frame(t) {
    const dt = Math.min(0.05, (t - this.last) / 1000 || 0.016);
    this.last = t;
    // A staged screenshot (?shot=) never advances the simulation: the scan ring,
    // the banner and the flame stay exactly as staged when the shutter fires.
    if (!this.shotName) {
      this.acc += dt;
      const step = 1 / 60;
      while (this.acc >= step) { this.update(step); this.acc -= step; }
    }
    this.renderer.draw(this);
    this.reportProbe();
    if (this.state !== 'stopped') requestAnimationFrame((n) => this.frame(n));
  }

  // One fixed step. Pure enough that shots.js can pre-run it.
  update(dt) {
    this.now += dt;
    if (this.state === 'title') {
      if (this.input.startPressed || this.input.clicked) { this.input.clicked = false; this.start(); }
      return;
    }
    if (this.state === 'end') {
      if (this.input.keys.has('r')) this.restart();
      return;
    }
    // Playing.
    this.timeLeft -= dt;
    if (this.input.scanPressed && this.survey.scanCooldown <= 0) {
      this.survey.scan(this.ship, TUNING.solSeconds - this.timeLeft, this.now, (n) => this.sfx.play(n));
      this.input.keys.delete(' ');
    }
    // Waypoint steering: click a point and the ship turns toward it.
    if (this.input.clicked) {
      const w = this.input.waypoint;
      this.input.clicked = false;
      const wx = this.camera.x + this.input.mouse.x;
      const wy = this.camera.y + this.input.mouse.y;
      if (w) { /* waypoint replaced below */ }
      this.input.waypoint = { x: wx, y: wy };
      const target = this.nearestBody(wx, wy);
      if (target) this.input.waypoint = { x: target.x, y: target.y, body: target };
    }
    if (this.input.waypoint && !this.input.thrust) {
      const w = this.input.waypoint;
      const dx = w.x - this.ship.x, dy = w.y - this.ship.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 30) { this.input.waypoint = null; }
      else {
        const want = Math.atan2(dy, dx);
        let diff = want - this.ship.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.ship.angle += Math.max(-TUNING.turnRate * dt, Math.min(TUNING.turnRate * dt, diff));
        if (Math.abs(diff) < 0.5 && this.ship.fuel > 0) {
          this.ship.vx += Math.cos(this.ship.angle) * TUNING.thrustAccel * 0.7 * dt;
          this.ship.vy += Math.sin(this.ship.angle) * TUNING.thrustAccel * 0.7 * dt;
          this.ship.fuel = Math.max(0, this.ship.fuel - TUNING.thrustFuelPerSec * 0.7 * dt);
          this.ship.thrusting = true;
          this.ship.trail.push({ x: this.ship.x, y: this.ship.y, life: 0.5 });
        }
      }
    }

    this.ship.update(dt, this.input, WORLD);
    this.survey.update(dt, this.ship, TUNING.solSeconds - this.timeLeft, this.now, this.input, (n) => this.sfx.play(n));
    if (this.survey.banner) this.renderer.addShake(0); // banner moments stay calm; shake is for charting
    if (this.survey.chartedCount === this.sector.planets.length) return this.end(true, 'charted');
    if (!this.ship.alive) return this.end(false, 'fuel');
    if (this.timeLeft <= 0) return this.end(false, 'time');

    // Camera follows the ship, clamped to the sector.
    this.camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, this.ship.x - VIEW.width / 2));
    this.camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, this.ship.y - VIEW.height / 2));
    this.score = this.scoreNow;
  }

  nearestBody(wx, wy) {
    let best = null, bestD = 120;
    for (const p of this.sector.planets) {
      const d = Math.hypot(p.x - wx, p.y - wy);
      if (d < p.r + 60 && d < bestD) { best = p; bestD = d; }
    }
    return best;
  }

  end(won, reason) {
    this.state = 'end';
    this.won = won;
    this.endReason = reason;
    this.score = this.scoreNow + (won ? 500 : 0);
    this.sfx.play(won ? 'win' : 'warn');
    if (won) this.survey.addLog(TUNING.solSeconds - this.timeLeft, 'SECTOR CHARTED — all 9 worlds.', 'good');
    else if (reason === 'fuel') this.survey.addLog(TUNING.solSeconds - this.timeLeft, 'Out of fuel — adrift.', 'warn');
    else this.survey.addLog(TUNING.solSeconds - this.timeLeft, 'Sol window closed.', 'warn');
  }

  restart() {
    const seed = this.sector.seed + 1;
    const fresh = new Game(this.canvas, { theme: this.themeName, seed });
    Object.assign(this, fresh);
    this.state = 'title';
    this.renderer.draw(this);
    this.reportProbe();
  }

  reportProbe() {
    if (!this.probe) return;
    this.probe.textContent = JSON.stringify({
      state: this.state,
      theme: this.themeName,
      fuel: Math.round(this.ship.fuel),
      data: this.survey.data,
      charted: this.survey.chartedCount,
      timeLeft: Math.round(this.timeLeft),
      score: this.score,
      ship: { x: Math.round(this.ship.x), y: Math.round(this.ship.y) },
    });
  }
}

// Boot from the page's query string: ?theme=ember|verdant|abyssal&seed=N&shot=title|survey|discovery|complete
window.addEventListener('DOMContentLoaded', () => {
  const q = new URLSearchParams(location.search);
  const canvas = document.getElementById('game');
  const game = new Game(canvas, {
    theme: q.get('theme') || undefined,
    seed: q.get('seed') ? Number(q.get('seed')) : undefined,
    shot: q.get('shot') || undefined,
  });
  window.__game = game;
  if (q.get('shot')) document.body.classList.add('shot-mode');
  game.renderer.draw(game);
  game.reportProbe();
  requestAnimationFrame((t) => game.frame(t));
  window.addEventListener('error', (e) => {
    const p = document.getElementById('probe');
    if (p) p.textContent = JSON.stringify({ error: String(e.message) });
  });
});
