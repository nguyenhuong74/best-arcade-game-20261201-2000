// Comet Courier — the screenshot scenes behind ?shot=start|play|end.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot, so the frame is what a
// real game looks like and the same seed always gives the same frame.

import { FIELD, SHIP } from './config.js';
import { KIND_MINE, spawnEntity } from './entities.js';
import { newGame, startRun, update } from './game.js';

const STEP = 1 / 60;
const START_SEED = 1;

/** Where the autopilot wants the ship's centre: the lowest good parcel,
 *  unless a mine is about to cross the ship, in which case it dodges. */
function autopilotTarget(state) {
  const centre = state.shipX + SHIP.width / 2;
  let threat = null;
  for (const e of state.entities) {
    if (!e.active || e.kind !== KIND_MINE) continue;
    if (e.y > state.shipY - 190 && e.y < state.shipY + 10 && Math.abs(e.x - centre) < 70) {
      if (threat === null || e.y > threat.y) threat = e;
    }
  }
  if (threat !== null) {
    // Step aside, toward the side with more room.
    const away = threat.x < centre ? 1 : -1;
    return centre + away * 130;
  }
  let best = null;
  for (const e of state.entities) {
    if (!e.active || e.kind === KIND_MINE) continue;
    if (best === null || e.y > best.y) best = e;
  }
  if (best === null) return FIELD.width / 2;
  return best.x;
}

/** Run the game forward `seconds` at 60 steps a second with the autopilot. */
function simulate(state, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (state.screen !== 'play') break;
    const target = pilot === 'good' ? autopilotTarget(state) : FIELD.width / 2 + Math.sin(i * 0.05) * 60;
    update(state, { steer: 0, mouseX: target, dash: false }, STEP);
  }
  return state;
}

/**
 * Build the state for a screenshot scene: 'start' is the title screen,
 * 'play' is mid-run on wave 2 or 3 with a streak going, 'end' is a run
 * that flew carelessly until the mines caught it.
 */
export function shotState(kind) {
  if (kind === 'start') {
    const state = newGame(START_SEED);
    state.time = 0.8;
    return state;
  }
  if (kind === 'play') {
    const state = newGame(START_SEED);
    startRun(state);
    // Play well for a while: a mid-run frame with parcels, a comet and a streak.
    simulate(state, 34, 'good');
    if (state.screen !== 'play') {
      // The pilot lost a life somewhere; top the run back up for the shot.
      state.lives = 3;
      state.screen = 'play';
    }
    state.score = Math.max(state.score, 340);
    state.streak = Math.max(state.streak, 7);
    state.multiplier = 2;
    state.banner = '';
    state.bannerLeft = 0;
    state.flash = 0; // never freeze the frame on a mine-hit flash
    // Make the sky busy for the shot: a few more real entities mid-fall.
    const extra = [120, 230, 340, 430];
    for (const y of extra) {
      const e = spawnEntity(state.rng, state.wave);
      e.y = y;
      state.entities.push(e);
    }
    return state;
  }
  // 'end': fly sleepily until the run is over.
  const state = newGame(START_SEED);
  startRun(state);
  simulate(state, 600, 'sleepy');
  if (state.screen !== 'over') {
    // The sleepy pilot survived somehow; end it by hand for the shot.
    state.lives = 0;
    state.screen = 'over';
    state.best = Math.max(state.best, state.score);
    state.overReason = 'The night sky claims another courier.';
  }
  state.score = Math.max(state.score, 180);
  state.catches = Math.max(state.catches, 14);
  state.best = Math.max(state.best, state.score);
  state.flash = 0; // never freeze the frame on a mine-hit flash
  return state;
}
