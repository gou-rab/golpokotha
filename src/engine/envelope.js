// Loudness envelope of a recording, used so mouths move only when there is sound.
const cache = new WeakMap();
export const ENV_FPS = 30;

export function envelope(buffer) {
  if (!buffer || typeof buffer.getChannelData !== 'function') return null;
  if (cache.has(buffer)) return cache.get(buffer);
  const sr = buffer.sampleRate, step = Math.max(1, Math.floor(sr / ENV_FPS));
  const ch = [buffer.getChannelData(0), buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null];
  const n = Math.ceil(buffer.length / step);
  const rms = new Float32Array(n);
  for (let f = 0; f < n; f++) {
    let sum = 0; const a = f * step, b = Math.min(buffer.length, a + step);
    for (let i = a; i < b; i++) { const v = ch[1] ? (ch[0][i] + ch[1][i]) * 0.5 : ch[0][i]; sum += v * v; }
    rms[f] = Math.sqrt(sum / Math.max(1, b - a));
  }
  const sorted = Array.from(rms).sort((x, y) => x - y);
  const peak = sorted[Math.floor(sorted.length * 0.95)] || 1e-4;
  const floor = Math.max(sorted[Math.floor(sorted.length * 0.2)] || 0, peak * 0.12);
  const env = new Float32Array(n);
  for (let f = 0; f < n; f++) {
    const lv = (rms[f] - floor) / Math.max(1e-5, peak - floor);
    env[f] = Math.max(0, Math.min(1, lv));
  }
  // light smoothing so the mouth doesn't flicker
  for (let f = 1; f < n - 1; f++) env[f] = (env[f - 1] + env[f] * 2 + env[f + 1]) / 4;
  cache.set(buffer, env);
  return env;
}

// Sound level (0..1) at time t, or null when no recording is playing then.
export function levelAt(clips, t) {
  for (const cl of clips || []) {
    if (!cl.env || t < cl.start || t >= cl.start + cl.dur) continue;
    return cl.env[Math.floor((t - cl.start + (cl.offset || 0)) * ENV_FPS)] || 0;
  }
  return null;
}
