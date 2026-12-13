import { useEffect, useMemo, useRef, useState } from 'react';
import { STUDIO, useLang } from '../i18n.js';
import Icon from '../components/Icon.jsx';
import { LiveCharacter } from '../components/LiveCanvas.jsx';
import Timeline from '../components/Timeline.jsx';
import { Logo, LangToggle } from './Landing.jsx';
import { Player } from '../engine/player.js';
import { buildTimeline, renderFrame, segKey, sceneItems, sceneVoiceKey, FULL_KEY } from '../engine/renderer.js';
import { CHARACTER_TYPES, CHARACTER_KEYS } from '../engine/characters.js';
import { BACKGROUNDS, BACKGROUND_KEYS } from '../engine/backgrounds.js';
import { MOODS, audioCtx, pcmToBuffer } from '../engine/audio.js';
import { TEMPLATES, templateScript } from '../data/templates.js';

const uid = () => Math.random().toString(36).slice(2, 9);
const CAMS = ['static', 'zoomIn', 'zoomOut', 'panLeft', 'panRight', 'shake'];
const ACTIONS = ['idle', 'walk', 'jump', 'wave'];
const VOICES = ['Puck', 'Leda', 'Charon', 'Aoede', 'Fenrir', 'Kore'];

export function normalize(raw, lang) {
  const s = JSON.parse(JSON.stringify(raw || {}));
  s.lang = s.lang || lang;
  s.title = String(s.title || (lang === 'bn' ? 'আমার গল্প' : 'My Story'));
  s.moral = String(s.moral || '');
  s.cast = (Array.isArray(s.cast) ? s.cast : []).filter(c => c && c.id).map(c => ({ ...c, type: CHARACTER_TYPES[c.type] ? c.type : 'boy', name: String(c.name || CHARACTER_TYPES[c.type]?.label[lang] || c.id) }));
  const ids = new Set(s.cast.map(c => c.id));
  s.scenes = (Array.isArray(s.scenes) ? s.scenes : []).slice(0, 12).map(sc => {
    const chars = (sc.characters || []).map(ch => {
      if (!ids.has(ch.id)) { const type = CHARACTER_TYPES[ch.id] ? ch.id : CHARACTER_TYPES[ch.type] ? ch.type : 'boy'; const id = 'c' + uid(); s.cast.push({ id, type, name: CHARACTER_TYPES[type].label[lang] }); ids.add(id); ch = { ...ch, id }; }
      return { id: ch.id, x: Math.max(0.1, Math.min(0.9, +ch.x || 0.5)), action: ACTIONS.includes(ch.action) ? ch.action : 'idle' };
    }).slice(0, 4);
    const onStage = new Set(chars.map(c => c.id));
    return {
      id: sc.id || 's' + uid(),
      background: BACKGROUNDS[sc.background] ? sc.background : 'village',
      time: ['day', 'evening', 'night'].includes(sc.time) ? sc.time : 'day',
      camera: CAMS.includes(sc.camera) ? sc.camera : 'static',
      narration: String(sc.narration || ''),
      ...(+sc.length > 0 ? { length: Math.min(600, +sc.length) } : {}),
      characters: chars,
      lines: (sc.lines || []).filter(l => l && l.text).map(l => ({ id: l.id || 'l' + uid(), speaker: onStage.has(l.speaker) ? l.speaker : chars[0]?.id, text: String(l.text), ...(l.poem ? { poem: true } : {}) })),
    };
  });
  return s;
}

function download(url, name) { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
const fileName = t => (String(t || 'golpokotha').replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'golpokotha').slice(0, 60);
const fmt = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export default function Studio() {
  const { lang, plan, openPlans } = useLang();
  const T = STUDIO[lang];
  const [script, setScript] = useState(() => { try { const s = JSON.parse(localStorage.getItem('gk-project')); return s?.scenes?.length ? normalize(s, lang) : null; } catch { return null; } });
  const [sel, setSel] = useState(0);
  const [tab, setTab] = useState(script ? 'cast' : 'story');
  const [audio, setAudio] = useState({});
  const [settings, setSettings] = useState({ aspect: '16:9', mood: 'happy', musicVol: 0.5, voiceVol: 1, browserVoice: true });
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rec, setRec] = useState(null);
  const [exp, setExp] = useState(false);
  const [health, setHealth] = useState({ ai: false });
  const [toast, setToast] = useState(null);
  const canvasRef = useRef(); const player = useRef();
  const vertical = settings.aspect === '9:16';
  const tl = useMemo(() => (script ? buildTimeline(script, audio) : { total: 0, scenes: [], segments: [] }), [script, audio]);

  useEffect(() => { fetch('/api/health').then(r => r.json()).then(setHealth).catch(() => setHealth({ ai: false })); }, []);
  useEffect(() => {
    const p = new Player(canvasRef.current); player.current = p;
    p.onTime = t => setTime(t); p.onEnd = () => setPlaying(false); p.onBlocked = () => flash(STUDIO[localStorage.getItem('gk-lang') || 'en'].soundBlocked, true);
    return () => p.pause();
  }, []);
  useEffect(() => {
    const cv = canvasRef.current; const w = vertical ? 540 : 960, h = vertical ? 960 : 540;
    if (cv.width !== w) { cv.width = w; cv.height = h; }
    player.current.setData(script, audio, { ...settings, watermark: !plan.isPro, lang: script?.lang || lang });
  }, [script, audio, settings, plan.isPro, lang, vertical]);
  useEffect(() => { if (!script) return; const id = setTimeout(() => localStorage.setItem('gk-project', JSON.stringify(script)), 400); return () => clearTimeout(id); }, [script]);
  useEffect(() => { if (document.fonts) document.fonts.ready.then(() => player.current?.draw(player.current.t)); }, []);

  const flash = (text, bad) => { setToast({ text, bad }); setTimeout(() => setToast(null), bad ? 9000 : 4200); };
  const update = fn => setScript(s => { const n = JSON.parse(JSON.stringify(s)); fn(n); return n; });
  const scene = script?.scenes?.[sel];

  function loadScript(s) { player.current.pause(); setPlaying(false); setAudio({}); setScript(normalize(s, s.lang || lang)); setSel(0); setTime(0); player.current.t = 0; setTab('cast'); }
  function togglePlay() { if (playing) { player.current.pause(); setPlaying(false); } else { player.current.play(); setPlaying(true); } }
  function jumpTo(i) { setSel(i); const sc = tl.scenes[i]; if (sc) player.current.seek(sc.start + 0.6); }

  async function generate(form) {
    try {
      const r = await fetch('/api/script', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || T.aiOff);
      loadScript({ ...d.script, lang: form.lang });
    } catch (e) { flash(e.message === 'Failed to fetch' ? T.aiOff : e.message, true); }
  }

  const nameOf = id => script?.cast.find(c => c.id === id)?.name || '';
  const sceneText = si => sceneItems(script.scenes[si], si).map(it => (it.speaker ? nameOf(it.speaker) + ': ' : '') + it.text.replace(/\n+/g, ' / ')).join('\n');
  const fullText = () => script.scenes.map((sc, si) => { const first = sceneItems(sc, si)[0]?.text.replace(/\n+/g, ' / ') || ''; return `${T.scene} ${si + 1}: ${first.length > 70 ? first.slice(0, 70) + '…' : first}`; }).join('\n');
  const openRec = r => { player.current.pause(); setPlaying(false); setRec(r); };

  async function uploadVoice(key, text, poem, file, hint) {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { flash(T.tooBig, true); return; }
    player.current.pause(); setPlaying(false);
    try {
      const buffer = await audioCtx().decodeAudioData(await file.arrayBuffer());
      const entry = { buffer, url: URL.createObjectURL(file), source: 'file', name: file.name };
      const lines = poem ? String(text).split('\n').map(l => l.trim()).filter(Boolean) : [];
      if (lines.length > 1) setRec({ key, text, poem, file: entry, hint });
      else { setAudio(m => ({ ...m, [key]: entry })); flash(`${T.uploaded}: ${file.name} (${buffer.duration.toFixed(1)}s)`); }
    } catch { flash(T.uploadErr, true); }
  }

  async function addFreeAudio(file, at) {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { flash(T.tooBig, true); return; }
    player.current.pause(); setPlaying(false);
    try {
      const buffer = await audioCtx().decodeAudioData(await file.arrayBuffer());
      const start = Math.max(tl.scenes[0]?.start ?? 3, Math.round((at || 0) * 10) / 10);
      const si = Math.max(0, tl.scenes.findIndex(x => start >= x.start && start < x.start + x.dur));
      const speaker = script.scenes[si]?.characters[0]?.id || null;
      const key = 'free-' + uid();
      setAudio(m => ({ ...m, [key]: { buffer, url: URL.createObjectURL(file), source: 'file', name: file.name, free: true, start, speaker } }));
      flash(`${T.uploaded}: ${file.name} (${buffer.duration.toFixed(1)}s) → ${T.scene} ${si + 1}`);
    } catch { flash(T.uploadErr, true); }
  }
  function fitSceneToClip(key) {
    const c = tl.clips.find(x => x.key === key); if (!c) return;
    const si = Math.max(0, tl.scenes.findIndex(x => c.start >= x.start && c.start < x.start + x.dur));
    const sc = tl.scenes[si]; if (!sc) return;
    const need = Math.round((c.start + c.dur - sc.start + 0.5) * 10) / 10;
    update(s => { s.scenes[si].length = Math.max(need, Math.round(sc.minDur * 10) / 10); });
    setSel(si);
  }

  async function aiVoice() {
    if (!plan.isPro) { openPlans(); return; }
    const ctx = audioCtx(); const next = { ...audio }; let made = 0;
    for (const seg of tl.segments) {
      if (next[seg.key]?.buffer) continue;
      const idx = script.cast.findIndex(c => c.id === seg.speaker);
      try {
        const r = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: seg.text, voice: idx < 0 ? 'Kore' : VOICES[idx % VOICES.length] }) });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        const rate = +(/rate=(\d+)/.exec(d.mime || '')?.[1] || 24000);
        next[seg.key] = { buffer: pcmToBuffer(ctx, d.audio, rate), source: 'ai' }; made++;
        setAudio({ ...next });
      } catch (e) { flash((e.message || 'AI voice unavailable') + (made ? ` (${made} done)` : ''), true); return; }
    }
    flash(`AI voice ready for ${made} lines`);
  }

  return (
    <div className={'studio ' + (vertical ? 'is-vertical' : '')}>
      <header className="st-top">
        <div className="st-left"><Logo small /><span className="divider" />
          {script && <input className="title-in" value={script.title} onChange={e => update(s => { s.title = e.target.value; })} aria-label={T.title} />}
        </div>
        <div className="st-right">
          <LangToggle />
          {plan.isPro ? <span className="pro-badge"><Icon name="crown" size={14} /> PRO</span> : <button className="btn ghost sm" onClick={openPlans}><Icon name="crown" size={16} /> {T.upgrade}</button>}
          <button className="btn primary sm" disabled={!script} onClick={() => { player.current.pause(); setPlaying(false); setExp(true); }}><Icon name="download" size={16} /> {T.export}</button>
        </div>
      </header>

      <div className="st-body">
        <aside className="panel left">
          <div className="tabs" role="tablist">
            {[['story', 'wand'], ['cast', 'users'], ['audio', 'music']].map(([k, ic]) => (
              <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><Icon name={ic} size={16} /> {T[k]}</button>
            ))}
          </div>
          <div className="panel-body">
            {tab === 'story' && <StoryTab T={T} lang={lang} onGenerate={generate} onTemplate={id => loadScript(templateScript(id, lang))} aiOn={health.ai} />}
            {tab === 'cast' && script && <CastTab T={T} lang={lang} script={script} update={update} />}
            {tab === 'cast' && !script && <p className="muted">{T.empty}</p>}
            {tab === 'audio' && <AudioTab T={T} lang={lang} settings={settings} setSettings={setSettings} onAiVoice={aiVoice} isPro={plan.isPro} hasScript={!!script} aiOn={health.tts}
              full={audio[FULL_KEY]} sceneCount={script?.scenes.length || 0}
              onFullRecord={() => openRec({ key: FULL_KEY, text: fullText(), poem: true, hint: T.sceneRecHint })}
              onFullUpload={f => uploadVoice(FULL_KEY, fullText(), true, f, T.sceneMarkHint)}
              onFullRemark={() => openRec({ key: FULL_KEY, text: fullText(), poem: true, file: audio[FULL_KEY], hint: T.sceneMarkHint })}
              onFullRemove={() => setAudio(m => { const n = { ...m }; delete n[FULL_KEY]; return n; })} />}
          </div>
        </aside>

        <main className="stage-wrap">
          <div className="stage-tools">
            <div className="seg-ctl">{['16:9', '9:16'].map(a => <button key={a} className={settings.aspect === a ? 'on' : ''} onClick={() => setSettings(s => ({ ...s, aspect: a }))}>{a === '16:9' ? 'YouTube 16:9' : 'Reels 9:16'}</button>)}</div>
            {script && <span className="muted small">{fmt(time)} / {fmt(tl.total)}</span>}
          </div>
          <div className="stage">
            <canvas ref={canvasRef} className="stage-canvas" onClick={() => script && togglePlay()} />
            {!script && <div className="stage-empty"><LiveCharacter type="crow" size={130} action="jump" /><p>{T.empty}</p></div>}
            {script && !playing && <button className="big-play" onClick={togglePlay} aria-label={T.play}><Icon name="play" size={34} fill /></button>}
          </div>
          {script && (
            <div className="transport">
              <button className="icon-btn round" onClick={togglePlay} aria-label={playing ? T.pause : T.play}><Icon name={playing ? 'pause' : 'play'} fill size={18} /></button>
              <span className="tc">{fmt(time)} <span className="muted">/ {fmt(tl.total)}</span></span>
            </div>
          )}
          {script && <Timeline T={T} script={script} tl={tl} time={time} playing={playing} sel={sel} audio={audio}
            onSeek={t => player.current.seek(t)}
            onSelect={i => setSel(i)}
            onSceneLength={(i, len) => update(s => { if (len == null) delete s.scenes[i].length; else s.scenes[i].length = len; })}
            onAddAudio={addFreeAudio}
            onMoveClip={(key, start) => setAudio(m => ({ ...m, [key]: { ...m[key], start } }))}
            onRemoveClip={key => setAudio(m => { const n = { ...m }; delete n[key]; return n; })}
            onClipSpeaker={(key, speaker) => setAudio(m => ({ ...m, [key]: { ...m[key], speaker } }))}
            onFitScene={fitSceneToClip}
            tools={<SceneTools T={T} script={script} sel={sel} update={update} setSel={setSel} />} />}
        </main>

        <aside className="panel right">
          {scene ? <SceneTab T={T} lang={lang} script={script} scene={scene} si={sel} update={update} audio={audio}
            onRecord={(key, text, poem) => { player.current.pause(); setPlaying(false); setRec({ key, text, poem }); }}
            onUpload={uploadVoice} onRemove={key => setAudio(m => { const n = { ...m }; delete n[key]; return n; })}
            tl={tl} fullOn={tl.mode === 'full'}
            onSceneRecord={() => openRec({ key: sceneVoiceKey(scene), text: sceneText(sel), poem: true })}
            onSceneUpload={f => uploadVoice(sceneVoiceKey(scene), sceneText(sel), true, f)}
            onSceneRemark={() => openRec({ key: sceneVoiceKey(scene), text: sceneText(sel), poem: true, file: audio[sceneVoiceKey(scene)] })} />
            : <div className="panel-body"><p className="muted">{T.empty}</p></div>}
        </aside>
      </div>

      {rec && <RecordModal T={T} rec={rec} onClose={() => setRec(null)} onSave={a => { setAudio(m => ({ ...m, [rec.key]: a })); setRec(null); }} />}
      {exp && <ExportModal T={T} lang={lang} script={script} player={player.current} plan={plan} openPlans={openPlans} settings={settings} onClose={() => setExp(false)} />}
      {toast && <div className={'toast ' + (toast.bad ? 'bad' : '')}>{toast.text}</div>}
    </div>
  );
}

function StoryTab({ T, lang, onGenerate, onTemplate, aiOn }) {
  const [form, setForm] = useState({ story: '', lang, scenes: 4, tone: 'fun' });
  const [busy, setBusy] = useState(false);
  useEffect(() => setForm(f => ({ ...f, lang })), [lang]);
  async function go() { setBusy(true); await onGenerate({ ...form, tone: T.tones[form.tone] }); setBusy(false); }
  return (
    <div className="story-tab">
      <label className="lbl">{T.idea}</label>
      <textarea rows={6} value={form.story} placeholder={T.ideaPh} onChange={e => setForm({ ...form, story: e.target.value })} />
      <div className="grid2">
        <div><label className="lbl">{T.lang}</label>
          <select value={form.lang} onChange={e => setForm({ ...form, lang: e.target.value })}><option value="en">English</option><option value="bn">বাংলা</option></select></div>
        <div><label className="lbl">{T.scenes}</label>
          <select value={form.scenes} onChange={e => setForm({ ...form, scenes: +e.target.value })}>{[3, 4, 5, 6, 8].map(n => <option key={n}>{n}</option>)}</select></div>
      </div>
      <label className="lbl">{T.tone}</label>
      <div className="chips">{Object.entries(T.tones).map(([k, v]) => <button key={k} className={'chip ' + (form.tone === k ? 'on' : '')} onClick={() => setForm({ ...form, tone: k })}>{v}</button>)}</div>
      <button className={'btn primary full gen ' + (busy ? 'busy' : '')} disabled={busy || form.story.trim().length < 5} onClick={go}>
        <Icon name="sparkles" /> {busy ? T.generating : T.generate}
      </button>
      {!aiOn && <p className="note small">{T.aiOff}</p>}
      <label className="lbl mt">{T.templates}</label>
      <div className="tpl-grid">
        {TEMPLATES.map(t => (
          <button key={t.id} className="tpl" style={{ '--acc': t.accent }} onClick={() => onTemplate(t.id)}>
            <div className="tpl-chars">{t.cast.slice(0, 2).map(c => <LiveCharacter key={c} type={c} size={54} still />)}</div>
            <b>{t.title[lang]}</b><small>{t.tag[lang]}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

function CastTab({ T, lang, script, update }) {
  return (
    <div className="cast-tab">
      {script.cast.map((c, i) => (
        <div key={c.id} className="cast-row">
          <div className="cast-pic"><LiveCharacter type={c.type} size={72} colors={c.colors} talking={false} action="idle" /></div>
          <div className="cast-fields">
            <input value={c.name} onChange={e => update(s => { s.cast[i].name = e.target.value; })} aria-label={T.name} />
            <div className="row">
              <select value={c.type} onChange={e => update(s => { s.cast[i].type = e.target.value; delete s.cast[i].colors; })} aria-label={T.type}>
                {CHARACTER_KEYS.map(k => <option key={k} value={k}>{CHARACTER_TYPES[k].label[lang]}</option>)}
              </select>
              <input type="color" value={c.colors?.top || CHARACTER_TYPES[c.type].top || CHARACTER_TYPES[c.type].color || CHARACTER_TYPES[c.type].shell} onChange={e => update(s => { s.cast[i].colors = { ...(s.cast[i].colors || {}), top: e.target.value }; })} aria-label={T.color} />
              <button className="icon-btn" aria-label={T.del} onClick={() => update(s => { s.cast.splice(i, 1); s.scenes.forEach(sc => { sc.characters = sc.characters.filter(x => x.id !== c.id); sc.lines = sc.lines.filter(l => l.speaker !== c.id); }); })}><Icon name="trash" size={16} /></button>
            </div>
          </div>
        </div>
      ))}
      <button className="btn ghost full" onClick={() => update(s => { s.cast.push({ id: 'c' + uid(), type: 'girl', name: CHARACTER_TYPES.girl.label[lang] }); })}><Icon name="plus" size={16} /> {T.addCast}</button>
    </div>
  );
}

function AudioTab({ T, lang, settings, setSettings, onAiVoice, isPro, hasScript, aiOn, full, sceneCount, onFullRecord, onFullUpload, onFullRemark, onFullRemove }) {
  const set = (k, v) => setSettings(s => ({ ...s, [k]: v }));
  return (
    <div className="audio-tab">
      {hasScript && <div className="voice-box">
        <label className="lbl"><span><Icon name="layers" size={14} /> {T.fullTrack}</span></label>
        <p className="muted small">{T.fullHint}</p>
        <div className="row voice-row">
          <button className="rec-btn" onClick={onFullRecord}><Icon name="mic" size={15} /> {T.recordFull}</button>
          <UploadBtn T={T} label={T.uploadFull} onFile={onFullUpload} />
        </div>
        {full && <div className="row voice-row">
          <VoiceInfo T={T} a={full} onRemove={onFullRemove} />
          {sceneCount > 1 && <button className="link small" onClick={onFullRemark}>{T.markScenes}</button>}
        </div>}
      </div>}
      <label className="lbl">{T.music}</label>
      <div className="chips">{Object.entries(MOODS).map(([k, m]) => <button key={k} className={'chip ' + (settings.mood === k ? 'on' : '')} onClick={() => set('mood', k)}>{m.label[lang]}</button>)}</div>
      <label className="lbl">{T.musicVol} <span className="muted">{Math.round(settings.musicVol * 100)}%</span></label>
      <input type="range" min="0" max="1" step="0.05" value={settings.musicVol} onChange={e => set('musicVol', +e.target.value)} />
      <label className="lbl">{T.voiceVol} <span className="muted">{Math.round(settings.voiceVol * 100)}%</span></label>
      <input type="range" min="0" max="1.5" step="0.05" value={settings.voiceVol} onChange={e => set('voiceVol', +e.target.value)} />
      <label className="check"><input type="checkbox" checked={settings.browserVoice} onChange={e => set('browserVoice', e.target.checked)} /> {T.browserVoice}</label>
      <p className="note small">{T.browserVoiceNote}</p>
      <button className="btn ghost full" disabled={!hasScript || !aiOn} onClick={onAiVoice}><Icon name="sparkles" size={16} /> {T.aiVoice} {!isPro && <span className="tag">PRO</span>}</button>
      <p className="muted small">{T.aiVoiceNote}</p>
    </div>
  );
}

function SceneTab({ T, lang, script, scene, si, update, audio, onRecord, onUpload, onRemove, tl, fullOn, onSceneRecord, onSceneUpload, onSceneRemark }) {
  const up = fn => update(s => fn(s.scenes[si]));
  const offStage = script.cast.filter(c => !scene.characters.some(x => x.id === c.id));
  const nameOf = id => script.cast.find(c => c.id === id)?.name || '?';
  const nKey = segKey(scene, si, 'n');
  const sv = audio[sceneVoiceKey(scene)];
  const lineVoices = !fullOn && !sv;
  const dur = tl.scenes[si]?.dur || 0;
  const custom = +scene.length > 0;
  const itemCount = sceneItems(scene, si).length;
  return (
    <div className="panel-body scene-tab">
      <h3 className="ph">{T.scene} {si + 1} <span className="dur-chip">{dur.toFixed(1)} {T.secs}</span></h3>

      <div className="voice-box">
        {fullOn ? <p className="note small"><Icon name="layers" size={14} /> {T.fullActive}</p> : <>
          <label className="lbl"><span><Icon name="mic" size={14} /> {T.sceneVoice}</span></label>
          <p className="muted small">{T.sceneVoiceHint}</p>
          <div className="row voice-row">
            <button className={'rec-btn ' + (sv?.source === 'rec' ? 'has' : '')} onClick={onSceneRecord}><Icon name="mic" size={15} /> {T.recordScene}</button>
            <UploadBtn T={T} label={T.uploadScene} onFile={onSceneUpload} />
          </div>
          {sv && <div className="row voice-row">
            <VoiceInfo T={T} a={sv} onRemove={() => onRemove(sceneVoiceKey(scene))} />
            {itemCount > 1 && <button className="link small" onClick={onSceneRemark}>{T.markLines}</button>}
          </div>}
          <label className="lbl">{T.sceneLen}</label>
          <div className="seg-ctl full">
            <button className={!custom ? 'on' : ''} onClick={() => update(s => { delete s.scenes[si].length; })}>{T.auto}</button>
            <button className={custom ? 'on' : ''} onClick={() => update(s => { s.scenes[si].length = Math.max(5, Math.round(dur)); })}>{T.custom}</button>
          </div>
          {custom && <div className="len-row">
            <input type="range" min="3" max="300" step="1" value={scene.length} onChange={e => update(s => { s.scenes[si].length = +e.target.value; })} aria-label={T.sceneLen} />
            <input type="number" min="3" max="600" value={scene.length} onChange={e => update(s => { s.scenes[si].length = Math.max(1, +e.target.value || 1); })} aria-label={T.sceneLen} />
            <span className="muted small">{T.secs}</span>
          </div>}
          {custom && <p className="muted small">{T.nowLen}: {dur.toFixed(1)} {T.secs} · {T.lenHint}</p>}
        </>}
      </div>
      <label className="lbl">{T.background}</label>
      <div className="bg-grid">{BACKGROUND_KEYS.map(k => <button key={k} className={'bg-chip bg-' + k + (scene.background === k ? ' on' : '')} onClick={() => up(s => { s.background = k; })}>{BACKGROUNDS[k][lang]}</button>)}</div>
      <label className="lbl">{T.time}</label>
      <div className="seg-ctl full">{['day', 'evening', 'night'].map(k => <button key={k} className={scene.time === k ? 'on' : ''} onClick={() => up(s => { s.time = k; })}>{T.times[k]}</button>)}</div>
      <label className="lbl">{T.camera}</label>
      <div className="chips">{CAMS.map(k => <button key={k} className={'chip ' + (scene.camera === k ? 'on' : '')} onClick={() => up(s => { s.camera = k; })}>{T.cams[k]}</button>)}</div>

      <label className="lbl mt">{T.onStage}</label>
      {scene.characters.map((ch, ci) => (
        <div key={ch.id} className="stage-row">
          <b>{nameOf(ch.id)}</b>
          <input type="range" min="0.1" max="0.9" step="0.01" value={ch.x} onChange={e => up(s => { s.characters[ci].x = +e.target.value; })} aria-label={T.position} />
          <select value={ch.action} onChange={e => up(s => { s.characters[ci].action = e.target.value; })} aria-label={T.action}>{ACTIONS.map(a => <option key={a} value={a}>{T.actions[a]}</option>)}</select>
          <button className="icon-btn" aria-label={T.del} onClick={() => up(s => { s.characters.splice(ci, 1); s.lines = s.lines.filter(l => l.speaker !== ch.id); })}><Icon name="x" size={14} /></button>
        </div>
      ))}
      {offStage.length > 0 && scene.characters.length < 4 && (
        <select className="add-sel" value="" onChange={e => e.target.value && up(s => { s.characters.push({ id: e.target.value, x: 0.3 + Math.random() * 0.4, action: 'idle' }); })}>
          <option value="">+ {T.addToStage}</option>{offStage.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      )}

      <label className="lbl mt">{T.narration}</label>
      <textarea rows={2} value={scene.narration} onChange={e => up(s => { s.narration = e.target.value; })} />
      {scene.narration && lineVoices && <div className="row voice-row"><RecBtn T={T} has={audio[nKey]} onClick={() => onRecord(nKey, scene.narration)} /><UploadBtn T={T} onFile={f => onUpload(nKey, scene.narration, false, f)} />{audio[nKey] && <VoiceInfo T={T} a={audio[nKey]} onRemove={() => onRemove(nKey)} />}</div>}

      <label className="lbl mt">{T.lines}</label>
      {!fullOn && sv && <p className="muted small">{T.sceneActive}</p>}
      {scene.lines.map((ln, li) => (
        <div key={ln.id} className={'line-card ' + (ln.poem ? 'poem' : '')}>
          <div className="row">
            <select value={ln.speaker} onChange={e => up(s => { s.lines[li].speaker = e.target.value; })}>{scene.characters.map(c => <option key={c.id} value={c.id}>{nameOf(c.id)}</option>)}</select>
            <button className="icon-btn" aria-label={T.del} onClick={() => up(s => { s.lines.splice(li, 1); })}><Icon name="trash" size={15} /></button>
          </div>
          {lineVoices && <div className="row voice-row">
            <RecBtn T={T} has={audio[ln.id]} onClick={() => onRecord(ln.id, ln.text, ln.poem)} />
            <UploadBtn T={T} onFile={f => onUpload(ln.id, ln.text, ln.poem, f)} />
            {audio[ln.id] && <VoiceInfo T={T} a={audio[ln.id]} onRemove={() => onRemove(ln.id)} />}
          </div>}
          <textarea rows={ln.poem ? Math.min(10, Math.max(4, ln.text.split('\n').length + 1)) : 2} value={ln.text} onChange={e => up(s => { s.lines[li].text = e.target.value; })} />
          <label className="poem-toggle"><input type="checkbox" checked={!!ln.poem} onChange={e => up(s => { if (e.target.checked) s.lines[li].poem = true; else delete s.lines[li].poem; })} /> <Icon name="book" size={14} /> {T.poem}</label>
          {ln.poem && <p className="muted small">{T.poemHint}</p>}
        </div>
      ))}
      {scene.characters.length > 0 && <button className="btn ghost full" onClick={() => up(s => { s.lines.push({ id: 'l' + uid(), speaker: s.characters[0].id, text: '' }); })}><Icon name="plus" size={16} /> {T.addLine}</button>}
      <label className="lbl mt">{T.moral}</label>
      <input value={script.moral} onChange={e => update(s => { s.moral = e.target.value; })} />
    </div>
  );
}

function RecBtn({ T, has, onClick }) {
  return <button className={'rec-btn ' + (has?.source === 'rec' ? 'has' : '')} onClick={onClick} title={T.record}><Icon name={has?.source === 'rec' ? 'check' : 'mic'} size={15} /> {has?.source === 'rec' ? T.rerecord : T.record}</button>;
}

function UploadBtn({ T, onFile, label }) {
  const ref = useRef();
  return (
    <>
      <button className="rec-btn up" onClick={() => ref.current.click()} title="MP3, WAV, M4A, OGG, WebM, MP4"><Icon name="upload" size={15} /> {label || T.upload}</button>
      <input ref={ref} type="file" accept="audio/*,video/mp4,video/webm,.m4a,.mp3,.wav,.ogg,.opus,.aac" hidden onChange={e => { onFile(e.target.files[0]); e.target.value = ''; }} />
    </>
  );
}

function VoiceInfo({ T, a, onRemove }) {
  const label = a.source === 'file' ? (a.name || T.uploaded) : a.source === 'ai' ? 'AI voice' : T.recorded;
  return (
    <span className="voice-info" title={label}>
      <Icon name={a.source === 'file' ? 'music' : 'check'} size={13} /> <span className="vi-name">{label}</span> · {a.buffer.duration.toFixed(1)}s{a.marks ? ' · ✓' : ''}
      <button className="link" onClick={onRemove} aria-label={T.removeVoice}><Icon name="x" size={13} /></button>
    </span>
  );
}

function SceneThumb({ script, tl, i }) {
  const ref = useRef();
  useEffect(() => {
    const cv = ref.current; const sc = tl.scenes[i]; if (!sc) return;
    const id = setTimeout(() => renderFrame(cv.getContext('2d'), cv.width, cv.height, script, tl, sc.start + Math.min(1.6, sc.dur / 2), { watermark: false }), 60 + i * 30);
    return () => clearTimeout(id);
  }, [script, tl, i]);
  return <canvas ref={ref} width={192} height={108} />;
}

function SceneTools({ T, script, sel, update, setSel }) {
  const move = d => { const j = sel + d; if (j < 0 || j >= script.scenes.length) return; update(s => { [s.scenes[sel], s.scenes[j]] = [s.scenes[j], s.scenes[sel]]; }); setSel(j); };
  return (
    <>
      <span className="muted small">{T.scene} {sel + 1}</span>
      <button className="icon-btn" onClick={() => move(-1)} aria-label="Move left" title="Move left"><Icon name="up" size={15} className="rot-l" /></button>
      <button className="icon-btn" onClick={() => move(1)} aria-label="Move right" title="Move right"><Icon name="downA" size={15} className="rot-l" /></button>
      <button className="icon-btn" onClick={() => update(s => { const c = JSON.parse(JSON.stringify(s.scenes[sel])); c.id = 's' + uid(); c.lines.forEach(l => (l.id = 'l' + uid())); s.scenes.splice(sel + 1, 0, c); })} aria-label={T.dup} title={T.dup}><Icon name="copy" size={15} /></button>
      <button className="icon-btn" disabled={script.scenes.length < 2} onClick={() => { update(s => { s.scenes.splice(sel, 1); }); setSel(Math.max(0, sel - 1)); }} aria-label={T.del} title={T.del}><Icon name="trash" size={15} /></button>
      <button className="btn ghost sm" onClick={() => { update(s => { const last = s.scenes[s.scenes.length - 1]; s.scenes.push({ id: 's' + uid(), background: last?.background || 'village', time: 'day', camera: 'zoomIn', narration: '', characters: (last?.characters || []).map(c => ({ ...c })), lines: [] }); }); setSel(script.scenes.length); }}><Icon name="plus" size={15} /> {T.addScene}</button>
    </>
  );
}

function RecordModal({ T, rec, onClose, onSave }) {
  const [state, setState] = useState(rec.file ? 'file' : 'idle'); // idle | count | rec | done | file | sync
  const [count, setCount] = useState(3);
  const [err, setErr] = useState('');
  const [level, setLevel] = useState(0);
  const [take, setTake] = useState(null);
  const lines = useMemo(() => (rec.poem ? rec.text.split('\n').map(l => l.trim()).filter(Boolean) : []), [rec]);
  const poem = lines.length > 1;
  const [cur, setCur] = useState(0);
  const refs = useRef({ marks: [] });
  const listRef = useRef();
  useEffect(() => () => cleanup(), []);
  useEffect(() => {
    if (!poem || (state !== 'rec' && state !== 'sync')) return;
    const onKey = e => { if (e.code === 'Space' || e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); next(); } };
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey);
  });
  useEffect(() => { listRef.current?.querySelector('.on')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [cur]);
  function cleanup() { const r = refs.current; r.stream?.getTracks().forEach(t => t.stop()); cancelAnimationFrame(r.raf); clearInterval(r.iv); if (r.src) { r.src.onended = null; try { r.src.stop(); } catch { /* done */ } r.src = null; } }
  function playAndMark() {
    const ctx = audioCtx(); const src = ctx.createBufferSource(); src.buffer = rec.file.buffer; src.connect(ctx.destination);
    const an = ctx.createAnalyser(); an.fftSize = 512; src.connect(an); const data = new Uint8Array(an.fftSize);
    const meter = () => { an.getByteTimeDomainData(data); let m = 0; for (const v of data) m = Math.max(m, Math.abs(v - 128)); setLevel(m / 128); refs.current.raf = requestAnimationFrame(meter); };
    refs.current.marks = [0]; setCur(0); refs.current.src = src;
    src.onended = () => {
      cancelAnimationFrame(refs.current.raf); setLevel(0); refs.current.src = null;
      const marks = refs.current.marks.slice();
      setTake({ ...rec.file, ...(marks.length === lines.length ? { marks } : {}) }); setState('done');
    };
    src.start(); refs.current.t0 = performance.now(); meter(); setState('sync');
  }
  function next() {
    const r = refs.current;
    if (r.marks.length >= lines.length) return;
    r.marks.push((performance.now() - r.t0) / 1000);
    setCur(r.marks.length - 1);
  }
  async function start() {
    setErr(''); setCur(0); refs.current.marks = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      refs.current.stream = stream;
      const ctx = audioCtx(); const an = ctx.createAnalyser(); an.fftSize = 512; ctx.createMediaStreamSource(stream).connect(an);
      const data = new Uint8Array(an.fftSize);
      const meter = () => { an.getByteTimeDomainData(data); let m = 0; for (const v of data) m = Math.max(m, Math.abs(v - 128)); setLevel(m / 128); refs.current.raf = requestAnimationFrame(meter); };
      meter();
      setState('count'); let n = 3; setCount(n);
      refs.current.iv = setInterval(() => {
        n--; setCount(n);
        if (n === 0) {
          clearInterval(refs.current.iv);
          const mr = new MediaRecorder(stream); const chunks = [];
          mr.ondataavailable = e => chunks.push(e.data);
          mr.onstop = async () => {
            const blob = new Blob(chunks, { type: mr.mimeType });
            const buffer = await audioCtx().decodeAudioData(await blob.arrayBuffer());
            const marks = refs.current.marks.slice();
            setTake({ buffer, url: URL.createObjectURL(blob), source: 'rec', ...(poem && marks.length === lines.length ? { marks } : {}) });
            setState('done');
          };
          mr.start(); refs.current.mr = mr; refs.current.t0 = performance.now();
          if (poem) refs.current.marks = [0];
          setState('rec');
        }
      }, 700);
    } catch { setErr(T.micErr); }
  }
  function stop() { refs.current.mr?.stop(); cleanup(); }
  const marked = refs.current.marks.length;
  return (
    <div className="modal-back" onClick={onClose}>
      <div className={'modal rec-modal ' + (poem ? 'wide' : '')} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={T.tele}>
        <button className="icon-btn modal-x" onClick={() => { cleanup(); onClose(); }} aria-label={T.cancel}><Icon name="x" /></button>
        <span className="pill sm"><Icon name={rec.file ? 'music' : poem ? 'book' : 'mic'} size={14} /> {rec.file ? (rec.file.name || T.recorded) : T.tele}</span>
        <p className="muted small">{rec.hint || (rec.file ? T.syncHint : poem ? T.poemRec : T.readThis)}</p>
        {poem ? (
          <div ref={listRef} className={'prompter poem-list ' + (state === 'rec' || state === 'sync' ? 'live' : '')}>
            {lines.map((l, i) => <p key={i} className={i === cur ? 'on' : i < cur ? 'past' : ''}><span>{i + 1}</span>{l}</p>)}
          </div>
        ) : <div className={'prompter ' + (state === 'rec' ? 'live' : '')}>{rec.text}</div>}
        {state === 'count' && <div className="countdown" key={count}>{count}</div>}
        <div className="meter"><i style={{ width: Math.min(100, level * 180) + '%' }} /></div>
        {err && <p className="err-t small">{err}</p>}
        <div className="row center">
          {state === 'idle' && <button className="btn primary" onClick={start}><Icon name="mic" size={16} /> {T.startRec}</button>}
          {state === 'file' && <>
            <button className="btn primary" onClick={playAndMark}><Icon name="play" size={16} fill /> {T.playMark}</button>
            <button className="btn ghost" onClick={() => onSave(rec.file)}>{T.useAsIs}</button>
          </>}
          {(state === 'rec' || state === 'sync') && <>
            {poem && cur < lines.length - 1 && <button className="btn primary lg" onClick={next}><Icon name="downA" size={18} /> {T.nextLine} <small className="kbd">Space</small></button>}
            <button className="btn danger pulse" onClick={state === 'sync' ? () => refs.current.src?.stop() : stop}><span className="dot" /> {T.stop}</button>
          </>}
          {state === 'done' && <>
            <audio src={take.url} controls />
            <button className="btn ghost" onClick={() => { setTake(null); setState(rec.file ? 'file' : 'idle'); setCur(0); }}>{rec.file ? T.playMark : T.rerecord}</button>
            <button className="btn primary" onClick={() => onSave(take)}><Icon name="check" size={16} /> {T.save}</button>
          </>}
        </div>
        {poem && (state === 'rec' || state === 'sync') && <p className="muted small">{T.lineOf} {cur + 1} / {lines.length}</p>}
        {poem && state === 'done' && marked !== lines.length && <p className="note small">{T.lineOf} {marked}/{lines.length} — timing will be spread evenly.</p>}
      </div>
    </div>
  );
}

function ExportModal({ T, lang, script, player, plan, openPlans, settings, onClose }) {
  const [aspect, setAspect] = useState(settings.aspect);
  const [q, setQ] = useState('720');
  const [prog, setProg] = useState(null);
  const [out, setOut] = useState(null);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  const abort = useRef();
  const dims = () => { const long = q === '1080' ? 1920 : 1280, short = q === '1080' ? 1080 : 720; return aspect === '9:16' ? [short, long] : [long, short]; };
  const tags = lang === 'bn' || script.lang === 'bn'
    ? '#বাংলাকার্টুন #গল্প #রূপকথা #শিশুদেরগল্প #banglacartoon #cartoon #moralstory #golpokotha #shorts #reels'
    : '#cartoon #kidsstory #moralstory #animation #storytime #golpokotha #shorts #reels #bedtimestories';
  const caption = `${script.title} | ${script.lang === 'bn' ? 'বাংলা কার্টুন গল্প' : 'Cartoon Story'}${script.moral ? '\n\n' + (script.lang === 'bn' ? 'নীতিকথা: ' : 'Moral: ') + script.moral : ''}\n\n${tags}`;

  async function start() {
    setErr(''); setOut(null); setProg(0); abort.current = new AbortController();
    const [w, h] = dims();
    const prev = player.opts; player.opts = { ...player.opts, watermark: !plan.isPro };
    try { const r = await player.exportVideo({ width: w, height: h, onProgress: setProg, signal: abort.current.signal }); if (r) setOut({ url: URL.createObjectURL(r.blob), ext: r.ext, size: r.blob.size }); }
    catch (e) { setErr(e.message); }
    player.opts = prev; setProg(null);
  }
  function thumb() {
    const [w, h] = aspect === '9:16' ? [1080, 1920] : [1280, 720];
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    renderFrame(cv.getContext('2d'), w, h, script, buildTimeline(script), 1.9, { watermark: !plan.isPro, lang: script.lang });
    cv.toBlob(b => download(URL.createObjectURL(b), fileName(script.title) + '-thumbnail.png'), 'image/png');
  }
  return (
    <div className="modal-back" onClick={() => prog === null && onClose()}>
      <div className="modal export-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={T.export}>
        <button className="icon-btn modal-x" onClick={() => { abort.current?.abort(); onClose(); }} aria-label={T.cancel}><Icon name="x" /></button>
        <h3><Icon name="film" /> {T.export}</h3>
        <label className="lbl">{T.format}</label>
        <div className="seg-ctl full">{['16:9', '9:16'].map(a => <button key={a} className={aspect === a ? 'on' : ''} onClick={() => setAspect(a)}>{a === '16:9' ? 'YouTube 16:9' : 'Reels / Shorts 9:16'}</button>)}</div>
        <label className="lbl">{T.quality}</label>
        <div className="seg-ctl full">
          <button className={q === '720' ? 'on' : ''} onClick={() => setQ('720')}>720p</button>
          <button className={q === '1080' ? 'on' : ''} onClick={() => (plan.isPro ? setQ('1080') : openPlans())}>1080p Full HD {!plan.isPro && <span className="tag">PRO</span>}</button>
        </div>
        {!plan.isPro && <p className="note small">Free videos include a small “Made with GolpoKotha” watermark. <button className="link" onClick={openPlans}>{T.upgrade}</button></p>}
        {prog !== null ? (
          <div className="progress-box"><p className="small">{T.exporting}</p><div className="bar"><i style={{ width: prog * 100 + '%' }} /></div><b>{Math.round(prog * 100)}%</b></div>
        ) : (
          <button className="btn primary full lg" onClick={start}><Icon name="film" /> {T.start}</button>
        )}
        {err && <p className="err-t small">{err}</p>}
        {out && <div className="out">
          <video src={out.url} controls playsInline className={aspect === '9:16' ? 'v' : ''} />
          <button className="btn primary full" onClick={() => download(out.url, `${fileName(script.title)}.${out.ext}`)}><Icon name="download" size={16} /> {T.download} (.{out.ext}, {(out.size / 1e6).toFixed(1)} MB)</button>
        </div>}
        <div className="row"><button className="btn ghost full" onClick={thumb}><Icon name="camera" size={16} /> {T.thumb}</button></div>
        <label className="lbl mt">{T.socials}</label>
        <textarea rows={5} readOnly value={caption} />
        <button className="btn ghost sm" onClick={() => { navigator.clipboard?.writeText(caption); setCopied(true); setTimeout(() => setCopied(false), 1500); }}><Icon name={copied ? 'check' : 'copy'} size={14} /> {copied ? T.copied : T.copy}</button>
      </div>
    </div>
  );
}
