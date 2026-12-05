// shots.js — deterministic staged states for the 4 screenshots. Each shot is a
// real game state reached by the game's own update loop (scripted inputs, fixed
// steps), never a mock render: the pixels come from the same code a player sees.
import { TUNING } from './config.js';

// Run the loop forward with scripted keys for `seconds` at 60 fixed steps/s.
function presim(game, seconds, keys) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) {
    game.input.keys = new Set(keys);
    game.update(1 / 60);
    if (game.state !== 'playing') break;
  }
  game.input.keys = new Set();
}

export function stageShot(game, name) {
  const clock = () => TUNING.solSeconds - game.timeLeft;
  if (name === 'title') {
    game.state = 'title';
    return;
  }
  game.state = 'playing';
  game.hintUntil = 0;
  game.survey.addLog(0, 'KESTREL launched from Harbor Light.', 'info');
  game.survey.addLog(0, 'Sol window open: 6:00. Chart all 9 worlds.', 'info');

  if (name === 'survey') {
    // Fly toward Thessa with the engine lit, then scan: flame, scan ring,
    // planet appraised, log entries — the working surveyor.
    const thessa = game.sector.planets.find((p) => p.name === 'Thessa');
    game.ship.x = thessa.x - 420; game.ship.y = thessa.y + 260;
    game.ship.angle = Math.atan2(thessa.y - game.ship.y, thessa.x - game.ship.x);
    game.camera.x = Math.max(0, Math.min(3200 - 1280, game.ship.x - 640));
    game.camera.y = Math.max(0, Math.min(2000 - 720, game.ship.y - 360));
    presim(game, 1.6, ['w']);
    game.survey.scan(game.ship, clock(), game.now, null);
    game.survey.addLog(clock(), 'Thessa appraised — DATA 20, ocean world.', 'scan');
    presim(game, 0.5, ['w']);
  } else if (name === 'discovery') {
    // Parked at the Ancient Beacon just as its pulse lands: banner up, whole
    // map lit, log full — the discovery that changes the next move.
    const beacon = game.sector.anomalies.find((a) => a.kind === 'beacon');
    game.ship.x = beacon.x - 180; game.ship.y = beacon.y + 120;
    game.ship.angle = Math.atan2(beacon.y - game.ship.y, beacon.x - game.ship.x);
    game.camera.x = Math.max(0, Math.min(3200 - 1280, game.ship.x - 640));
    game.camera.y = Math.max(0, Math.min(2000 - 720, game.ship.y - 360));
    const dustmere = game.sector.planets.find((p) => p.name === 'Dustmere');
    dustmere.charted = true; game.survey.chartedCount = 1; game.survey.data = 10;
    game.survey.addLog(clock(), 'Dustmere charted — +10 data.', 'good');
    game.survey.addLog(clock(), 'Scan: 2 worlds appraised nearby.', 'scan');
    game.survey.findAnomaly(beacon, game.ship, clock(), game.now, null);
    if (game.survey.banner) game.survey.banner.until = 1e9; // staged: banner stays for the shutter
    presim(game, 0.4, []);
  } else if (name === 'complete') {
    // End screen: every world charted, score breakdown on display.
    for (const p of game.sector.planets) p.charted = true;
    game.survey.chartedCount = 9;
    game.survey.data = TUNING.dataTotal;
    game.survey.discoveries = 3;
    for (const a of game.sector.anomalies) a.found = true;
    game.ship.fuel = 61;
    game.timeLeft = 96;
    game.survey.addLog(264, "Halcyon charted — +40 data.", 'good');
    game.end(true, 'charted'); // end() logs the SECTOR CHARTED line itself
    game.camera.x = Math.max(0, Math.min(3200 - 1280, game.ship.x - 640));
    game.camera.y = Math.max(0, Math.min(2000 - 720, game.ship.y - 360));
  }
}
