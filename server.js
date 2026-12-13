// GolpoKotha server: serves the built app and keeps the Gemini API key secret.
import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '64kb' }));

const PORT = process.env.PORT || 3001;
const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
const MODELS = (process.env.GEMINI_MODEL || 'gemini-3.8-flash,gemini-3.5-flash-lite,gemini-2.5-flash')
  .split(',').map(s => s.trim()).filter(Boolean);
const TTS_MODELS = (process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts,gemini-3.8-flash-tts,gemini-2.5-flash-preview-tts')
  .split(',').map(s => s.trim()).filter(Boolean);
const PRO_CODES = (process.env.PRO_CODES || '').split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
const SECRET = process.env.TOKEN_SECRET || 'change-me-in-render-env';

// ---------- tiny in-memory rate limiter (protects the free-tier key) ----------
const hits = new Map();
function limit(max, windowMs) {
  return (req, res, next) => {
    const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress;
    const key = req.path + '|' + ip;
    const now = Date.now();
    const arr = (hits.get(key) || []).filter(t => now - t < windowMs);
    if (arr.length >= max) return res.status(429).json({ error: 'Too many requests. Please wait a little and try again.' });
    arr.push(now); hits.set(key, arr); next();
  };
}
setInterval(() => hits.clear(), 60 * 60 * 1000).unref();

const BACKGROUNDS = ['village', 'city', 'forest', 'school', 'river', 'beach', 'room', 'space', 'desert', 'garden'];
const CHARACTERS = ['boy', 'girl', 'man', 'woman', 'grandpa', 'grandma', 'teacher', 'king',
  'crow', 'cat', 'dog', 'rabbit', 'tortoise', 'lion', 'mouse', 'fox', 'elephant', 'monkey'];

function scriptPrompt({ story, lang, scenes, tone }) {
  const L = lang === 'bn' ? 'Bangla (Bengali script)' : 'English';
  return `You are a cartoon director for short kids-friendly animated videos.
Turn the user's idea into a cartoon script. Write all dialogue, narration, title and moral in ${L}.
Tone: ${tone || 'warm and fun'}. Make ${scenes || 5} scenes. Each line of dialogue under 18 words.
Use ONLY these backgrounds: ${BACKGROUNDS.join(', ')}.
Use ONLY these character types: ${CHARACTERS.join(', ')}. Max 3 characters per scene.
Camera must be one of: static, zoomIn, zoomOut, panLeft, panRight, shake.
Time must be day, evening or night.
Return ONLY JSON in this exact shape:
{"title":"","moral":"","cast":[{"id":"c1","type":"crow","name":"Kaku"}],
 "scenes":[{"background":"village","time":"day","camera":"zoomIn","narration":"",
   "characters":[{"id":"c1","x":0.6,"action":"idle|walk|jump|wave"}],
   "lines":[{"speaker":"c1","text":""}]}]}
x is 0.15 to 0.85. narration may be empty. Each scene should have 1-3 lines.
User idea: """${String(story).slice(0, 3000)}"""`;
}

async function callGemini(model, body) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_KEY },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data?.error?.message || `Gemini error ${r.status}`), { status: r.status });
  return data;
}

app.get('/api/health', (_req, res) => res.json({ ok: true, ai: Boolean(GEMINI_KEY), tts: Boolean(GEMINI_KEY) }));

app.post('/api/script', limit(8, 60 * 1000), async (req, res) => {
  if (!GEMINI_KEY) return res.status(503).json({ error: 'AI is not set up on this server yet.' });
  const { story, lang, scenes, tone } = req.body || {};
  if (!story || String(story).trim().length < 5) return res.status(400).json({ error: 'Write a slightly longer story idea.' });
  const body = {
    contents: [{ role: 'user', parts: [{ text: scriptPrompt({ story, lang, scenes: Math.min(Math.max(+scenes || 5, 2), 10), tone }) }] }],
    generationConfig: { responseMimeType: 'application/json', temperature: 0.9 },
  };
  let lastErr;
  for (const model of MODELS) {
    try {
      const data = await callGemini(model, body);
      const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
      const json = JSON.parse(text.replace(/^```json|```$/g, '').trim());
      return res.json({ script: json, model });
    } catch (e) { lastErr = e; console.warn(`[script] ${model} failed:`, e.status || '', e.message); }
  }
  const st = lastErr?.status;
  res.status(st === 429 ? 429 : 502).json({ error:
    st === 429 ? 'The free AI quota is used up for now. Try a ready story template, or try again later.'
    : st === 400 || st === 401 || st === 403 ? `Gemini rejected the API key: ${lastErr.message}`
    : `AI could not write this story right now (${lastErr?.message || 'unknown error'}). Please try again.` });
});

// Optional: Gemini text-to-speech (free tier is very limited, so the app falls back gracefully).
app.post('/api/tts', limit(10, 60 * 1000), async (req, res) => {
  if (!GEMINI_KEY) return res.status(503).json({ error: 'TTS not configured' });
  const { text, voice } = req.body || {};
  if (!text) return res.status(400).json({ error: 'No text' });
  let lastErr;
  for (const model of TTS_MODELS) {
    try {
      const data = await callGemini(model, {
        contents: [{ parts: [{ text: String(text).slice(0, 600) }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice || 'Kore' } } },
        },
      });
      const part = data?.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
      if (!part) throw new Error('No audio');
      return res.json({ audio: part.inlineData.data, mime: part.inlineData.mimeType || 'audio/L16;rate=24000' });
    } catch (e) { lastErr = e; console.warn(`[tts] ${model} failed:`, e.message); }
  }
  res.status(lastErr?.status === 429 ? 429 : 502).json({ error: 'AI voice unavailable right now' });
});

// Activation codes: you sell a code after payment, the user types it in the app.
function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return body + '.' + crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
}
app.post('/api/activate', limit(5, 60 * 1000), (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  if (!code || !PRO_CODES.includes(code)) return res.status(400).json({ error: 'That code is not valid.' });
  const plan = code.startsWith('LIFE') ? 'lifetime' : 'monthly';
  const exp = plan === 'lifetime' ? null : Date.now() + 31 * 24 * 3600 * 1000;
  res.json({ token: sign({ plan, exp, code }), plan, exp });
});
app.post('/api/verify', (req, res) => {
  const [body, sig] = String(req.body?.token || '').split('.');
  if (!body || !sig) return res.json({ valid: false });
  const good = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  if (good.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return res.json({ valid: false });
  const p = JSON.parse(Buffer.from(body, 'base64url').toString());
  res.json({ valid: !p.exp || p.exp > Date.now(), plan: p.plan, exp: p.exp });
});

// Serve the built frontend
const dist = path.join(__dirname, 'dist');
app.use(express.static(dist, { maxAge: '1h', index: false }));
app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));

app.listen(PORT, () => {
  console.log(`GolpoKotha running on http://localhost:${PORT}  (AI: ${GEMINI_KEY ? 'on' : 'off'})`);
  if (!GEMINI_KEY) console.log('  ↳ No GEMINI_API_KEY found. Put it in a file named .env (not .env.example) and restart.');
  else console.log(`  ↳ Story models: ${MODELS.join(', ')}`);
});
