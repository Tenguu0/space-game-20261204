// starmap.js — builds one sector: 9 chartable planets, 2 refuel stations,
// 3 hidden anomalies. Layout is hand-placed (readable map beats random scatter);
// only the small jitter and the starfield come from the seed.
import { WORLD } from './config.js';
import { mulberry32, range } from './random.js';

// Fixed anchors so the map always reads as a route: near planets first, the
// rich ones far out, stations on the way. Values sum to TUNING.dataTotal (230).
const PLANET_DEFS = [
  { name: 'Dustmere',  type: 'barren',  value: 10, x: 0.30, y: 0.30, r: 34 },
  { name: 'Korvath',   type: 'desert',  value: 15, x: 0.52, y: 0.22, r: 40 },
  { name: 'Thessa',    type: 'ocean',   value: 20, x: 0.72, y: 0.30, r: 46 },
  { name: 'Cindral',   type: 'lava',    value: 25, x: 0.24, y: 0.58, r: 38 },
  { name: 'Sable',     type: 'storm',   value: 25, x: 0.46, y: 0.52, r: 44 },
  { name: 'Lumen',     type: 'crystal', value: 30, x: 0.68, y: 0.62, r: 36 },
  { name: "Ilya's Veil", type: 'ice',   value: 30, x: 0.86, y: 0.55, r: 42 },
  { name: 'Bramble',   type: 'jungle',  value: 35, x: 0.60, y: 0.84, r: 48 },
  { name: 'Halcyon',   type: 'gas',     value: 40, x: 0.88, y: 0.85, r: 62 },
];

const STATION_DEFS = [
  { name: 'Harbor Light',   x: 0.38, y: 0.40 },
  { name: 'Wayfarer Rest',  x: 0.78, y: 0.72 },
];

// Hidden until scanned. Each discovery changes the next decision.
const ANOMALY_DEFS = [
  { kind: 'derelict', name: 'Derelict SS Meridian', x: 0.58, y: 0.42, blurb: 'Salvage crew left a full He-3 tank aboard.' },
  { kind: 'beacon',   name: 'Ancient Beacon',       x: 0.82, y: 0.38, blurb: 'Its pulse lights every uncharted world on the map.' },
  { kind: 'storm',    name: 'Ion Storm',            x: 0.70, y: 0.78, blurb: 'Charged clouds ahead — plotted a lane around them.' },
];

export function generateSector(seed) {
  const rng = mulberry32(seed);
  const j = (v, amt) => v + range(rng, -amt, amt);
  const planets = PLANET_DEFS.map((d) => ({
    ...d,
    x: j(d.x, 0.02) * WORLD.width,
    y: j(d.y, 0.02) * WORLD.height,
    charted: false,
    revealed: true, // planets are always on the map; their VALUE is what a scan reveals
    valueKnown: false,
    spin: range(rng, 0.02, 0.12),
    phase: range(rng, 0, Math.PI * 2),
  }));
  const stations = STATION_DEFS.map((d) => ({
    ...d, x: d.x * WORLD.width, y: d.y * WORLD.height, phase: range(rng, 0, Math.PI * 2),
  }));
  const anomalies = ANOMALY_DEFS.map((d) => ({
    ...d, x: d.x * WORLD.width, y: d.y * WORLD.height, found: false,
  }));
  // Parallax starfield: three layers, each star fixed in world space.
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = [260, 150, 70][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * WORLD.width, y: rng() * WORLD.height,
        layer, size: range(rng, 0.6, 1.6 + layer * 0.7),
        tw: range(rng, 0, Math.PI * 2),
      });
    }
  }
  // Soft nebula blobs, fixed per seed.
  const nebulae = [];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: rng() * WORLD.width, y: rng() * WORLD.height,
      r: range(rng, 260, 560), tint: i % 3,
    });
  }
  return { planets, stations, anomalies, stars, nebulae, seed };
}
