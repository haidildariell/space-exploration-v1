// CHARTFALL — a space exploration game about spending fuel like it matters.
// Drift on inertia, pulse-scan the dark, and let every discovery rewrite the
// route: ice comets refill the tank, archive shards widen the scanner and
// reveal off-chart derelicts, gravity tears slingshot you free, storms gamble.
// Survey five sites, then dock at the Far Beacon before the gauge runs dry.

import {
  VIEW_WIDTH, VIEW_HEIGHT, FUEL_START, FUEL_PER_THRUST_SECOND, FUEL_PER_SCAN,
  FUEL_PER_COMET, FUEL_STORM_LOSS, SCAN_RANGE_START, SCAN_RANGE_PER_SHARD,
  DOCK_DISTANCE, DISCOVERIES_TO_WIN,
} from './config.js';
import { generateSector, nearestSiteWithin, SITE_KINDS } from './world.js';
import { buildStarfield, drawStarfield } from './starfield.js';
import { createShip, stepShip, shipSpeed, distanceToSite } from './physics.js';
import { createInput, consume } from './input.js';
import { drawSite, drawShip, drawScanRing, drawCourseLine, drawSiteLabel, computeCamera } from './render.js';
import { drawHud, drawPrompt, drawBanner, drawChartOverlay } from './hud.js';
import { playScanPing, playDiscoveryChime, playRefuel, playAlarm, playSlingshot } from './audio.js';
import { applyShot } from './shots.js';
import { createRng } from './random.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

function freshState() {
  const sector = generateSector();
  const ship = createShip(sector.home.x + 130, sector.home.y - 60);
  return {
    sites: sector.sites, home: sector.home, beacon: sector.beacon,
    ship, fuel: FUEL_START, discoveries: 0,
    scanRange: SCAN_RANGE_START, scan: null,
    log: ['Ledgerwing ready — WASD/arrows fly, E scan, F dock, M chart'],
    phase: 'play', banner: null, chartOpen: false,
    targetSite: null, homeRefuelUsed: false, frozen: false, time: 0,
    rng: createRng(987123),
  };
}

let state = freshState();
const input = createInput();

const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) {
  const n = parseInt(shotParam, 10);
  if (n >= 1 && n <= 4) applyShot(state, n);
}

function logLine(line) {
  state.log.push(line);
  if (state.log.length > 24) state.log.shift();
}

function showBanner(title, subtitle, color) {
  state.banner = { title, subtitle, color, until: state.time + 3.2 };
}

function startScan() {
  if (state.fuel < FUEL_PER_SCAN) { logLine('Not enough fuel to scan'); playAlarm(); return; }
  state.fuel -= FUEL_PER_SCAN;
  state.scan = { age: 0, duration: 1.4, range: state.scanRange };
  playScanPing();
  let revealed = 0;
  for (const site of state.sites) {
    if (site.hidden || site.scanned) continue;
    if (Math.hypot(site.x - state.ship.x, site.y - state.ship.y) <= state.scanRange) {
      site.scanned = true;
      revealed++;
    }
  }
  if (revealed > 0) logLine(`Scan answered: ${revealed} signal${revealed > 1 ? 's' : ''} identified`);
}

function applyDiscovery(site) {
  const ship = state.ship;
  switch (site.kind) {
    case SITE_KINDS.PLANET: {
      site.visited = true;
      state.discoveries++;
      logLine(`${site.name}: ${site.finding}`);
      showBanner('NEW DISCOVERY', `${site.name}\n${site.finding}`, '#54e0ff');
      playDiscoveryChime();
      break;
    }
    case SITE_KINDS.COMET: {
      site.visited = true;
      state.fuel = Math.min(100, state.fuel + FUEL_PER_COMET);
      logLine(`${site.name} harvested — +${FUEL_PER_COMET} fuel, longer routes open up`);
      showBanner('ICE HARVESTED', `+${FUEL_PER_COMET} fuel — the far side of the chart is reachable now`, '#57e389');
      playRefuel();
      break;
    }
    case SITE_KINDS.ARCHIVE: {
      site.visited = true;
      state.discoveries++;
      state.scanRange += SCAN_RANGE_PER_SHARD;
      let revealedHidden = 0;
      for (const other of state.sites) if (other.hidden) { other.hidden = false; revealedHidden++; }
      logLine(`Archive Shard: scan range +${SCAN_RANGE_PER_SHARD}${revealedHidden ? ', off-chart derelict revealed' : ''}`);
      showBanner('ARCHIVE SHARD RECOVERED', 'Scan range extended — plan longer, safer routes', '#54e0ff');
      playDiscoveryChime();
      break;
    }
    case SITE_KINDS.TEAR: {
      site.visited = true;
      // Slingshot: free jump to the farthest charted unvisited site.
      let target = null; let best = -1;
      for (const other of state.sites) {
        if (other === site || other.hidden || other.visited || !other.scanned) continue;
        const d = Math.hypot(other.x - ship.x, other.y - ship.y);
        if (d > best) { best = d; target = other; }
      }
      if (target) {
        ship.x = target.x - target.radius - 60;
        ship.y = target.y;
        ship.vx = 90; ship.vy = 0;
        ship.angle = 0;
        logLine(`Gravity Tear slingshot — free ride to ${target.name}, zero fuel burned`);
        showBanner('SLINGSHOT', `Zero-fuel jump to ${target.name}`, '#ff5ad2');
      } else {
        logLine('Gravity Tear fizzled — no charted site to ride to');
      }
      playSlingshot();
      break;
    }
    case SITE_KINDS.STORM: {
      site.visited = true;
      state.discoveries++;
      if (state.rng() < 0.5) {
        ship.vx *= 1.9; ship.vy *= 1.9;
        logLine('Storm Anomaly: the surge throws you onward — free speed');
        showBanner('STORM SURGE', 'Rode the anomaly — velocity doubled, no fuel spent', '#ff8ae2');
      } else {
        state.fuel = Math.max(0, state.fuel - FUEL_STORM_LOSS);
        logLine(`Storm Anomaly: turbulence shakes ${FUEL_STORM_LOSS} fuel loose`);
        showBanner('STORM TURBULENCE', `Lost ${FUEL_STORM_LOSS} fuel to the shaking`, '#ff5a5a');
        playAlarm();
      }
      break;
    }
    case SITE_KINDS.HOME: {
      if (!state.homeRefuelUsed) {
        state.homeRefuelUsed = true;
        state.fuel = 100;
        logLine('Port Saffron topped the tanks back to full');
        playRefuel();
      }
      break;
    }
    case SITE_KINDS.BEACON: {
      if (state.discoveries >= DISCOVERIES_TO_WIN) {
        state.phase = 'won';
        showBanner('SECTOR CHARTED', '', '#ffe066');
      } else {
        logLine(`The Beacon is locked — ${DISCOVERIES_TO_WIN - state.discoveries} more discoveries needed`);
        playAlarm();
      }
      break;
    }
  }
}

function promptFor(site) {
  if (!site) return 'WASD / arrows — thrust & turn · S brake · E scan (3 fuel) · F dock · M chart';
  if (site.visited && site.kind !== SITE_KINDS.BEACON) return `${site.name} — already logged`;
  const verbs = {
    planet: 'survey', comet: 'harvest ice', archive: 'recover the shard',
    tear: 'ride the tear', storm: 'brave the storm', beacon: 'dock at the Beacon', home: 'refuel',
  };
  return `F — ${verbs[site.kind] || 'dock'} at ${site.scanned ? site.name : 'this signal'}`;
}

function update(dt) {
  state.time += dt;
  if (state.frozen) return;
  const ship = state.ship;

  if (state.phase !== 'play') {
    if (consume(input, 'restartPressed')) state = freshState();
    return;
  }

  const speedBefore = shipSpeed(ship);
  stepShip(ship, input, dt, state.fuel > 0);
  if (ship.thrusting && state.fuel > 0) {
    state.fuel = Math.max(0, state.fuel - FUEL_PER_THRUST_SECOND * dt);
    if (state.fuel === 0) { logLine('TANKS DRY — drift or be stranded'); playAlarm(); }
  }
  void speedBefore;

  // Proximity quietly identifies nearby signals (labels, not full scans).
  for (const site of state.sites) {
    if (!site.hidden && !site.scanned && Math.hypot(site.x - ship.x, site.y - ship.y) < 150 + site.radius) {
      site.scanned = true;
    }
  }

  if (state.scan) {
    state.scan.age += dt;
    if (state.scan.age > state.scan.duration) state.scan = null;
  }
  if (consume(input, 'scanPressed')) startScan();

  const near = nearestSiteWithin(state.sites, ship.x, ship.y, DOCK_DISTANCE);
  if (consume(input, 'interactPressed') && near) {
    if (!near.visited || near.kind === SITE_KINDS.BEACON || near.kind === SITE_KINDS.HOME) applyDiscovery(near);
  }
  state.nearSite = near;

  // Course target: the Beacon once unlocked, else nearest charted unvisited site.
  if (state.discoveries >= DISCOVERIES_TO_WIN) state.targetSite = state.beacon;
  else {
    let best = null; let bestD = Infinity;
    for (const site of state.sites) {
      if (site.hidden || site.visited || !site.scanned || site.kind === SITE_KINDS.HOME) continue;
      const d = Math.hypot(site.x - ship.x, site.y - ship.y);
      if (d < bestD) { bestD = d; best = site; }
    }
    state.targetSite = best;
  }

  // Stranded: dry tanks and no drift left to save you.
  if (state.fuel <= 0 && shipSpeed(ship) < 10) {
    ship.strandedSeconds += dt;
    if (ship.strandedSeconds > 4) {
      state.phase = 'lost';
      showBanner('ADRIFT', '', '#ff5a5a');
    }
  } else ship.strandedSeconds = 0;

  state.chartOpen = input.chartHeld;
}

function render() {
  const { ship } = state;
  const camera = computeCamera(ship, VIEW_WIDTH, VIEW_HEIGHT);
  drawStarfield(ctx, sky, camera, VIEW_WIDTH, VIEW_HEIGHT, state.time);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawCourseLine(ctx, ship, state.targetSite);
  for (const site of state.sites) {
    if (site.hidden) continue;
    drawSite(ctx, site, state.time);
  }
  drawScanRing(ctx, ship, state.scan);
  drawShip(ctx, ship, state.time);
  for (const site of state.sites) {
    if (site.hidden) continue;
    const sx = site.x - camera.x, sy = site.y - camera.y;
    if (sx > -160 && sy > -160 && sx < VIEW_WIDTH + 160 && sy < VIEW_HEIGHT + 160) drawSiteLabel(ctx, site);
  }
  ctx.restore();

  if (state.chartOpen) {
    drawChartOverlay(ctx, state, VIEW_WIDTH, VIEW_HEIGHT);
  } else {
    drawHud(ctx, state, VIEW_WIDTH, VIEW_HEIGHT);
    if (state.phase === 'play') drawPrompt(ctx, promptFor(state.nearSite), VIEW_WIDTH, VIEW_HEIGHT);
  }

  if (state.banner && state.time < state.banner.until && state.phase === 'play') {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = state.banner.color;
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.fillText(state.banner.title, VIEW_WIDTH / 2, 92);
    ctx.fillStyle = '#dceaff';
    ctx.font = '14.5px system-ui, sans-serif';
    state.banner.subtitle.split('\n').forEach((line, i) => ctx.fillText(line, VIEW_WIDTH / 2, 120 + i * 20));
    ctx.restore();
  }

  if (state.phase === 'won') {
    drawBanner(ctx, 'SECTOR CHARTED', `The Far Beacon logs the Ledgerwing in with ${state.discoveries} discoveries\nand ${Math.round(state.fuel)} fuel to spare.\nPress R to chart a fresh sector`, VIEW_WIDTH, VIEW_HEIGHT, '#ffe066');
  } else if (state.phase === 'lost') {
    drawBanner(ctx, 'ADRIFT IN THE DARK', `The Ledgerwing coasts silent with ${state.discoveries} discoveries aboard.\nThe chart keeps what you found. Press R to fly again`, VIEW_WIDTH, VIEW_HEIGHT, '#ff5a5a');
  }
}

const sky = buildStarfield(20261204);
let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
