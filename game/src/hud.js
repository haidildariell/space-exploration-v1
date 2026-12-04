// Heads-up display, all drawn on the same canvas: the big fuel gauge and
// discovery count top-left, the discovery log bottom-left, the sector minimap
// top-right, context prompts bottom-centre, and the full chart overlay that
// turns route planning into one readable picture.

import { COLORS, FUEL_MAX, WORLD_WIDTH, WORLD_HEIGHT, DISCOVERIES_TO_WIN } from './config.js';
import { SITE_KINDS } from './world.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.panelFill;
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

export function fuelColor(fuel) {
  if (fuel > 45) return COLORS.fuelGood;
  if (fuel > 20) return COLORS.fuelLow;
  return COLORS.fuelCritical;
}

export function drawHud(ctx, state, viewW, viewH) {
  const { ship, fuel, discoveries, log, targetSite } = state;

  // --- Ship status panel ---
  panel(ctx, 16, 16, 300, 108);
  ctx.fillStyle = COLORS.textMain;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CHARTFALL — Ledgerwing', 30, 42);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('FUEL', 30, 66);
  ctx.fillStyle = fuelColor(fuel);
  ctx.font = '700 20px ui-monospace, monospace';
  ctx.fillText(`${Math.max(0, Math.round(fuel))} / ${FUEL_MAX}`, 74, 68);
  // Fuel bar.
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(30, 78, 272, 14);
  ctx.fillStyle = fuelColor(fuel);
  ctx.fillRect(30, 78, 272 * Math.max(0, fuel) / FUEL_MAX, 14);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = COLORS.textMain;
  ctx.fillText(`Discoveries ${discoveries}/${DISCOVERIES_TO_WIN} for the Beacon`, 30, 112);
  ctx.fillStyle = COLORS.textDim;
  ctx.textAlign = 'right';
  ctx.fillText(`speed ${Math.round(Math.hypot(ship.vx, ship.vy))}`, 302, 112);
  ctx.textAlign = 'left';

  // --- Target readout ---
  if (targetSite) {
    panel(ctx, 16, 134, 300, 40);
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillStyle = COLORS.beacon;
    const dist = Math.round(Math.hypot(targetSite.x - ship.x, targetSite.y - ship.y));
    ctx.fillText(`COURSE ▸ ${targetSite.scanned ? targetSite.name : 'uncharted signal'} · ${dist}u`, 30, 159);
  }

  drawMinimap(ctx, state, viewW);
  drawLog(ctx, log, viewH);
}

function siteColor(site) {
  switch (site.kind) {
    case SITE_KINDS.PLANET: return site.visited ? '#7fd4e8' : '#3f8fbf';
    case SITE_KINDS.HOME: return '#3bbfae';
    case SITE_KINDS.COMET: return '#dff6ff';
    case SITE_KINDS.ARCHIVE: return '#aeb9c9';
    case SITE_KINDS.TEAR: return '#ff5ad2';
    case SITE_KINDS.STORM: return '#ff8ae2';
    case SITE_KINDS.BEACON: return COLORS.beacon;
    default: return '#ffffff';
  }
}

export function drawMinimap(ctx, state, viewW) {
  const w = 232, h = 156, x = viewW - w - 16, y = 16;
  panel(ctx, x, y, w, h);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  ctx.textAlign = 'left';
  ctx.fillText('SECTOR CHART — hold M for full chart', x + 10, y + 16);
  const mx = x + 10, my = y + 24, mw = w - 20, mh = h - 34;
  ctx.strokeStyle = 'rgba(120,180,255,0.25)';
  ctx.strokeRect(mx, my, mw, mh);
  for (const site of state.sites) {
    if (site.hidden) continue;
    const sx = mx + (site.x / WORLD_WIDTH) * mw;
    const sy = my + (site.y / WORLD_HEIGHT) * mh;
    ctx.fillStyle = siteColor(site);
    ctx.beginPath();
    ctx.arc(sx, sy, site.kind === SITE_KINDS.BEACON ? 4.5 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const px = mx + (state.ship.x / WORLD_WIDTH) * mw;
  const py = my + (state.ship.y / WORLD_HEIGHT) * mh;
  ctx.fillStyle = COLORS.shipAccent;
  ctx.beginPath();
  ctx.moveTo(px, py - 6);
  ctx.lineTo(px + 4.5, py + 4);
  ctx.lineTo(px - 4.5, py + 4);
  ctx.closePath();
  ctx.fill();
}

export function drawLog(ctx, log, viewH) {
  const lines = log.slice(-6);
  const h = 30 + lines.length * 19;
  const y = viewH - h - 16;
  panel(ctx, 16, y, 430, h);
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = COLORS.discovery;
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', 30, y + 20);
  ctx.font = '12.5px ui-monospace, monospace';
  lines.forEach((line, i) => {
    ctx.fillStyle = i === lines.length - 1 ? '#eafff2' : COLORS.logText;
    ctx.fillText(line.slice(0, 52), 30, y + 42 + i * 19);
  });
}

export function drawPrompt(ctx, text, viewW, viewH) {
  if (!text) return;
  ctx.font = '600 15px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 36;
  const x = (viewW - w) / 2;
  const y = viewH - 64;
  panel(ctx, x, y, w, 38);
  ctx.fillStyle = COLORS.textMain;
  ctx.textAlign = 'center';
  ctx.fillText(text, viewW / 2, y + 24);
  ctx.textAlign = 'left';
}

export function drawBanner(ctx, title, subtitle, viewW, viewH, color) {
  ctx.fillStyle = 'rgba(3, 6, 18, 0.55)';
  ctx.fillRect(0, 0, viewW, viewH);
  panel(ctx, viewW / 2 - 330, viewH / 2 - 90, 660, 180);
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = '700 40px system-ui, sans-serif';
  ctx.fillText(title, viewW / 2, viewH / 2 - 18);
  ctx.fillStyle = COLORS.textMain;
  ctx.font = '16px system-ui, sans-serif';
  const lines = subtitle.split('\n');
  lines.forEach((line, i) => ctx.fillText(line, viewW / 2, viewH / 2 + 22 + i * 24));
  ctx.textAlign = 'left';
}

export function drawChartOverlay(ctx, state, viewW, viewH) {
  ctx.fillStyle = 'rgba(3, 6, 18, 0.96)';
  ctx.fillRect(0, 0, viewW, viewH);
  const margin = 70;
  const cw = viewW - margin * 2;
  const ch = viewH - margin * 2 - 40;
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(margin, margin, cw, ch);
  ctx.fillStyle = COLORS.textMain;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SECTOR CHART — every site, every discovery, one decision', margin, margin - 22);
  const toChart = (site) => ({
    x: margin + (site.x / WORLD_WIDTH) * cw,
    y: margin + (site.y / WORLD_HEIGHT) * ch,
  });
  // Course lines from home through visited sites tell the story of the run.
  ctx.strokeStyle = 'rgba(255, 224, 102, 0.4)';
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  const hp = toChart(state.home);
  ctx.moveTo(hp.x, hp.y);
  for (const site of state.sites) if (site.visited && site !== state.home) {
    const p = toChart(site);
    ctx.lineTo(p.x, p.y);
  }
  const bp = toChart(state.beacon);
  ctx.lineTo(bp.x, bp.y);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const site of state.sites) {
    if (site.hidden) continue;
    const p = toChart(site);
    ctx.fillStyle = siteColor(site);
    ctx.beginPath();
    ctx.arc(p.x, p.y, site.kind === SITE_KINDS.BEACON || site.kind === SITE_KINDS.PLANET ? 8 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = site.scanned ? COLORS.textMain : COLORS.textDim;
    ctx.fillText(site.scanned ? site.name : '? signal', p.x + 12, p.y + 4);
  }
  const sp = { x: margin + (state.ship.x / WORLD_WIDTH) * cw, y: margin + (state.ship.y / WORLD_HEIGHT) * ch };
  ctx.fillStyle = COLORS.shipAccent;
  ctx.beginPath();
  ctx.arc(sp.x, sp.y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.textMain;
  ctx.font = '13px ui-monospace, monospace';
  ctx.fillText(`FUEL ${Math.max(0, Math.round(state.fuel))} · DISCOVERIES ${state.discoveries}/${DISCOVERIES_TO_WIN} · cyan planet · white comet · grey archive · magenta tear/storm · gold beacon`, margin, margin + ch + 32);
}
