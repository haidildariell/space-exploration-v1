// Ship motion: honest Newtonian drift. Thrust accelerates along the nose, and
// with no thrust the ship simply keeps its velocity — coasting is free, which is
// exactly what makes fuel a route-planning decision instead of a taxi meter.

import { SHIP_THRUST, SHIP_TURN_RATE, SHIP_MAX_SPEED, WORLD_WIDTH, WORLD_HEIGHT } from './config.js';

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    thrusting: false,
    strandedSeconds: 0,
  };
}

export function stepShip(ship, input, dt, hasFuel) {
  if (input.turnLeft) ship.angle -= SHIP_TURN_RATE * dt;
  if (input.turnRight) ship.angle += SHIP_TURN_RATE * dt;

  ship.thrusting = Boolean(input.thrust && hasFuel);
  if (ship.thrusting) {
    ship.vx += Math.cos(ship.angle) * SHIP_THRUST * dt;
    ship.vy += Math.sin(ship.angle) * SHIP_THRUST * dt;
  }
  if (input.brake && hasFuel) {
    // Retro burn: kill velocity at the cost of the same thrust budget.
    const damp = Math.max(0, 1 - 2.6 * dt);
    ship.vx *= damp;
    ship.vy *= damp;
    ship.thrusting = true;
  }

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The sector edge is a soft wall: bounce gently so nobody leaves the chart.
  const margin = 30;
  if (ship.x < margin) { ship.x = margin; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.y < margin) { ship.y = margin; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.x > WORLD_WIDTH - margin) { ship.x = WORLD_WIDTH - margin; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y > WORLD_HEIGHT - margin) { ship.y = WORLD_HEIGHT - margin; ship.vy = -Math.abs(ship.vy) * 0.5; }

  return speed;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// Distance from the ship's hull to a site's surface (negative when overlapping).
export function distanceToSite(ship, site) {
  return Math.hypot(site.x - ship.x, site.y - ship.y) - site.radius;
}
