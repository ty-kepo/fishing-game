// Tiny WebAudio synth: splashes, bites, reels and market bells. No assets.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain = 0.1, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.max(1, ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast() { tone(520, 0.28, 'sine', 0.07, 180); },
  splash() { noiseBurst(0.32, 0.16); tone(210, 0.2, 'sine', 0.06, 90); },
  nibble() { tone(880, 0.07, 'triangle', 0.08); },
  bite() { tone(1240, 0.12, 'square', 0.07); tone(1240, 0.12, 'square', 0.07, null, 0.14); },
  hook() { tone(340, 0.16, 'triangle', 0.14, 720); noiseBurst(0.18, 0.1); },
  reel() { tone(150 + Math.random() * 60, 0.05, 'square', 0.025); },
  snap() { noiseBurst(0.12, 0.2); tone(900, 0.3, 'sawtooth', 0.06, 120); },
  caught(rare) {
    [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.1));
    if (rare >= 2) [1046, 1318].forEach((f, i) => tone(f, 0.3, 'sine', 0.1, null, 0.3 + i * 0.12));
  },
  coin() { tone(1568, 0.09, 'square', 0.05); tone(2093, 0.16, 'square', 0.05, null, 0.07); },
  buy() { sfx.coin(); tone(784, 0.18, 'triangle', 0.09, null, 0.12); },
  denied() { tone(196, 0.2, 'square', 0.07, 147); },
  bell() { tone(1046, 0.7, 'sine', 0.12); tone(1568, 0.5, 'sine', 0.05); },
  win() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, null, i * 0.14)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.36, 'triangle', 0.1, null, i * 0.18)); },
};
