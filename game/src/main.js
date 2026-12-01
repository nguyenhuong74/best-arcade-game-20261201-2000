// Comet Courier — boot and the frame loop. ?shot=start|play|end renders one
// fixed scene for screenshots; ?seed=N fixes the run's randomness.
// Otherwise the game starts on its title screen and waits for the player.

import { FIELD } from './config.js';
import { newGame, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, startRun, update } from './game.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { shotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) ? seedParam >>> 0 : undefined;

const status = document.getElementById('status');
function announce(text) {
  if (status) status.textContent = text;
}

if (shot === 'start' || shot === 'play' || shot === 'end') {
  // A screenshot scene: one fixed frame, no loop, no input.
  const state = shotState(shot);
  render(ctx, state);
  announce(`Comet Courier, ${shot} scene, score ${state.score}`);
} else {
  const state = newGame(seed);
  const input = createInput(canvas);
  let last = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;

    if (input.takeStart() && (state.screen === SCREEN_TITLE || state.screen === SCREEN_OVER)) {
      startRun(state);
      announce('Comet Courier started. Catch parcels, dodge mines.');
    }
    if (state.screen === SCREEN_PLAY) {
      update(state, { steer: input.steer(), mouseX: input.mousePosition(), dash: input.takeDash() }, dt);
      if (state.screen === SCREEN_OVER) {
        announce(`Game over. Final score ${state.score}. Press Enter to fly again.`);
      }
    } else {
      // Keep the title sky alive behind the panel.
      state.time += dt;
      input.takeDash();
    }
    render(ctx, state);
    requestAnimationFrame(frame);
  }

  render(ctx, state);
  requestAnimationFrame(frame);
}
