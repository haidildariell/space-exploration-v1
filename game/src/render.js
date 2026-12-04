// World rendering: every site gets a silhouette that reads at thumbnail size —
// banded planets with rings and ice caps, a tailed comet, a boxy derelict, a
// swirling tear, a crackling storm and the golden beacon — plus the ship with
// its thrust flame, the expanding scan ring and a dashed course line to the
// targeted site.

import { COLORS, WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { SITE_KINDS } from './world.js';

export function computeCamera(ship, viewW, viewH) {
  const x = Math.min(Math.max(ship.x - viewW / 2, 0), Math.max(0, WORLD_WIDTH - viewW));
  const y = Math.min(Math.max(ship.y - viewH / 2, 0), Math.max(0, WORLD_HEIGHT - viewH));
  return { x, y };
}

function drawPlanet(ctx, site, time) {
  const { x, y, radius: r, palette } = site;
  if (site.ringed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.32);
    ctx.strokeStyle = 'rgba(230, 240, 255, 0.55)';
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.55, r * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.15, x, y, r);
  grad.addColorStop(0, palette.band);
  grad.addColorStop(1, palette.base);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // Latitude bands clipped to the disc.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = palette.base;
  for (let i = -2; i <= 2; i++) ctx.fillRect(x - r, y + i * r * 0.34 - r * 0.07, r * 2, r * 0.14);
  ctx.globalAlpha = 1;
  // Craters.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let i = 0; i < (site.craters || 0); i++) {
    const a = i * 2.39 + r;
    const cx = x + Math.cos(a) * r * 0.45;
    const cy = y + Math.sin(a) * r * 0.4;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ice cap.
  ctx.fillStyle = palette.cap;
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.82, r * 0.5, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (site.ringed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.32);
    ctx.strokeStyle = 'rgba(230, 240, 255, 0.75)';
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.55, r * 0.42, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }
  if (!site.visited) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + x);
    ctx.strokeStyle = `rgba(84, 224, 255, ${0.25 + 0.35 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r + 10 + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawComet(ctx, site, time) {
  const { x, y, radius: r } = site;
  const tailGrad = ctx.createLinearGradient(x, y, x - r * 5, y - r * 2.2);
  tailGrad.addColorStop(0, 'rgba(160, 230, 255, 0.65)');
  tailGrad.addColorStop(1, 'rgba(160, 230, 255, 0)');
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.7);
  ctx.lineTo(x - r * 5, y - r * 2.2 + Math.sin(time * 3 + x) * 4);
  ctx.lineTo(x, y + r * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#dff6ff';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9fd8ef';
  ctx.beginPath();
  ctx.arc(x - r * 0.25, y + r * 0.2, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawArchive(ctx, site, time) {
  const { x, y, radius: r } = site;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 0.4 + x) * 0.25);
  ctx.fillStyle = '#7a8699';
  ctx.fillRect(-r, -r * 0.62, r * 2, r * 1.24);
  ctx.fillStyle = '#aeb9c9';
  ctx.fillRect(-r * 0.7, -r * 0.4, r * 0.55, r * 0.8);
  ctx.fillStyle = '#39424f';
  ctx.fillRect(r * 0.15, -r * 0.35, r * 0.6, r * 0.25);
  const blink = Math.sin(time * 4 + y) > 0 ? '#54e0ff' : '#1d4b5c';
  ctx.fillStyle = blink;
  ctx.beginPath();
  ctx.arc(r * 0.45, r * 0.25, r * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTear(ctx, site, time) {
  const { x, y, radius: r } = site;
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = `rgba(255, 90, 210, ${0.75 - i * 0.2})`;
    ctx.lineWidth = 3.5 - i * 0.8;
    ctx.beginPath();
    const start = time * (1.4 + i * 0.5) + i * 2.1;
    ctx.arc(x, y, r * (0.45 + i * 0.3), start, start + Math.PI * 1.35);
    ctx.stroke();
  }
  ctx.fillStyle = '#2a0a2e';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
}

function drawStorm(ctx, site, time) {
  const { x, y, radius: r } = site;
  const grad = ctx.createRadialGradient(x, y, 2, x, y, r * 1.5);
  grad.addColorStop(0, 'rgba(255, 90, 210, 0.5)');
  grad.addColorStop(1, 'rgba(255, 90, 210, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 3);
  ctx.strokeStyle = '#ffd7f4';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const a = time * 2 + i * 2.1;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3);
    ctx.lineTo(x + Math.cos(a + 0.7) * r * 0.75, y + Math.sin(a + 0.7) * r * 0.55);
    ctx.lineTo(x + Math.cos(a + 0.3) * r * 1.05, y + Math.sin(a + 0.3) * r * 0.95);
    ctx.stroke();
  }
}

function drawBeacon(ctx, site, time) {
  const { x, y, radius: r } = site;
  const pulse = 0.5 + 0.5 * Math.sin(time * 2);
  ctx.strokeStyle = `rgba(255, 224, 102, ${0.35 + 0.4 * pulse})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r + 14 + pulse * 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.beacon;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    const a2 = a + Math.PI / 4;
    ctx.lineTo(x + Math.cos(a2) * r * 0.42, y + Math.sin(a2) * r * 0.42);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a5c00';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

export function drawSite(ctx, site, time) {
  switch (site.kind) {
    case SITE_KINDS.PLANET: case SITE_KINDS.HOME: drawPlanet(ctx, site, time); break;
    case SITE_KINDS.COMET: drawComet(ctx, site, time); break;
    case SITE_KINDS.ARCHIVE: drawArchive(ctx, site, time); break;
    case SITE_KINDS.TEAR: drawTear(ctx, site, time); break;
    case SITE_KINDS.STORM: drawStorm(ctx, site, time); break;
    case SITE_KINDS.BEACON: drawBeacon(ctx, site, time); break;
  }
  if (site.visited && site.kind !== SITE_KINDS.HOME) {
    // A planted survey flag marks finished business.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(site.x + site.radius * 0.5, site.y - site.radius * 0.4);
    ctx.lineTo(site.x + site.radius * 0.5, site.y - site.radius * 1.05);
    ctx.stroke();
    ctx.fillStyle = COLORS.discovery;
    ctx.beginPath();
    ctx.moveTo(site.x + site.radius * 0.5, site.y - site.radius * 1.05);
    ctx.lineTo(site.x + site.radius * 0.5 + 13, site.y - site.radius * 1.05 + 5);
    ctx.lineTo(site.x + site.radius * 0.5, site.y - site.radius * 1.05 + 10);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flicker = 0.8 + Math.random() * 0.45;
    const flameLen = 30 * flicker;
    const grad = ctx.createLinearGradient(-12, 0, -12 - flameLen, 0);
    grad.addColorStop(0, '#fff3b0');
    grad.addColorStop(0.4, COLORS.thrustFlame);
    grad.addColorStop(1, 'rgba(255, 90, 60, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-11, -6);
    ctx.lineTo(-12 - flameLen, 0);
    ctx.lineTo(-11, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Distinct silhouette: long dart hull, swept wings, amber canopy stripe.
  ctx.fillStyle = COLORS.shipHull;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(2, -6);
  ctx.lineTo(-10, -16);
  ctx.lineTo(-13, -4);
  ctx.lineTo(-13, 4);
  ctx.lineTo(-10, 16);
  ctx.lineTo(2, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.shipAccent;
  ctx.beginPath();
  ctx.ellipse(8, 0, 6.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22304a';
  ctx.fillRect(-13, -3, 4, 6);
  ctx.restore();
}

export function drawScanRing(ctx, ship, scan) {
  if (!scan) return;
  const t = scan.age / scan.duration;
  if (t > 1) return;
  ctx.strokeStyle = `rgba(84, 224, 255, ${0.85 * (1 - t)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, scan.range * t, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `rgba(84, 224, 255, ${0.3 * (1 - t)})`;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, scan.range, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawCourseLine(ctx, ship, target) {
  if (!target) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 224, 102, 0.65)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = COLORS.beacon;
  ctx.beginPath();
  ctx.arc(target.x, target.y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Called inside the camera transform, so it draws at world coordinates.
export function drawSiteLabel(ctx, site) {
  const sx = site.x;
  const sy = site.y - site.radius - 18;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = site.scanned ? COLORS.textMain : COLORS.textDim;
  ctx.fillText(site.scanned ? site.name : '? uncharted signal', sx, sy);
  if (site.scanned && !site.visited) {
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = COLORS.textDim;
    const hint = { planet: 'survey', comet: 'harvest ice', archive: 'recover shard', tear: 'slingshot', storm: 'gamble', beacon: 'final dock', home: 'home port' }[site.kind] || '';
    ctx.fillText(hint, sx, sy + 15);
  }
}
