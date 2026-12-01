// Comet Courier — the falling things: star-parcels to catch, void mines to
// dodge, golden comets worth a bonus, and rare repair stars that mend the
// skiff. A tiny seeded RNG keeps screenshot scenes reproducible.

import { FALL, FIELD, SPAWN_ODDS, WAVES } from './config.js';

/** mulberry32: a small deterministic RNG from a 32-bit seed. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const KIND_PARCEL = 'parcel';
export const KIND_MINE = 'mine';
export const KIND_COMET = 'comet';
export const KIND_STAR = 'star';

/** Pick a kind for the next spawn, mines growing more common per wave. */
export function pickKind(rng, wave) {
  const mineOdds = Math.min(WAVES.mineCap, SPAWN_ODDS.mine + (wave - 1) * WAVES.mineStep);
  const roll = rng();
  if (roll < SPAWN_ODDS.parcel) return KIND_PARCEL;
  if (roll < SPAWN_ODDS.parcel + mineOdds) return KIND_MINE;
  if (roll < SPAWN_ODDS.parcel + mineOdds + SPAWN_ODDS.comet) return KIND_COMET;
  return KIND_STAR;
}

/** One falling object, spawned just above the sky. */
export function spawnEntity(rng, wave) {
  const kind = pickKind(rng, wave);
  const spec = FALL[kind];
  const speedBoost = 1 + (wave - 1) * WAVES.speedStep;
  const speed = (spec.speedMin + rng() * (spec.speedMax - spec.speedMin)) * speedBoost;
  return {
    kind,
    x: 30 + rng() * (FIELD.width - 60),
    y: -spec.radius - rng() * 40,
    radius: spec.radius,
    speed,
    // Mines tumble, parcels sway gently, comets streak straight down.
    spin: kind === KIND_MINE ? (rng() - 0.5) * 4 : 0,
    sway: kind === KIND_PARCEL ? rng() * Math.PI * 2 : 0,
    swaySpeed: 1.5 + rng() * 1.5,
    angle: rng() * Math.PI * 2,
    active: true,
  };
}

/** Move every active entity down; sway parcels, spin mines. Returns the
 *  entities that fell past the bottom edge this step. */
export function stepEntities(entities, dt, time) {
  const fallen = [];
  for (const e of entities) {
    if (!e.active) continue;
    e.y += e.speed * dt;
    e.angle += e.spin * dt;
    if (e.kind === KIND_PARCEL) e.x += Math.sin(time * e.swaySpeed + e.sway) * 22 * dt;
    if (e.y - e.radius > FIELD.height) {
      e.active = false;
      fallen.push(e);
    }
  }
  return fallen;
}

/** Circle overlap between an entity and the ship's catch box. */
export function touchesShip(e, shipX, shipY, shipW, shipH) {
  const cx = Math.max(shipX, Math.min(e.x, shipX + shipW));
  const cy = Math.max(shipY, Math.min(e.y, shipY + shipH));
  const dx = e.x - cx;
  const dy = e.y - cy;
  return dx * dx + dy * dy < e.radius * e.radius;
}
