// Turns a script into a timeline and draws any moment of it onto a canvas.
import { drawCharacter, CHARACTER_TYPES, rr } from './characters.js';
import { drawBackground, groundLine } from './backgrounds.js';
import { envelope, levelAt, ENV_FPS } from './envelope.js';

export const TITLE_DUR = 3;
export const END_DUR = 3.5;
const LEAD = 0.7, TAIL = 0.6, GAP = 0.25;
const FONT = '"Baloo Da 2", Fredoka, "Noto Sans Bengali", sans-serif';

export function estimateDuration(text = '', poem = false) {
  const words = String(text).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1.8, words * (poem ? 0.62 : 0.46) + 0.7);
}

export const poemLines = text => String(text || '').split('\n').map(l => l.trim()).filter(Boolean);

// When each poem line starts (seconds from the segment start).
function lineStarts(lines, dur, marks) {
  if (Array.isArray(marks) && marks.length === lines.length && marks.every((m, i) => i === 0 || m > marks[i - 1])) return marks;
  const weights = lines.map(l => Math.max(4, l.length));
  const total = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  return weights.map(wt => { const st = (acc / total) * dur; acc += wt; return st; });
}

export const segKey = (sc, si, ln, li) => (ln === 'n' ? `${sc?.id || 's' + si}-n` : ln?.id || `s${si}-l${li}`);

// The captions of one scene, in order: narration first, then dialogue.
export function sceneItems(sc, si) {
  const items = [];
  if (sc?.narration && String(sc.narration).trim()) items.push({ kind: 'narration', text: sc.narration, speaker: null, key: segKey(sc, si, 'n') });
  (sc?.lines || []).forEach((ln, li) => { if (ln.text && String(ln.text).trim()) items.push({ kind: 'line', text: ln.text, speaker: ln.speaker, key: segKey(sc, si, ln, li), poem: !!ln.poem }); });
  return items;
}
export const sceneVoiceKey = sc => `${sc.id}-scene`;
export const FULL_KEY = '__full';

export function validMarks(m, n, D) {
  return Array.isArray(m) && m.length === n && n > 0 && m.every((x, i) => x >= 0 && x < D && (i === 0 || x > m[i - 1]));
}
const itemEstimate = it => estimateDuration(it.text, it.poem && poemLines(it.text).length > 1);

function makeSeg(si, it, start, dur, voiced, lineMarks, lineSpan) {
  const seg = { scene: si, kind: it.kind, text: it.text, speaker: it.speaker, key: it.key, start, dur, voiced };
  const lines = poemLines(it.text);
  if (it.poem && lines.length > 1) { seg.poem = true; seg.lines = lines; seg.starts = lineStarts(lines, lineSpan ?? dur, lineMarks); }
  return seg;
}

// Spread captions across a stretch of one recording: by the marks the user tapped, or by text length.
function place(segments, items, si, t0, span, marks) {
  if (!items.length) return;
  let starts;
  if (validMarks(marks, items.length, span)) starts = marks;
  else {
    const w = items.map(itemEstimate), tot = w.reduce((x, y) => x + y, 0);
    let acc = 0; starts = w.map(v => { const st = (acc / tot) * span; acc += v; return st; });
  }
  items.forEach((it, i) => {
    const st = starts[i], end = i < items.length - 1 ? starts[i + 1] : span;
    segments.push(makeSeg(si, it, t0 + st, Math.max(0.4, end - st - 0.05), true));
  });
}

const clip = (key, start, dur, entry) => ({ key, start, dur, offset: 0, env: envelope(entry.buffer) });

export function buildTimeline(script, audio = {}) {
  const segments = [], scenes = [], clips = [];
  const scs = script?.scenes || [];
  const full = audio[FULL_KEY]?.buffer ? audio[FULL_KEY] : null;
  let t = TITLE_DUR;

  if (full && scs.length) {
    // One recording for the whole video: scenes follow the user's scene marks.
    const F = full.buffer.duration;
    let marks = validMarks(full.marks, scs.length, F) ? full.marks : null;
    if (!marks) {
      const est = scs.map((sc, si) => Math.max(2.5, LEAD + sceneItems(sc, si).reduce((x, it) => x + itemEstimate(it) + GAP, 0)));
      const tot = est.reduce((x, y) => x + y, 0); let acc = 0;
      marks = est.map(e => { const m = (acc / tot) * F; acc += e; return m; });
    }
    clips.push(clip(FULL_KEY, TITLE_DUR, F, full));
    scs.forEach((sc, si) => {
      const start = TITLE_DUR + marks[si];
      const voiceEnd = TITLE_DUR + (si < scs.length - 1 ? marks[si + 1] : F);
      const end = si === scs.length - 1 ? voiceEnd + TAIL : voiceEnd;
      scenes.push({ index: si, start, dur: end - start });
      const items = sceneItems(sc, si);
      const t0 = start + Math.min(0.3, (voiceEnd - start) * 0.1);
      place(segments, items, si, t0, Math.max(0.5, voiceEnd - t0), null);
    });
    t = scenes[scenes.length - 1].start + scenes[scenes.length - 1].dur;
  } else {
    scs.forEach((sc, si) => {
      const start = t; t += LEAD;
      const items = sceneItems(sc, si);
      const sv = audio[sceneVoiceKey(sc)];
      if (sv?.buffer) {
        // One recording for this scene: the scene lasts as long as the recording.
        const D = sv.buffer.duration;
        clips.push(clip(sceneVoiceKey(sc), t, D, sv));
        place(segments, items, si, t, D, sv.marks);
        t += D + 0.15;
      } else {
        items.forEach(it => {
          const a = audio[it.key];
          const dur = a?.buffer ? a.buffer.duration + 0.15 : itemEstimate(it);
          if (a?.buffer) clips.push(clip(it.key, t, a.buffer.duration, a));
          segments.push(makeSeg(si, it, t, dur, !!a?.buffer, a?.marks, a?.buffer ? a.buffer.duration : dur));
          t += dur + GAP;
        });
      }
      if (t - start < 3) t = start + 3;
      t += TAIL;
      const minDur = t - start;
      const custom = +sc.length;
      if (custom > 0 && start + custom > t) t = start + custom;
      scenes.push({ index: si, start, dur: t - start, minDur, auto: !(custom > 0) });
    });
  }
  // Free audio clips placed on the timeline by the user (CapCut-style).
  Object.entries(audio).forEach(([key, a]) => {
    if (!a?.free || !a.buffer) return;
    const c = clip(key, Math.max(0, +a.start || 0), a.buffer.duration, a);
    c.free = true; c.speaker = a.speaker || null; clips.push(c);
  });
  const freeEnd = Math.max(0, ...clips.filter(c => c.free).map(c => c.start + c.dur + 0.4));
  if (scenes.length && freeEnd > t) { scenes[scenes.length - 1].dur += freeEnd - t; t = freeEnd; }
  segments.forEach(sg => { if (!sg.voiced && clips.some(c => c.free && sg.start < c.start + c.dur && sg.start + sg.dur > c.start)) sg.voiced = true; });
  const endStart = t;
  t += END_DUR;
  return { segments, scenes, clips, total: t, endStart, mode: full ? 'full' : 'scenes' };
}

// The caption showing at time t (the latest one that has started).
export function captionAt(tl, t, sceneIndex) {
  let best = null;
  for (const s of tl.segments) {
    if ((sceneIndex == null || s.scene === sceneIndex) && t >= s.start && t < s.start + s.dur + 0.2) best = s;
  }
  return best;
}

const ease = p => p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

function wrap(c, text, maxW) {
  const lines = [];
  for (const para of String(text).split('\n')) {
    const words = para.trim().split(/\s+/).filter(Boolean); let cur = '';
    for (const w of words) { const test = cur ? cur + ' ' + w : w; if (c.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; }
    if (cur) lines.push(cur);
  }
  return lines.length ? lines : [''];
}

const SPEAKER_COLORS = ['#FF8A3D', '#2EC4B6', '#B388FF', '#FF5D8F', '#FFD23F', '#5AB0FF'];

function castInfo(script, id) {
  const idx = (script.cast || []).findIndex(c => c.id === id);
  return { member: script.cast?.[idx], color: SPEAKER_COLORS[(idx < 0 ? 0 : idx) % SPEAKER_COLORS.length] };
}

function speakerChip(c, script, seg, x, y, size, k) {
  const { member, color } = castInfo(script, seg.speaker);
  const name = member?.name || CHARACTER_TYPES[member?.type]?.label?.en || '';
  if (!name) return;
  c.font = `700 ${size * 0.72}px ${FONT}`;
  const nw = c.measureText(name).width + 24 * k;
  rr(c, x + 14 * k, y - size * 0.62, nw, size * 1.05, 12 * k); c.fillStyle = color; c.fill();
  c.fillStyle = '#1a1035'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(name, x + 26 * k, y - size * 0.1);
}

function drawPoemCaption(c, w, h, seg, script, localT) {
  const vertical = h > w;
  const k = Math.min(w, h) / 720;
  const size = (vertical ? 36 : 32) * k, small = size * 0.78;
  const maxW = w * (vertical ? 0.86 : 0.72);
  let idx = 0;
  seg.starts.forEach((st, i) => { if (localT >= st) idx = i; });
  const cur = seg.lines[idx], prev = idx > 0 ? seg.lines[idx - 1] : null;
  c.font = `600 ${size}px ${FONT}`; const curW = wrap(c, cur, maxW);
  c.font = `500 ${small}px ${FONT}`; const prevW = prev ? wrap(c, prev, maxW) : [];
  const lh = size * 1.35, slh = small * 1.3, pad = 18 * k;
  const widths = [...curW.map(l => (c.font = `600 ${size}px ${FONT}`, c.measureText(l).width)), ...prevW.map(l => (c.font = `500 ${small}px ${FONT}`, c.measureText(l).width))];
  const boxW = Math.min(maxW, Math.max(w * 0.42, ...widths)) + pad * 2;
  const chipGap = seg.speaker ? size * 0.42 : 0;
  const boxH = prevW.length * slh + curW.length * lh + pad * 1.8 + (prevW.length ? 6 * k : 0) + chipGap;
  const x = (w - boxW) / 2, y = h - boxH - (vertical ? h * 0.12 : 26 * k);
  const appear = clamp(localT / 0.18);
  const lineIn = clamp((localT - seg.starts[idx]) / 0.35);
  c.save(); c.globalAlpha = appear;
  rr(c, x, y, boxW, boxH, 18 * k); c.fillStyle = 'rgba(18,12,48,0.84)'; c.fill();
  if (seg.speaker) speakerChip(c, script, seg, x, y, size, k);
  c.textAlign = 'center'; c.textBaseline = 'top';
  let yy = y + pad * 0.9 + chipGap;
  if (prevW.length) {
    c.font = `500 ${small}px ${FONT}`; c.fillStyle = 'rgba(220,214,255,0.55)';
    prevW.forEach(l => { c.fillText(l, w / 2, yy - (1 - lineIn) * slh * 0.3); yy += slh; });
    yy += 6 * k;
  }
  c.save(); c.globalAlpha = appear * lineIn; c.translate(0, (1 - lineIn) * 12 * k);
  c.font = `600 ${size}px ${FONT}`; c.fillStyle = '#FFE48A';
  curW.forEach(l => { c.fillText(l, w / 2, yy); yy += lh; });
  c.restore();
  const bw = boxW - 36 * k, bx = x + 18 * k, by = y + boxH - 9 * k;
  rr(c, bx, by, bw, 4 * k, 2 * k); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fill();
  rr(c, bx, by, Math.max(4 * k, bw * ((idx + 1) / seg.lines.length)), 4 * k, 2 * k); c.fillStyle = '#FF8A3D'; c.fill();
  c.restore();
}

function drawCaption(c, w, h, seg, script, localT) {
  if (seg.poem) return drawPoemCaption(c, w, h, seg, script, localT);
  const vertical = h > w;
  const k = Math.min(w, h) / 720;
  const size = (vertical ? 34 : 30) * k;
  c.font = `600 ${size}px ${FONT}`;
  const maxW = w * (vertical ? 0.84 : 0.7);
  const lines = wrap(c, seg.text, maxW);
  const lh = size * 1.35, pad = 18 * k;
  const boxW = Math.min(maxW, Math.max(...lines.map(l => c.measureText(l).width))) + pad * 2;
  const boxH = lines.length * lh + pad * 1.4;
  const x = (w - boxW) / 2, y = h - boxH - (vertical ? h * 0.12 : 26 * k);
  const appear = clamp(localT / 0.18);
  c.save(); c.globalAlpha = appear; c.translate(0, (1 - appear) * 14 * k);
  const narr = seg.kind === 'narration';
  rr(c, x, y, boxW, boxH, 18 * k); c.fillStyle = narr ? 'rgba(255,248,230,0.94)' : 'rgba(18,12,48,0.82)'; c.fill();
  if (!narr && seg.speaker) speakerChip(c, script, seg, x, y, size, k);
  c.font = `${narr ? 500 : 600} ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'top';
  c.fillStyle = narr ? '#3a2a10' : '#FFFFFF';
  lines.forEach((l, i) => c.fillText(l, w / 2, y + pad * 0.9 + i * lh));
  c.restore();
}

function iris(c, w, h, p) {
  if (p >= 1) return;
  const r = Math.hypot(w, h) * 0.6 * ease(clamp(p));
  c.save(); c.fillStyle = '#120C30'; c.beginPath(); c.rect(0, 0, w, h); c.arc(w / 2, h / 2, Math.max(r, 0.1), 0, Math.PI * 2, true); c.fill('evenodd'); c.restore();
}

function drawScene(c, w, h, script, si, lt, sceneDur, t, activeSeg, level = null, freeLevels = null) {
  const sc = script.scenes[si];
  const p = clamp(lt / sceneDur);
  c.save();
  let s = 1, dx = 0, dy = 0;
  switch (sc.camera) {
    case 'zoomIn': s = 1 + 0.16 * ease(p); break;
    case 'zoomOut': s = 1.16 - 0.16 * ease(p); break;
    case 'panLeft': s = 1.1; dx = w * 0.04 - w * 0.08 * ease(p); break;
    case 'panRight': s = 1.1; dx = -w * 0.04 + w * 0.08 * ease(p); break;
    case 'shake': s = 1.05; if (activeSeg) { dx = Math.sin(t * 43) * 5; dy = Math.cos(t * 37) * 4; } break;
    default: s = 1 + 0.02 * Math.sin(t * 0.6);
  }
  c.translate(w / 2 + dx, h * 0.62 + dy); c.scale(s, s); c.translate(-w / 2, -h * 0.62);
  drawBackground(c, sc.background, sc.time || 'day', w, h, t);
  const chars = sc.characters || [];
  const vertical = h > w;
  const size = Math.min(w, h) * (vertical ? 0.4 : 0.42);
  const gy = groundLine(h) + (vertical ? h * 0.04 : h * 0.06);
  const xs = chars.map(ch => {
    let x = ch.x ?? 0.5;
    if (vertical) x = 0.5 + (x - 0.5) * 1.05;
    if (ch.action === 'walk') x += Math.min(lt * 0.025, 0.12) * (x < 0.5 ? 1 : -1);
    return clamp(x, 0.08, 0.92);
  });
  const mean = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0.5;
  const order = chars.map((ch, i) => i).sort((a, b) => (CHARACTER_TYPES[castType(script, chars[b].id)]?.h || 1) - (CHARACTER_TYPES[castType(script, chars[a].id)]?.h || 1));
  order.forEach(i => {
    const ch = chars[i];
    const member = (script.cast || []).find(m => m.id === ch.id);
    const type = member?.type || ch.id;
    const free = freeLevels?.[ch.id];
    const captionTalk = activeSeg?.kind === 'line' && activeSeg.speaker === ch.id;
    const talking = captionTalk || free != null;
    const lvl = captionTalk && level != null ? level : free != null ? free : level;
    let facing = xs.length > 1 ? (xs[i] <= mean ? 1 : -1) : (xs[i] > 0.55 ? -1 : 1);
    if (ch.facing) facing = ch.facing;
    drawCharacter(c, type, xs[i] * w, gy + (i % 2) * h * 0.012, size * (talking ? 1.03 : 1), {
      t, action: ch.action || 'idle', talking, level: talking ? lvl : null, facing, colors: member?.colors, seed: i + 1, appear: clamp((lt - i * 0.15) / 0.5),
    });
  });
  c.restore();
}
const castType = (script, id) => (script.cast || []).find(m => m.id === id)?.type || id;

function confetti(c, w, h, t) {
  for (let i = 0; i < 60; i++) {
    const x = (i * 97 + Math.sin(t + i) * 40) % w, y = ((i * 53 + t * (60 + (i % 5) * 20)) % (h + 40)) - 20;
    c.save(); c.translate(x, y); c.rotate(t * 3 + i);
    c.fillStyle = ['#FFD23F', '#FF5D8F', '#2EC4B6', '#B388FF', '#FF8A3D'][i % 5];
    c.fillRect(-5, -3, 10, 6); c.restore();
  }
}

function bigTitle(c, w, h, text, t, y, size) {
  c.font = `800 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const lines = wrap(c, text, w * 0.84);
  lines.forEach((ln, li) => {
    const yy = y + (li - (lines.length - 1) / 2) * size * 1.15 + Math.sin(t * 3 + li) * 4;
    c.lineJoin = 'round'; c.lineWidth = size * 0.16; c.strokeStyle = '#1a1035'; c.strokeText(ln, w / 2, yy);
    const g = c.createLinearGradient(0, yy - size / 2, 0, yy + size / 2);
    g.addColorStop(0, '#FFE066'); g.addColorStop(1, '#FF8A3D');
    c.fillStyle = g; c.fillText(ln, w / 2, yy);
  });
}

export function renderFrame(c, w, h, script, tl, t, opts = {}) {
  const { watermark = true, lang = 'en' } = opts;
  const k = Math.min(w, h) / 720;
  c.clearRect(0, 0, w, h);
  if (!script?.scenes?.length) { c.fillStyle = '#1a1540'; c.fillRect(0, 0, w, h); return; }
  if (t < TITLE_DUR) {
    drawScene(c, w, h, script, 0, 2, 10, t, null);
    c.fillStyle = 'rgba(18,12,48,0.55)'; c.fillRect(0, 0, w, h);
    const p = clamp(t / 0.6);
    c.save(); c.translate(w / 2, h * 0.45); c.scale(0.6 + 0.4 * ease(p), 0.6 + 0.4 * ease(p)); c.translate(-w / 2, -h * 0.45);
    c.globalAlpha = p;
    c.font = `600 ${24 * k}px ${FONT}`; c.fillStyle = '#B9F3EC'; c.textAlign = 'center';
    c.fillText(lang === 'bn' ? 'গল্পকথা নিবেদিত' : 'GolpoKotha presents', w / 2, h * 0.3);
    bigTitle(c, w, h, script.title || 'My Story', t, h * 0.45, (h > w ? 64 : 72) * k);
    c.restore();
    iris(c, w, h, t / 0.5);
    if (t > TITLE_DUR - 0.4) iris(c, w, h, (TITLE_DUR - t) / 0.4);
  } else if (t >= tl.endStart) {
    const lt = t - tl.endStart;
    const last = script.scenes.length - 1;
    drawScene(c, w, h, script, last, 10, 10, t, null);
    c.fillStyle = 'rgba(18,12,48,0.62)'; c.fillRect(0, 0, w, h);
    confetti(c, w, h, t);
    bigTitle(c, w, h, lang === 'bn' ? 'সমাপ্ত' : 'The End', t, h * 0.32, 70 * k);
    if (script.moral) {
      c.font = `600 ${30 * k}px ${FONT}`; c.fillStyle = '#FFFFFF'; c.textAlign = 'center';
      const lines = wrap(c, (lang === 'bn' ? 'নীতিকথা: ' : 'Moral: ') + script.moral, w * 0.78);
      c.globalAlpha = clamp((lt - 0.4) / 0.5);
      lines.forEach((l, i) => c.fillText(l, w / 2, h * 0.5 + i * 40 * k));
      c.globalAlpha = 1;
    }
    iris(c, w, h, lt / 0.4);
  } else {
    const sc = tl.scenes.find(s => t >= s.start && t < s.start + s.dur) || tl.scenes[tl.scenes.length - 1];
    const lt = t - sc.start;
    const seg = captionAt(tl, t, sc.index);
    const fixed = (tl.clips || []).filter(cl => !cl.free);
    drawScene(c, w, h, script, sc.index, lt, sc.dur, t, seg, levelAt(fixed, t), freeTalkers(tl.clips, t));
    if (seg) drawCaption(c, w, h, seg, script, t - seg.start);
    iris(c, w, h, lt / 0.45);
    if (sc.dur - lt < 0.35) iris(c, w, h, (sc.dur - lt) / 0.35);
  }
  if (watermark) {
    c.font = `700 ${18 * k}px ${FONT}`; c.textAlign = 'right'; c.textBaseline = 'top';
    const txt = 'Made with GolpoKotha';
    const tw = c.measureText(txt).width;
    rr(c, w - tw - 34 * k, 14 * k, tw + 22 * k, 30 * k, 15 * k); c.fillStyle = 'rgba(18,12,48,0.55)'; c.fill();
    c.fillStyle = '#FFD23F'; c.fillText(txt, w - 23 * k, 19 * k);
  }
}

// Characters speaking through free audio clips at time t: { characterId: level }.
function freeTalkers(clips, t) {
  let out = null;
  for (const cl of clips || []) {
    if (!cl.free || !cl.speaker || !cl.env || t < cl.start || t >= cl.start + cl.dur) continue;
    (out ||= {})[cl.speaker] = cl.env[Math.floor((t - cl.start) * ENV_FPS)] || 0;
  }
  return out;
}

export function activeSegment(tl, t) { let best = null; for (const s of tl.segments) if (t >= s.start && t < s.start + s.dur) best = s; return best; }
