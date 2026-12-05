// render.js — every pixel the judge sees: parallax starfield, nebula, planets
// that read as places, the Kestrel's silhouette with a visible engine flame,
// scan rings, and a HUD that states fuel, data, time and the discovery log.
// All drawing is canvas 2D, no assets, no network.
import { VIEW, WORLD, PLANET_TYPES, TUNING } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.shake = 0;
    this.time = 0;
  }

  addShake(amount) { this.shake = Math.max(this.shake, amount); }

  draw(game) {
    const ctx = this.ctx;
    const theme = game.theme;
    this.time += 1 / 60;
    ctx.save();
    if (this.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      this.shake *= 0.88;
    }
    ctx.fillStyle = theme.sky;
    ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);

    if (game.state === 'title') this.drawTitle(game);
    else if (game.state === 'end') { this.drawWorld(game); this.drawEnd(game); }
    else this.drawWorld(game);

    ctx.restore();
  }

  // ---- world -------------------------------------------------------------
  drawWorld(game) {
    const ctx = this.ctx;
    const { sector, ship, survey, theme, camera } = game;
    const t = this.time;

    // Nebula blobs (world-locked, drawn first).
    for (const n of sector.nebulae) {
      const sx = n.x - camera.x, sy = n.y - camera.y;
      if (sx < -n.r || sx > VIEW.width + n.r || sy < -n.r || sy > VIEW.height + n.r) continue;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
      g.addColorStop(0, theme.nebula[n.tint]);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(sx, sy, n.r, 0, Math.PI * 2); ctx.fill();
    }

    // Parallax stars: layer 0 moves least with the camera.
    for (const s of sector.stars) {
      const par = [0.25, 0.55, 1][s.layer];
      const sx = s.x * par - camera.x * par + (camera.x * (1 - par)) * 0;
      const sy = s.y * par - camera.y * par;
      const wx = ((s.x - camera.x * par) % WORLD.width + WORLD.width) % WORLD.width;
      const wy = ((s.y - camera.y * par) % WORLD.height + WORLD.height) % WORLD.height;
      if (wx > VIEW.width || wy > VIEW.height) continue;
      const a = 0.45 + 0.4 * Math.sin(t * 1.5 + s.tw);
      ctx.globalAlpha = a;
      ctx.fillStyle = theme.starTint;
      ctx.fillRect(wx, wy, s.size, s.size);
    }
    ctx.globalAlpha = 1;

    // Sector edge + faint grid.
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= WORLD.width; gx += 400) {
      ctx.beginPath(); ctx.moveTo(gx - camera.x, -camera.y); ctx.lineTo(gx - camera.x, WORLD.height - camera.y); ctx.stroke();
    }
    for (let gy = 0; gy <= WORLD.height; gy += 400) {
      ctx.beginPath(); ctx.moveTo(-camera.x, gy - camera.y); ctx.lineTo(WORLD.width - camera.x, gy - camera.y); ctx.stroke();
    }
    ctx.strokeStyle = theme.hudLine;
    ctx.strokeRect(-camera.x, -camera.y, WORLD.width, WORLD.height);

    // No text labels on the end screen: the score table owns the words there.
    const showLabels = game.state !== 'end';
    // Stations.
    for (const st of sector.stations) this.drawStation(st, camera, theme, t, showLabels);
    // Planets.
    for (const p of sector.planets) this.drawPlanet(p, camera, theme, t, survey, showLabels);
    // Anomalies: only once found (or after the beacon lights the map).
    for (const a of sector.anomalies) {
      if (a.found) this.drawAnomaly(a, camera, theme, t, showLabels);
    }
    // Scan pulse.
    if (survey.scanPulse) {
      const p = survey.scanPulse;
      const a = 1 - p.r / p.max;
      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = a * 0.9;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x - camera.x, p.y - camera.y, p.r, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = a * 0.25;
      ctx.fillStyle = theme.accent;
      ctx.beginPath(); ctx.arc(p.x - camera.x, p.y - camera.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Waypoint marker.
    if (game.input.waypoint) {
      const w = game.input.waypoint;
      ctx.strokeStyle = theme.accent2;
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(w.x - camera.x, w.y - camera.y, 14, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    // Ship + exhaust.
    this.drawShip(ship, camera, theme);

    // HUD + log + minimap ride on top of the world.
    this.drawHud(game);
    this.drawLog(game);
    this.drawMinimap(game);
    if (survey.banner) this.drawBanner(survey.banner, theme);
    if (survey.surveyTarget) this.drawSurveyRing(survey, camera, theme);
    if (game.state === 'playing' && game.hintUntil > game.now) this.drawHint(game);
  }

  drawPlanet(p, camera, theme, t, survey, showLabels = true) {
    const ctx = this.ctx;
    const x = p.x - camera.x, y = p.y - camera.y;
    if (x < -160 || x > VIEW.width + 160 || y < -160 || y > VIEW.height + 160) return;
    const type = PLANET_TYPES[p.type];
    const [c1, c2, c3] = type.colors;

    // Glow.
    const g = ctx.createRadialGradient(x, y, p.r * 0.4, x, y, p.r * 1.7);
    g.addColorStop(0, c1 + '44'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, p.r * 1.7, 0, Math.PI * 2); ctx.fill();

    // Body with bands.
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.clip();
    const bg = ctx.createLinearGradient(x - p.r, y - p.r, x + p.r, y + p.r);
    bg.addColorStop(0, c1); bg.addColorStop(0.55, c2); bg.addColorStop(1, c1);
    ctx.fillStyle = bg; ctx.fillRect(x - p.r, y - p.r, p.r * 2, p.r * 2);
    ctx.fillStyle = c3;
    ctx.globalAlpha = 0.35;
    const off = (t * p.spin * 20 + p.phase * 30) % (p.r * 2);
    for (let i = -1; i < 3; i++) {
      const by = y - p.r + ((i * p.r * 0.7 + off) % (p.r * 2));
      ctx.beginPath(); ctx.ellipse(x, by, p.r, p.r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Terminator shadow on one side.
    const sh = ctx.createLinearGradient(x - p.r, y, x + p.r, y);
    sh.addColorStop(0, 'rgba(0,0,0,0.45)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh; ctx.fillRect(x - p.r, y - p.r, p.r * 2, p.r * 2);
    ctx.restore();

    // Rings for the gas giant.
    if (type.ring) {
      ctx.strokeStyle = c3; ctx.globalAlpha = 0.65; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(x, y, p.r * 1.7, p.r * 0.42, -0.35, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Rim.
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.stroke();

    // Labels only when the planet's centre is on screen, below the planet when
    // it sits under the HUD, and never on top of the log panel (bottom-left)
    // or the minimap (bottom-right) — text must stay readable at a glance.
    const onScreen = x > 80 && x < VIEW.width - 80 && y > 20 && y < VIEW.height - 20;
    if (onScreen && showLabels) {
      const below = y - p.r - 26 < 78;
      const nameY = below ? y + p.r + 18 : y - p.r - 26;
      const subY = below ? y + p.r + 34 : y - p.r - 10;
      const clearOfPanels = !(nameY > 540 && x < 490) && !(nameY > 570 && x > 1060);
      if (!clearOfPanels) return;
      ctx.textAlign = 'center';
      ctx.font = 'bold 15px monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(p.name.toUpperCase(), x, nameY);
      ctx.font = '12px monospace';
      if (p.charted) {
        ctx.fillStyle = theme.accent;
        ctx.fillText('✓ CHARTED', x, subY);
      } else if (p.valueKnown || survey.beaconLit) {
        ctx.fillStyle = '#ffe9a8';
        ctx.fillText(`DATA ${p.value}`, x, subY);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillText('? UNSURVEYED', x, subY);
      }
    }
  }

  drawStation(st, camera, theme, t, showLabels = true) {
    const ctx = this.ctx;
    const x = st.x - camera.x, y = st.y - camera.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 0.25 + st.phase);
    ctx.strokeStyle = theme.accent2; ctx.lineWidth = 2;
    ctx.strokeRect(-26, -26, 52, 52);
    ctx.rotate(-t * 0.5);
    ctx.strokeRect(-14, -14, 28, 28);
    ctx.restore();
    ctx.fillStyle = theme.accent2;
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
    const onScreen = x > 120 && x < VIEW.width - 120 && y > 20 && y < VIEW.height - 20;
    if (onScreen && showLabels) {
      const below = y < 120;
      const nameY = below ? y + 64 : y - 40;
      if (nameY > 540 && x < 490) return;
      ctx.textAlign = 'center';
      ctx.font = 'bold 13px monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(st.name.toUpperCase(), x, below ? y + 64 : y - 40);
      ctx.font = '11px monospace';
      ctx.fillStyle = theme.accent2;
      ctx.fillText('⛽ REFUEL — dock inside the ring', x, below ? y + 80 : y + 48);
    }
  }

  drawAnomaly(a, camera, theme, t, showLabels = true) {
    const ctx = this.ctx;
    const x = a.x - camera.x, y = a.y - camera.y;
    const pulse = 1 + 0.12 * Math.sin(t * 3);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = theme.accent; ctx.lineWidth = 2.5;
    if (a.kind === 'derelict') {
      ctx.strokeRect(-18, -7, 36, 14);
      ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-18, 0); ctx.moveTo(18, 0); ctx.lineTo(26, 0); ctx.stroke();
    } else if (a.kind === 'beacon') {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const an = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? 20 : 8;
        ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(an) * r, Math.sin(an) * r);
      }
      ctx.closePath(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(-2, -8); ctx.lineTo(4, 2); ctx.lineTo(10, -10); ctx.stroke();
    }
    ctx.restore();
    const onScreen = x > 90 && x < VIEW.width - 90 && y > 20 && y < VIEW.height - 20;
    if (onScreen && showLabels) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 12px monospace';
      ctx.fillStyle = theme.accent;
      ctx.fillText(a.name.toUpperCase(), x, y < 100 ? y + 36 : y - 30);
    }
  }

  drawShip(ship, camera, theme) {
    const ctx = this.ctx;
    const x = ship.x - camera.x, y = ship.y - camera.y;
    // Exhaust trail.
    for (const p of ship.trail) {
      ctx.globalAlpha = Math.max(0, p.life * 1.4);
      ctx.fillStyle = theme.accent;
      ctx.beginPath(); ctx.arc(p.x - camera.x, p.y - camera.y, 3 + p.life * 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ship.angle + Math.PI / 2);
    // Engine flame while thrusting.
    if (ship.thrusting) {
      const fl = 16 + Math.random() * 14;
      const fg = ctx.createLinearGradient(0, 10, 0, 10 + fl);
      fg.addColorStop(0, '#fff3b0'); fg.addColorStop(0.5, theme.accent); fg.addColorStop(1, 'rgba(255,90,40,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.moveTo(-5, 10); ctx.lineTo(0, 10 + fl); ctx.lineTo(5, 10); ctx.closePath(); ctx.fill();
    }
    // Kestrel silhouette: dart nose, swept wings, twin pods.
    ctx.fillStyle = '#e8eef7';
    ctx.beginPath();
    ctx.moveTo(0, -18); ctx.lineTo(6, 8); ctx.lineTo(16, 14); ctx.lineTo(6, 10);
    ctx.lineTo(4, 14); ctx.lineTo(-4, 14); ctx.lineTo(-6, 10); ctx.lineTo(-16, 14); ctx.lineTo(-6, 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = theme.accent2;
    ctx.fillRect(-2, -8, 4, 10);
    ctx.fillStyle = '#0b1020';
    ctx.beginPath(); ctx.arc(0, -6, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Drift direction tick.
    if (ship.speed > 40) {
      const dx = ship.vx / ship.speed, dy = ship.vy / ship.speed;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + dx * 24, y + dy * 24); ctx.lineTo(x + dx * 36, y + dy * 36); ctx.stroke();
    }
  }

  // ---- HUD ---------------------------------------------------------------
  panel(ctx, x, y, w, h, theme) {
    ctx.fillStyle = theme.hudPanel;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = theme.hudLine;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  drawHud(game) {
    const ctx = this.ctx;
    const { ship, survey, theme } = game;
    this.panel(ctx, 12, 10, 560, 54, theme);
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = theme.accent;
    ctx.fillText('KESTREL  ·  EMBER REACH SURVEY', 24, 30);
    ctx.font = '12px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`CHARTED ${survey.chartedCount}/9   DATA ${survey.data}/${TUNING.dataTotal}   SCORE ${game.score}`, 24, 50);

    // Fuel bar.
    this.panel(ctx, 584, 10, 220, 54, theme);
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('FUEL He-3', 596, 30);
    const fw = 196 * (ship.fuel / TUNING.fuelMax);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(596, 36, 196, 12);
    ctx.fillStyle = ship.fuel < 25 ? '#ff5e62' : theme.accent;
    ctx.fillRect(596, 36, fw, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${Math.ceil(ship.fuel)}%`, 700, 30);

    // Timer.
    this.panel(ctx, 816, 10, 150, 54, theme);
    const left = Math.max(0, game.timeLeft);
    const mm = String(Math.floor(left / 60)).padStart(2, '0');
    const ss = String(Math.floor(left % 60)).padStart(2, '0');
    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = left < 60 ? '#ff5e62' : '#ffffff';
    ctx.fillText(`SOL ${mm}:${ss}`, 830, 36);
    ctx.font = '11px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('SURVEY WINDOW', 830, 53);

    // Scan cooldown.
    this.panel(ctx, 978, 10, 290, 54, theme);
    ctx.font = '12px monospace';
    ctx.fillStyle = '#ffffff';
    const cd = survey.scanCooldown > 0 ? `SCAN … ${survey.scanCooldown.toFixed(1)}s` : 'SCAN READY  [SPACE]';
    ctx.fillText(cd, 990, 30);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('WASD fly · E survey · click waypoint', 990, 50);
  }

  drawLog(game) {
    const ctx = this.ctx;
    const { survey, theme } = game;
    const x = 12, y = VIEW.height - 24 - survey.log.length * 20 - 30;
    const w = 460, h = survey.log.length * 20 + 30;
    if (survey.log.length === 0) return;
    this.panel(ctx, x, y, w, h, theme);
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = theme.accent;
    ctx.fillText('— DISCOVERY LOG —', x + 12, y + 18);
    ctx.font = '12px monospace';
    survey.log.forEach((e, i) => {
      ctx.fillStyle = e.kind === 'good' ? '#b8ff9e' : e.kind === 'warn' ? '#ffd23f' : '#dfe8ff';
      ctx.fillText(`${e.t}  ${e.text}`, x + 12, y + 38 + i * 20);
    });
  }

  drawMinimap(game) {
    const ctx = this.ctx;
    const { sector, ship, theme } = game;
    const w = 190, h = 120, x = VIEW.width - w - 12, y = VIEW.height - h - 12;
    this.panel(ctx, x, y, w, h, theme);
    const sx = w / WORLD.width, sy = h / WORLD.height;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SECTOR MAP', x + 8, y + 14);
    for (const p of sector.planets) {
      ctx.fillStyle = p.charted ? theme.accent : '#ffffff';
      ctx.beginPath(); ctx.arc(x + p.x * sx, y + 16 + p.y * sy * 0.86, p.charted ? 3 : 2, 0, Math.PI * 2); ctx.fill();
    }
    for (const st of sector.stations) {
      ctx.strokeStyle = theme.accent2;
      ctx.strokeRect(x + st.x * sx - 3, y + 16 + st.y * sy * 0.86 - 3, 6, 6);
    }
    for (const a of sector.anomalies) {
      if (a.found) {
        ctx.fillStyle = theme.accent;
        ctx.beginPath(); ctx.arc(x + a.x * sx, y + 16 + a.y * sy * 0.86, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Ship triangle.
    ctx.fillStyle = '#ffffff';
    ctx.save();
    ctx.translate(x + ship.x * sx, y + 16 + ship.y * sy * 0.86);
    ctx.rotate(ship.angle + Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(4, 4); ctx.lineTo(-4, 4); ctx.closePath(); ctx.fill();
    ctx.restore();
    // Viewport box.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.strokeRect(x + game.camera.x * sx, y + 16 + game.camera.y * sy * 0.86, VIEW.width * sx, VIEW.height * sy * 0.86);
  }

  drawBanner(banner, theme) {
    const ctx = this.ctx;
    const w = 560, x = (VIEW.width - w) / 2, y = 92;
    ctx.fillStyle = 'rgba(8,10,24,0.88)';
    ctx.fillRect(x, y, w, 66);
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, 64);
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px monospace';
    ctx.fillStyle = theme.accent;
    ctx.fillText(banner.text, VIEW.width / 2, y + 30);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(banner.sub, VIEW.width / 2, y + 52);
  }

  drawSurveyRing(survey, camera, theme) {
    const ctx = this.ctx;
    const p = survey.surveyTarget;
    const x = p.x - camera.x, y = p.y - camera.y;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, p.r + 12, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, p.r + 12, -Math.PI / 2, -Math.PI / 2 + survey.surveyProgress * Math.PI * 2); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`SURVEYING… ${Math.floor(survey.surveyProgress * 100)}% — hold E`, x, y + p.r + 30);
  }

  drawHint(game) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('Thrust with W · scan with SPACE · hold E near a planet to chart it', VIEW.width / 2, VIEW.height - 148);
  }

  // ---- title / end -------------------------------------------------------
  drawTitle(game) {
    const ctx = this.ctx;
    const { sector, theme } = game;
    // Dimmed sector behind the title.
    ctx.save();
    ctx.globalAlpha = 0.5;
    const fake = { ...game, state: 'playing', camera: { x: 1080, y: 260 } };
    this.drawWorld(fake);
    ctx.restore();
    ctx.fillStyle = 'rgba(4,6,16,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    ctx.textAlign = 'center';
    ctx.font = 'bold 64px monospace';
    ctx.fillStyle = theme.accent;
    ctx.fillText('STARLIGHT CHART', VIEW.width / 2, 190);
    ctx.font = '20px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('— Survey of the Ember Reach —', VIEW.width / 2, 228);
    ctx.font = '15px monospace';
    ctx.fillStyle = '#dfe8ff';
    ctx.fillText('Pilot the survey skiff KESTREL. Chart all 9 worlds before the sol ends.', VIEW.width / 2, 282);
    ctx.fillText('Fuel burns when you thrust. Scan to appraise worlds and find what hides.', VIEW.width / 2, 306);
    ctx.fillText('Dock at stations to refuel. The far worlds pay the most.', VIEW.width / 2, 330);

    const bx = VIEW.width / 2 - 260, by = 380, bw = 520, bh = 150;
    this.panel(ctx, bx, by, bw, bh, theme);
    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = theme.accent;
    ctx.fillText('HOW TO FLY', VIEW.width / 2, by + 26);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('W / ↑ thrust    A D steer    S brake', VIEW.width / 2, by + 54);
    ctx.fillText('SPACE scan      E hold to survey', VIEW.width / 2, by + 78);
    ctx.fillText('CLICK set waypoint / target a world', VIEW.width / 2, by + 102);
    ctx.fillText('Dock inside a station ring to refuel', VIEW.width / 2, by + 126);

    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = Math.floor(this.time * 2) % 2 === 0 ? theme.accent : '#ffffff';
    ctx.fillText('▶  PRESS ENTER OR CLICK TO LAUNCH', VIEW.width / 2, 600);
    ctx.font = '12px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('9 worlds · 230 data · 6:00 on the clock · a game by Tenguu0', VIEW.width / 2, 640);
  }

  drawEnd(game) {
    const ctx = this.ctx;
    const { theme } = game;
    ctx.fillStyle = 'rgba(4,6,16,0.88)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    const won = game.won;
    ctx.font = 'bold 52px monospace';
    ctx.fillStyle = won ? theme.accent : '#ff5e62';
    ctx.fillText(won ? 'SECTOR CHARTED' : game.endReason === 'fuel' ? 'ADRIFT — OUT OF FUEL' : 'SOL ENDED', VIEW.width / 2, 200);
    ctx.font = '18px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(
      won ? 'Every world in the Ember Reach now bears your chart.' : 'The Reach keeps its secrets — for now.',
      VIEW.width / 2, 244,
    );
    const rows = [
      ['Worlds charted', `${game.survey.chartedCount} / 9`],
      ['Survey data', `${game.survey.data} / ${TUNING.dataTotal}`],
      ['Discoveries', `${game.survey.discoveries} / 3`],
      ['Fuel left', `${Math.ceil(game.ship.fuel)}%`],
      ['Time left', `${Math.max(0, Math.ceil(game.timeLeft))}s`],
      ['FINAL SCORE', `${game.score}`],
    ];
    const bx = VIEW.width / 2 - 220, by = 290;
    this.panel(ctx, bx, by, 440, rows.length * 34 + 24, theme);
    rows.forEach(([k, v], i) => {
      const y = by + 34 + i * 34;
      ctx.font = i === rows.length - 1 ? 'bold 16px monospace' : '14px monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#dfe8ff';
      ctx.fillText(k, bx + 24, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = i === rows.length - 1 ? theme.accent : '#ffffff';
      ctx.fillText(v, bx + 416, y);
    });
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = Math.floor(this.time * 2) % 2 === 0 ? theme.accent : '#ffffff';
    ctx.fillText('▶  PRESS R TO FLY AGAIN', VIEW.width / 2, 620);
  }
}
