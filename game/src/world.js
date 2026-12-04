// Sector generation: one procedural star chart per seed. Sites are spread on a
// jittered grid so routes always exist, then typed: charted planets to survey,
// ice comets that refuel, derelict archives that extend the scanner, gravity
// tears that slingshot for free, storm anomalies that gamble fuel for speed,
// and the Far Beacon that ends the run once enough has been discovered.

import { WORLD_WIDTH, WORLD_HEIGHT, SECTOR_SEED } from './config.js';
import { createRng, randRange, pickOne, shuffled } from './random.js';

export const SITE_KINDS = {
  PLANET: 'planet',
  COMET: 'comet',
  ARCHIVE: 'archive',
  TEAR: 'tear',
  STORM: 'storm',
  BEACON: 'beacon',
  HOME: 'home',
};

const PLANET_NAMES = ['Vesskar', 'Ondine Prime', 'Tallowmere', 'Ruun', 'Keshet Deep', 'Alder Vane', 'Morro Skye'];
const PLANET_PALETTES = [
  { base: '#3f8fbf', band: '#7fd4e8', cap: '#eaf7ff' },
  { base: '#c96f3b', band: '#eda25f', cap: '#ffe3c2' },
  { base: '#5da85e', band: '#a5d66d', cap: '#eef7d8' },
  { base: '#8a5fc0', band: '#c09ae8', cap: '#f3e8ff' },
  { base: '#bf4a5e', band: '#e88a7a', cap: '#ffe8dd' },
  { base: '#3bbfae', band: '#7fe8d4', cap: '#e2fff8' },
  { base: '#bfae3f', band: '#e8d67f', cap: '#fffbe0' },
];
const SURVEY_FINDINGS = [
  'surveyed glass dunes and a buried weather mast',
  'charted a canyon river that glitters with mica',
  'found fossil reefs in a dry seabed',
  'mapped aurora fields over the night pole',
  'recorded whale-song static under the ice crust',
  'catalogued floating orchards of balloon kelp',
  'traced a perfect ring of standing stones',
];

export function generateSector(seed = SECTOR_SEED) {
  const rng = createRng(seed);
  const sites = [];

  const home = {
    id: 'home', kind: SITE_KINDS.HOME, name: 'Port Saffron', x: 420, y: WORLD_HEIGHT - 420,
    radius: 54, palette: PLANET_PALETTES[5], ringed: false, craters: 2,
    scanned: true, visited: true, hidden: false, finding: 'home port',
  };
  sites.push(home);

  const beacon = {
    id: 'beacon', kind: SITE_KINDS.BEACON, name: 'The Far Beacon', x: WORLD_WIDTH - 430, y: 400,
    radius: 40, scanned: true, visited: false, hidden: false, finding: '',
  };
  sites.push(beacon);

  // Jittered grid of candidate anchors, kept clear of home and the beacon.
  const anchors = [];
  const cols = 5, rows = 4;
  for (let cx = 0; cx < cols; cx++) {
    for (let cy = 0; cy < rows; cy++) {
      const ax = 500 + cx * ((WORLD_WIDTH - 1000) / (cols - 1)) + randRange(rng, -190, 190);
      const ay = 420 + cy * ((WORLD_HEIGHT - 840) / (rows - 1)) + randRange(rng, -170, 170);
      if (Math.hypot(ax - home.x, ay - home.y) < 620) continue;
      if (Math.hypot(ax - beacon.x, ay - beacon.y) < 560) continue;
      anchors.push({ x: ax, y: ay });
    }
  }
  const chosen = shuffled(rng, anchors).slice(0, 14);

  const kindPlan = [
    'planet', 'planet', 'planet', 'planet', 'planet',
    'comet', 'comet', 'comet',
    'archive', 'archive',
    'tear', 'tear',
    'storm', 'storm',
  ];
  const names = shuffled(rng, PLANET_NAMES);
  let planetIdx = 0;
  chosen.forEach((anchor, i) => {
    const kind = kindPlan[i];
    const site = {
      id: `site-${i}`, kind,
      x: anchor.x, y: anchor.y,
      scanned: false, visited: false,
      hidden: kind === 'archive' && i % 2 === 0, // one archive starts off-chart
      finding: '',
    };
    if (kind === SITE_KINDS.PLANET) {
      site.name = names[planetIdx % names.length];
      site.radius = randRange(rng, 48, 88);
      site.palette = PLANET_PALETTES[planetIdx % PLANET_PALETTES.length];
      site.ringed = rng() < 0.35;
      site.craters = 2 + Math.floor(rng() * 3);
      site.finding = SURVEY_FINDINGS[planetIdx % SURVEY_FINDINGS.length];
      planetIdx++;
    } else if (kind === SITE_KINDS.COMET) {
      site.name = `Ice Comet ${String.fromCharCode(65 + i)}`;
      site.radius = 26;
    } else if (kind === SITE_KINDS.ARCHIVE) {
      site.name = `Derelict Archive ${String.fromCharCode(65 + i)}`;
      site.radius = 30;
    } else if (kind === SITE_KINDS.TEAR) {
      site.name = `Gravity Tear ${String.fromCharCode(65 + i)}`;
      site.radius = 30;
    } else {
      site.name = `Storm Anomaly ${String.fromCharCode(65 + i)}`;
      site.radius = 34;
    }
    sites.push(site);
  });

  return { sites, home, beacon };
}

export function nearestSiteWithin(sites, x, y, reach) {
  let best = null;
  let bestDist = Infinity;
  for (const site of sites) {
    if (site.hidden) continue;
    const d = Math.hypot(site.x - x, site.y - y) - site.radius;
    if (d < reach && d < bestDist) { best = site; bestDist = d; }
  }
  return best;
}

export function describeSite(site) {
  if (site.scanned) return site.name;
  return 'Uncharted signal';
}

export function randomSurveyLine(rng) {
  return pickOne(rng, SURVEY_FINDINGS);
}
