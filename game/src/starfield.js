// Background sky: three parallax star layers plus soft nebula blobs, all placed
// in world space from the sector seed so the sky itself becomes a landmark.

import { WORLD_WIDTH, WORLD_HEIGHT, COLORS } from './config.js';
import { createRng, randRange } from './random.js';

export function buildStarfield(seed) {
  const rng = createRng(seed ^ 0x51ab);
  const layers = [];
  const layerSpecs = [
    { count: 420, parallax: 0.25, maxSize: 1.4, alpha: 0.55 },
    { count: 300, parallax: 0.5, maxSize: 2.0, alpha: 0.8 },
    { count: 130, parallax: 0.8, maxSize: 2.8, alpha: 1.0 },
  ];
  for (const spec of layerSpecs) {
    const stars = [];
    for (let i = 0; i < spec.count; i++) {
      stars.push({
        x: randRange(rng, 0, WORLD_WIDTH),
        y: randRange(rng, 0, WORLD_HEIGHT),
        size: randRange(rng, 0.6, spec.maxSize),
        twinkle: randRange(rng, 0, Math.PI * 2),
        warm: rng() < 0.18,
      });
    }
    layers.push({ stars, parallax: spec.parallax, alpha: spec.alpha });
  }
  const nebulas = [];
  const nebulaColors = [COLORS.nebulaA, COLORS.nebulaB, COLORS.nebulaC];
  for (let i = 0; i < 9; i++) {
    nebulas.push({
      x: randRange(rng, 300, WORLD_WIDTH - 300),
      y: randRange(rng, 300, WORLD_HEIGHT - 300),
      radius: randRange(rng, 380, 760),
      color: nebulaColors[i % nebulaColors.length],
    });
  }
  return { layers, nebulas };
}

export function drawStarfield(ctx, sky, camera, viewW, viewH, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, viewH);
  grad.addColorStop(0, COLORS.spaceTop);
  grad.addColorStop(1, COLORS.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  for (const neb of sky.nebulas) {
    const nx = neb.x - camera.x * 0.35;
    const ny = neb.y - camera.y * 0.35;
    if (nx + neb.radius < 0 || ny + neb.radius < 0 || nx - neb.radius > viewW || ny - neb.radius > viewH) continue;
    const rg = ctx.createRadialGradient(nx, ny, 0, nx, ny, neb.radius);
    rg.addColorStop(0, neb.color);
    rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(nx - neb.radius, ny - neb.radius, neb.radius * 2, neb.radius * 2);
  }

  for (const layer of sky.layers) {
    for (const star of layer.stars) {
      const sx = star.x - camera.x * layer.parallax;
      const sy = star.y - camera.y * layer.parallax;
      if (sx < -4 || sy < -4 || sx > viewW + 4 || sy > viewH + 4) continue;
      const flicker = 0.75 + 0.25 * Math.sin(time * 1.7 + star.twinkle);
      ctx.globalAlpha = layer.alpha * flicker;
      ctx.fillStyle = star.warm ? '#ffd9a0' : '#cfe2ff';
      ctx.fillRect(sx, sy, star.size, star.size);
    }
  }
  ctx.globalAlpha = 1;
}
