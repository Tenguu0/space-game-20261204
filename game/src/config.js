// config.js — every tunable number and the three visual themes for STARLIGHT CHART.
// One theme is the shipped default; the others exist so variants can be graded side by side.
export const WORLD = { width: 3200, height: 2000 };
export const VIEW = { width: 1280, height: 720 };

export const TUNING = {
  solSeconds: 360,          // survey window: 6:00 per run
  fuelMax: 100,
  thrustAccel: 340,         // px/s^2 while thrusting
  thrustFuelPerSec: 5.5,    // fuel burned per second of thrust
  brakeFuelPerSec: 2.0,
  turnRate: 3.4,            // rad/s
  drag: 0.12,               // gentle space drag so drift stays controllable
  maxSpeed: 420,
  scanRadius: 300,          // scan pulse reach
  scanCooldownSec: 3,
  surveyRadius: 95,         // must be this close to chart a planet
  surveySeconds: 2.0,       // hold-to-chart time
  stationRadius: 110,       // dock ring around a station
  refuelPerSec: 30,
  dataTotal: 230,           // sum of all planet values (see starmap.js)
};

// Three palettes. Same map logic, different mood — graded against each other.
export const THEMES = {
  ember: {
    label: 'Ember Reach',
    sky: '#160a10',
    nebula: ['rgba(255,110,40,0.16)', 'rgba(200,40,80,0.12)', 'rgba(255,190,80,0.10)'],
    starTint: '#ffd9a0',
    grid: 'rgba(255,150,90,0.05)',
    accent: '#ffb347',
    accent2: '#ff5e62',
    hudPanel: 'rgba(20,8,10,0.78)',
    hudLine: 'rgba(255,179,71,0.55)',
  },
  verdant: {
    label: 'Verdant Expanse',
    sky: '#04120e',
    nebula: ['rgba(40,220,150,0.14)', 'rgba(30,140,200,0.12)', 'rgba(180,255,120,0.09)'],
    starTint: '#c8ffe8',
    grid: 'rgba(80,255,170,0.05)',
    accent: '#5dffa0',
    accent2: '#39c6ff',
    hudPanel: 'rgba(4,18,12,0.78)',
    hudLine: 'rgba(93,255,160,0.55)',
  },
  abyssal: {
    label: 'Abyssal Lantern',
    sky: '#05081c',
    nebula: ['rgba(110,80,255,0.15)', 'rgba(40,120,255,0.12)', 'rgba(200,120,255,0.09)'],
    starTint: '#d5deff',
    grid: 'rgba(140,160,255,0.05)',
    accent: '#9db4ff',
    accent2: '#c77dff',
    hudPanel: 'rgba(6,9,28,0.78)',
    hudLine: 'rgba(157,180,255,0.55)',
  },
};

export const PLANET_TYPES = {
  lava:    { colors: ['#ff7a18', '#c22e2e', '#ffd23f'], ring: false },
  ocean:   { colors: ['#2e86ff', '#123a7a', '#7dd8ff'], ring: false },
  desert:  { colors: ['#e0a458', '#8a5a2b', '#f5d9a0'], ring: false },
  ice:     { colors: ['#dff4ff', '#7fb8d8', '#ffffff'], ring: false },
  jungle:  { colors: ['#3fae5a', '#14532d', '#b8ff9e'], ring: false },
  gas:     { colors: ['#e8c07a', '#a8763e', '#f7e3b0'], ring: true },
  barren:  { colors: ['#9a938a', '#5c564f', '#cfc8bd'], ring: false },
  storm:   { colors: ['#b678e0', '#5b2a86', '#e3b8ff'], ring: false },
  crystal: { colors: ['#8ef1ff', '#2a7fa8', '#ffffff'], ring: false },
};
