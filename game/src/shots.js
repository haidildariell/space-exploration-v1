// Screenshot states: ?shot=1..4 loads a deterministic mid-story frame so the
// game's own code renders honest screenshots of real play situations — launch,
// a scanned route decision, a discovery moment, and the full sector chart.
// In shot mode physics is frozen; rendering, HUD and animations run as usual.

import { SITE_KINDS } from './world.js';

function siteByKind(state, kind, index = 0) {
  return state.sites.filter((s) => s.kind === kind)[index];
}

function markVisited(state, site, logLine) {
  site.visited = true;
  site.scanned = true;
  site.hidden = false;
  if (logLine) state.log.push(logLine);
}

export function applyShot(state, shotNumber) {
  state.frozen = true;
  const ship = state.ship;
  const planet = siteByKind(state, SITE_KINDS.PLANET, 0);
  const planet2 = siteByKind(state, SITE_KINDS.PLANET, 1);
  const comet = siteByKind(state, SITE_KINDS.COMET, 0);
  const archive = siteByKind(state, SITE_KINDS.ARCHIVE, 0);

  if (shotNumber === 1) {
    // Launch: full tanks, home port behind, course set to the nearest planet.
    ship.x = state.home.x + 190;
    ship.y = state.home.y - 150;
    ship.angle = -0.7;
    ship.thrusting = true;
    let nearest = null; let bestD = Infinity;
    for (const s of state.sites) {
      if (s.kind !== SITE_KINDS.PLANET) continue;
      const d = Math.hypot(s.x - state.home.x, s.y - state.home.y);
      if (d < bestD) { bestD = d; nearest = s; }
    }
    if (nearest) { nearest.scanned = true; state.targetSite = nearest; }
    state.log.push('Departed Port Saffron — chart the sector');
    state.log.push('Survey 5 sites, then dock at the Far Beacon');
    return;
  }

  if (shotNumber === 2) {
    // Mid-route: a comet harvested, one planet surveyed, scan pulse answering
    // the question "what is out there?" while fuel forces a choice. The ship
    // closes on the ringed planet nearest the sector's heart.
    markVisited(state, comet, 'Ice Comet A harvested — +34 fuel');
    if (planet2) markVisited(state, planet2, `${planet2.name}: ${planet2.finding}`);
    state.discoveries = 1;
    state.fuel = 62;
    const planets = state.sites.filter((s) => s.kind === SITE_KINDS.PLANET && !s.visited);
    const target = planets.find((s) => s.ringed) || planets[0];
    if (target) {
      target.scanned = true;
      ship.x = target.x - 400;
      ship.y = target.y + 175;
      ship.vx = 120; ship.vy = -52;
      ship.angle = Math.atan2(-52, 120);
      ship.thrusting = true;
      state.targetSite = target;
    }
    state.scan = { age: 0.55, duration: 1.4, range: state.scanRange };
    state.log.push('Scan pulse out — E costs 3 fuel, answers everything near');
    return;
  }

  if (shotNumber === 3) {
    // Discovery moment: docked at the derelict, shard just recovered, the
    // off-chart archive revealed, banner up.
    markVisited(state, comet, 'Ice Comet A harvested — +34 fuel');
    if (planet2) markVisited(state, planet2, `${planet2.name}: ${planet2.finding}`);
    if (archive) {
      markVisited(state, archive, 'Archive Shard recovered — scan range extended');
      ship.x = archive.x - archive.radius - 24;
      ship.y = archive.y + 10;
      ship.angle = 0.2;
    }
    for (const site of state.sites) if (site.hidden) { site.hidden = false; site.scanned = true; }
    state.discoveries = 3;
    state.fuel = 48;
    state.scanRange += 170;
    state.log.push('Off-chart derelict revealed by the shard');
    state.banner = {
      title: 'ARCHIVE SHARD RECOVERED',
      subtitle: 'Scan range extended · a hidden derelict fades onto the chart\nThe next route is a different, longer one',
      color: '#54e0ff',
      until: Number.POSITIVE_INFINITY,
    };
    return;
  }

  // Shot 4: the full sector chart, late run, fuel tight, one discovery short.
  markVisited(state, comet, 'Ice Comet A harvested — +34 fuel');
  if (planet) markVisited(state, planet, `${planet.name}: ${planet.finding}`);
  if (planet2) markVisited(state, planet2, `${planet2.name}: ${planet2.finding}`);
  if (archive) markVisited(state, archive, 'Archive Shard recovered — scan range extended');
  for (const site of state.sites) { site.hidden = false; if (site.kind !== SITE_KINDS.BEACON) site.scanned = true; }
  state.discoveries = 4;
  state.fuel = 27;
  state.chartOpen = true;
  state.log.push('One more discovery unlocks the Far Beacon');
}
