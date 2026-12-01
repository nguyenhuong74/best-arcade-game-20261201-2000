// Comet Courier — everything on screen: the night sky, the skiff, the
// falling things, the HUD (score top centre, lives top left, wave top
// right) and the title / game-over screens. All art is drawn with canvas
// paths, no images.

import { FIELD, PALETTE, SHIP } from './config.js';
import { KIND_COMET, KIND_MINE, KIND_PARCEL, KIND_STAR } from './entities.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './game.js';

// A fixed starfield, seeded once so the sky never shimmers between frames.
const STARS = [];
{
  let s = 1234567;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 110; i += 1) {
    STARS.push({ x: rnd() * FIELD.width, y: rnd() * FIELD.height * 0.85, r: 0.6 + rnd() * 1.6, tw: rnd() * Math.PI * 2 });
  }
}

function drawSky(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const s of STARS) {
    const a = 0.35 + 0.45 * Math.abs(Math.sin(time * 0.7 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe0ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // A pale moon in the corner, watching the run.
  ctx.fillStyle = '#f4ecd8';
  ctx.beginPath();
  ctx.arc(92, 118, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.skyTop;
  ctx.beginPath();
  ctx.arc(104, 110, 26, 0, Math.PI * 2);
  ctx.fill();
  // The ground line the skiff flies above.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, FIELD.height - 14, FIELD.width, 14);
  ctx.fillStyle = '#2c3f6e';
  ctx.fillRect(0, FIELD.height - 16, FIELD.width, 2);
}

/** The courier skiff: a little hull with a glowing hold and a tail flame. */
function drawShip(ctx, state) {
  const x = state.shipX;
  const y = state.shipY;
  const blink = state.invulnerableLeft > 0 && Math.floor(state.time * 14) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;
  // Tail flame, longer while dashing.
  const flame = state.dashLeft > 0 ? 26 + Math.random() * 10 : 12 + Math.random() * 6;
  ctx.fillStyle = state.dashLeft > 0 ? '#7ef0ff' : '#ff9f43';
  ctx.beginPath();
  ctx.moveTo(x + 14, y + SHIP.height - 2);
  ctx.lineTo(x + SHIP.width / 2, y + SHIP.height + flame);
  ctx.lineTo(x + SHIP.width - 14, y + SHIP.height - 2);
  ctx.closePath();
  ctx.fill();
  // Hull.
  ctx.fillStyle = '#3d6fe0';
  ctx.beginPath();
  ctx.moveTo(x + 6, y + SHIP.height);
  ctx.lineTo(x, y + 10);
  ctx.lineTo(x + 16, y);
  ctx.lineTo(x + SHIP.width - 16, y);
  ctx.lineTo(x + SHIP.width, y + 10);
  ctx.lineTo(x + SHIP.width - 6, y + SHIP.height);
  ctx.closePath();
  ctx.fill();
  // Glowing hold where parcels land.
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.ellipse(x + SHIP.width / 2, y + 9, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cockpit.
  ctx.fillStyle = '#bfe9ff';
  ctx.beginPath();
  ctx.arc(x + SHIP.width / 2, y + 15, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** One falling thing, drawn by kind: parcel, mine, comet or repair star. */
function drawEntity(ctx, e, time) {
  if (e.kind === KIND_PARCEL) {
    // A glowing envelope: a rounded box with a flap and a seal.
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(Math.sin(time * e.swaySpeed + e.sway) * 0.18);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.roundRect(-15, -11, 30, 22, 4);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-15, -11);
    ctx.lineTo(0, 2);
    ctx.lineTo(15, -11);
    ctx.stroke();
    ctx.fillStyle = '#ff5964';
    ctx.beginPath();
    ctx.arc(0, 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (e.kind === KIND_MINE) {
    // A spiked void mine, tumbling as it falls.
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.angle);
    ctx.fillStyle = '#2a2f45';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff5964';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * e.radius * 0.8, Math.sin(a) * e.radius * 0.8);
      ctx.lineTo(Math.cos(a) * (e.radius + 7), Math.sin(a) * (e.radius + 7));
      ctx.stroke();
    }
    ctx.fillStyle = '#ff5964';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (e.kind === KIND_COMET) {
    // A golden comet: bright head, long tail.
    ctx.save();
    ctx.translate(e.x, e.y);
    const tail = ctx.createLinearGradient(0, -e.radius - 34, 0, 0);
    tail.addColorStop(0, 'rgba(126,240,255,0)');
    tail.addColorStop(1, 'rgba(126,240,255,0.85)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(-6, -e.radius - 34);
    ctx.lineTo(6, -e.radius - 34);
    ctx.lineTo(3, 0);
    ctx.lineTo(-3, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7ef0ff';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (e.kind === KIND_STAR) {
    // A repair star: five-pointed, gently pulsing.
    const pulse = 1 + Math.sin(time * 5) * 0.08;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#8dff6e';
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? 15 : 6.5;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/** The HUD: score top centre, lives top left, wave top right, streak bar. */
function drawHud(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('SCORE', FIELD.width / 2, 10);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText(String(state.score), FIELD.width / 2, 26);

  // Lives as little hulls in the top-left corner.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('LIVES', 16, 10);
  for (let i = 0; i < 3; i += 1) {
    const cx = 30 + i * 26;
    const cy = 44;
    ctx.fillStyle = i < state.lives ? '#ff5964' : '#3a4666';
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy + 5);
    ctx.lineTo(cx, cy - 7);
    ctx.lineTo(cx + 9, cy + 5);
    ctx.lineTo(cx, cy + 2);
    ctx.closePath();
    ctx.fill();
  }

  // Wave number top right, with the dash cooldown under it.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('WAVE', FIELD.width - 16, 10);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText(String(state.wave), FIELD.width - 16, 26);
  const dashReady = state.dashCooldownLeft <= 0;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = dashReady ? '#7ef0ff' : '#5a6b94';
  ctx.fillText(dashReady ? 'DASH READY  [SPACE]' : 'DASH ...', FIELD.width - 16, 62);

  // Streak meter under the score when a streak is running.
  if (state.streak >= 2) {
    const w = 120;
    const x0 = FIELD.width / 2 - w / 2;
    ctx.fillStyle = '#2a3557';
    ctx.fillRect(x0, 62, w, 6);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(x0, 62, (w * (state.streak % 5)) / 5 + (state.multiplier > 1 ? w / 5 : 0), 6);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`STREAK ${state.streak}  ·  x${state.multiplier}`, FIELD.width / 2, 72);
  }

  // Centre announcements.
  if (state.bannerLeft > 0) {
    ctx.globalAlpha = Math.min(1, state.bannerLeft);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.banner, FIELD.width / 2, 150);
    ctx.globalAlpha = 1;
  }
  if (state.messageLeft > 0) {
    ctx.globalAlpha = Math.min(1, state.messageLeft);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, FIELD.width / 2, 210);
    ctx.globalAlpha = 1;
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8, 12, 30, 0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#3d5a94';
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Title screen: the name, the rules in one line each, and how to start. */
function drawTitle(ctx, state) {
  panel(ctx, 140, 120, 680, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 48px system-ui, sans-serif';
  ctx.fillText('COMET COURIER', FIELD.width / 2, 148);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText('Catch the falling star-parcels. Dodge the void mines.', FIELD.width / 2, 222);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '400 17px system-ui, sans-serif';
  ctx.fillText('Golden comets pay 50 × your streak multiplier.', FIELD.width / 2, 254);
  ctx.fillText('Repair stars mend one life. Missed parcels break your streak.', FIELD.width / 2, 280);
  ctx.fillText('SPACE or CLICK dashes through danger — but only once every 2 seconds.', FIELD.width / 2, 306);
  ctx.fillStyle = '#7ef0ff';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('← → or MOUSE to fly   ·   ENTER or CLICK to start', FIELD.width / 2, 356);
  if (state.best > 0) {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(`Best this session: ${state.best}`, FIELD.width / 2, 396);
  }
}

/** Game-over screen: the final score, big, with the reason and a restart. */
function drawOver(ctx, state) {
  panel(ctx, 210, 130, 540, 320);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5964';
  ctx.font = '800 48px system-ui, sans-serif';
  ctx.fillText('RUN OVER', FIELD.width / 2, 158);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 224);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText(String(state.score), FIELD.width / 2, 244);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '400 17px system-ui, sans-serif';
  ctx.fillText(state.overReason, FIELD.width / 2, 322);
  ctx.fillText(`Wave ${state.wave}  ·  ${state.catches} parcel${state.catches === 1 ? '' : 's'} delivered  ·  Best ${state.best}`, FIELD.width / 2, 350);
  ctx.fillStyle = '#7ef0ff';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('ENTER or CLICK to fly again', FIELD.width / 2, 396);
}

/** Draw one frame of the game, whatever state it is in. */
export function render(ctx, state) {
  drawSky(ctx, state.time);
  if (state.screen === SCREEN_TITLE) {
    drawShip(ctx, state);
    drawTitle(ctx, state);
    return;
  }
  for (const e of state.entities) {
    if (e.active) drawEntity(ctx, e, state.time);
  }
  drawShip(ctx, state);
  drawHud(ctx, state);
  if (state.flash > 0) {
    ctx.globalAlpha = state.flash * 1.6;
    ctx.fillStyle = '#ff5964';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.globalAlpha = 1;
  }
  if (state.screen === SCREEN_OVER) drawOver(ctx, state);
}

