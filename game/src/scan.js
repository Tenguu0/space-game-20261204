// scan.js — the survey loop: SCAN reveals values and hidden anomalies,
// SURVEY (hold near a planet) banks its data, and every find lands in the log.
// Discoveries change the next move: fuel from the derelict, the beacon lighting
// the whole map, the storm warning you off a bad lane.
import { TUNING } from './config.js';

export class Survey {
  constructor(sector) {
    this.sector = sector;
    this.data = 0;
    this.chartedCount = 0;
    this.scanCooldown = 0;
    this.scanPulse = null; // {x, y, r, max}
    this.surveyTarget = null;
    this.surveyProgress = 0;
    this.log = []; // newest first, {t, text, kind}
    this.banner = null; // {text, sub, until}
    this.beaconLit = false;
    this.discoveries = 0;
  }

  stamp(clock) {
    const s = Math.max(0, Math.floor(clock));
    return `T+${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  addLog(clock, text, kind = 'info') {
    this.log.unshift({ t: this.stamp(clock), text, kind });
    if (this.log.length > 6) this.log.length = 6;
  }

  showBanner(text, sub, now, seconds = 3.2) {
    this.banner = { text, sub, until: now + seconds };
  }

  // A scan answers: values of planets in range become known, anomalies in range
  // are found and pay out their discovery.
  scan(ship, clock, now, sfx) {
    if (this.scanCooldown > 0) return false;
    this.scanCooldown = TUNING.scanCooldownSec;
    this.scanPulse = { x: ship.x, y: ship.y, r: 10, max: TUNING.scanRadius };
    let hits = 0;
    for (const p of this.sector.planets) {
      const d = Math.hypot(p.x - ship.x, p.y - ship.y);
      if (d < TUNING.scanRadius + p.r && !p.valueKnown) { p.valueKnown = true; hits++; }
    }
    for (const a of this.sector.anomalies) {
      if (a.found) continue;
      const d = Math.hypot(a.x - ship.x, a.y - ship.y);
      if (d < TUNING.scanRadius) this.findAnomaly(a, ship, clock, now, sfx);
    }
    if (hits > 0) this.addLog(clock, `Scan: ${hits} world${hits > 1 ? 's' : ''} appraised nearby.`, 'scan');
    if (sfx) sfx('scan');
    return true;
  }

  findAnomaly(a, ship, clock, now, sfx) {
    a.found = true;
    this.discoveries++;
    if (a.kind === 'derelict') {
      ship.fuel = Math.min(TUNING.fuelMax, ship.fuel + 25);
      this.addLog(clock, 'Derelict SS Meridian: +25 He-3 salvaged.', 'good');
      this.showBanner('DERELICT FOUND', 'SS Meridian — He-3 tank salvaged: +25 fuel', now);
    } else if (a.kind === 'beacon') {
      this.beaconLit = true;
      for (const p of this.sector.planets) p.valueKnown = true;
      this.addLog(clock, 'Ancient Beacon: every world on the map is lit.', 'good');
      this.showBanner('ANCIENT BEACON', 'Its pulse lights every uncharted world', now);
    } else {
      this.addLog(clock, 'Ion Storm mapped — lane plotted around it.', 'warn');
      this.showBanner('ION STORM CHARTED', 'Charged clouds ahead — route adjusted', now);
      this.data += 10; // storm data itself is worth something
    }
    if (sfx) sfx('discover');
  }

  update(dt, ship, clock, now, input, sfx) {
    if (this.scanCooldown > 0) this.scanCooldown -= dt;
    if (this.scanPulse) {
      this.scanPulse.r += 520 * dt;
      if (this.scanPulse.r >= this.scanPulse.max) this.scanPulse = null;
    }
    if (this.banner && now >= this.banner.until) this.banner = null;

    // Survey: hold still-ish near an uncharted planet to chart it.
    let target = null;
    for (const p of this.sector.planets) {
      if (p.charted) continue;
      if (Math.hypot(p.x - ship.x, p.y - ship.y) < TUNING.surveyRadius + p.r) { target = p; break; }
    }
    if (target && input.survey) {
      if (this.surveyTarget !== target) { this.surveyTarget = target; this.surveyProgress = 0; }
      this.surveyProgress += dt / TUNING.surveySeconds;
      if (this.surveyProgress >= 1) {
        target.charted = true;
        this.chartedCount++;
        this.data += target.value;
        this.addLog(clock, `${target.name} charted — +${target.value} data.`, 'good');
        this.showBanner(`${target.name.toUpperCase()} CHARTED`, `+${target.value} survey data banked`, now);
        if (sfx) sfx('chart');
        this.surveyTarget = null; this.surveyProgress = 0;
      }
    } else {
      this.surveyTarget = null;
      this.surveyProgress = Math.max(0, this.surveyProgress - dt * 2);
    }

    // Docking: inside a station ring refuels, slowly, and costs nothing but time.
    for (const st of this.sector.stations) {
      if (Math.hypot(st.x - ship.x, st.y - ship.y) < TUNING.stationRadius) {
        const before = ship.fuel;
        ship.fuel = Math.min(TUNING.fuelMax, ship.fuel + TUNING.refuelPerSec * dt);
        if (before < TUNING.fuelMax && ship.fuel >= TUNING.fuelMax) {
          this.addLog(clock, `${st.name}: tanks full.`, 'good');
        }
        break;
      }
    }
  }
}
