'use strict';
// ───────── 그림: 외부 이미지 없이 캔버스로 직접 그린다. 빛은 항상 왼쪽 위에서 온다. ─────────
const OUT = '#1c1a24', TAU = Math.PI * 2, K = .7; // K: 바닥을 비스듬히 내려다보는 세로 비율
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise(x, y, s = 0) { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(hash(a, b, s), hash(a + 1, b, s), u), lerp(hash(a, b + 1, s), hash(a + 1, b + 1, s), u), v); }
const RGB = {}; function rgb(h) { return RGB[h] || (RGB[h] = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16))); }
const SH = {}; function shade(h, k) { const key = h + k; if (SH[key]) return SH[key]; const c = rgb(h).map(v => Math.round(clamp(k < 0 ? v * (1 + k) : v + (255 - v) * k, 0, 255))); return SH[key] = '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); }

// 음영 있는 면: 어두운 색으로 채운 뒤 밝은 면을 왼쪽 위로 밀어 겹친다
function vol(c, col, fn, d = 4, lw = 2) {
  c.beginPath(); fn(); c.fillStyle = shade(col, -.28); c.fill(); c.save(); c.clip(); c.translate(-d, -d * .8); c.beginPath(); fn(); c.fillStyle = col; c.fill(); c.restore();
  if (lw) { c.beginPath(); fn(); c.strokeStyle = OUT; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}
const E = (c, x, y, rx, ry, r = 0) => c.ellipse(x, y, Math.abs(rx), Math.abs(ry), r, 0, TAU);
const PL = (c, p) => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
const RR = (c, x, y, w, h, r) => c.roundRect(x, y, w, h, r);
function dot(c, x, y, r, col) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill(); }
function ln(c, col, w, p) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); }
const limb = (c, col, w, p) => { ln(c, OUT, w + 3.5, p); ln(c, col, w, p); };

function weapon(c, w, col, o) {
  const st = '#e9eef3';
  if (w === 'sword') { vol(c, col, () => PL(c, [-3, -6, 3, -6, 3, -36, 0, -42, -3, -36]), 2, 1.8); vol(c, '#d8b050', () => RR(c, -7, -8, 14, 4, 2), 1, 1.5); }
  else if (w === 'great') { vol(c, col, () => PL(c, [-5, -8, 5, -8, 7, -46, 0, -58, -7, -46]), 3, 2); ln(c, shade(col, -.35), 1.5, [0, -12, 0, -48]); vol(c, '#d8b050', () => RR(c, -11, -11, 22, 5, 2), 1, 1.6); limb(c, '#5a3a2a', 3, [0, -4, 0, 6]); }
  else if (w === 'dagger' || w === 'dual') { vol(c, col, () => PL(c, [-2.6, -4, 2.6, -4, 3, -18, 0, -26, -3, -18]), 1.5, 1.6); ln(c, OUT, 3, [-4, -4, 4, -4]); }
  else if (w === 'mace') { limb(c, '#7a5a3a', 3.5, [0, 6, 0, -24]); vol(c, col, () => RR(c, -11, -40, 22, 17, 4), 3, 2); ln(c, st, 1.5, [-7, -36, 5, -36]); }
  else if (w === 'club') { limb(c, col, 5, [0, 4, 0, -14]); vol(c, col, () => E(c, 0, -22, 7, 11), 3, 1.8); }
  else if (w === 'axe') { limb(c, '#7a5a3a', 3.5, [0, 8, 0, -34]); vol(c, col, () => { c.moveTo(0, -36); c.quadraticCurveTo(18, -44, 17, -22); c.quadraticCurveTo(8, -24, 0, -20); c.closePath(); }, 3, 2); }
  else if (w === 'spear') { limb(c, '#8a6238', 3, [0, 22, 0, -40]); vol(c, col, () => PL(c, [-5, -38, 0, -56, 5, -38]), 2, 1.8); }
  else if (w === 'fork') { limb(c, col, 3, [0, 20, 0, -34]); limb(c, '#9aa0a8', 2, [-7, -46, -7, -36, 7, -36, 7, -46]); limb(c, '#9aa0a8', 2, [0, -36, 0, -48]); }
  else if (w === 'staff') { limb(c, col, 3.5, [0, 22, 0, -36]); const g = o.gem || o.trim; c.globalAlpha *= .35; dot(c, 0, -44, 14, g); c.globalAlpha /= .35; vol(c, g, () => E(c, 0, -44, 7.5, 8.5), 2.5, 2); dot(c, -2.5, -47, 2, '#fff'); }
  else if (w === 'scythe') { limb(c, '#4a3a34', 3.5, [0, 24, 0, -44]); vol(c, col, () => { c.moveTo(-3, -46); c.quadraticCurveTo(24, -58, 34, -28); c.quadraticCurveTo(20, -42, -3, -38); c.closePath(); }, 3, 2); }
  else if (w === 'bow') { c.strokeStyle = OUT; c.lineWidth = 6.5; c.beginPath(); c.arc(-9, -4, 23, -1.25, 1.25); c.stroke(); c.strokeStyle = col; c.lineWidth = 3.5; c.stroke(); ln(c, '#f4efe0', 1.2, [-2, -25.5, -2 - (o._pull || 0) * 9, -4, -2, 17.5]); }
}
// 사람형. a: {w 걷기위상, mv 걷는중, at 공격 0~1 또는 -1, back 뒷모습}
function human(c, o, a) {
  const ph = a.w || 0, sw = a.mv ? Math.sin(ph) : 0, bob = a.mv ? Math.abs(Math.cos(ph)) * 2.5 : Math.sin((a.t || 0) * 2.4) * 1.1, at = a.at >= 0 ? a.at : -1, leg = o.leg || shade(o.top, -.4);
  if (o.cape) vol(c, o.cape, () => { c.moveTo(-10, -34 - bob); c.quadraticCurveTo(-20 - sw * 3, -18, -17 - (a.mv ? 9 : 2), -3 + sw * 2); c.lineTo(8, -4); c.lineTo(10, -34 - bob); c.closePath(); }, 4);
  if (o.tail) limb(c, o.sk, 5, [-6, -12, -20, -6, -28, -14 + sw * 3]);
  const back = () => { c.save(); c.translate(-11, -25 - bob); c.rotate(-.35 + sw * .5); limb(c, shade(o.top, -.15), 7, [0, 0, -3, 11]); dot(c, -3, 13, 4, o.sk); if (o.w === 'dual') { c.translate(-3, 13); c.rotate(at >= 0 ? 2 - at * 2.6 : .7); weapon(c, 'dual', o.wc, o); } if (o.shield) { c.translate(-2, 8); vol(c, o.shield, () => { c.moveTo(-11, -13); c.lineTo(11, -13); c.quadraticCurveTo(12, 6, 0, 15); c.quadraticCurveTo(-12, 6, -11, -13); }, 4); ln(c, o.trim, 2.6, [0, -9, 0, 9]); ln(c, o.trim, 2.6, [-6, -3, 6, -3]); } c.restore(); };
  if (!o.shield) back();
  if (o.robe) vol(c, shade(o.top, -.1), () => { c.moveTo(-9, -20 - bob); c.quadraticCurveTo(-16, -8, -15 + sw * 2, -1); c.quadraticCurveTo(0, 4, 15 + sw * 2, -1); c.quadraticCurveTo(15, -8, 9, -20 - bob); c.closePath(); }, 5);
  else { limb(c, leg, 7.5, [-5, -13, -5 + sw * 6, -3 - Math.max(0, sw) * 2]); limb(c, leg, 7.5, [5, -13, 5 - sw * 6, -3 - Math.max(0, -sw) * 2]); vol(c, shade(leg, -.35), () => E(c, -4 + sw * 6, -2 - Math.max(0, sw) * 2, 6, 3.6), 1.5, 1.8); vol(c, shade(leg, -.35), () => E(c, 7 - sw * 6, -2 - Math.max(0, -sw) * 2, 6, 3.6), 1.5, 1.8); }
  c.save(); c.translate(0, -bob);
  vol(c, o.top, () => { c.moveTo(-11, -33); c.quadraticCurveTo(0, -38, 11, -33); c.lineTo(10, -13); c.quadraticCurveTo(0, -9, -10, -13); c.closePath(); }, 5);
  ln(c, o.trim, 3, [-9, -17, 9, -17]); if (!a.back) { ln(c, o.trim, 2, [0, -33, 0, -20]); dot(c, 0, -17, 2.2, shade(o.trim, .5)); }
  vol(c, o.trim, () => E(c, -10.5, -32, 5.5, 4.5), 2, 1.8); vol(c, o.trim, () => E(c, 10.5, -32, 5.5, 4.5), 2, 1.8);
  // 머리
  c.save(); c.translate(1, -47); if (at >= 0) c.rotate(Math.sin(at * Math.PI) * .12);
  const hc = o.hc || o.trim, h = o.h;
  if (o.hr && h !== 'helm') { vol(c, o.hr, () => E(c, -2, 0, 15, 15.5), 4); if (!o.beard) vol(c, o.hr, () => { c.moveTo(-14, 0); c.quadraticCurveTo(-18, 12, -11, 16); c.lineTo(-4, 8); c.closePath(); }, 3, 1.8); }
  if (o.ear) { vol(c, o.sk, () => PL(c, [-11, -1, -23, -7, -12, 6]), 2, 1.8); vol(c, o.sk, () => PL(c, [12, -1, 23, -7, 13, 6]), 2, 1.8); }
  vol(c, o.sk, () => h === 'skull' ? (c.moveTo(-13, -2), c.bezierCurveTo(-14, -19, 15, -19, 14, -2), c.quadraticCurveTo(14, 6, 9, 7), c.lineTo(8, 13), c.lineTo(-6, 13), c.lineTo(-7, 7), c.quadraticCurveTo(-13, 6, -13, -2)) : E(c, 0, 0, 13.5, 13), 4);
  if (!a.back) {
    if (h === 'skull') { for (const x of [-4, 6.5]) { c.beginPath(); E(c, x, 0, 4, 4.8); c.fillStyle = OUT; c.fill(); dot(c, x + .5, .5, 1.7, o.eye || '#d84a3a'); } ln(c, OUT, 1.2, [-3, 8, -3, 12]); ln(c, OUT, 1.2, [1, 8, 1, 12]); ln(c, OUT, 1.2, [5, 8, 5, 12]); }
    else {
      for (const x of [-3.5, 7]) { c.beginPath(); E(c, x, 1.5, 2.5, 3.6); c.fillStyle = o.eye || '#2a2230'; c.fill(); dot(c, x - .7, .2, 1, '#fff'); }
      ln(c, shade(o.hr || o.sk, -.45), 1.7, [-6.5, -4, -1.5, -3.6]); ln(c, shade(o.hr || o.sk, -.45), 1.7, [4.5, -3.6, 9.5, -4]);
      if (o.beard) vol(c, o.bc || o.hr, () => { c.moveTo(-10, 4); c.quadraticCurveTo(2, 8, 13, 4); c.quadraticCurveTo(11, 20, 2, 23); c.quadraticCurveTo(-8, 19, -10, 4); }, 3, 1.8); else ln(c, '#8a4a3a', 1.4, [0, 8, 4, 8]);
    }
  }
  const bang = () => vol(c, o.hr, () => { c.moveTo(-14, 1); c.bezierCurveTo(-17, -20, 17, -21, 14, 0); c.quadraticCurveTo(11, -7, 7, -8); c.lineTo(4, -4); c.lineTo(0, -9); c.lineTo(-6, -4); c.quadraticCurveTo(-12, -6, -14, 1); }, 3, 1.8);
  if (o.hr && h !== 'helm' && h !== 'turban') bang();
  if (h === 'band') { ln(c, OUT, 5.5, [-13, -5, 0, -8, 13, -5]); ln(c, hc, 3, [-13, -5, 0, -8, 13, -5]); limb(c, hc, 2.5, [-13, -5, -21, -2 + sw * 2]); }
  if (h === 'helm') { vol(c, hc, () => { c.moveTo(-15, 3); c.bezierCurveTo(-18, -21, 18, -21, 15, 3); c.lineTo(10, 1); c.lineTo(9, -5); c.lineTo(-7, -5); c.lineTo(-9, 2); c.closePath(); }, 4); ln(c, o.trim, 2.6, [1, -16, 1, -6]); vol(c, o.cape || '#b0463a', () => { c.moveTo(-2, -15); c.quadraticCurveTo(-2, -29, -20, -21); c.quadraticCurveTo(-13, -17, -10, -12); c.closePath(); }, 3, 1.8); }
  if (h === 'hood') vol(c, hc, () => { c.moveTo(-16, 10); c.bezierCurveTo(-22, -22, 14, -28, 16, 4); c.quadraticCurveTo(12, -9, 1, -9); c.quadraticCurveTo(-10, -8, -11, 8); c.closePath(); }, 4);
  if (h === 'mask') { vol(c, hc, () => { c.moveTo(-13, 4); c.lineTo(13, 4); c.quadraticCurveTo(12, 14, 1, 14); c.quadraticCurveTo(-10, 13, -13, 4); }, 3, 1.8); limb(c, hc, 3, [-13, 6, -23, 9 + sw * 3]); }
  if (h === 'witch') { vol(c, hc, () => E(c, 0, -7, 22, 6.5), 3); vol(c, hc, () => { c.moveTo(-12, -8); c.quadraticCurveTo(-6, -26, -15, -36); c.quadraticCurveTo(8, -30, 13, -8); c.quadraticCurveTo(0, -4, -12, -8); }, 4); ln(c, o.trim, 3, [-11, -10, 0, -7.5, 12, -10]); }
  if (h === 'straw') { vol(c, '#e2c670', () => E(c, 0, -7, 21, 6.5), 3); vol(c, '#e2c670', () => { c.moveTo(-11, -8); c.quadraticCurveTo(-9, -21, 1, -21); c.quadraticCurveTo(11, -20, 12, -8); c.closePath(); }, 3); ln(c, '#a8453a', 2.6, [-10, -10, 11, -10]); }
  if (h === 'pirate') { vol(c, hc, () => { c.moveTo(-20, -6); c.quadraticCurveTo(-8, -12, -6, -20); c.quadraticCurveTo(8, -26, 10, -13); c.lineTo(20, -6); c.quadraticCurveTo(0, -2, -20, -6); }, 4); dot(c, 1, -12, 2.6, '#fff'); }
  if (h === 'turban') { vol(c, hc, () => E(c, 0, -9, 16, 9.5), 4); ln(c, shade(hc, -.3), 1.4, [-13, -7, 6, -16]); dot(c, 3, -8, 2.8, o.trim); }
  if (h === 'wrap') { ln(c, '#a8986a', 1.4, [-12, -5, 12, -8]); ln(c, '#a8986a', 1.4, [-12, 6, 12, 5]); limb(c, hc, 2.5, [-12, 4, -22, 9 + sw * 3]); }
  if (h === 'horn') { for (const s of [-1, 1]) vol(c, '#e8dcc0', () => { c.moveTo(s * 9, -9); c.quadraticCurveTo(s * 21, -11, s * 19, -25); c.quadraticCurveTo(s * 12, -18, s * 5, -13); c.closePath(); }, 2, 1.8); vol(c, hc, () => { c.moveTo(-14, -2); c.bezierCurveTo(-16, -19, 16, -19, 14, -2); c.quadraticCurveTo(0, -9, -14, -2); }, 3, 1.8); }
  if (h === 'fur') { vol(c, '#7a8ea8', () => { c.moveTo(-14, -4); c.bezierCurveTo(-15, -23, 15, -23, 14, -4); c.closePath(); }, 3); vol(c, hc, () => RR(c, -16, -9, 32, 8, 4), 2, 1.8); dot(c, 0, -20, 5, hc); }
  if (o.cr) crown(c, 0, -13, 1);
  c.restore();
  if (o.shield) back();
  // 무기 든 팔
  c.save(); c.translate(11, -26); let r = .25 - sw * .35; o._pull = 0;
  const bow = o.w === 'bow';
  if (at >= 0) { if (bow) { r = -1.2; o._pull = at < .4 ? at / .4 : 0; } else if (o.w === 'spear' || o.w === 'fork') r = lerp(-.4, -1.25, Math.sin(at * Math.PI)); else r = at < .35 ? lerp(.25, -2.5, at / .35) : lerp(-2.5, .75, Math.min(1, (at - .35) / .35)); }
  c.rotate(r); limb(c, o.top, 7, [0, 0, 3, 11]); dot(c, 3.5, 13, 4.2, o.sk);
  c.translate(3.5, 13); if (o.w) { if (bow) c.rotate(at >= 0 ? 1.2 : -.1); else c.rotate(at >= 0 ? .9 : o.w === 'great' ? .5 : .3); weapon(c, o.w, o.wc || '#ccc', o); }
  c.restore(); c.restore();
}
function crown(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); vol(c, '#f2c23a', () => PL(c, [-11, 0, -13, -13, -6, -6, 0, -16, 6, -6, 13, -13, 11, 0]), 3, 2); dot(c, 0, -4, 2.4, '#e0453a'); c.restore(); }

function slime(c, o, a) {
  const q = a.mv ? Math.sin(a.w) : Math.sin((a.t || 0) * 3) * .35, j = a.at >= 0 ? Math.sin(a.at * Math.PI) * 10 : Math.max(0, q) * 6, sx = 1 + (-q) * .09, sy = 1 + q * .1;
  c.save(); c.translate(0, -j); c.scale(sx, sy);
  vol(c, o.c, () => { c.moveTo(-23, -2); c.bezierCurveTo(-28, -22, -14, -36, 0, -36); c.bezierCurveTo(14, -36, 28, -22, 23, -2); c.quadraticCurveTo(0, 5, -23, -2); }, 7);
  c.globalAlpha *= .55; c.beginPath(); E(c, -9, -26, 7, 4.5, -.5); c.fillStyle = '#fff'; c.fill(); c.globalAlpha /= .55;
  for (const x of [-4, 10]) { c.beginPath(); E(c, x, -16, 3.2, 4.6); c.fillStyle = OUT; c.fill(); dot(c, x - 1, -18, 1.3, '#fff'); }
  c.beginPath(); c.arc(3, -10, 4, .2, Math.PI - .2); c.strokeStyle = OUT; c.lineWidth = 1.8; c.stroke();
  if (o.crown) crown(c, 0, -33, .8); c.restore();
}
function quad(c, o, a) {
  const s = a.mv ? Math.sin(a.w) : 0, l = a.at >= 0 ? Math.sin(a.at * Math.PI) * 12 : 0, rab = o.k === 'rabbit', boar = o.k === 'boar', b = a.mv ? Math.abs(Math.cos(a.w)) * (rab ? 8 : 2.5) : Math.sin((a.t || 0) * 2.5) * .7, d = shade(o.c, -.25);
  c.save(); c.translate(l, -b);
  if (!rab) { limb(c, d, 5, [-15, -14, -16 - s * 7, 0 + b]); limb(c, d, 5, [13, -14, 13 + s * 7, 0 + b]); limb(c, o.c, 5.5, [-10, -13, -10 + s * 7, 1 + b]); limb(c, o.c, 5.5, [18, -13, 18 - s * 7, 1 + b]); }
  else { limb(c, d, 6, [-9, -6, -13 + s * 4, 0 + b * .5]); limb(c, d, 5, [10, -6, 12 - s * 4, 0 + b * .5]); }
  if (rab) dot(c, -17, -14, 6, '#fff'); else if (boar) limb(c, o.c2, 2.5, [-21, -22, -29, -26, -27, -20]); else vol(c, o.c2, () => { c.moveTo(-18, -24); c.quadraticCurveTo(-34, -32 + s * 4, -40, -18 + s * 5); c.quadraticCurveTo(-30, -14, -18, -16); c.closePath(); }, 3);
  vol(c, o.c, () => E(c, 0, -19, rab ? 16 : boar ? 24 : 22, rab ? 12 : boar ? 15 : 11.5), 5);
  if (boar) vol(c, o.c2, () => PL(c, [-16, -31, -11, -40, -5, -33, 0, -42, 5, -34, 11, -41, 15, -30]), 2, 1.8);
  if (!boar && !rab) vol(c, o.c2, () => PL(c, [2, -30, 6, -37, 12, -32, 17, -38, 24, -28, 18, -14, 8, -16]), 3, 1.8);
  c.translate(rab ? 14 : 22, rab ? -24 : -26);
  if (rab) { for (const x of [-4, 3]) vol(c, o.c, () => E(c, x, -17, 3.6, 10, x * .05 - .1), 2, 1.8); vol(c, '#f2c23a', () => PL(c, [3, -10, 13, -19, 8, -6]), 2, 1.6); }
  else for (const x of [-5, 5]) vol(c, o.c2, () => PL(c, [x - 4, -8, x - 1, -19, x + 5, -7]), 2, 1.8);
  vol(c, o.c, () => E(c, 0, 0, 12, rab ? 10.5 : 11), 4);
  if (boar) { vol(c, '#d99a80', () => E(c, 12, 3, 6, 6), 2, 1.8); dot(c, 13, 2, 1.2, OUT); vol(c, '#fff6e0', () => { c.moveTo(6, 7); c.quadraticCurveTo(14, 13, 17, 0); c.quadraticCurveTo(12, 6, 8, 4); }, 1, 1.6); }
  else if (rab) dot(c, 11, 2, 2, '#d06a6a'); else { vol(c, o.c, () => PL(c, [6, -4, 21, 1, 20, 6, 6, 8]), 2, 1.8); dot(c, 20, 1.5, 2.4, OUT); if (l > 2) ln(c, '#fff', 2.5, [9, 8, 17, 8]); }
  c.beginPath(); E(c, 4, -2, 2.4, 3); c.fillStyle = o.eye || OUT; c.fill(); dot(c, 3.4, -3, .9, '#fff');
  if (o.boss && !boar) crown(c, -1, -10, .7); c.restore();
}
function bird(c, o, a) {
  const f = Math.sin((a.t || 0) * 11), l = a.at >= 0 ? Math.sin(a.at * Math.PI) * 14 : 0; c.save(); c.translate(l, -26 + f * 3 + l * .5);
  const wing = (s, col) => vol(c, col, () => { c.moveTo(s * 5, -6); c.quadraticCurveTo(s * 22, -26 - f * 14, s * 44, -14 - f * 20); c.lineTo(s * 36, -8 - f * 13); c.lineTo(s * 34, 0 - f * 11); c.lineTo(s * 25, 0 - f * 7); c.lineTo(s * 22, 7 - f * 5); c.lineTo(s * 5, 6); c.closePath(); }, 4);
  vol(c, shade(o.c, -.2), () => PL(c, [-8, 4, -26, 12, -21, 4, -25, 0, -8, -4]), 3); wing(-1, shade(o.c, -.1)); wing(1, o.c);
  vol(c, o.c, () => E(c, 0, 0, 13, 12), 4); vol(c, o.c2, () => E(c, 3, 4, 8, 7), 2, 0); vol(c, o.c2, () => E(c, 9, -11, 9, 8.5), 3); vol(c, '#f2b03a', () => { c.moveTo(16, -14); c.quadraticCurveTo(27, -13, 23, -4); c.quadraticCurveTo(20, -8, 15, -8); c.closePath(); }, 2, 1.8);
  dot(c, 11, -12, 2.3, OUT); ln(c, OUT, 2, [7, -17, 14, -14]); limb(c, '#f2b03a', 2.4, [-2, 11, -1, 18]); limb(c, '#f2b03a', 2.4, [5, 11, 6, 18]); if (o.crown) crown(c, 8, -19, .75); c.restore();
}
function crab(c, o, a) {
  const s = a.mv ? Math.sin(a.w * 1.4) : 0, at = a.at >= 0 ? Math.sin(a.at * Math.PI) : 0, sc = o.k === 'scorp';
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const m = (i % 2 ? s : -s) * 3; limb(c, o.c2, 3.4, [d * 12, -12, d * (25 + i * 2), -17 + i * 6 + m, d * (30 + i), -3 + i * 3]); }
  if (sc) { const q = at * 16; limb(c, o.c2, 7, [-14, -18, -30, -28, -30, -46, -14 + q * .6, -58 + q * .4]); for (const p of [[-24, -24], [-31, -37], [-24, -53]]) vol(c, o.c, () => E(c, p[0], p[1], 6, 6), 2, 1.8); vol(c, '#d8483a', () => PL(c, [-18 + q * .6, -64 + q * .4, 4 + q, -52 + q, -12 + q * .6, -50 + q * .4]), 2, 1.8); }
  vol(c, o.c, () => E(c, 0, -17, 23, sc ? 11 : 15), 6);
  if (sc) for (const x of [-10, -2, 6]) ln(c, shade(o.c, -.35), 1.6, [x, -26, x + 2, -9]); else for (const p of [[-10, -23], [0, -27], [9, -22]]) dot(c, p[0], p[1], 2.4, shade(o.c, .35));
  for (const d of [-1, 1]) { c.save(); c.translate(d * 20 + at * 9, -20 - (d > 0 ? at * 6 : 0)); c.rotate(d * (.2 - at * .5)); limb(c, o.c2, 5, [0, 2, d * 8, -7]); vol(c, o.c, () => { c.moveTo(d * 4, -8); c.quadraticCurveTo(d * 6, -27, d * 19, -24); c.lineTo(d * 13, -16); c.lineTo(d * 23, -17); c.quadraticCurveTo(d * 22, -3, d * 10, -3); c.closePath(); }, 3); c.restore(); }
  for (const x of [-5, 7]) { limb(c, o.c, 2.4, [x, -27, x, -32]); dot(c, x, -34, 4.4, OUT); dot(c, x, -34, 3.2, '#fff'); dot(c, x + 1, -34, 1.7, OUT); } if (o.crown) crown(c, 1, sc ? -36 : -37, .8);
}
function elem(c, o, a) {
  const t = a.t || 0, at = a.at >= 0 ? Math.sin(a.at * Math.PI) : 0, y = Math.sin(t * 3) * 3; c.save(); c.translate(at * 6, -8 + y);
  c.globalAlpha *= .3; dot(c, 0, -22, 30, o.c); c.globalAlpha /= .3;
  vol(c, o.c, () => { c.moveTo(0, 6); c.bezierCurveTo(-10, 0, -22, -10, -18, -26); c.quadraticCurveTo(-18, -38, -10, -46 + Math.sin(t * 9) * 3); c.quadraticCurveTo(-8, -38, -2, -40); c.quadraticCurveTo(0, -52, 7, -58 + Math.sin(t * 8 + 1) * 3); c.quadraticCurveTo(8, -46, 14, -42 + Math.sin(t * 10 + 2) * 2); c.bezierCurveTo(24, -24, 14, 0, 0, 6); }, 6);
  vol(c, o.c2, () => E(c, 2, -18, 9, 11), 2, 0); for (const x of [-5, 8]) { c.beginPath(); E(c, x, -28, 2.8, 4.2); c.fillStyle = OUT; c.fill(); dot(c, x - .7, -29.5, 1.1, '#fff'); }
  for (const s of [-1, 1]) vol(c, o.c, () => E(c, s * (24 + at * 5), -20 + Math.sin(t * 4 + s) * 4 - at * 8, 6, 7), 2, 1.8); c.restore();
}
function spider(c, o, a) {
  const s = a.mv ? a.w * 1.5 : 0, l = a.at >= 0 ? Math.sin(a.at * Math.PI) * 10 : 0; c.save(); c.translate(l, 0);
  for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { const m = Math.sin(s + i * 1.7 + d) * 4 * (a.mv ? 1 : 0); limb(c, o.c, 3, [d * 6, -16, d * (20 + i * 3), -34 + i * 7 + m, d * (31 + (i % 3) * 3), -4 + i * 3 + m]); }
  vol(c, o.c, () => E(c, -13, -22, 17, 14), 5); vol(c, o.c2, () => PL(c, [-19, -28, -7, -28, -13, -22, -7, -15, -19, -15, -13, -22]), 1, 0);
  vol(c, o.c, () => E(c, 9, -16, 11, 9.5), 3); for (const p of [[8, -18, 2.6], [14, -18, 2.6], [11, -22, 1.6], [6, -22, 1.5]]) dot(c, p[0], p[1], p[2], o.c2); limb(c, '#f0ead8', 2, [9, -9, 10, -4]); limb(c, '#f0ead8', 2, [15, -9, 15, -4]); if (o.crown) crown(c, 9, -24, .7); c.restore();
}
function treant(c, o, a) {
  const s = a.mv ? Math.sin(a.w) : 0, at = a.at >= 0 ? Math.sin(a.at * Math.PI) : 0; c.save(); c.rotate(s * .04 + at * .1);
  limb(c, o.c, 9, [-8, -14, -10 + s * 4, -1]); limb(c, o.c, 9, [8, -14, 10 - s * 4, -1]);
  limb(c, o.c, 7, [-12, -34, -26, -28 + s * 3, -30, -14]); limb(c, o.c, 7, [12, -34, 26, -32 - at * 16, 32, -18 - at * 22]);
  vol(c, o.c, () => { c.moveTo(-14, -8); c.lineTo(-13, -48); c.lineTo(-7, -56); c.lineTo(0, -48); c.lineTo(8, -57); c.lineTo(14, -46); c.lineTo(15, -8); c.closePath(); }, 5);
  for (const p of [[-13, -56, 12], [12, -58, 12], [0, -65, 14]]) vol(c, o.c2, () => E(c, p[0], p[1], p[2], p[2] * .8), 4);
  for (const x of [-5, 7]) { c.beginPath(); E(c, x, -36, 3.6, 4.4); c.fillStyle = OUT; c.fill(); dot(c, x, -35.5, 1.8, '#ffd04a'); } c.beginPath(); PL(c, [-6, -25, -2, -28, 2, -25, 6, -28, 10, -25, 6, -20, -3, -20]); c.fillStyle = OUT; c.fill(); c.restore();
}
function snake(c, o, a) {
  const t = a.t || 0, at = a.at >= 0 ? Math.sin(a.at * Math.PI) : 0, w = Math.sin(t * 4) * 3;
  for (const i of [0, 1]) vol(c, i ? o.c : shade(o.c, -.15), () => E(c, i * 3 - 2, -5 - i * 7, 23 - i * 5, 8.5), 4);
  const head = (x, y, bx, k) => { c.save(); limb(c, o.c, 11 * k, [bx, -14, bx * .6 + x * .5 - 7, (y - 14) / 2 - 3, x - 5, y + 2]); ln(c, o.c2, 3.4 * k, [bx + 2, -14, bx * .6 + x * .5 - 4, (y - 14) / 2 - 3, x - 2, y + 4]); c.translate(x, y); c.scale(k, k); vol(c, o.c, () => { c.moveTo(-10, -4); c.quadraticCurveTo(-6, -13, 6, -10); c.quadraticCurveTo(19, -5, 18, 2); c.quadraticCurveTo(6, 9, -8, 6); c.closePath(); }, 3); dot(c, 5, -4, 3, '#ffe04a'); ln(c, OUT, 1.6, [5, -6, 5, -2]); ln(c, '#e0405a', 1.8, [18, 2, 25 + at * 4, 3 + w * .4]); if (at > .2) { limb(c, '#fff', 1.4, [13, 4, 13, 9]); } c.restore(); };
  if (o.k === 'hydra') { head(-20 + w, -46, -8, .8); head(26 + at * 9, -40 - w, 9, .85); if (o.boss) { vol(c, o.c2, () => PL(c, [-14, -14, -20, -26, -8, -18]), 2, 1.6); } }
  head(8 + w + at * 14, (o.k === 'hydra' ? -62 : -40) + at * 10, 0, 1); 
}
function mush(c, o, a) {
  const s = a.mv ? Math.sin(a.w) : 0, at = a.at >= 0 ? Math.sin(a.at * Math.PI) : 0; c.save(); c.rotate(s * .08 + at * .22);
  vol(c, shade(o.c2, -.3), () => E(c, -7 + s * 3, -2, 6, 4), 1, 1.8); vol(c, shade(o.c2, -.3), () => E(c, 8 - s * 3, -2, 6, 4), 1, 1.8);
  vol(c, o.c2, () => { c.moveTo(-11, -28); c.quadraticCurveTo(-17, -4, -9, -3); c.quadraticCurveTo(0, 1, 11, -3); c.quadraticCurveTo(17, -6, 12, -28); c.closePath(); }, 4);
  vol(c, o.c, () => { c.moveTo(-28, -24); c.bezierCurveTo(-30, -52, 30, -54, 29, -24); c.quadraticCurveTo(0, -14, -28, -24); }, 7); for (const p of [[-14, -34, 5], [2, -41, 6], [17, -32, 4.5], [-2, -27, 3]]) { c.beginPath(); E(c, p[0], p[1], p[2], p[2] * .8); c.fillStyle = '#fff3dc'; c.fill(); }
  for (const x of [-4, 6]) dot(c, x, -13, 2.4, OUT); ln(c, OUT, 1.8, [-7, -18, -1, -16]); ln(c, OUT, 1.8, [3, -16, 9, -18]); c.restore();
}
function golem(c, o, a) {
  const s = a.mv ? Math.sin(a.w) : 0, at = a.at >= 0 ? (a.at < .4 ? -a.at / .4 : Math.min(1, (a.at - .4) / .2)) : 0, y = o.k === 'yeti', b = Math.abs(s) * 2;
  const blk = (x, yy, w, h, col = o.c) => vol(c, col, () => y ? E(c, x, yy, w * .62, h * .6) : PL(c, [x - w * .5, yy - h * .3, x - w * .25, yy - h * .5, x + w * .35, yy - h * .48, x + w * .5, yy - h * .1, x + w * .42, yy + h * .45, x - w * .4, yy + h * .5]), 4);
  blk(-10 + s * 3, -6 - Math.max(0, s) * 3, 15, 16); blk(11 - s * 3, -6 - Math.max(0, -s) * 3, 15, 16);
  c.save(); c.translate(0, -b); c.save(); c.translate(-22, -40); c.rotate(s * .2); blk(0, 0, 18, 18); blk(-4, 19, 16, 22); c.restore();
  blk(0, -31, 42, 36); if (!y) { c.globalAlpha *= .9; ln(c, o.c2, 2.6, [-8, -40, -3, -31, 5, -30, 9, -20]); dot(c, 1, -31, 5, o.c2); dot(c, 0, -32, 2.2, '#fff'); c.globalAlpha /= .9; } else vol(c, shade(o.c2, .35), () => E(c, 3, -27, 13, 13), 3, 0);
  blk(5, -55, 23, 19, y ? o.c : shade(o.c, .06)); if (y) { vol(c, o.c2, () => E(c, 8, -53, 9, 7.5), 2, 0); for (const d of [-1, 1]) vol(c, '#d8c8a0', () => PL(c, [5 + d * 9, -62, 5 + d * 18, -72, 5 + d * 13, -58]), 2, 1.8); }
  for (const x of [4, 13]) dot(c, x, -55, 2.5, y ? '#fff' : o.c2); if (y) for (const x of [4, 13]) dot(c, x + .5, -55, 1.3, OUT);
  c.save(); c.translate(23, -41); c.rotate(-s * .2 + (at < 0 ? at * 2.2 : at ? .3 - at * .9 : 0)); blk(0, 0, 19, 19); blk(3, 20, 18, 24); c.restore(); if (o.boss) crown(c, 5, -64, .8); c.restore();
}
function ghost(c, o, a) {
  const t = a.t || 0, at = a.at >= 0 ? Math.sin(a.at * Math.PI) : 0, y = Math.sin(t * 2.6) * 4; c.save(); c.translate(at * 9, -10 + y); c.globalAlpha *= .85;
  vol(c, o.c, () => { c.moveTo(-17, -24); c.bezierCurveTo(-18, -52, 19, -52, 18, -24); c.lineTo(17, 2 + Math.sin(t * 5) * 3); c.quadraticCurveTo(11, -6, 6, 5); c.quadraticCurveTo(0, -5, -6, 5); c.quadraticCurveTo(-10, -5, -21 - Math.sin(t * 4) * 3, 4); c.closePath(); }, 6);
  for (const x of [-3, 9]) { c.beginPath(); E(c, x, -28, 3.6, 5.4); c.fillStyle = o.c2; c.fill(); } c.beginPath(); E(c, 3, -17, 4, 3 + at * 4); c.fillStyle = o.c2; c.fill(); limb(c, o.c, 5, [16, -20, 26 + at * 8, -24]); limb(c, o.c, 5, [-14, -20, -23, -15]); c.restore();
}
function dragon(c, o, a) {
  const t = a.t || 0, f = Math.sin(t * 2.5), at = a.at >= 0 ? Math.sin(a.at * Math.PI) : 0, s = a.mv ? Math.sin(a.w) : 0;
  const wing = (d, col) => vol(c, col, () => { c.moveTo(-6, -40); c.quadraticCurveTo(d * 20 - 10, -78 - f * 8, d * 50 - 12, -80 - f * 10); c.quadraticCurveTo(d * 45 - 12, -62, d * 53 - 12, -48 - f * 5); c.quadraticCurveTo(d * 36 - 12, -54, d * 34 - 10, -36 - f * 3); c.quadraticCurveTo(d * 22 - 10, -44, d * 12 - 8, -26); c.closePath(); }, 5);
  wing(1.15, shade(o.c, -.3)); limb(c, o.c, 9, [-18, -16, -36, -8, -50, -14 + f * 3]); vol(c, o.c2, () => PL(c, [-48, -20 + f * 3, -62, -16 + f * 3, -50, -7 + f * 3]), 2, 1.8);
  limb(c, shade(o.c, -.2), 10, [-12, -12, -14 - s * 4, -1]); limb(c, shade(o.c, -.2), 10, [14, -12, 16 + s * 4, -1]);
  vol(c, o.c, () => E(c, 0, -24, 25, 19), 6); vol(c, o.c2, () => E(c, 9, -20, 13, 13), 3, 0); for (const y of [-27, -21, -15]) ln(c, shade(o.c2, -.25), 1.4, [1, y, 18, y]);
  wing(-1, o.c); limb(c, o.c, 13, [13, -34, 20, -48, 24 + at * 6, -58 + at * 6]); c.translate(28 + at * 9, -62 + at * 8); c.rotate(at * .2);
  for (const d of [0, 7]) vol(c, '#f0e2c0', () => { c.moveTo(-8 + d, -6); c.quadraticCurveTo(-18 + d, -14, -23 + d, -24); c.quadraticCurveTo(-8 + d, -19, 0 + d, -9); c.closePath(); }, 2, 1.8);
  vol(c, o.c, () => { c.moveTo(-12, -4); c.quadraticCurveTo(-4, -15, 8, -10); c.lineTo(25, -4); c.lineTo(24, 4); c.lineTo(-4, 9); c.closePath(); }, 4); vol(c, shade(o.c, -.15), () => PL(c, [-4, 7 + at * 2, 20, 6 + at * 9, 18, 10 + at * 9, -4, 12 + at * 4]), 2, 1.8); for (const x of [10, 16, 21]) ln(c, '#fff', 2, [x, 4, x, 7]);
  dot(c, 4, -4, 3.2, '#ffe04a'); ln(c, OUT, 1.6, [4, -6, 4, -2]); dot(c, 22, -3, 1.3, OUT);
}
const ARCH = { slime, quad, bird, crab, elem, spider, treant, snake, mush, golem, ghost, dragon };
function drawMob(c, d, a) { if (d.a === 'human') human(c, d.o, a); else ARCH[d.a](c, d, a); }

// ───────── 나무·바위 같은 고정물 (한 번 그려 재사용) ─────────
const blob = (c, col, l) => l.forEach(p => vol(c, col, () => E(c, p[0], p[1], p[2], p[3] || p[2] * .85), p[2] * .28));
const PROP = {
  oak: [130, 150, 14, (c, v) => { vol(c, '#7a5535', () => PL(c, [-9, 0, -6, -45, 6, -45, 10, 0]), 4); const g = ['#4f8f3a', '#5c9c40', '#47853a'][v]; blob(c, shade(g, -.12), [[-28, -62, 25], [28, -60, 25]]); blob(c, g, [[0, -58, 28], [-14, -88, 27], [16, -90, 26]]); blob(c, shade(g, .14), [[0, -106, 19]]); }],
  autumn: [130, 150, 14, (c, v) => { vol(c, '#6e4a30', () => PL(c, [-8, 0, -6, -45, 6, -45, 9, 0]), 4); const g = ['#d9772e', '#c9502c', '#e0a030'][v]; blob(c, shade(g, -.12), [[-27, -62, 24], [27, -60, 24]]); blob(c, g, [[0, -58, 27], [-13, -88, 26], [16, -90, 25]]); blob(c, shade(g, .2), [[0, -106, 18]]); }],
  pine: [100, 170, 13, (c, v) => { vol(c, '#6e4a30', () => RR(c, -6, -26, 12, 26, 2), 3); const g = ['#3f7d4a', '#4a8a50', '#377045'][v]; for (let i = 0; i < 4; i++) { const w = 42 - i * 8, y = -18 - i * 30; vol(c, shade(g, i * .05), () => { c.moveTo(-w, y); c.quadraticCurveTo(-w * .4, y - 14, 0, y - 52); c.quadraticCurveTo(w * .4, y - 14, w, y); c.quadraticCurveTo(0, y + 12, -w, y); }, 8); } }],
  snowpine: [100, 170, 13, (c, v) => { vol(c, '#5e4636', () => RR(c, -6, -26, 12, 26, 2), 3); for (let i = 0; i < 4; i++) { const w = 42 - i * 8, y = -18 - i * 30; vol(c, '#4d7f80', () => { c.moveTo(-w, y); c.quadraticCurveTo(-w * .4, y - 14, 0, y - 52); c.quadraticCurveTo(w * .4, y - 14, w, y); c.quadraticCurveTo(0, y + 12, -w, y); }, 8); vol(c, '#f6fafc', () => { c.moveTo(-w * .75, y - 8); c.quadraticCurveTo(-w * .3, y - 20, 0, y - 52); c.quadraticCurveTo(w * .3, y - 20, w * .6, y - 12); c.lineTo(w * .3, y - 20); c.lineTo(w * .1, y - 9); c.lineTo(-w * .2, y - 19); c.closePath(); }, 4, 0); } }],
  dark: [140, 190, 17, (c, v) => { vol(c, '#4a3a34', () => { c.moveTo(-17, 0); c.quadraticCurveTo(-7, -20, -8, -66); c.lineTo(8, -66); c.quadraticCurveTo(7, -20, 18, 0); c.closePath(); }, 5); const g = ['#2c5a44', '#28503f', '#35654a'][v]; blob(c, shade(g, -.15), [[-34, -78, 28], [34, -76, 28]]); blob(c, g, [[0, -74, 32], [-20, -110, 30], [20, -112, 30]]); blob(c, shade(g, .12), [[0, -134, 25]]); dot(c, -20, -70, 3, '#9be8b0'); dot(c, 24, -92, 2.5, '#9be8b0'); }],
  willow: [140, 150, 15, (c, v) => { vol(c, '#5f5540', () => { c.moveTo(-12, 0); c.quadraticCurveTo(-4, -30, -10, -70); c.lineTo(8, -70); c.quadraticCurveTo(6, -30, 13, 0); c.closePath(); }, 4); const g = ['#6b8540', '#5f7a3c', '#768f48'][v]; blob(c, g, [[-24, -88, 27], [24, -88, 27], [0, -100, 30]]); for (let i = -4; i <= 4; i++) { const x = i * 11; vol(c, shade(g, (i & 1) * .1), () => { c.moveTo(x - 6, -88); c.quadraticCurveTo(x + i, -60, x + i * 1.5, -34 - Math.abs(i % 3) * 7); c.quadraticCurveTo(x + 7, -60, x + 6, -88); c.closePath(); }, 2, 1.5); } }],
  dead: [110, 130, 11, (c, v) => { const k = ['#5a4a44', '#665248', '#4c4044'][v], b = p => limb(c, k, p.w, p); const P = (w, ...a) => { a.w = w; b(a); }; P(5, 0, -50, -24, -78, -40, -80); P(4, -24, -78, -28, -100); P(5, 2, -58, 22, -86, 24, -108); P(4, 22, -86, 42, -92); vol(c, k, () => { c.moveTo(-12, 0); c.quadraticCurveTo(-4, -20, -5, -64); c.lineTo(6, -64); c.quadraticCurveTo(5, -20, 13, 0); c.closePath(); }, 4); }],
  palm: [140, 150, 11, (c, v) => { const q = [6, -8, 12][v]; for (let i = 0; i < 8; i++) { const y = -i * 11, x = q * Math.sin(i / 7 * 1.6); vol(c, i & 1 ? '#a87c4c' : '#b88a56', () => PL(c, [x - 6, y, x - 5, y - 13, x + 5, y - 13, x + 6, y]), 2, 1.6); } c.translate(q, -90); for (const p of [[-52, -4], [50, -6], [-40, -32], [40, -34], [-30, 22], [30, 22], [2, -42]]) vol(c, p[1] > 0 ? '#3f8a4a' : '#54a552', () => { c.moveTo(0, 0); c.quadraticCurveTo(p[0] * .5, p[1] - 22, p[0], p[1] + 10); c.quadraticCurveTo(p[0] * .5, p[1] - 2, 0, 6); c.closePath(); }, 3, 1.7); dot(c, -5, 5, 5, '#7a4a2a'); dot(c, 6, 6, 5, '#6a3e22'); }],
  bush: [70, 50, 0, (c, v) => { const g = ['#5a9a42', '#4c8a44', '#6aa84a'][v]; blob(c, g, [[-14, -12, 15], [14, -11, 14], [0, -20, 16]]); if (v !== 1) for (const p of [[-12, -18], [4, -28], [14, -14], [-2, -12]]) dot(c, p[0], p[1], 2.8, v ? '#f2d04a' : '#e85a6a'); }],
  hay: [80, 60, 20, c => { vol(c, '#e6c458', () => { c.moveTo(-28, 0); c.quadraticCurveTo(-26, -34, 0, -42); c.quadraticCurveTo(26, -34, 28, 0); c.quadraticCurveTo(0, 8, -28, 0); }, 8); for (const x of [-16, -6, 5, 15]) ln(c, '#b8923a', 1.6, [x, -4, x * .5, -30]); ln(c, '#a8453a', 3, [-23, -20, 0, -15, 23, -20]); }],
  cactus: [80, 100, 12, (c, v) => { const g = '#5f9a55'; limb(c, g, 11, v ? [0, -28, 22, -30, 22, -48] : [0, -34, -22, -36, -22, -56]); limb(c, g, 9, v ? [0, -40, -18, -42, -18, -58] : [0, -26, 19, -28, 19, -42]); vol(c, g, () => RR(c, -10, -76, 20, 78, 10), 5); for (const y of [-60, -44, -28, -12]) ln(c, '#e9f0c8', 1.4, [-3, y, 1, y - 3]); dot(c, 0, -77, 5, '#f07a9a'); }],
  pillar: [70, 120, 19, (c, v) => { const h = [96, 60, 80][v]; vol(c, '#a8ada4', () => RR(c, -22, -12, 44, 14, 2), 4); vol(c, '#c2c7bc', () => v === 2 ? RR(c, -14, -h, 28, h - 12, 1) : PL(c, [-14, -12, -14, -h, -6, -h - 8, 2, -h + 3, 9, -h - 5, 14, -h + 4, 14, -12]), 6); for (const x of [-7, 0, 7]) ln(c, '#8f958a', 1.6, [x, -h + 8, x, -14]); if (v === 2) vol(c, '#a8ada4', () => RR(c, -20, -h - 10, 40, 12, 2), 4); blob(c, '#6f9a55', [[-14, -10, 7], [9, -30, 5]]); }],
  statue: [90, 130, 24, c => { vol(c, '#8d9489', () => RR(c, -26, -20, 52, 22, 3), 5); c.save(); c.translate(0, -20); c.scale(1.35, 1.35); human(c, { sk: '#b8bdb2', top: '#a6aca0', trim: '#959b8f', h: 'helm', hc: '#adb3a7', w: 'sword', wc: '#bcc2b6', eye: '#6c726a', cape: '#8d9489' }, { t: 0, at: -1 }); c.restore(); }],
  tomb: [70, 70, 17, (c, v) => { vol(c, '#8a93a2', () => v === 1 ? PL(c, [-6, 0, -6, -24, -18, -24, -18, -36, -6, -36, -6, -52, 6, -52, 6, -36, 18, -36, 18, -24, 6, -24, 6, 0]) : (c.moveTo(-18, 0), c.lineTo(-18, -30), c.bezierCurveTo(-18, -52, 18, -52, 18, -30), c.lineTo(18, 0), c.closePath()), 5); if (v !== 1) { ln(c, '#5d6675', 2.4, [0, -36, 0, -16]); ln(c, '#5d6675', 2.4, [-7, -29, 7, -29]); } vol(c, '#eef4f8', () => E(c, 0, v === 1 ? -52 : -45, v === 1 ? 8 : 13, 4), 1, 0); vol(c, '#eef4f8', () => E(c, 0, 0, 25, 6), 1, 0); }],
  shroom: [80, 80, 12, (c, v) => { const g = ['#7a4aa0', '#3f8f9a', '#c05a6a'][v]; const one = (x, y, k) => { c.save(); c.translate(x, y); c.scale(k, k); vol(c, '#e8dcc6', () => { c.moveTo(-7, 0); c.lineTo(-5, -34); c.lineTo(5, -34); c.lineTo(8, 0); c.closePath(); }, 3); vol(c, g, () => { c.moveTo(-27, -30); c.bezierCurveTo(-24, -62, 24, -62, 27, -30); c.quadraticCurveTo(0, -20, -27, -30); }, 7); for (const p of [[-10, -42, 4], [6, -47, 5], [15, -35, 3]]) dot(c, p[0], p[1], p[2], shade(g, .6)); c.restore(); }; one(18, -4, .6); one(-4, 0, 1); }],
  coral: [70, 60, 13, (c, v) => { const g = ['#f0785a', '#e85a8a', '#f2a04a'][v]; for (const p of [[-16, -34], [-5, -48], [8, -44], [19, -30]]) limb(c, g, 7, [0, -4, p[0] * .6, p[1] * .5, p[0], p[1]]); vol(c, '#c2ae86', () => E(c, 0, -2, 18, 7), 3); }],
  bones: [90, 60, 0, c => { for (const x of [-26, -12, 2]) { c.strokeStyle = OUT; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(x + 14, -6, 24, Math.PI, 4.9); c.stroke(); c.strokeStyle = '#efe7d0'; c.lineWidth = 4; c.stroke(); } vol(c, '#efe7d0', () => { c.moveTo(18, -4); c.bezierCurveTo(16, -26, 40, -26, 42, -10); c.lineTo(38, 0); c.lineTo(22, 1); c.closePath(); }, 4); dot(c, 27, -10, 3.4, OUT); dot(c, 36, -10, 3, OUT); }],
  house: [190, 190, 66, (c, v) => { const w = ['#ead9b4', '#e2cfa6', '#efe2c4'][v], r = ['#b5503c', '#3f6f8f', '#7a5a9a'][v]; vol(c, w, () => RR(c, -58, -72, 116, 74, 2), 8); vol(c, '#9a9488', () => RR(c, -60, -10, 120, 13, 3), 3); for (const x of [-54, 0, 50]) vol(c, '#7a5535', () => RR(c, x - 3, -72, 7, 64, 1), 2, 1.4); vol(c, '#6a4528', () => { c.moveTo(12, 0); c.lineTo(12, -34); c.bezierCurveTo(12, -50, 40, -50, 40, -34); c.lineTo(40, 0); c.closePath(); }, 4); dot(c, 35, -20, 2.4, '#e8c050'); vol(c, '#ffd97a', () => RR(c, -40, -50, 26, 24, 2), 3); ln(c, '#6a4528', 2.4, [-27, -50, -27, -26]); ln(c, '#6a4528', 2.4, [-40, -38, -14, -38]); vol(c, '#9a7a6a', () => RR(c, 26, -150, 18, 40, 2), 4); vol(c, r, () => { c.moveTo(-76, -64); c.quadraticCurveTo(-44, -82, -30, -142); c.lineTo(36, -142); c.quadraticCurveTo(46, -82, 76, -64); c.quadraticCurveTo(0, -54, -76, -64); }, 9); c.save(); c.beginPath(); c.moveTo(-76, -64); c.quadraticCurveTo(-44, -82, -30, -142); c.lineTo(36, -142); c.quadraticCurveTo(46, -82, 76, -64); c.clip(); for (let y = -128; y < -60; y += 15) for (let x = -80 + (y / 15 & 1) * 8; x < 80; x += 16) { c.beginPath(); c.arc(x, y, 8, .2, 2.9); c.strokeStyle = shade(r, -.35); c.lineWidth = 1.5; c.stroke(); } c.restore(); }],
  tent: [130, 110, 44, (c, v) => { const r = ['#c8574a', '#4f86a8', '#d8a848'][v]; vol(c, r, () => { c.moveTo(-54, 0); c.quadraticCurveTo(-24, -28, 0, -82); c.quadraticCurveTo(24, -28, 54, 0); c.quadraticCurveTo(0, 12, -54, 0); }, 8); vol(c, '#f2e6cc', () => { c.moveTo(-28, 4); c.quadraticCurveTo(-13, -26, 0, -80); c.quadraticCurveTo(-4, -26, -10, 6); c.closePath(); }, 3, 1.5); vol(c, '#f2e6cc', () => { c.moveTo(28, 4); c.quadraticCurveTo(13, -26, 0, -80); c.quadraticCurveTo(4, -26, 34, 3); c.closePath(); }, 3, 1.5); vol(c, '#3a2c2c', () => { c.moveTo(-10, 6); c.lineTo(0, -46); c.lineTo(13, 6); c.closePath(); }, 1, 1.5); limb(c, '#7a5535', 3, [0, -80, 0, -100]); vol(c, r, () => PL(c, [1, -100, 22, -94, 1, -87]), 2, 1.6); }],
  fire: [70, 50, 14, c => { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; vol(c, '#8d8d88', () => E(c, Math.cos(a) * 20, Math.sin(a) * 9, 6, 5), 2, 1.6); } limb(c, '#6e4a30', 5, [-12, 3, 10, -7]); limb(c, '#7a5535', 5, [12, 3, -10, -7]); }],
  board: [80, 80, 14, c => { limb(c, '#7a5535', 5, [-24, 0, -24, -52]); limb(c, '#7a5535', 5, [24, 0, 24, -52]); vol(c, '#a87c4c', () => RR(c, -30, -50, 60, 34, 2), 4); vol(c, '#8a4a34', () => PL(c, [-36, -50, -28, -62, 28, -62, 36, -50]), 3); for (const p of [[-24, -46, 14, 17], [-6, -44, 13, 20], [11, -47, 14, 16]]) vol(c, '#f6ecd2', () => RR(c, ...p, 1), 1, 1.2); }],
  anvil: [80, 60, 16, c => { vol(c, '#7a5535', () => RR(c, -14, -16, 28, 17, 3), 3); vol(c, '#6e7680', () => { c.moveTo(-28, -36); c.lineTo(20, -36); c.lineTo(20, -28); c.quadraticCurveTo(8, -26, 10, -16); c.lineTo(-10, -16); c.quadraticCurveTo(-8, -27, -28, -36); }, 4); }],
};
const rockP = (cs, top) => (c, v) => { const k = [1, .75, 1.25][v]; c.scale(k, k); vol(c, cs, () => PL(c, [-30, 0, -26, -22, -10, -38, 10, -34, 26, -18, 30, 0, 0, 7]), 9); ln(c, shade(cs, -.4), 1.8, [-10, -38, -2, -20, -8, -4]); ln(c, shade(cs, -.4), 1.8, [-2, -20, 14, -16]); if (top) vol(c, top, () => PL(c, [-24, -23, -10, -38, 10, -34, 20, -24, 8, -26, 2, -20, -8, -28]), 2, 0); };
PROP.rock = [90, 70, 23, rockP('#9a9a94')]; PROP.redrock = [110, 130, 27, (c, v) => { if (v === 1) return rockP('#b05a3a')(c, 2); vol(c, '#a85236', () => PL(c, [-34, 0, -28, -50, -18, -96, 8, -106, 22, -70, 32, -30, 36, 0, 0, 9]), 12); for (const y of [-24, -48, -74]) ln(c, '#7d3a28', 2.4, [-26, y, -4, y + 5, 24, y - 3]); }];
PROP.icerock = [90, 100, 22, (c, v) => { for (const p of [[-18, 34, 12], [16, 44, 13], [0, [78, 60, 90][v], 17]]) vol(c, '#a8dcf0', () => PL(c, [p[0] - p[2], 0, p[0] - p[2] * .7, -p[1] * .7, p[0], -p[1], p[0] + p[2] * .8, -p[1] * .6, p[0] + p[2], 0]), 7); }];
PROP.blackrock = [100, 110, 25, (c, v) => { vol(c, '#3d3540', () => PL(c, [-32, 0, -26, -44, -8, [-84, -52, -70][v], 12, -50, 30, -30, 34, 0, 0, 8]), 9); ln(c, '#ff7a2a', 3, [-10, -52, -2, -30, -12, -10]); ln(c, '#ffc04a', 1.4, [-10, -52, -2, -30, -12, -10]); ln(c, '#ff7a2a', 2.4, [-2, -30, 16, -20]); }];
const PC = {};
function prop(t, v) {
  const k = t + v; if (PC[k]) return PC[k]; const [w, h, r, f] = PROP[t], S = 2, W = w + 40, H = h + 60, cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S; const c = cv.getContext('2d'); c.scale(S, S); c.translate(W / 2, H - 25);
  c.fillStyle = 'rgba(20,18,40,.26)'; c.beginPath(); E(c, w * .1, 1, w * .42, Math.max(8, w * .13)); c.fill(); f(c, v); return PC[k] = { cv, w: W, h: H, ax: W / 2, ay: H - 25, r, ph: h, pw: w };
}

// ───────── 땅 ─────────
const BASE = ZONES.map(z => z), ZGRID = []; ZONES.forEach((z, i) => { z.i = i; z.cx = (z.gx + .5) * ZS; z.cy = (z.gy + .5) * ZS; ZGRID[z.gy * COLS + z.gx] = z; });
const zoneAt = (x, y) => ZGRID[clamp(Math.floor(y / ZS), 0, ROWS - 1) * COLS + clamp(Math.floor(x / ZS), 0, COLS - 1)];
const zoneJ = (x, y) => zoneAt(x + (noise(x / 260, y / 260, 5) - .5) * 520 + (noise(x / 70, y / 70, 6) - .5) * 90, y + (noise(x / 260, y / 260, 7) - .5) * 520 + (noise(x / 70, y / 70, 8) - .5) * 90);
const edge = (x, y) => Math.min(x, y, WW - x, WH - y) + (noise(x / 180, y / 180, 9) - .5) * 110;
// 길: 이웃한 야영지끼리 굽이진 길로 잇는다
const ROADS = [], RB = new Set();
for (const a of ZONES) for (const b of ZONES) if (a.gx + 1 === b.gx && a.gy === b.gy || a.gy + 1 === b.gy && a.gx === b.gx) { const p = [], n = 60, h = b.gx > a.gx, s = hash(a.i, b.i) * 6; for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(t * Math.PI) * (Math.sin(t * 7 + s) * 130 + Math.sin(t * 13 + s * 2) * 50); p.push([lerp(a.cx, b.cx, t) + (h ? 0 : w), lerp(a.cy, b.cy, t) + (h ? w : 0)]); } ROADS.push(p); p.forEach(q => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) RB.add((Math.floor(q[0] / 60) + i) + ',' + (Math.floor(q[1] / 60) + j)); }); }
const onRoad = (x, y) => RB.has(Math.floor(x / 60) + ',' + Math.floor(y / 60));
function poolAt(x, y, z) { return z.pool && noise(x / 170, y / 170, 11) > .74 && !onRoad(x, y) && Math.hypot(x - z.cx, y - z.cy) > 420; }
function ground(x, y, o) {
  const e = edge(x, y), z = zoneJ(x, y); let h, n = noise(x / 220, y / 220, 1) * .65 + noise(x / 60, y / 60, 2) * .35;
  if (e < 60) h = e < 5 ? '#2f7f9e' : '#4fa9bd'; else if (e < 74) h = '#d8f0ee'; else if (e < 140) h = '#e8d6a2'; else if (poolAt(x, y, z)) h = z.pool; else h = n > .6 ? z.g[1] : n < .38 ? z.g[2] : z.g[0];
  const c = rgb(h), k = (noise(x / 24, y / 24, 3) - .5) * 9; o[0] = c[0] + k; o[1] = c[1] + k; o[2] = c[2] + k; return z;
}
const DET = {
  flower: (c, h, s) => { if (h < .5) tuft(c, '#4d8636', s); else if (h < .62) { const k = ['#fff', '#f7d44a', '#f08aa8', '#8ab4f0'][Math.floor(s * 4)]; for (let i = 0; i < 4; i++) dot(c, Math.cos(i * 1.57) * 2.4, Math.sin(i * 1.57) * 2, 1.8, k); dot(c, 0, 0, 1.4, '#e8a030'); } },
  wheat: (c, h, s) => { if (h < .75) for (let i = -2; i < 3; i++) { ln(c, '#a8842c', 1.5, [i * 3, 0, i * 4, -9]); ln(c, '#f2da80', 2.6, [i * 4, -9, i * 4.6, -14 - s * 3]); } },
  grass: (c, h, s) => { if (h < .7) tuft(c, h < .3 ? '#6a9048' : '#7fa858', s); else if (h < .74) dot(c, 0, 0, 2.2, '#fff'); },
  shell: (c, h, s) => { if (h < .1) { dot(c, 0, 0, 3.4, '#f2a08a'); ln(c, '#c86a5a', 1, [0, 2, 0, -2]); } else if (h < .4) ln(c, '#cdb27a', 1.6, [-9, 0, 0, -2, 9, 0]); },
  fern: (c, h, s) => { if (h < .7) tuft(c, h < .4 ? '#2a5234' : '#55885a', s); else if (h < .76) { dot(c, 0, 0, 2, '#b0ffc8'); } },
  reed: (c, h, s) => { if (h < .5) tuft(c, '#48522c', s); else if (h < .62) { ln(c, '#7f8a48', 1.8, [0, 0, 1, -16]); ln(c, '#6a4428', 3.6, [1, -14, 1, -19]); } },
  dune: (c, h, s) => { if (h < .4) { c.strokeStyle = '#c89a54'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 8, 14 + s * 8, -2.2, -.9); c.stroke(); } else if (h < .45) dot(c, 0, 0, 2.6, '#a8834e'); },
  crack: (c, h, s) => { if (h < .35) ln(c, '#85402a', 1.8, [-10, 0, -2, 3 * s, 3, -3, 11, 1]); else if (h < .5) dot(c, 0, 0, 3, '#8a4830'); },
  snow: (c, h, s) => { if (h < .4) { c.beginPath(); E(c, 0, 0, 9 + s * 8, 3.5); c.fillStyle = h < .2 ? '#fff' : '#c9d9e4'; c.fill(); } else if (h < .46) tuft(c, '#8fa8a4', s); },
  tile: (c, h, s) => { if (h < .42) { c.fillStyle = s < .5 ? '#a5ac9d' : '#7d8577'; c.strokeStyle = '#666e61'; c.lineWidth = 1.4; c.beginPath(); c.rect(-13, -9, 25, 17); c.fill(); c.stroke(); } else if (h < .62) tuft(c, '#647a4c', s); },
  bone: (c, h, s) => { if (h < .08) { ln(c, '#ece6d2', 3, [-5, 0, 5, 1]); } else if (h < .4) { c.beginPath(); E(c, 0, 0, 8 + s * 6, 3); c.fillStyle = h < .25 ? '#a5afbd' : '#5f6878'; c.fill(); } },
  ember: (c, h, s) => { if (h < .22) { ln(c, '#ff7a2a', 2.4, [-10, 0, -2, 4 * s, 4, -3, 11, 1]); ln(c, '#ffd05a', 1, [-10, 0, -2, 4 * s, 4, -3, 11, 1]); } else if (h < .55) dot(c, 0, 0, 2 + s * 2, '#2f262d'); },
};
function tuft(c, col, s) { for (let i = -1; i < 2; i++) ln(c, col, 1.8, [i * 2.4, 0, i * 4.6, -5 - s * 5]); }
const CS = 512, CH = new Map();
function chunk(i, j) {
  const k = i + ',' + j; let q = CH.get(k); if (q) { CH.delete(k); CH.set(k, q); return q; }
  const N = 66, st = CS / 64, t = document.createElement('canvas'); t.width = t.height = N; const tc = t.getContext('2d'), im = tc.createImageData(N, N), o = [0, 0, 0];
  for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { ground(i * CS + (a - .5) * st, (j * CS + (b - .5) * st) / K, o); const p = (b * N + a) * 4; im.data[p] = o[0]; im.data[p + 1] = o[1]; im.data[p + 2] = o[2]; im.data[p + 3] = 255; }
  tc.putImageData(im, 0, 0); q = document.createElement('canvas'); q.width = q.height = CS; const c = q.getContext('2d', { alpha: false }); c.imageSmoothingQuality = 'high'; c.drawImage(t, -st, -st, N * st, N * st);
  c.save(); c.translate(-i * CS, -j * CS); c.lineCap = c.lineJoin = 'round';
  const near = ROADS.filter(p => p.some(r => r[0] > i * CS - 300 && r[0] < (i + 1) * CS + 300 && r[1] * K > j * CS - 300 && r[1] * K < (j + 1) * CS + 300));
  for (const [w, col] of [[62, 'rgba(70,50,30,.18)'], [50, 'rgba(196,164,112,.75)'], [34, 'rgba(218,188,136,.6)']]) for (const p of near) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); p.forEach((r, n) => n ? c.lineTo(r[0], r[1] * K) : c.moveTo(r[0], r[1] * K)); c.stroke(); }
  for (const z of ZONES) if (Math.abs(z.cx - (i + .5) * CS) < 700 && Math.abs(z.cy * K - (j + .5) * CS) < 700) { c.fillStyle = 'rgba(70,50,30,.16)'; c.beginPath(); E(c, z.cx, z.cy * K, 262, 262 * K); c.fill(); c.fillStyle = 'rgba(210,184,138,.85)'; c.beginPath(); E(c, z.cx, z.cy * K, 248, 248 * K); c.fill(); for (let n = 0; n < 150; n++) { const a = hash(n, z.i) * TAU, r = Math.sqrt(hash(n, z.i, 2)) * 236, s = 7 + hash(n, z.i, 3) * 8; c.fillStyle = hash(n, z.i, 4) < .5 ? 'rgba(178,150,108,.6)' : 'rgba(232,212,172,.6)'; c.beginPath(); E(c, z.cx + Math.cos(a) * r, (z.cy + Math.sin(a) * r) * K, s, s * .6); c.fill(); } }
  const g = 30; for (let y = Math.floor(j * CS / g) - 1; y <= (j + 1) * CS / g + 1; y++) for (let x = Math.floor(i * CS / g) - 1; x <= (i + 1) * CS / g + 1; x++) { const px = (x + hash(x, y, 20)) * g, py = (y + hash(x, y, 21)) * g, wy = py / K; if (edge(px, wy) < 150 || onRoad(px, wy)) continue; const z = zoneJ(px, wy); if (Math.hypot(px - z.cx, wy - z.cy) < 270 || poolAt(px, wy, z)) continue; c.save(); c.translate(px, py); DET[z.det](c, hash(x, y, 22), hash(x, y, 23)); c.restore(); }
  c.restore(); CH.set(k, q); if (CH.size > 44) { const f = CH.keys().next().value, old = CH.get(f); old.width = old.height = 0; CH.delete(f); } return q;
}
let MAPCV; function mapCanvas() { if (MAPCV) return MAPCV; const s = 20, w = WW / s, h = WH / s; MAPCV = document.createElement('canvas'); MAPCV.width = w; MAPCV.height = h; const c = MAPCV.getContext('2d'), im = c.createImageData(w, h), o = [0, 0, 0]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { ground(x * s + 10, y * s + 10, o); const p = (y * w + x) * 4; im.data[p] = o[0]; im.data[p + 1] = o[1]; im.data[p + 2] = o[2]; im.data[p + 3] = 255; } c.putImageData(im, 0, 0); c.strokeStyle = 'rgba(240,220,170,.8)'; c.lineWidth = 2.4; for (const p of ROADS) { c.beginPath(); p.forEach((r, n) => n ? c.lineTo(r[0] / s, r[1] / s) : c.moveTo(r[0] / s, r[1] / s)); c.stroke(); } return MAPCV; }

// ───────── 아이콘 (24×24 경로) ─────────
const IC = {
  slash: 'M4 20C10 18 18 12 20 3 21 13 14 20 4 20Z', spin: 'M12 3a9 9 0 1 0 9 9h-4a5 5 0 1 1-5-5V11l7-5-7-5Z', dash: 'M13 4l8 8-8 8v-5H9v-6h4ZM2 9h5v2H2ZM4 13h3v2H4Z', quake: 'M11 2h3l-2 7h5l-7 9 1-6H7ZM3 19h18v2H3Z', shout: 'M3 9v6h4l6 5V4L7 9ZM16 8c2 2 2 6 0 8l1.500 1.500c3-3 3-8 0-11Z', wave: 'M5 21C14 17 14 7 5 3 17 4 22 8 22 12S17 20 5 21Z', drop: 'M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13Z',
  skull: 'M12 2a8 8 0 0 0-8 8c0 3 1 5 3 6v4h10v-4c2-1 3-3 3-6a8 8 0 0 0-8-8ZM9 13a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm6 0a2 2 0 1 1 0-4 2 2 0 0 1 0 4Z', shield: 'M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5Z', guard: 'M12 1l9 4v7c0 5-4 9-9 11-5-2-9-6-9-11V5Zm0 4L7 7v5c0 3 2 5 5 7Z', heal: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z', star: 'M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z', zone: 'M12 6c6 0 10 3 10 6s-4 6-10 6S2 15 2 12s4-6 10-6Zm0 3c-4 0-6 1.500-6 3s2 3 6 3 6-1.500 6-3-2-3-6-3Z', hammer: 'M4 3h12v3h3v4h-3v2H4ZM8 13h4v9H8Z', crown: 'M3 19L2 7l6 4 4-8 4 8 6-4-1 12Z',
  arrow: 'M21 3l-3 9-2.500-2.500L6 19v3l-4-4h3L14.500 8.500 12 6Z', multi: 'M12 2l3 5h-2v15h-2V7H9ZM4 6l4 3-1.500.5L10 21 4.500 10 3 11ZM20 6l-4 3 1.500.5L14 21l5.500-11 1.500 1Z', boot: 'M7 2h7v10l7 4v5H5V14Z', rain: 'M5 2h2v8l2-1-3 6-3-6 2 1ZM11 7h2v8l2-1-3 7-3-7 2 1ZM17 2h2v8l2-1-3 6-3-6 2 1Z', eye: 'M12 5c5 0 9 4 10 7-1 3-5 7-10 7S3 15 2 12c1-3 5-7 10-7Zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z', snow: 'M11 1h2v7l5-4 1 2-5 4 7 1v2l-7 1 5 4-1 2-5-4v7h-2v-7l-5 4-1-2 5-4-7-1v-2l7-1-5-4 1-2 5 4Z', burst: 'M12 1l2 7 6-4-4 6 7 2-7 2 4 6-6-4-2 7-2-7-6 4 4-6-7-2 7-2-4-6 6 4Z',
  fire: 'M13 1c1 5 6 7 6 13a7 7 0 0 1-14 0c0-4 2-5 3-8 1 2 2 2 2 3 2-2 3-5 3-8Z', blink: 'M12 2a10 10 0 0 0 0 20v-4a6 6 0 0 1 0-12ZM15 3l2 6 6 2-6 2-2 6-1-6-4-2 4-2Z', meteor: 'M22 2l-7 12a6 6 0 1 1-5-5ZM9 12a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z', bolt: 'M14 1L4 14h6l-2 9L20 9h-7Z', orb: 'M12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14ZM4 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm16 16a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z', shuriken: 'M12 1l2.500 8L23 12l-8.500 3L12 23l-2.500-8L1 12l8.500-3Zm0 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z', poison: 'M9 2h6v3l-1 1v3l5 8c1 3-1 5-3 5H8c-2 0-4-2-3-5l5-8V6L9 5Z', smoke: 'M7 19a5 5 0 0 1-1-10 6 6 0 0 1 11-2 6 6 0 0 1 1 12Z', dagger: 'M19 2l3 3L11 16l2 2-2 2-3-3-4 5-2-2 5-4-3-3 2-2 2 2Z', ghost: 'M12 2a8 8 0 0 0-8 8v12l3-3 2.500 3 2.500-3 2.500 3 2.500-3 3 3V10a8 8 0 0 0-8-8ZM9 12a1.500 2 0 1 1 0-4 1.500 2 0 0 1 0 4Zm6 0a1.500 2 0 1 1 0-4 1.500 2 0 0 1 0 4Z', spear: 'M22 2l-3 9-3-1L4 22l-2-2L14 8l-1-3Z', golem: 'M8 2h8v6H8ZM3 9h18v7h-4v-3h-1v9h-3v-5h-2v5H8v-9H7v3H3Z',
  sword: 'M20 2l2 2-1 5L11 17l2 2-2 2-3-3-4 4-2-2 4-4-3-3 2-2 2 2 8-10Z', helm: 'M4 20V11a8 8 0 0 1 16 0v9h-5v-6l2-3H7l2 3v6Z', armor: 'M7 3l5 3 5-3 5 4-3 5-1-1v10H6V11l-1 1-3-5Z', ring: 'M9 1h6l2 4-3 3a7 7 0 1 1-4 0L7 5Zm3 9a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z', amulet: 'M4 2h2c0 6 3 9 6 9s6-3 6-9h2c0 6-3 10-6 11l2 4-4 5-4-5 2-4C7 12 4 8 4 2Z',
  bag: 'M8 6V5a4 4 0 0 1 8 0v1h4l1 15H3L4 6Zm2 0h4V5a2 2 0 0 0-4 0Z', book: 'M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2Zm8 4H5v2h6Zm8 0h-6v2h6Z', scroll: 'M6 2h13v14h3v3c0 2-1 3-3 3H7c-2 0-3-1-3-3V6H2V4c0-1 2-2 4-2Zm3 5v2h7V7Zm0 5v2h7v-2Z', map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3Zm7 0v12l6 2V7Z', gear: 'M10 1h4l1 3 2 1 3-1 2 4-2 2v4l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-4L2 8l2-4 3 1 2-1Zm2 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z', home: 'M12 2l10 9h-3v10h-5v-6h-4v6H5V11H2Z', gem: 'M6 3h12l4 6-10 13L2 9Z', x: 'M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7Z',
};
const ic = (n, s = 24, col = 'currentColor') => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="${col}" fill-rule="evenodd" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
