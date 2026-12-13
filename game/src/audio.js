// audio.js — tiny WebAudio bleeps generated in code. No audio files, no network.
// The context is created lazily on the first user gesture, as browsers require.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}

function tone(freq, dur = 0.12, type = 'sine', gain = 0.05, slideTo = null, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  play() { tone(520, 0.09, 'triangle', 0.04, 780); },
  hit() { tone(160, 0.14, 'square', 0.035, 70); tone(90, 0.18, 'sine', 0.06, 45); },
  block() { tone(300, 0.1, 'triangle', 0.045, 210); },
  draw() { tone(880, 0.06, 'sine', 0.025, 1180); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.04, 110); },
  die() { tone(420, 0.35, 'triangle', 0.05, 60); },
  coin() { tone(1320, 0.08, 'sine', 0.04); tone(1760, 0.14, 'sine', 0.04, null, 0.07); },
  power() { tone(392, 0.16, 'triangle', 0.05); tone(587, 0.2, 'triangle', 0.05, null, 0.1); },
  turn() { tone(660, 0.08, 'sine', 0.03, 880); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.05, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.05, null, i * 0.16)); },
};
