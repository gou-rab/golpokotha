// Original background music + sound effects, synthesized in the browser (no licensing issues).

export const MOODS = {
  happy: { bpm: 108, root: 60, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 4, 5, 3], wave: 'triangle', label: { en: 'Happy', bn: 'আনন্দের' } },
  calm: { bpm: 78, root: 65, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 5, 3, 4], wave: 'sine', label: { en: 'Calm', bn: 'শান্ত' } },
  adventure: { bpm: 122, root: 62, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 2, 6], wave: 'sawtooth', label: { en: 'Adventure', bn: 'অভিযান' } },
  none: { label: { en: 'No music', bn: 'মিউজিক নেই' } },
};

const midi = n => 440 * Math.pow(2, (n - 69) / 12);

function note(ctx, dest, freq, t, dur, type, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.05);
}
function noiseBuf(ctx) {
  const b = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function hit(ctx, dest, nb, t, dur, vol, hp) {
  const s = ctx.createBufferSource(); s.buffer = nb;
  const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(dest); s.start(t); s.stop(t + dur + 0.02);
}
function kick(ctx, dest, t, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.18);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
  o.connect(g).connect(dest); o.start(t); o.stop(t + 0.3);
}
function whoosh(ctx, dest, nb, t) {
  const s = ctx.createBufferSource(); s.buffer = nb;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
  f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3000, t + 0.4);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.15); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
  s.connect(f).connect(g).connect(dest); s.start(t); s.stop(t + 0.5);
}
function pop(ctx, dest, t) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
  o.frequency.setValueAtTime(500, t); o.frequency.exponentialRampToValueAtTime(1100, t + 0.08);
  g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  o.connect(g).connect(dest); o.start(t); o.stop(t + 0.15);
}
function chime(ctx, dest, t) { [72, 76, 79, 84].forEach((n, i) => note(ctx, dest, midi(n), t + i * 0.09, 1.2, 'sine', 0.12)); }

// A short music loop (rendered once per mood/volume, then repeated while playing).
export async function renderMusicLoop(mood = 'happy', musicVol = 0.5) {
  const m = MOODS[mood];
  if (!m || !m.bpm || musicVol <= 0) return null;
  const beat = 60 / m.bpm, bar = beat * 4, bars = m.prog.length * 2;
  const loopDur = bar * bars, sr = 32000;
  const ctx = new OfflineAudioContext(2, Math.ceil((loopDur + 1.5) * sr), sr);
  const mus = ctx.createGain(); mus.gain.value = musicVol * 0.55;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = m.wave === 'sawtooth' ? 1800 : 5000;
  mus.connect(lp).connect(ctx.destination);
  const nb = noiseBuf(ctx);
  const deg = d => m.root + m.scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
  let seed = 3; const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let b = 0; b < bars; b++) {
    const t = b * bar, ch = m.prog[b % m.prog.length];
    note(ctx, mus, midi(deg(ch) - 24), t, bar * 0.95, 'sine', 0.35);
    [0, 2, 4].forEach(i => note(ctx, mus, midi(deg(ch + i) - 12), t, bar * 0.9, m.wave === 'sawtooth' ? 'triangle' : 'sine', 0.06));
    for (let s2 = 0; s2 < 8; s2++) if (r() < (m.bpm > 100 ? 0.7 : 0.45)) note(ctx, mus, midi(deg(ch + [0, 2, 4, 7, 4, 2][Math.floor(r() * 6)])), t + s2 * beat / 2, beat * 0.9, m.wave, 0.08);
    if (m.bpm > 90) for (let q = 0; q < 4; q++) { if (q % 2 === 0) kick(ctx, mus, t + q * beat, 0.35); hit(ctx, mus, nb, t + q * beat + beat / 2, 0.05, 0.08, 7000); }
  }
  const rendered = await ctx.startRendering();
  // fold the ring-out tail back to the start so the loop is seamless
  const n = Math.round(loopDur * sr), out = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: sr });
  for (let c = 0; c < 2; c++) {
    const src = rendered.getChannelData(c), dst = out.getChannelData(c);
    for (let i = 0; i < n; i++) dst[i] = src[i] + (i + n < src.length ? src[i + n] : 0);
  }
  return out;
}

// Whooshes, pops and chimes, scheduled live at scene changes.
let sharedNoise = null;
export function scheduleSfx(ctx, dest, timeline, script, now, from) {
  if (!sharedNoise || sharedNoise.sampleRate !== ctx.sampleRate) sharedNoise = noiseBuf(ctx);
  const g = ctx.createGain(); g.gain.value = 0.9; g.connect(dest);
  const at = t => now + (t - from);
  const nodes = [g];
  if (0.3 >= from) chime(ctx, g, at(0.3));
  timeline.scenes.forEach(s => {
    const w = Math.max(0, s.start - 0.2);
    if (w >= from) whoosh(ctx, g, sharedNoise, at(w));
    (script.scenes[s.index]?.characters || []).forEach((_, ci) => { const pt = s.start + 0.2 + ci * 0.15; if (pt >= from) pop(ctx, g, at(pt)); });
  });
  if (timeline.endStart + 0.2 >= from) chime(ctx, g, at(timeline.endStart + 0.2));
  return { stop: () => g.disconnect() };
}

export function pcmToBuffer(ctx, base64, rate = 24000) {
  const bin = atob(base64); const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const view = new DataView(bytes.buffer), n = Math.floor(bytes.length / 2);
  const buf = ctx.createBuffer(1, n, rate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = view.getInt16(i * 2, true) / 32768;
  return buf;
}

let shared;
export function audioCtx() {
  if (!shared) shared = new (window.AudioContext || window.webkitAudioContext)();
  if (shared.state === 'suspended') shared.resume();
  return shared;
}
