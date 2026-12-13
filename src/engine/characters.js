// Original procedural cartoon characters, drawn on canvas.
// Origin is at the character's feet; base height of a human is about 300px before scaling.

export const CHARACTER_TYPES = {
  boy:      { kind: 'human', label: { en: 'Boy', bn: 'ছেলে' }, skin: '#F2C29B', hair: '#2B1B12', top: '#3B82F6', bottom: '#1F2A44', h: 0.82, hairStyle: 'short' },
  girl:     { kind: 'human', label: { en: 'Girl', bn: 'মেয়ে' }, skin: '#EDB98F', hair: '#1E120C', top: '#EC4899', bottom: '#EC4899', h: 0.8, hairStyle: 'pigtails', dress: true },
  man:      { kind: 'human', label: { en: 'Man', bn: 'লোক' }, skin: '#D9A066', hair: '#1A1A1A', top: '#10B981', bottom: '#F3EFE0', h: 1, hairStyle: 'short', mustache: true, kurta: true },
  woman:    { kind: 'human', label: { en: 'Woman', bn: 'মহিলা' }, skin: '#E3A979', hair: '#140C08', top: '#F59E0B', bottom: '#F59E0B', h: 0.96, hairStyle: 'bun', dress: true, bindi: true, saree: '#B91C1C' },
  grandpa:  { kind: 'human', label: { en: 'Grandpa', bn: 'দাদু' }, skin: '#E0AC80', hair: '#F1F1F1', top: '#F5F0E1', bottom: '#F5F0E1', h: 0.94, hairStyle: 'bald', beard: true, glasses: true, kurta: true },
  grandma:  { kind: 'human', label: { en: 'Grandma', bn: 'ঠাকুমা' }, skin: '#E6B38A', hair: '#EDEDED', top: '#FFFFFF', bottom: '#FFFFFF', h: 0.88, hairStyle: 'bun', dress: true, glasses: true, saree: '#DC2626' },
  teacher:  { kind: 'human', label: { en: 'Teacher', bn: 'শিক্ষক' }, skin: '#D6A173', hair: '#2A1A10', top: '#7C3AED', bottom: '#2D2A4A', h: 1, hairStyle: 'side', glasses: true, book: true },
  king:     { kind: 'human', label: { en: 'King', bn: 'রাজা' }, skin: '#E2AA7C', hair: '#3A2414', top: '#B91C1C', bottom: '#7F1D1D', h: 1, hairStyle: 'short', beard: true, crown: true, kurta: true },
  crow:     { kind: 'crow', label: { en: 'Crow', bn: 'কাক' }, color: '#2B2B35', h: 1.1 },
  cat:      { kind: 'quad', label: { en: 'Cat', bn: 'বিড়াল' }, color: '#F4A259', belly: '#FCE3C7', ears: 'pointy', tail: 'long', h: 0.75, stripes: true },
  dog:      { kind: 'quad', label: { en: 'Dog', bn: 'কুকুর' }, color: '#C08552', belly: '#F2D7B6', ears: 'floppy', tail: 'short', h: 0.85 },
  rabbit:   { kind: 'quad', label: { en: 'Rabbit', bn: 'খরগোশ' }, color: '#F3F0F7', belly: '#FFFFFF', ears: 'long', tail: 'puff', h: 0.85, inner: '#F4B6C2' },
  tortoise: { kind: 'tortoise', label: { en: 'Tortoise', bn: 'কচ্ছপ' }, color: '#7BAE5A', shell: '#4E7A35', h: 0.85 },
  lion:     { kind: 'quad', label: { en: 'Lion', bn: 'সিংহ' }, color: '#E8A93C', belly: '#F7D58C', ears: 'round', tail: 'tuft', h: 1.15, mane: '#A65A1E' },
  mouse:    { kind: 'quad', label: { en: 'Mouse', bn: 'ইঁদুর' }, color: '#A7A2B0', belly: '#E6E2EA', ears: 'big', tail: 'thin', h: 0.45, inner: '#F4B6C2' },
  fox:      { kind: 'quad', label: { en: 'Fox', bn: 'শিয়াল' }, color: '#E8702A', belly: '#FFF3E6', ears: 'pointy', tail: 'bushy', h: 0.85 },
  elephant: { kind: 'elephant', label: { en: 'Elephant', bn: 'হাতি' }, color: '#9AA3B5', h: 1.3 },
  monkey:   { kind: 'monkey', label: { en: 'Monkey', bn: 'বানর' }, color: '#8B5A2B', face: '#E9C29A', h: 0.95 },
};

export const CHARACTER_KEYS = Object.keys(CHARACTER_TYPES);

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(rx, 0.1), Math.max(ry, 0.1), rot, 0, Math.PI * 2); }
function fillE(c, col, x, y, rx, ry, rot) { ell(c, x, y, rx, ry, rot); c.fillStyle = col; c.fill(); }
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = v => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
}
const OUT = '#1b1530';

function eye(c, x, y, r, blink, look = 0) {
  c.save(); c.translate(x, y); c.scale(1, blink ? 0.12 : 1);
  fillE(c, '#1b1530', 0, 0, r * 0.8, r);
  if (!blink) { fillE(c, '#fff', look * r * 0.2 + r * 0.25, -r * 0.35, r * 0.32, r * 0.32); fillE(c, '#fff', -r * 0.2, r * 0.35, r * 0.14, r * 0.14); }
  c.restore();
}
function mouth(c, x, y, w, open, color = '#7a1f2b') {
  if (open > 0.08) {
    fillE(c, color, x, y + open * w * 0.25, w * 0.5, w * 0.12 + open * w * 0.42);
    fillE(c, '#ff8fa3', x, y + open * w * 0.5, w * 0.3, w * 0.1 + open * w * 0.15);
  } else {
    c.beginPath(); c.arc(x, y - w * 0.2, w * 0.45, 0.25 * Math.PI, 0.75 * Math.PI);
    c.strokeStyle = color; c.lineWidth = w * 0.13; c.lineCap = 'round'; c.stroke();
  }
}

export function animState(t, action, talking, seed = 0, level = null) {
  const tt = t + seed * 1.7;
  const blink = ((tt + seed) % 3.4) < 0.12;
  // With a real recording, the mouth follows its loudness; otherwise it flaps in a rhythm.
  const talk = !talking ? 0
    : level != null ? Math.min(1, level * 1.25) * (0.72 + 0.28 * Math.sin(tt * 19))
    : Math.max(0, Math.sin(tt * 17) * 0.55 + 0.45) * (0.65 + 0.35 * Math.sin(tt * 6.3));
  let bob = Math.sin(tt * 2.2) * 2.5, swing = 0, jump = 0, wave = 0;
  if (action === 'walk') { swing = Math.sin(tt * 8) * 0.45; bob = -Math.abs(Math.sin(tt * 8)) * 7; }
  if (action === 'jump') { const p = (tt * 1.4) % 1; jump = p < 0.5 ? -Math.sin(p * 2 * Math.PI) * 55 : 0; }
  if (action === 'wave') wave = Math.sin(tt * 9) * 0.5;
  if (talking && (level == null || level > 0.08)) bob += Math.sin(tt * 8) * 1.5;
  return { blink, talk, bob, swing, jump, wave, action, t: tt };
}

// ---------------- humans ----------------
function drawHuman(c, d, a, colors) {
  const top = colors?.top || d.top, bottom = colors?.bottom || d.bottom, hair = colors?.hair || d.hair, skin = d.skin;
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.translate(0, a.bob + a.jump);
  // legs
  const legY = -80;
  [[-16, a.swing], [16, -a.swing]].forEach(([lx, ang]) => {
    c.save(); c.translate(lx, legY); c.rotate(ang);
    rr(c, -11, 0, 22, 76, 10); c.fillStyle = d.dress ? skin : shade(bottom, -0.05); c.fill();
    rr(c, -14, 66, 32, 14, 7); c.fillStyle = '#3a2a22'; c.fill();
    c.restore();
  });
  // body
  c.save();
  if (d.dress) {
    c.beginPath(); c.moveTo(-34, -175); c.lineTo(34, -175); c.lineTo(58, -60); c.quadraticCurveTo(0, -48, -58, -60); c.closePath();
    c.fillStyle = top; c.fill();
    if (d.saree) {
      c.beginPath(); c.moveTo(-56, -64); c.quadraticCurveTo(0, -52, 56, -64); c.lineTo(58, -60); c.quadraticCurveTo(0, -44, -58, -60); c.closePath(); c.fillStyle = d.saree; c.fill();
      c.beginPath(); c.moveTo(30, -175); c.quadraticCurveTo(-10, -130, -50, -80); c.lineTo(-38, -76); c.quadraticCurveTo(0, -125, 40, -170); c.closePath(); c.fillStyle = d.saree; c.fill();
    }
  } else {
    const len = d.kurta ? 118 : 98;
    rr(c, -38, -178, 76, len, 22); c.fillStyle = top; c.fill();
    if (!d.kurta) { rr(c, -36, -96, 72, 22, 8); c.fillStyle = bottom; c.fill(); }
    c.beginPath(); c.moveTo(0, -172); c.lineTo(0, d.kurta ? -110 : -110); c.strokeStyle = shade(top, -0.15); c.lineWidth = 3; c.stroke();
    [-150, -132].forEach(y => fillE(c, shade(top, -0.25), 0, y, 3, 3));
  }
  c.restore();
  // arms
  const armL = d.book ? -0.9 : -0.15 - a.swing * 0.6, armR = a.wave ? -2.5 + a.wave : 0.15 + a.swing * 0.6 + (a.talk > 0.5 ? -0.25 : 0);
  [[-38, armL, 1], [38, armR, -1]].forEach(([ax, ang]) => {
    c.save(); c.translate(ax, -165); c.rotate(ang);
    rr(c, -10, 0, 20, 72, 10); c.fillStyle = d.dress ? skin : top; c.fill();
    fillE(c, skin, 0, 74, 11, 11);
    c.restore();
  });
  if (d.book) { c.save(); c.translate(-30, -120); c.rotate(-0.2); rr(c, -26, -18, 44, 34, 4); c.fillStyle = '#F2C14E'; c.fill(); c.fillStyle = '#fff'; c.fillRect(-22, -14, 36, 26); c.restore(); }
  // neck + head
  rr(c, -10, -192, 20, 20, 6); c.fillStyle = shade(skin, -0.06); c.fill();
  const hy = -240;
  c.save(); c.translate(0, hy); c.rotate(Math.sin(a.t * 1.3) * 0.04 + (a.talk ? Math.sin(a.t * 5) * 0.03 : 0));
  if (d.hairStyle === 'pigtails') { fillE(c, hair, -58, 6, 16, 26, 0.3); fillE(c, hair, 58, 6, 16, 26, -0.3); fillE(c, '#F472B6', -46, -10, 7, 7); fillE(c, '#F472B6', 46, -10, 7, 7); }
  if (d.hairStyle === 'bun') fillE(c, hair, 0, -60, 24, 20);
  fillE(c, skin, -52, 6, 10, 13); fillE(c, skin, 52, 6, 10, 13);
  fillE(c, skin, 0, 0, 54, 56);
  // hair caps
  c.fillStyle = hair; c.beginPath();
  if (d.hairStyle === 'bald') { fillE(c, hair, -48, -6, 10, 18); fillE(c, hair, 48, -6, 10, 18); }
  else if (d.hairStyle === 'side') { c.moveTo(-56, 4); c.quadraticCurveTo(-60, -66, 10, -58); c.quadraticCurveTo(60, -52, 56, 0); c.quadraticCurveTo(30, -34, -20, -26); c.quadraticCurveTo(-40, -20, -56, 4); c.fill(); }
  else { c.moveTo(-56, 6); c.quadraticCurveTo(-62, -62, 0, -60); c.quadraticCurveTo(62, -62, 56, 6); c.quadraticCurveTo(46, -26, 20, -30); c.quadraticCurveTo(0, -16, -18, -30); c.quadraticCurveTo(-46, -26, -56, 6); c.fill(); }
  if (d.hairStyle === 'pigtails' || d.hairStyle === 'bun') { c.beginPath(); c.moveTo(-56, 14); c.quadraticCurveTo(-60, -62, 0, -60); c.quadraticCurveTo(60, -62, 56, 14); c.quadraticCurveTo(40, -30, 0, -32); c.quadraticCurveTo(-40, -30, -56, 14); c.fillStyle = hair; c.fill(); }
  // face
  eye(c, -19, 2, 8, a.blink, 0.6); eye(c, 21, 2, 8, a.blink, 0.6);
  c.strokeStyle = shade(hair === '#F1F1F1' || hair === '#EDEDED' ? '#9a9a9a' : hair, 0); c.lineWidth = 4;
  c.beginPath(); c.moveTo(-28, -16); c.lineTo(-12, -18); c.moveTo(12, -18); c.lineTo(30, -16); c.stroke();
  fillE(c, 'rgba(255,110,120,0.35)', -32, 20, 10, 6); fillE(c, 'rgba(255,110,120,0.35)', 34, 20, 10, 6);
  fillE(c, shade(skin, -0.1), 4, 14, 5, 4);
  if (d.beard) { c.beginPath(); c.moveTo(-40, 18); c.quadraticCurveTo(0, 90, 40, 18); c.quadraticCurveTo(0, 46, -40, 18); c.fillStyle = d.hairStyle === 'bald' ? '#F5F5F5' : hair; c.fill(); }
  mouth(c, 2, 32, 22, a.talk);
  if (d.mustache || d.beard) { c.beginPath(); c.moveTo(-18, 26); c.quadraticCurveTo(2, 14, 22, 26); c.quadraticCurveTo(2, 22, -18, 26); c.fillStyle = d.hairStyle === 'bald' ? '#F5F5F5' : hair; c.lineWidth = 6; c.strokeStyle = c.fillStyle; c.stroke(); }
  if (d.bindi) fillE(c, '#DC2626', 1, -24, 4, 4);
  if (d.glasses) { c.strokeStyle = '#3a2a22'; c.lineWidth = 3; ell(c, -19, 2, 14, 12); c.stroke(); ell(c, 21, 2, 14, 12); c.stroke(); c.beginPath(); c.moveTo(-5, 0); c.lineTo(7, 0); c.stroke(); }
  if (d.crown) { c.beginPath(); c.moveTo(-38, -46); c.lineTo(-40, -86); c.lineTo(-20, -66); c.lineTo(0, -94); c.lineTo(20, -66); c.lineTo(40, -86); c.lineTo(38, -46); c.closePath(); c.fillStyle = '#F5C542'; c.fill(); c.strokeStyle = '#B7841A'; c.lineWidth = 3; c.stroke(); fillE(c, '#DC2626', 0, -62, 6, 6); }
  c.restore();
}

// ---------------- animals ----------------
function drawQuad(c, d, a, colors) {
  const col = colors?.top || d.color, belly = d.belly;
  c.translate(0, a.bob + a.jump);
  const legs = [[-40, a.swing], [-20, -a.swing], [26, -a.swing], [46, a.swing]];
  legs.forEach(([lx, ang]) => { c.save(); c.translate(lx, -44); c.rotate(ang * 0.8); rr(c, -9, 0, 18, 46, 9); c.fillStyle = shade(col, -0.08); c.fill(); fillE(c, shade(col, -0.18), 0, 44, 11, 6); c.restore(); });
  // tail
  c.save(); c.translate(-62, -78); c.rotate(-0.6 + Math.sin(a.t * 4) * 0.25);
  if (d.tail === 'long' || d.tail === 'thin') { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-30, -20, -24, -60); c.strokeStyle = d.tail === 'thin' ? '#E7A1B0' : col; c.lineWidth = d.tail === 'thin' ? 5 : 12; c.lineCap = 'round'; c.stroke(); }
  else if (d.tail === 'bushy') { fillE(c, col, -22, -26, 20, 40, -0.5); fillE(c, '#FFF3E6', -34, -56, 11, 14, -0.5); }
  else if (d.tail === 'puff') fillE(c, '#fff', -4, 0, 14, 14);
  else if (d.tail === 'tuft') { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-26, -10, -30, -50); c.strokeStyle = col; c.lineWidth = 8; c.stroke(); fillE(c, d.mane, -30, -54, 10, 12); }
  else fillE(c, col, -6, -10, 9, 16, -0.4);
  c.restore();
  fillE(c, col, 0, -76, 70, 42);
  fillE(c, belly, 6, -62, 46, 22);
  if (d.stripes) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-30 + i * 18, -116); c.quadraticCurveTo(-26 + i * 18, -100, -32 + i * 18, -88); c.strokeStyle = shade(col, -0.2); c.lineWidth = 5; c.stroke(); }
  // head
  c.save(); c.translate(62, -120); c.rotate(Math.sin(a.t * 1.6) * 0.05);
  if (d.mane) { for (let i = 0; i < 12; i++) { const ang = (i / 12) * Math.PI * 2; fillE(c, d.mane, Math.cos(ang) * 46, Math.sin(ang) * 46, 22, 22); } }
  if (d.ears === 'pointy') { [[-26, -0.3], [26, 0.3]].forEach(([ex, r]) => { c.save(); c.translate(ex, -34); c.rotate(r); c.beginPath(); c.moveTo(-16, 10); c.lineTo(0, -30); c.lineTo(16, 10); c.closePath(); c.fillStyle = col; c.fill(); c.beginPath(); c.moveTo(-8, 6); c.lineTo(0, -16); c.lineTo(8, 6); c.fillStyle = '#F6B5A8'; c.fill(); c.restore(); }); }
  if (d.ears === 'long') { [[-16, -0.15], [18, 0.2]].forEach(([ex, r]) => { c.save(); c.translate(ex, -40); c.rotate(r + Math.sin(a.t * 2) * 0.06); fillE(c, col, 0, -36, 13, 42); fillE(c, d.inner, 0, -34, 6, 32); c.restore(); }); }
  if (d.ears === 'big') { fillE(c, col, -30, -30, 24, 24); fillE(c, col, 30, -30, 24, 24); fillE(c, d.inner, -30, -30, 14, 14); fillE(c, d.inner, 30, -30, 14, 14); }
  if (d.ears === 'round') { fillE(c, col, -30, -34, 14, 14); fillE(c, col, 30, -34, 14, 14); }
  fillE(c, col, 0, 0, 46, 42);
  if (d.ears === 'floppy') { fillE(c, shade(col, -0.2), -40, 4, 14, 28, 0.3); fillE(c, shade(col, -0.2), 40, 4, 14, 28, -0.3); }
  fillE(c, belly, 8, 16, 28, 20);
  eye(c, -12, -6, 7, a.blink, 0.7); eye(c, 20, -6, 7, a.blink, 0.7);
  fillE(c, '#3a2230', 12, 8, 8, 6);
  mouth(c, 12, 22, 16, a.talk);
  if (d.ears !== 'long') { c.strokeStyle = 'rgba(40,30,50,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(30, 12); c.lineTo(52, 6); c.moveTo(30, 16); c.lineTo(52, 18); c.stroke(); }
  c.restore();
}

function drawCrow(c, d, a, colors) {
  const col = colors?.top || d.color;
  const fly = a.action === 'jump' || a.action === 'walk';
  c.translate(0, a.bob + a.jump);
  c.strokeStyle = '#E0A526'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-8, -30); c.lineTo(-12, 0); c.moveTo(8, -30); c.lineTo(10, 0); c.stroke();
  c.beginPath(); c.moveTo(-50, -60); c.lineTo(-90, -70); c.lineTo(-86, -48); c.closePath(); c.fillStyle = shade(col, -0.05); c.fill();
  fillE(c, col, -6, -62, 52, 36, -0.15);
  fillE(c, '#4A4A5E', 0, -56, 30, 18, -0.15);
  c.save(); c.translate(-10, -70); c.rotate(fly ? -0.8 + Math.sin(a.t * 14) * 0.7 : 0.2 + a.wave);
  fillE(c, shade(col, 0.08), -10, 0, 40, 18, 0.3); c.restore();
  c.save(); c.translate(36, -104);
  fillE(c, col, 0, 0, 32, 30);
  c.beginPath(); c.moveTo(24, -6 - a.talk * 4); c.lineTo(66, 2); c.lineTo(24, 4); c.closePath(); c.fillStyle = '#F2B233'; c.fill();
  c.beginPath(); c.moveTo(24, 6); c.lineTo(58, 8 + a.talk * 10); c.lineTo(24, 14 + a.talk * 4); c.closePath(); c.fillStyle = '#D9961F'; c.fill();
  fillE(c, '#fff', 8, -8, 11, 12); eye(c, 10, -8, 6, a.blink, 0.8);
  c.restore();
}

function drawTortoise(c, d, a, colors) {
  const col = d.color, shell = colors?.top || d.shell;
  c.translate(0, a.bob * 0.5 + a.jump * 0.4);
  [[-40, a.swing], [-10, -a.swing], [22, -a.swing], [50, a.swing]].forEach(([lx, ang]) => { c.save(); c.translate(lx, -30); c.rotate(ang * 0.5); rr(c, -11, 0, 22, 30, 10); c.fillStyle = col; c.fill(); c.restore(); });
  c.save(); c.translate(72, -64 + Math.sin(a.t * 2) * 3);
  fillE(c, col, 0, 0, 30, 26);
  eye(c, 6, -6, 6, a.blink, 0.8); mouth(c, 16, 10, 12, a.talk, '#2f4a1f'); fillE(c, 'rgba(255,120,120,0.35)', 18, 6, 6, 4);
  c.restore();
  c.beginPath(); c.ellipse(0, -40, 76, 64, 0, Math.PI, 0); c.fillStyle = shell; c.fill();
  rr(c, -80, -44, 160, 16, 8); c.fillStyle = shade(shell, 0.15); c.fill();
  c.strokeStyle = shade(shell, -0.2); c.lineWidth = 4;
  [[-30, -72], [14, -80], [44, -60], [-56, -56], [-8, -52]].forEach(([x, y]) => { c.beginPath(); for (let i = 0; i < 6; i++) { const ang = i / 6 * Math.PI * 2; c.lineTo(x + Math.cos(ang) * 16, y + Math.sin(ang) * 14); } c.closePath(); c.stroke(); });
}

function drawElephant(c, d, a, colors) {
  const col = colors?.top || d.color;
  c.translate(0, a.bob + a.jump * 0.5);
  [[-48, a.swing], [-18, -a.swing], [28, -a.swing], [56, a.swing]].forEach(([lx, ang]) => { c.save(); c.translate(lx, -70); c.rotate(ang * 0.5); rr(c, -17, 0, 34, 72, 14); c.fillStyle = shade(col, -0.06); c.fill(); c.restore(); });
  c.beginPath(); c.moveTo(-88, -120); c.quadraticCurveTo(-110, -100, -100, -80); c.strokeStyle = col; c.lineWidth = 6; c.stroke();
  fillE(c, col, 0, -120, 96, 66);
  c.save(); c.translate(84, -168);
  fillE(c, shade(col, -0.1), -30, 4, 40, 50, 0.2);
  fillE(c, col, 0, 0, 56, 52);
  c.beginPath(); c.moveTo(36, 18); c.quadraticCurveTo(70 + Math.sin(a.t * 2) * 10, 70, 50 + Math.sin(a.t * 2.4) * 16, 120); c.strokeStyle = col; c.lineWidth = 24; c.lineCap = 'round'; c.stroke();
  c.beginPath(); c.moveTo(30, 30); c.quadraticCurveTo(46, 44, 60, 40); c.strokeStyle = '#FFF8E7'; c.lineWidth = 8; c.stroke();
  eye(c, 18, -10, 7, a.blink, 0.6); fillE(c, 'rgba(255,120,140,0.35)', 30, 12, 9, 6);
  mouth(c, 18, 34, 14, a.talk);
  c.restore();
}

function drawMonkey(c, d, a, colors) {
  const col = colors?.top || d.color, face = d.face;
  c.translate(0, a.bob + a.jump);
  c.save(); c.translate(-30, -70); c.rotate(Math.sin(a.t * 3) * 0.2);
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-60, 10, -70, -70, -30, -80); c.strokeStyle = col; c.lineWidth = 9; c.lineCap = 'round'; c.stroke(); c.restore();
  [[-16, a.swing], [16, -a.swing]].forEach(([lx, ang]) => { c.save(); c.translate(lx, -50); c.rotate(ang); rr(c, -9, 0, 18, 50, 9); c.fillStyle = col; c.fill(); c.restore(); });
  fillE(c, col, 0, -90, 40, 48); fillE(c, face, 0, -82, 24, 30);
  [[-36, -0.3 - a.swing * 0.5], [36, a.wave ? -2.6 + a.wave : 0.3 + a.swing * 0.5]].forEach(([ax, ang]) => { c.save(); c.translate(ax, -118); c.rotate(ang); rr(c, -8, 0, 16, 58, 8); c.fillStyle = col; c.fill(); fillE(c, face, 0, 60, 9, 9); c.restore(); });
  c.save(); c.translate(0, -170);
  fillE(c, col, -42, 0, 16, 16); fillE(c, col, 42, 0, 16, 16); fillE(c, face, -42, 0, 9, 9); fillE(c, face, 42, 0, 9, 9);
  fillE(c, col, 0, -4, 42, 40);
  c.beginPath(); c.ellipse(0, 6, 30, 28, 0, 0, Math.PI * 2); c.fillStyle = face; c.fill();
  fillE(c, face, -12, -12, 14, 14); fillE(c, face, 12, -12, 14, 14);
  eye(c, -12, -10, 6, a.blink, 0.5); eye(c, 12, -10, 6, a.blink, 0.5);
  fillE(c, shade(face, -0.25), -4, 6, 2, 2); fillE(c, shade(face, -0.25), 4, 6, 2, 2);
  mouth(c, 0, 18, 18, a.talk);
  c.restore();
}

const DRAWERS = { human: drawHuman, quad: drawQuad, crow: drawCrow, tortoise: drawTortoise, elephant: drawElephant, monkey: drawMonkey };

// Draw one character. x,y = feet position in canvas pixels. size = pixels for a full-height human.
export function drawCharacter(c, type, x, y, size, opts = {}) {
  const d = CHARACTER_TYPES[type] || CHARACTER_TYPES.boy;
  const { t = 0, action = 'idle', talking = false, level = null, facing = 1, colors, seed = 0, appear = 1 } = opts;
  const a = animState(t, action, talking, seed, level);
  const s = (size / 300) * d.h;
  c.save();
  // soft ground shadow
  c.fillStyle = 'rgba(20,10,40,0.22)'; c.beginPath(); c.ellipse(x, y + 2, 70 * s * (d.kind === 'human' ? 0.8 : 1.3) * (1 + a.jump / 200), 12 * s, 0, 0, Math.PI * 2); c.fill();
  c.translate(x, y);
  const pop = appear < 1 ? easeBack(appear) : 1;
  c.scale(s * facing * pop, s * pop);
  DRAWERS[d.kind](c, d, a, colors);
  c.restore();
}

function easeBack(p) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); }
export { shade, rr, ell, OUT };
