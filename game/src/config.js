// Comet Courier — tuning constants. One place holds every number the
// other modules use, so balancing the game means editing this file only.

export const FIELD = { width: 960, height: 600 };

// The skiff the player flies along the bottom of the night sky.
export const SHIP = {
  width: 76,
  height: 26,
  y: 540,
  speed: 460,          // px per second, normal flight
  dashSpeed: 1010,     // px per second while dashing
  dashSeconds: 0.22,   // how long a dash lasts
  dashCooldown: 2.0,   // seconds before the next dash
  invulnerableSeconds: 1.5, // grace after a mine hit
};

// Falling things. Each kind has its own colour, size, fall speed and score.
export const FALL = {
  parcel: { radius: 15, speedMin: 130, speedMax: 190, score: 10, colour: '#ffd166' },
  mine:   { radius: 16, speedMin: 150, speedMax: 230, score: 0,  colour: '#ff5964' },
  comet:  { radius: 13, speedMin: 300, speedMax: 360, score: 50, colour: '#7ef0ff' },
  star:   { radius: 14, speedMin: 120, speedMax: 160, score: 0,  colour: '#8dff6e' }, // repair star: +1 life
};

// Odds per spawn (they must add to 1): parcels are common, mines grow with
// the wave, comets and repair stars are rare treats.
export const SPAWN_ODDS = { parcel: 0.62, mine: 0.28, comet: 0.06, star: 0.04 };

// How the game escalates. A wave ends after WAVE_CATCHES parcels caught.
export const WAVES = {
  catchesPerWave: 12,
  startLives: 3,
  maxLives: 3,
  spawnStart: 0.95,    // seconds between spawns on wave 1
  spawnFloor: 0.34,    // fastest spawn gap
  spawnStep: 0.055,    // seconds shaved off per wave
  speedStep: 0.11,     // fall-speed multiplier added per wave
  mineStep: 0.02,      // extra mine odds per wave (capped)
  mineCap: 0.46,
};

// Streaks: every 5 catches in a row raises the score multiplier, up to 5x.
export const STREAK = { perMultiplier: 5, maxMultiplier: 5 };

// Colours for the night-sky look.
export const PALETTE = {
  skyTop: '#0b1026',
  skyBottom: '#1b2a52',
  ground: '#0a0e1f',
  hud: '#eaf2ff',
  hudDim: '#9db4dd',
  danger: '#ff5964',
  gold: '#ffd166',
};
