// Procedural, original scene backgrounds. Static layers are cached; moving parts are drawn per frame.
import { shade } from './characters.js';

export const BACKGROUNDS = {
  village: { en: 'Village', bn: 'গ্রাম' },
  city: { en: 'City', bn: 'শহর' },
  forest: { en: 'Forest', bn: 'জঙ্গল' },
  school: { en: 'School', bn: 'স্কুল' },
  river: { en: 'River', bn: 'নদী' },
  beach: { en: 'Beach', bn: 'সমুদ্র সৈকত' },
  room: { en: 'Room', bn: 'ঘর' },
  garden: { en: 'Garden', bn: 'বাগান' },
  desert: { en: 'Desert', bn: 'মরুভূমি' },
  space: { en: 'Space', bn: 'মহাকাশ' },
};
export const BACKGROUND_KEYS = Object.keys(BACKGROUNDS);

const SKY = {
  day: ['#5BB8F5', '#CFEFFF'],
  evening: ['#4B357F', '#F08A5D', '#FFD27A'],
  night: ['#070B2A', '#29235E'],
};

export const groundLine = h => h * 0.74;

function rand(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function sky(c, w, h, time) {
  const g = c.createLinearGradient(0, 0, 0, h * 0.75);
  const cols = SKY[time] || SKY.day;
  cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (time === 'night') {
    const r = rand(7);
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; c.beginPath(); c.arc(r() * w, r() * h * 0.6, r() * 1.8 + 0.4, 0, 7); c.fill(); }
    c.fillStyle = '#FFF4C9'; c.beginPath(); c.arc(w * 0.8, h * 0.17, h * 0.06, 0, 7); c.fill();
    c.fillStyle = SKY.night[0]; c.beginPath(); c.arc(w * 0.8 + h * 0.025, h * 0.155, h * 0.055, 0, 7); c.fill();
  } else {
    const sx = time === 'evening' ? w * 0.25 : w * 0.82, sy = time === 'evening' ? h * 0.56 : h * 0.16;
    const sg = c.createRadialGradient(sx, sy, 0, sx, sy, h * 0.22);
    sg.addColorStop(0, 'rgba(255,240,180,0.9)'); sg.addColorStop(1, 'rgba(255,240,180,0)');
    c.fillStyle = sg; c.fillRect(0, 0, w, h);
    c.fillStyle = time === 'evening' ? '#FF9A3C' : '#FFE27A'; c.beginPath(); c.arc(sx, sy, h * 0.065, 0, 7); c.fill();
  }
}

function hills(c, w, h, col, base, amp, seed) {
  const r = rand(seed);
  c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
  c.lineTo(0, base);
  const n = 5;
  for (let i = 0; i <= n; i++) { const x = (i / n) * w; c.quadraticCurveTo(x - w / n / 2, base - amp * (0.5 + r()), x, base - amp * 0.2 * r()); }
  c.lineTo(w, h); c.closePath(); c.fill();
}

function ground(c, w, h, top, bottom) {
  const gy = groundLine(h);
  const g = c.createLinearGradient(0, gy - 20, 0, h);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  c.fillStyle = g; c.beginPath(); c.moveTo(0, gy - 6); c.quadraticCurveTo(w / 2, gy - 22, w, gy - 6); c.lineTo(w, h); c.lineTo(0, h); c.fill();
}

function tree(c, x, y, s, leaf = '#3E9B4F', trunk = '#7A4B2A') {
  c.fillStyle = trunk; c.fillRect(x - 8 * s, y - 70 * s, 16 * s, 70 * s);
  [[0, -110, 52], [-34, -86, 38], [34, -86, 38], [0, -150, 40]].forEach(([dx, dy, r], i) => {
    c.fillStyle = i % 2 ? shade(leaf, 0.08) : leaf; c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill();
  });
}
function palm(c, x, y, s) {
  c.strokeStyle = '#8A5A33'; c.lineWidth = 12 * s; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 20 * s, y - 100 * s, x + 6 * s, y - 190 * s); c.stroke();
  const tx = x + 6 * s, ty = y - 190 * s;
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI + (i / 6) * Math.PI;
    c.strokeStyle = i % 2 ? '#2F8F46' : '#3FAA57'; c.lineWidth = 14 * s;
    c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * 60 * s, ty + Math.sin(a) * 50 * s - 20 * s, tx + Math.cos(a) * 95 * s, ty + Math.sin(a) * 30 * s + 40 * s); c.stroke();
  }
}
function hut(c, x, y, s, wall = '#D9A86C') {
  c.fillStyle = wall; c.fillRect(x - 60 * s, y - 80 * s, 120 * s, 80 * s);
  c.fillStyle = '#6B3F1F'; c.fillRect(x - 16 * s, y - 50 * s, 32 * s, 50 * s);
  c.fillStyle = '#4E7A35'; c.fillRect(x + 28 * s, y - 60 * s, 20 * s, 18 * s);
  c.fillStyle = '#C8933E'; c.beginPath(); c.moveTo(x - 82 * s, y - 74 * s); c.quadraticCurveTo(x, y - 160 * s, x + 82 * s, y - 74 * s); c.quadraticCurveTo(x, y - 92 * s, x - 82 * s, y - 74 * s); c.fill();
  c.strokeStyle = '#A8762C'; c.lineWidth = 3 * s; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(x + i * 20 * s, y - 84 * s); c.lineTo(x + i * 12 * s, y - 128 * s); c.stroke(); }
}
function building(c, x, y, bw, bh, col, lit) {
  c.fillStyle = col; c.fillRect(x, y - bh, bw, bh);
  const r = rand(Math.floor(x * 7 + bh));
  for (let wy = y - bh + 16; wy < y - 30; wy += 30) for (let wx = x + 12; wx < x + bw - 20; wx += 26) {
    c.fillStyle = lit && r() > 0.35 ? '#FFD86B' : shade(col, 0.18); c.fillRect(wx, wy, 14, 18);
  }
}
function flower(c, x, y, s, col) {
  c.strokeStyle = '#3E8E41'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 30 * s); c.stroke();
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; c.fillStyle = col; c.beginPath(); c.arc(x + Math.cos(a) * 8 * s, y - 30 * s + Math.sin(a) * 8 * s, 6 * s, 0, 7); c.fill(); }
  c.fillStyle = '#FFD23F'; c.beginPath(); c.arc(x, y - 30 * s, 5 * s, 0, 7); c.fill();
}

const STATIC = {
  village(c, w, h, k, time) {
    hills(c, w, h, time === 'night' ? '#1F3B3A' : '#8CCB7E', h * 0.6, h * 0.12, 3);
    ground(c, w, h, time === 'night' ? '#2C5A3A' : '#7BC15E', time === 'night' ? '#1C3A26' : '#4E9A3C');
    const gy = groundLine(h);
    hut(c, w * 0.14, gy - 6, k, '#DDAE72'); hut(c, w * 0.88, gy - 8, k * 0.8, '#E3B983');
    palm(c, w * 0.3, gy - 8, k * 0.9); tree(c, w * 0.7, gy - 8, k * 0.8, '#3B8F4A');
    c.fillStyle = '#E2B74F'; c.beginPath(); c.ellipse(w * 0.56, gy - 10, 46 * k, 50 * k, 0, Math.PI, 0); c.fill();
  },
  city(c, w, h, k, time) {
    const lit = time !== 'day';
    for (let i = 0, x = -20; x < w; i++) { const bw = 90 * k + (i * 37 % 60) * k, bh = h * (0.25 + (i * 53 % 30) / 100); building(c, x, groundLine(h) - 30, bw, bh, time === 'night' ? '#2A2D5C' : '#8E9BC9', lit); x += bw + 8 * k; }
    for (let i = 0, x = 30; x < w; i++) { const bw = 110 * k + (i * 29 % 50) * k, bh = h * (0.16 + (i * 41 % 20) / 100); building(c, x, groundLine(h) - 10, bw, bh, time === 'night' ? '#3B3F78' : '#B8C2E6', lit); x += bw + 40 * k; }
    c.fillStyle = '#4A4E5E'; c.fillRect(0, groundLine(h) - 12, w, h);
    c.fillStyle = '#9FA3B3'; c.fillRect(0, groundLine(h) - 14, w, 10 * k);
    c.fillStyle = '#F5F5F5'; for (let x = 0; x < w; x += 90 * k) c.fillRect(x, groundLine(h) + 70 * k, 46 * k, 8 * k);
  },
  forest(c, w, h, k, time) {
    const dark = time === 'night';
    hills(c, w, h, dark ? '#16302A' : '#5FA86A', h * 0.58, h * 0.1, 11);
    for (let i = 0; i < 9; i++) tree(c, (i + 0.3) * w / 8.5, groundLine(h) - 30, k * 1.1, dark ? '#1E4D35' : '#2E7D45', '#5A3A22');
    ground(c, w, h, dark ? '#24503A' : '#5DAA4B', dark ? '#173323' : '#3C7D30');
    for (let i = 0; i < 6; i++) { c.fillStyle = dark ? '#2B5E3E' : '#3E9B4F'; c.beginPath(); c.arc(i * w / 5 + 30 * k, groundLine(h) + 4, 36 * k, Math.PI, 0); c.fill(); }
  },
  school(c, w, h, k, time) {
    hills(c, w, h, time === 'night' ? '#203A3A' : '#9AD48A', h * 0.62, h * 0.08, 5);
    ground(c, w, h, '#C9A46B', '#A9824E');
    const gy = groundLine(h) - 6, bx = w * 0.5 - 220 * k;
    c.fillStyle = '#F2D6A2'; c.fillRect(bx, gy - 200 * k, 440 * k, 200 * k);
    c.fillStyle = '#C8553D'; c.beginPath(); c.moveTo(bx - 30 * k, gy - 196 * k); c.lineTo(w * 0.5, gy - 290 * k); c.lineTo(bx + 470 * k, gy - 196 * k); c.fill();
    c.fillStyle = '#7A4B2A'; c.fillRect(w * 0.5 - 30 * k, gy - 90 * k, 60 * k, 90 * k);
    for (let i = 0; i < 4; i++) { c.fillStyle = '#8FD3F4'; c.fillRect(bx + 30 * k + i * 105 * k + (i > 1 ? 40 * k : 0), gy - 160 * k, 60 * k, 50 * k); }
    c.fillStyle = '#fff'; c.font = `700 ${22 * k}px "Baloo Da 2", Fredoka, sans-serif`; c.textAlign = 'center'; c.fillText('SCHOOL · বিদ্যালয়', w * 0.5, gy - 205 * k);
    tree(c, w * 0.1, gy, k * 0.9); tree(c, w * 0.92, gy, k);
  },
  river(c, w, h, k, time) {
    hills(c, w, h, time === 'night' ? '#1E3A3A' : '#86C77A', h * 0.5, h * 0.08, 9);
    c.fillStyle = time === 'night' ? '#2A5B3A' : '#77BE60'; c.fillRect(0, h * 0.5, w, h * 0.06);
    const g = c.createLinearGradient(0, h * 0.55, 0, h * 0.8);
    g.addColorStop(0, time === 'night' ? '#1E3F78' : '#4FA8E0'); g.addColorStop(1, time === 'night' ? '#14295A' : '#2F7FC0');
    c.fillStyle = g; c.fillRect(0, h * 0.55, w, h * 0.22);
    ground(c, w, h, time === 'night' ? '#3A5E3A' : '#8BC86C', time === 'night' ? '#244026' : '#5C9E43');
    palm(c, w * 0.08, groundLine(h), k * 0.8); palm(c, w * 0.93, groundLine(h), k * 0.7);
  },
  beach(c, w, h, k, time) {
    const g = c.createLinearGradient(0, h * 0.5, 0, h * 0.75);
    g.addColorStop(0, time === 'night' ? '#1B3570' : '#3BA7D9'); g.addColorStop(1, time === 'night' ? '#244A8A' : '#79D0EE');
    c.fillStyle = g; c.fillRect(0, h * 0.5, w, h * 0.3);
    ground(c, w, h, '#F3D9A4', '#E2BE7C');
    palm(c, w * 0.12, groundLine(h) + 10, k); palm(c, w * 0.86, groundLine(h) + 14, k * 0.85);
    c.fillStyle = '#E94F64'; c.beginPath(); c.arc(w * 0.68, groundLine(h) + 40 * k, 50 * k, Math.PI, 0); c.fill();
    c.strokeStyle = '#8A5A33'; c.lineWidth = 5 * k; c.beginPath(); c.moveTo(w * 0.68, groundLine(h) - 10 * k); c.lineTo(w * 0.68, groundLine(h) + 90 * k); c.stroke();
  },
  room(c, w, h, k, time) {
    c.fillStyle = '#F6E3C8'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#EED3AE'; for (let x = 0; x < w; x += 60 * k) c.fillRect(x, 0, 28 * k, groundLine(h));
    const wx = w * 0.62, wy = h * 0.14, ww = 220 * k, wh = 170 * k;
    c.fillStyle = time === 'night' ? '#1A1F4E' : time === 'evening' ? '#F2A65A' : '#9ED8FF'; c.fillRect(wx, wy, ww, wh);
    c.strokeStyle = '#8A5A33'; c.lineWidth = 10 * k; c.strokeRect(wx, wy, ww, wh); c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.stroke();
    c.fillStyle = '#C0563D'; c.fillRect(w * 0.16, h * 0.18, 120 * k, 90 * k); c.fillStyle = '#FFE8B0'; c.fillRect(w * 0.16 + 10 * k, h * 0.18 + 10 * k, 100 * k, 70 * k);
    c.fillStyle = '#F2994A'; c.beginPath(); c.arc(w * 0.16 + 60 * k, h * 0.18 + 45 * k, 22 * k, 0, 7); c.fill();
    c.fillStyle = '#A0673B'; c.fillRect(0, groundLine(h) - 10, w, h);
    c.fillStyle = '#8A5530'; for (let x = 0; x < w; x += 120 * k) c.fillRect(x, groundLine(h) - 10, 3 * k, h);
    c.fillStyle = '#5E8C61'; c.fillRect(w * 0.06, groundLine(h) - 70 * k, 40 * k, 60 * k); c.fillStyle = '#3E9B4F'; c.beginPath(); c.arc(w * 0.06 + 20 * k, groundLine(h) - 90 * k, 34 * k, 0, 7); c.fill();
  },
  garden(c, w, h, k, time) {
    hills(c, w, h, time === 'night' ? '#203F35' : '#A6DC8E', h * 0.6, h * 0.09, 13);
    ground(c, w, h, time === 'night' ? '#2E5E3E' : '#86CF68', time === 'night' ? '#1E3F2A' : '#56A443');
    c.fillStyle = '#F4E7D0'; for (let x = 0; x < w; x += 34 * k) { c.fillRect(x, groundLine(h) - 70 * k, 18 * k, 64 * k); c.beginPath(); c.moveTo(x, groundLine(h) - 70 * k); c.lineTo(x + 9 * k, groundLine(h) - 84 * k); c.lineTo(x + 18 * k, groundLine(h) - 70 * k); c.fill(); }
    c.fillRect(0, groundLine(h) - 52 * k, w, 8 * k);
    const cols = ['#FF6B9A', '#FFB443', '#B987FF', '#FF5A5A', '#5AC8FA'];
    for (let i = 0; i < 18; i++) flower(c, (i + 0.5) * w / 18, groundLine(h) + 30 * k + (i % 3) * 30 * k, k, cols[i % 5]);
    tree(c, w * 0.88, groundLine(h) - 10, k, '#4CAF50');
  },
  desert(c, w, h, k) {
    hills(c, w, h, '#E9B872', h * 0.62, h * 0.12, 17);
    ground(c, w, h, '#F2CC8F', '#D9A55B');
    [[0.15, 1], [0.82, 0.8]].forEach(([fx, s]) => { const x = w * fx, y = groundLine(h); c.fillStyle = '#4C9A5A'; c.fillRect(x - 14 * k * s, y - 140 * k * s, 28 * k * s, 140 * k * s); c.fillRect(x - 54 * k * s, y - 100 * k * s, 22 * k * s, 50 * k * s); c.fillRect(x - 54 * k * s, y - 60 * k * s, 50 * k * s, 18 * k * s); c.fillRect(x + 30 * k * s, y - 120 * k * s, 22 * k * s, 60 * k * s); c.fillRect(x + 4 * k * s, y - 76 * k * s, 48 * k * s, 18 * k * s); });
  },
  space(c, w, h, k) {
    c.fillStyle = '#0A0830'; c.fillRect(0, 0, w, h);
    const r = rand(23);
    for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; c.beginPath(); c.arc(r() * w, r() * h, r() * 1.6 + 0.3, 0, 7); c.fill(); }
    c.fillStyle = '#E07A5F'; c.beginPath(); c.arc(w * 0.8, h * 0.25, 70 * k, 0, 7); c.fill();
    c.strokeStyle = '#F2CC8F'; c.lineWidth = 8 * k; c.beginPath(); c.ellipse(w * 0.8, h * 0.25, 120 * k, 24 * k, -0.3, 0, 7); c.stroke();
    c.fillStyle = '#81B29A'; c.beginPath(); c.arc(w * 0.15, h * 0.2, 34 * k, 0, 7); c.fill();
    ground(c, w, h, '#B8B5C9', '#8C88A6');
    c.fillStyle = '#9F9BB8'; [[0.2, 30], [0.5, 20], [0.75, 40], [0.92, 18]].forEach(([fx, r2]) => { c.beginPath(); c.ellipse(w * fx, groundLine(h) + 60 * k, r2 * k, r2 * k * 0.35, 0, 0, 7); c.fill(); });
  },
};

const cache = new Map();
function staticLayer(bg, time, w, h) {
  const key = `${bg}|${time}|${w}|${h}`;
  if (cache.has(key)) return cache.get(key);
  const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const c = cv.getContext('2d');
  const k = Math.min(w, h) / 720;
  if (bg !== 'room' && bg !== 'space') sky(c, w, h, time);
  (STATIC[bg] || STATIC.village)(c, w, h, k, time);
  if (time === 'evening') { c.fillStyle = 'rgba(255,120,60,0.10)'; c.fillRect(0, 0, w, h); }
  if (time === 'night' && bg !== 'space') { c.fillStyle = 'rgba(10,10,50,0.28)'; c.fillRect(0, 0, w, h); }
  if (cache.size > 40) cache.clear();
  cache.set(key, cv);
  return cv;
}

function cloud(c, x, y, s, a = 0.9) {
  c.fillStyle = `rgba(255,255,255,${a})`;
  [[0, 0, 30], [28, -12, 34], [60, 0, 28], [30, 8, 30]].forEach(([dx, dy, r]) => { c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); });
}

export function drawBackground(c, bg, time, w, h, t) {
  c.drawImage(staticLayer(bg, time, w, h), 0, 0);
  const k = Math.min(w, h) / 720;
  if (bg !== 'room' && bg !== 'space') {
    for (let i = 0; i < 4; i++) {
      const sp = 12 + i * 6, x = ((i * 400 + t * sp) % (w + 300)) - 200;
      cloud(c, x, h * (0.1 + i * 0.07), k * (1.3 - i * 0.15), time === 'night' ? 0.15 : 0.85);
    }
    if (time === 'day' && bg !== 'city') for (let i = 0; i < 3; i++) {
      const x = ((t * 60 + i * 140) % (w + 200)) - 100, y = h * 0.2 + Math.sin(t * 2 + i) * 10 + i * 18;
      c.strokeStyle = '#2B2B40'; c.lineWidth = 2.5 * k; c.beginPath();
      const f = Math.sin(t * 10 + i) * 6 * k; c.moveTo(x - 10 * k, y - f); c.quadraticCurveTo(x - 4 * k, y - 6 * k, x, y); c.quadraticCurveTo(x + 4 * k, y - 6 * k, x + 10 * k, y - f); c.stroke();
    }
  }
  if (bg === 'river' || bg === 'beach') {
    const top = bg === 'river' ? h * 0.57 : h * 0.52;
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 3 * k;
    for (let row = 0; row < 4; row++) for (let x = -60; x < w + 60; x += 90 * k) {
      const xx = x + ((t * 30 + row * 40) % (90 * k)), yy = top + row * 26 * k;
      c.beginPath(); c.arc(xx, yy, 12 * k, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    }
    if (bg === 'river') {
      const bx = ((t * 25) % (w + 400)) - 200, by = h * 0.63 + Math.sin(t * 2) * 4;
      c.fillStyle = '#7A4B2A'; c.beginPath(); c.moveTo(bx - 90 * k, by); c.quadraticCurveTo(bx, by + 40 * k, bx + 90 * k, by); c.lineTo(bx + 70 * k, by + 8 * k); c.lineTo(bx - 70 * k, by + 8 * k); c.fill();
      c.fillStyle = '#E9C46A'; c.beginPath(); c.arc(bx, by - 2, 40 * k, Math.PI, 0); c.fill();
      c.strokeStyle = '#5A3A22'; c.lineWidth = 4 * k; c.beginPath(); c.moveTo(bx + 20 * k, by); c.lineTo(bx + 20 * k, by - 110 * k); c.stroke();
      c.fillStyle = '#F4F1DE'; c.beginPath(); c.moveTo(bx + 22 * k, by - 106 * k); c.quadraticCurveTo(bx + 80 * k + Math.sin(t * 2) * 6 * k, by - 70 * k, bx + 22 * k, by - 40 * k); c.fill();
    }
  }
  if (bg === 'garden' && time !== 'night') for (let i = 0; i < 4; i++) {
    const x = (w * (0.2 + i * 0.2) + Math.sin(t * 0.7 + i * 2) * 80 * k), y = h * 0.6 + Math.sin(t * 1.3 + i) * 40 * k, f = Math.abs(Math.sin(t * 12 + i)) * 12 * k + 3;
    c.fillStyle = ['#FF7AB6', '#FFC93C', '#8E7CFF', '#5AD2F4'][i]; c.beginPath(); c.ellipse(x - f / 2, y, f, 9 * k, -0.4, 0, 7); c.ellipse(x + f / 2, y, f, 9 * k, 0.4, 0, 7); c.fill();
  }
  if (time === 'night' || bg === 'space') for (let i = 0; i < 12; i++) {
    const x = (i * 197) % w, y = (i * 89) % (h * 0.55), a = (Math.sin(t * 3 + i) + 1) / 2;
    c.fillStyle = `rgba(255,255,220,${a})`; c.beginPath(); c.arc(x, y, 2.2 * k, 0, 7); c.fill();
  }
}
