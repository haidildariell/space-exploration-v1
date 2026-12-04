// CHARTFALL configuration: every tuning number the game shares lives here so the
// other modules never hard-code a balance value of their own.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

export const WORLD_WIDTH = 5200;
export const WORLD_HEIGHT = 3400;

export const SHIP_RADIUS = 13;
export const SHIP_TURN_RATE = 3.4;        // radians per second
export const SHIP_THRUST = 150;           // pixels per second squared
export const SHIP_MAX_SPEED = 340;

export const FUEL_MAX = 100;
export const FUEL_START = 100;
export const FUEL_PER_THRUST_SECOND = 4.6;
export const FUEL_PER_SCAN = 3;
export const FUEL_PER_COMET = 34;         // gained by harvesting an ice comet
export const FUEL_STORM_LOSS = 12;

export const SCAN_RANGE_START = 330;
export const SCAN_RANGE_PER_SHARD = 170;
export const DOCK_DISTANCE = 26;          // extra reach beyond a site's radius
export const DISCOVERIES_TO_WIN = 5;

export const SECTOR_SEED = 20261204;

export const COLORS = {
  spaceTop: '#05081a',
  spaceBottom: '#0a1030',
  nebulaA: 'rgba(64, 42, 140, 0.20)',
  nebulaB: 'rgba(16, 92, 110, 0.18)',
  nebulaC: 'rgba(140, 52, 96, 0.13)',
  shipHull: '#f4f7ff',
  shipAccent: '#ffb340',
  thrustFlame: '#ff8a3c',
  fuelGood: '#57e389',
  fuelLow: '#ffb340',
  fuelCritical: '#ff5a5a',
  discovery: '#54e0ff',
  hazard: '#ff5ad2',
  beacon: '#ffe066',
  panelFill: 'rgba(6, 12, 30, 0.78)',
  panelEdge: 'rgba(120, 180, 255, 0.45)',
  textMain: '#dceaff',
  textDim: '#8fa8cc',
  logText: '#9fe8c1',
};
