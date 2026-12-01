// Comet Courier — the game itself: its states, scoring, waves, collisions
// and the ship. Render.js draws whatever this module's state says; main.js
// calls update() every frame and shots.js drives it for screenshots.

import { FIELD, SHIP, STREAK, WAVES } from './config.js';
import { KIND_COMET, KIND_MINE, KIND_PARCEL, KIND_STAR, makeRng, spawnEntity, stepEntities, touchesShip } from './entities.js';
import { ensureAudio, sfx } from './audio.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** A fresh run: title screen, three lives, wave one, an empty sky. */
export function newGame(seed) {
  return {
    screen: SCREEN_TITLE,
    seed: seed ?? ((Math.random() * 0xffffffff) >>> 0),
    rng: makeRng(seed ?? ((Math.random() * 0xffffffff) >>> 0)),
    time: 0,
    score: 0,
    best: 0,
    lives: WAVES.startLives,
    wave: 1,
    streak: 0,
    catches: 0,
    caughtThisWave: 0,
    multiplier: 1,
    entities: [],
    spawnIn: 0.6,
    shipX: FIELD.width / 2 - SHIP.width / 2,
    shipY: SHIP.y,
    dashLeft: 0,
    dashCooldownLeft: 0,
    invulnerableLeft: 0,
    flash: 0,        // red flash timer after a mine hit
    banner: '',      // centre-screen announcement ("WAVE 2")
    bannerLeft: 0,
    message: '',     // small note under the banner ("STREAK x3!")
    messageLeft: 0,
    overReason: '',
    muted: false,
  };
}

/** Start a run from the title or game-over screen. */
export function startRun(state) {
  const fresh = newGame(state.seed);
  fresh.best = state.best;
  fresh.screen = SCREEN_PLAY;
  fresh.banner = 'WAVE 1';
  fresh.bannerLeft = 1.6;
  Object.assign(state, fresh);
  ensureAudio();
  sfx.start();
}

/** The score multiplier from the current streak. */
function multiplierFor(streak) {
  return Math.min(STREAK.maxMultiplier, 1 + Math.floor(streak / STREAK.perMultiplier));
}

/** Seconds between spawns at this wave. */
function spawnGap(wave) {
  return Math.max(WAVES.spawnFloor, WAVES.spawnStart - (wave - 1) * WAVES.spawnStep);
}

/** A parcel reached the hold: score it, grow the streak, maybe a new wave. */
function catchParcel(state, kind) {
  state.streak += 1;
  state.multiplier = multiplierFor(state.streak);
  const base = kind === KIND_COMET ? 50 : 10;
  const gained = base * state.multiplier;
  state.score += gained;
  state.catches += 1;
  state.caughtThisWave += 1;
  if (kind === KIND_COMET) {
    sfx.comet();
    state.message = `GOLDEN COMET +${gained}`;
    state.messageLeft = 1.4;
  } else {
    sfx.catch(state.streak);
    if (state.multiplier > 1) {
      state.message = `STREAK x${state.multiplier}`;
      state.messageLeft = 0.9;
    }
  }
  if (state.caughtThisWave >= WAVES.catchesPerWave) {
    state.caughtThisWave = 0;
    state.wave += 1;
    state.banner = `WAVE ${state.wave}`;
    state.bannerLeft = 1.8;
    sfx.wave();
  }
}

/** A mine struck the skiff: lose a life and the streak, or end the run. */
function hitMine(state) {
  state.lives -= 1;
  state.streak = 0;
  state.multiplier = 1;
  state.flash = 0.35;
  state.invulnerableLeft = SHIP.invulnerableSeconds;
  if (state.lives <= 0) {
    state.screen = SCREEN_OVER;
    state.best = Math.max(state.best, state.score);
    state.overReason = state.score >= 500 ? 'A legendary courier run!' : 'The night sky claims another courier.';
    sfx.over();
  } else {
    sfx.mine();
  }
}

/** Move the ship toward `targetX` (its left edge) at most `speed * dt`. */
function steerShip(state, targetX, speed, dt) {
  const dx = targetX - state.shipX;
  const step = speed * dt;
  state.shipX += Math.abs(dx) <= step ? dx : Math.sign(dx) * step;
  state.shipX = Math.max(0, Math.min(FIELD.width - SHIP.width, state.shipX));
}

/**
 * One frame of play. `steer` is -1/0/1 from the keys, `mouseX` the mouse
 * position (canvas pixels, centre of the ship) or null, `dash` a dash
 * request, `dt` seconds since the last frame (clamped by the caller).
 */
export function update(state, { steer, mouseX, dash }, dt) {
  if (state.screen !== SCREEN_PLAY) return;
  state.time += dt;

  // --- the ship -----------------------------------------------------------
  const dashing = state.dashLeft > 0;
  const speed = dashing ? SHIP.dashSpeed : SHIP.speed;
  if (mouseX !== null) {
    steerShip(state, mouseX - SHIP.width / 2, speed, dt);
  } else if (steer !== 0) {
    state.shipX = Math.max(0, Math.min(FIELD.width - SHIP.width, state.shipX + steer * speed * dt));
  }
  if (dash && state.dashCooldownLeft <= 0 && !dashing) {
    state.dashLeft = SHIP.dashSeconds;
    state.dashCooldownLeft = SHIP.dashCooldown;
    sfx.dash();
  }
  state.dashLeft = Math.max(0, state.dashLeft - dt);
  state.dashCooldownLeft = Math.max(0, state.dashCooldownLeft - dt);
  state.invulnerableLeft = Math.max(0, state.invulnerableLeft - dt);
  state.flash = Math.max(0, state.flash - dt);
  state.bannerLeft = Math.max(0, state.bannerLeft - dt);
  state.messageLeft = Math.max(0, state.messageLeft - dt);

  // --- spawning -----------------------------------------------------------
  state.spawnIn -= dt;
  if (state.spawnIn <= 0) {
    state.entities.push(spawnEntity(state.rng, state.wave));
    state.spawnIn = spawnGap(state.wave) * (0.75 + state.rng() * 0.5);
  }

  // --- falling, catching, crashing ----------------------------------------
  const fallen = stepEntities(state.entities, dt, state.time);
  for (const e of fallen) {
    if (e.kind === KIND_PARCEL) {
      // A parcel that slips past breaks the streak — the sky punishes waste.
      if (state.streak > 0) {
        state.streak = 0;
        state.multiplier = 1;
        sfx.miss();
      }
    }
  }
  const shielded = state.invulnerableLeft > 0 || dashing;
  for (const e of state.entities) {
    if (!e.active) continue;
    if (!touchesShip(e, state.shipX, state.shipY, SHIP.width, SHIP.height)) continue;
    e.active = false;
    if (e.kind === KIND_PARCEL || e.kind === KIND_COMET) {
      catchParcel(state, e.kind);
    } else if (e.kind === KIND_STAR) {
      if (state.lives < WAVES.maxLives) {
        state.lives += 1;
        state.message = '+1 LIFE';
        state.messageLeft = 1.4;
      } else {
        state.score += 25 * state.multiplier;
        state.message = `SPARE STAR +${25 * state.multiplier}`;
        state.messageLeft = 1.2;
      }
      sfx.repair();
    } else if (e.kind === KIND_MINE) {
      if (!shielded) hitMine(state);
      else {
        state.message = 'DASHED THROUGH!';
        state.messageLeft = 0.8;
      }
    }
    if (state.screen !== SCREEN_PLAY) break;
  }
  state.entities = state.entities.filter((e) => e.active);
}

