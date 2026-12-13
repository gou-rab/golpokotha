// Plays a cartoon on a canvas with synced audio, and records it to a video file.
import { buildTimeline, renderFrame, activeSegment } from './renderer.js';
import { renderMusicLoop, scheduleSfx, audioCtx } from './audio.js';

export function pickMime() {
  const list = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  if (typeof MediaRecorder === 'undefined') return null;
  return list.find(m => MediaRecorder.isTypeSupported(m)) || null;
}

export class Player {
  constructor(canvas) {
    this.canvas = canvas; this.t = 0; this.playing = false;
    this.script = null; this.audio = {}; this.opts = {}; this.tl = { segments: [], scenes: [], total: 0, endStart: 0 };
    this.bed = null; this.bedKey = ''; this.sources = []; this.lastSeg = null;
    this.onTime = () => {}; this.onEnd = () => {};
    this._loop = this._loop.bind(this);
  }
  setData(script, audio, opts) {
    this.script = script; this.audio = audio || {}; this.opts = { ...this.opts, ...opts };
    this.tl = buildTimeline(script, this.audio);
    if (this.t > this.tl.total) this.t = 0;
    if (!this.playing) this.draw(this.t);
  }
  async ensureBed() {
    const key = JSON.stringify([this.opts.mood || 'happy', this.opts.musicVol ?? 0.5]);
    if (key === this.bedKey) return this.bed;
    this.bed = await renderMusicLoop(this.opts.mood || 'happy', this.opts.musicVol ?? 0.5);
    this.bedKey = key; return this.bed;
  }
  draw(t, canvas = this.canvas) {
    const c = canvas.getContext('2d');
    renderFrame(c, canvas.width, canvas.height, this.script, this.tl, t, { watermark: this.opts.watermark, lang: this.opts.lang });
  }
  _schedule(ctx, from, dest) {
    const now = ctx.currentTime + 0.05;
    this.startAt = now - from;
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -12; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.2;
    const out = ctx.createGain(); out.gain.value = 0.92; lim.connect(out).connect(dest);
    dest = lim;
    this.sources = [{ stop: () => out.disconnect() }];
    const left = Math.max(0.05, this.tl.total - from);
    if (this.bed) {
      const bed = ctx.createBufferSource(); bed.buffer = this.bed; bed.loop = true;
      const fade = ctx.createGain(); bed.connect(fade).connect(dest);
      fade.gain.setValueAtTime(1, now + Math.max(0, left - 1.2)); fade.gain.linearRampToValueAtTime(0.0001, now + left);
      bed.start(now, from % this.bed.duration); bed.stop(now + left + 0.05);
      this.sources.push(bed);
    }
    this.sources.push(scheduleSfx(ctx, dest, this.tl, this.script, now, from));
    const vg = ctx.createGain(); vg.gain.value = this.opts.voiceVol ?? 1; vg.connect(dest);
    (this.tl.clips || []).forEach(cl => {
      const a = this.audio[cl.key];
      if (!a?.buffer || cl.start + cl.dur < from) return;
      const s = ctx.createBufferSource(); s.buffer = a.buffer; s.connect(vg);
      s.start(now + Math.max(0, cl.start - from), Math.max(0, from - cl.start) + (cl.offset || 0));
      this.sources.push(s);
    });
  }
  async play(from = this.t) {
    if (!this.script?.scenes?.length) return;
    const ctx = audioCtx();
    if (ctx.state !== 'running') { try { await ctx.resume(); } catch { /* blocked */ } }
    if (ctx.state !== 'running') this.onBlocked?.();
    await this.ensureBed();
    if (from >= this.tl.total - 0.05) from = 0;
    this.stopAudio();
    this._schedule(ctx, from, ctx.destination);
    this.playing = true; this.lastSeg = null;
    requestAnimationFrame(this._loop);
  }
  _loop() {
    if (!this.playing) return;
    const ctx = audioCtx();
    this.t = Math.max(0, ctx.currentTime - this.startAt);
    if (this.t >= this.tl.total) { this.pause(); this.t = this.tl.total; this.draw(this.t); this.onTime(this.t); this.onEnd(); return; }
    this.draw(this.t); this.onTime(this.t);
    const seg = activeSegment(this.tl, this.t);
    if (seg !== this.lastSeg) {
      this.lastSeg = seg;
      if (seg && !seg.voiced && this.opts.browserVoice !== false) speak(seg.text.replace(/\n/g, ' '), this.opts.lang, seg);
    }
    requestAnimationFrame(this._loop);
  }
  stopAudio() { this.sources.forEach(s => { try { s.stop(); } catch { /* already stopped */ } }); this.sources = []; if (window.speechSynthesis) speechSynthesis.cancel(); }
  pause() { this.playing = false; this.stopAudio(); }
  seek(t) { const was = this.playing; this.pause(); this.t = Math.max(0, Math.min(t, this.tl.total)); this.draw(this.t); this.onTime(this.t); if (was) this.play(this.t); }

  async exportVideo({ width, height, fps = 30, onProgress = () => {}, signal }) {
    const mime = pickMime();
    if (!mime) throw new Error('Your browser cannot record video. Please use Chrome or Edge on a computer or Android.');
    this.pause();
    const ctx = audioCtx();
    await this.ensureBed();
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    this.draw(0, canvas);
    const dest = ctx.createMediaStreamDestination();
    const stream = canvas.captureStream(fps);
    dest.stream.getAudioTracks().forEach(tr => stream.addTrack(tr));
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: width * height > 1e6 ? 8e6 : 5e6, audioBitsPerSecond: 160000 });
    const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    const done = new Promise(res => (rec.onstop = res));
    rec.start(500);
    this._schedule(ctx, 0, dest);
    await new Promise(resolve => {
      const tick = () => {
        const t = ctx.currentTime - this.startAt;
        if (signal?.aborted || t >= this.tl.total) { clearInterval(iv); resolve(); return; }
        this.draw(Math.max(0, t), canvas); onProgress(Math.max(0, t) / this.tl.total);
      };
      const iv = setInterval(tick, 1000 / fps);
    });
    this.draw(this.tl.total - 0.01, canvas);
    await new Promise(r => setTimeout(r, 300));
    rec.stop(); await done;
    this.sources.forEach(s => { try { s.stop(); } catch { /* ignore */ } }); this.sources = [];
    if (signal?.aborted) return null;
    const type = mime.split(';')[0];
    return { blob: new Blob(chunks, { type }), ext: type === 'video/mp4' ? 'mp4' : 'webm' };
  }
}

function speak(text, lang) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const want = lang === 'bn' ? ['bn-IN', 'bn-BD', 'bn'] : ['en-IN', 'en-GB', 'en-US', 'en'];
  const voices = speechSynthesis.getVoices();
  const v = want.map(w => voices.find(x => x.lang?.toLowerCase().startsWith(w.toLowerCase()))).find(Boolean);
  if (v) u.voice = v;
  u.lang = want[0]; u.rate = 1.05; u.pitch = 1.1;
  speechSynthesis.speak(u);
}
