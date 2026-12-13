// CapCut-style timeline: scene blocks you can stretch, and an audio track you can drop recordings on.
import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { renderFrame, TITLE_DUR } from '../engine/renderer.js';

const thumbCache = new Map();
function sceneThumb(script, tl, i) {
  const sc = script.scenes[i], seg = tl.scenes[i];
  if (!sc || !seg) return '';
  const key = JSON.stringify([sc.background, sc.time, sc.characters, script.cast.map(c => [c.id, c.type, c.colors])]);
  if (thumbCache.has(key)) return thumbCache.get(key);
  const cv = document.createElement('canvas'); cv.width = 160; cv.height = 90;
  const lite = { ...script, scenes: script.scenes.map(s => ({ ...s, lines: [], narration: '' })) };
  renderFrame(cv.getContext('2d'), 160, 90, lite, { ...tl, segments: [], clips: [] }, seg.start + 1.4, { watermark: false });
  const url = cv.toDataURL('image/jpeg', 0.7);
  if (thumbCache.size > 200) thumbCache.clear();
  thumbCache.set(key, url);
  return url;
}

function Wave({ env, width, color }) {
  const ref = useRef();
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const w = Math.max(4, Math.min(8000, Math.round(width))), h = 28;
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d'); c.clearRect(0, 0, w, h); c.fillStyle = color;
    if (!env?.length) return;
    for (let x = 0; x < w; x += 2) {
      const i = Math.floor((x / w) * env.length);
      const v = Math.max(0.06, env[i] || 0) * h * 0.92;
      c.fillRect(x, (h - v) / 2, 1.4, v);
    }
  }, [env, width, color]);
  return <canvas ref={ref} className="wave" style={{ width }} />;
}

const KIND = c => (c.free ? 'free' : c.key === '__full' ? 'full' : c.key.endsWith('-scene') ? 'scene' : 'line');
const WAVE_COL = { free: '#D6CBFF', full: '#FFB3CA', scene: '#FFD98A', line: '#9FF0E5' };

export default function Timeline({ T, script, tl, time, playing, sel, audio, onSeek, onSelect, onSceneLength, onAddAudio, onMoveClip, onRemoveClip, onClipSpeaker, onFitScene, tools }) {
  const [pps, setPps] = useState(22);
  const scroll = useRef(); const fileRef = useRef(); const drag = useRef(null);
  const width = Math.max(tl.total * pps + 120, 400);
  const fullMode = tl.mode === 'full';

  useEffect(() => {
    const el = scroll.current; if (!el || !playing) return;
    const x = time * pps;
    if (x < el.scrollLeft + 30 || x > el.scrollLeft + el.clientWidth - 60) el.scrollLeft = Math.max(0, x - 80);
  }, [time, playing, pps]);

  const xToT = clientX => { const r = scroll.current.getBoundingClientRect(); return Math.max(0, Math.min(tl.total, (clientX - r.left + scroll.current.scrollLeft - 8) / pps)); };

  // one pointer handler for every drag on the timeline
  useEffect(() => {
    const move = e => {
      const d = drag.current; if (!d) return;
      const dx = (e.clientX - d.x0) / pps;
      if (d.type === 'seek') onSeek(xToT(e.clientX));
      if (d.type === 'resize') { const v = Math.max(d.min, Math.round((d.dur0 + dx) * 10) / 10); if (v !== d.last) { d.last = v; onSceneLength(d.si, v); } }
      if (d.type === 'clip') { const v = Math.max(0, Math.round((d.start0 + dx) * 10) / 10); if (v !== d.last) { d.last = v; onMoveClip(d.key, v); } }
    };
    const up = () => { if (drag.current) document.body.classList.remove('dragging'); drag.current = null; };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
  });
  const startDrag = (e, d) => { e.preventDefault(); e.stopPropagation(); drag.current = { x0: e.clientX, ...d }; document.body.classList.add('dragging'); };

  const ticks = useMemo(() => {
    const step = pps >= 40 ? 1 : pps >= 18 ? 2 : pps >= 9 ? 5 : 10;
    const out = []; for (let s = 0; s <= tl.total + step; s += step) out.push(s); return out;
  }, [pps, tl.total]);
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const castName = id => script.cast.find(c => c.id === id)?.name || '';

  return (
    <div className="tl">
      <div className="tl-tools">
        <button className="btn primary sm" onClick={() => fileRef.current.click()} title={T.addAudioHint}><Icon name="music" size={15} /> {T.addAudio}</button>
        <input ref={fileRef} type="file" hidden accept="audio/*,video/mp4,video/webm,.m4a,.mp3,.wav,.ogg,.opus,.aac" onChange={e => { onAddAudio(e.target.files[0], time); e.target.value = ''; }} />
        <span className="muted small tl-hint">{fullMode ? T.fullActive : T.dragHint}</span>
        <div className="tl-zoom"><Icon name="search" size={14} />
          <input type="range" min="6" max="80" step="1" value={pps} onChange={e => setPps(+e.target.value)} aria-label="Zoom" /></div>
        <div className="tl-scene-tools">{tools}</div>
      </div>

      <div className="tl-scroll" ref={scroll}>
        <div className="tl-inner" style={{ width }}>
          <div className="tl-ruler" onPointerDown={e => { onSeek(xToT(e.clientX)); startDrag(e, { type: 'seek' }); }}>
            {ticks.map(s => <span key={s} style={{ left: 8 + s * pps }}>{fmt(s)}</span>)}
          </div>

          <div className="tl-track video" onPointerDown={e => { if (e.target === e.currentTarget) onSeek(xToT(e.clientX)); }}>
            <div className="tl-block fixed" style={{ left: 8, width: TITLE_DUR * pps - 2 }}><span>{T.titleCard}</span></div>
            {tl.scenes.map((s, i) => (
              <div key={script.scenes[i]?.id || i} className={'tl-block scene ' + (i === sel ? 'on' : '')}
                style={{ left: 8 + s.start * pps, width: Math.max(8, s.dur * pps - 2), backgroundImage: `url(${sceneThumb(script, tl, i)})` }}
                onPointerDown={e => { if (!e.target.closest('.handle')) { onSelect(i); onSeek(s.start + 0.5); } }}>
                <b>{i + 1}</b><em>{s.dur.toFixed(1)}s{!s.auto && !fullMode ? ' ✎' : ''}</em>
                {!fullMode && <i className="handle" title={T.dragHint}
                  onPointerDown={e => startDrag(e, { type: 'resize', si: i, dur0: s.dur, min: Math.max(1, Math.round(s.minDur * 10) / 10) })}
                  onDoubleClick={() => onSceneLength(i, null)} />}
              </div>
            ))}
            <div className="tl-block fixed" style={{ left: 8 + tl.endStart * pps, width: (tl.total - tl.endStart) * pps - 2 }}><span>{T.endCard}</span></div>
          </div>

          <div className="tl-track audio" onPointerDown={e => { if (e.target === e.currentTarget) onSeek(xToT(e.clientX)); }}>
            {(tl.clips || []).length === 0 && <span className="tl-empty" style={{ left: 8 + TITLE_DUR * pps + 6 }}>{T.audioEmpty}</span>}
            {(tl.clips || []).map(c => {
              const k = KIND(c), a = audio[c.key], w = Math.max(10, c.dur * pps - 2);
              return (
                <div key={c.key} className={'tl-clip ' + k} style={{ left: 8 + c.start * pps, width: w }}
                  onPointerDown={e => { if (k === 'free' && !e.target.closest('select,button')) startDrag(e, { type: 'clip', key: c.key, start0: c.start }); }}>
                  <Wave env={c.env} width={w} color={WAVE_COL[k]} />
                  <div className="clip-bar">
                    <span className="clip-name">{a?.name || (k === 'line' ? T.recorded : k === 'scene' ? T.sceneVoice : T.fullTrack)}</span>
                    {k === 'free' && w > 120 && (
                      <select value={c.speaker || ''} onChange={e => onClipSpeaker(c.key, e.target.value || null)} title={T.whoSpeaks}>
                        <option value="">{T.nobody}</option>
                        {script.cast.map(m => <option key={m.id} value={m.id}>{castName(m.id)}</option>)}
                      </select>)}
                    {k === 'free' && <button className="clip-btn" title={T.fitScene} onClick={() => onFitScene(c.key)}><Icon name="arrow" size={12} /></button>}
                    {k === 'free' && <button className="clip-btn" title={T.removeVoice} onClick={() => onRemoveClip(c.key)}><Icon name="x" size={12} /></button>}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="tl-playhead" style={{ left: 8 + time * pps }} onPointerDown={e => startDrag(e, { type: 'seek' })}><i /></div>
        </div>
      </div>
    </div>
  );
}
