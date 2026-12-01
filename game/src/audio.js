// Comet Courier — all sound is synthesized live with the Web Audio API:
// short oscillator blips and filtered noise, no audio files at all.
// The synth is created lazily on the first player gesture, so a page that
// is only opened (or screenshotted headlessly) stays silent.

let ctx = null;
let master = null;

/** Create the audio context on first use; returns false when unavailable. */
export function ensureAudio() {
  if (ctx !== null) {
    if (ctx.state === 'suspended') void ctx.resume();
    return true;
  }
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
    return true;
  } catch {
    return false;
  }
}

/** One short tone: a sine/triangle oscillator sliding from `from` to `to`. */
function tone(from, to, seconds, type = 'sine', when = 0) {
  if (ctx === null || master === null) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(1, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

/** A burst of filtered noise, used for the mine thud and the wave fanfare. */
function noise(seconds, cutoff, when = 0) {
  if (ctx === null || master === null) return;
  const t0 = ctx.currentTime + when;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.9, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

export const sfx = {
  /** A parcel lands in the hold: pitch climbs with the streak. */
  catch(streak) {
    const base = 520 + Math.min(streak, 20) * 22;
    tone(base, base * 1.5, 0.12, 'triangle');
  },
  /** A golden comet: a bright two-note chime. */
  comet() {
    tone(880, 1320, 0.16, 'sine');
    tone(1320, 1760, 0.22, 'sine', 0.07);
  },
  /** A repair star: a warm rising chord. */
  repair() {
    tone(392, 523, 0.14, 'triangle');
    tone(523, 784, 0.18, 'triangle', 0.08);
  },
  /** A mine hit: a low thud plus a falling buzz. */
  mine() {
    noise(0.28, 420);
    tone(180, 55, 0.3, 'sawtooth');
  },
  /** A parcel slips past: a soft descending sigh. */
  miss() {
    tone(300, 210, 0.18, 'sine');
  },
  /** A new wave: a quick rising fanfare. */
  wave() {
    tone(440, 660, 0.1, 'triangle');
    tone(660, 880, 0.12, 'triangle', 0.09);
    tone(880, 1174, 0.16, 'triangle', 0.18);
  },
  /** The dash whoosh. */
  dash() {
    noise(0.16, 1800);
  },
  /** Game over: three slow descending notes. */
  over() {
    tone(392, 392, 0.22, 'triangle');
    tone(330, 330, 0.22, 'triangle', 0.2);
    tone(262, 196, 0.4, 'triangle', 0.4);
  },
  /** Starting a run: a single bright ping. */
  start() {
    tone(523, 1046, 0.18, 'triangle');
  },
};
