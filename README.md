# GolpoKotha — গল্পকথা

Write a story, get a cartoon. A browser-based cartoon video maker in English and বাংলা, for Reels/YouTube creators, kids and teachers.

**Stack:** Vite + React (frontend), Node/Express (backend), Gemini API (AI scripts and optional AI voice), Canvas 2D + Web Audio + MediaRecorder (animation, music, export). Everything visual is drawn in code: 18 characters, 10 backgrounds, camera moves, captions, music and sound effects. No stock assets are used.

## Run it on your laptop

1. Install Node.js 20 or newer.
2. In this folder:
   ```bash
   npm install
   cp .env.example .env     # then edit .env
   npm run dev
   ```
3. Open http://localhost:5173

Get a free Gemini key at https://aistudio.google.com → *Get API key*, and put it in `.env` as `GEMINI_API_KEY`.
Without a key the app still works with the 4 ready-made stories. Only "Write with AI" and "AI voice" are switched off.

## Deploy on Render (free)

1. Push this folder to a GitHub repo. `.env` is git-ignored, so your key stays private.
2. On Render: **New → Blueprint** and pick the repo. `render.yaml` sets it up.
   Or use **New → Web Service** with:
   - Build command: `npm install --include=dev && npm run build`
   - Start command: `npm start`
3. In **Environment**, add `GEMINI_API_KEY`, `PRO_CODES` and `TOKEN_SECRET` (any long random text).

## Selling Pro (₹99/month, ₹299 lifetime)

1. Edit `src/config.js`: set your **UPI ID**, **WhatsApp number**, and (optionally) Razorpay/Cashfree payment-page links.
2. Make activation codes:
   ```bash
   node scripts/make-codes.js lifetime 10
   node scripts/make-codes.js monthly 10
   ```
   Add them to `PRO_CODES` on Render, comma-separated (e.g. `LIFE-AB12-CD34,MON-EF56-GH78`).
3. A buyer pays with UPI, sends you the screenshot on WhatsApp, and you reply with a code. They enter it under **Upgrade**.
   Codes starting with `LIFE` give lifetime access. Other codes give 31 days.

**Honest note on security:** this is a starter setup. Pro checks happen in the browser, and a code can be shared. Before you scale up, add real accounts (for example Supabase Auth) and verify payments with Razorpay webhooks. You'll also need to register as a business with Razorpay, and that requires KYC.

## How it works

| File | What it does |
|---|---|
| `src/engine/characters.js` | Procedural characters: blink, lip-sync, walk, jump, wave, recolour |
| `src/engine/backgrounds.js` | 10 scenes × day/evening/night, with moving clouds, water, boats and butterflies |
| `src/engine/renderer.js` | Script → timeline → frames (title card, iris transitions, camera, captions, end card) |
| `src/engine/audio.js` | Original music (happy/calm/adventure) and sound effects, made with Web Audio |
| `src/engine/player.js` | Synced playback and video export (MP4 where the browser supports it, otherwise WebM) |
| `server.js` | Gemini proxy (keeps your key secret), rate limiting, activation codes |
| `src/i18n.js` | All English/Bangla text. Add a new language here later |

## Timeline (like CapCut)

Below the video there's a timeline with a **scene track** and an **audio track**.
- **Make a scene longer:** drag the orange right edge of a scene block. Double-click the edge to go back to Auto.
- **Add a recording anywhere:** move the playhead (the orange line) and click **Add audio**. The recording appears as a purple clip with its waveform. Drag it left or right to move it.
- **Who's speaking:** choose the character in the clip. That character's mouth follows the recording.
- **→ button on a clip:** stretches the scene so the whole recording fits.
- **Zoom:** use the slider (magnifier icon) next to the scene buttons.

## Voice options (from smallest to biggest)

1. **One voice per line:** use Record or Upload on each dialogue box.
2. **One voice per scene:** use "Scene voice" at the top of a scene. The scene becomes as long as the recording. Use "Mark lines" to time the captions.
3. **One voice for the whole video:** use "Full voice track" in the Audio tab. Then use "Mark scenes" (press Space at each scene change), and every scene resizes to fit.
4. **Scene length:** set Auto or Custom seconds to hold a scene longer (for example, with music only).

With recordings, the characters' mouths follow the loudness of the voice and close during pauses.

## Limits to know

- Export records in real time, so a 1-minute cartoon takes about 1 minute. Keep the tab open and visible while it records.
- Export works best in Chrome or Edge (desktop or Android). Safari support for MediaRecorder varies.
- The browser "read aloud" voice is preview-only. Voice inside the exported video comes from your own recordings or from Gemini AI voice.
- Gemini's free tier has daily limits, and the limits for AI voice (TTS) are very low. The app shows a message when a limit is hit.
- Recordings stay in memory and are lost on page reload. Story text autosaves in the browser.

## Ideas for the next version
Accounts and cloud projects (Supabase), Razorpay webhooks, more characters and backgrounds, AI-generated thumbnails, Hindi language, background-removal photo characters, and a scene-by-scene AI image mode.
