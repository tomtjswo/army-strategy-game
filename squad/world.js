/* 블록 스쿼드: 월드맵. 테마(10곳)마다 이어진 풍경 한 장을 320x240 도트로 그린다.
   P 지점 좌표, M 그 자리에 놓는 그림 [종류, 옆, 위아래, 너비, 높이] */
(function (g) {
'use strict';
const W = 320, H = 240, LA = g.LandArt, hash = LA.hash;
const MAPS = [
  { P: [[36, 222], [94, 208], [138, 176], [222, 212], [286, 194], [270, 136], [212, 122], [104, 124], [42, 148], [56, 92]],
    M: [[['stump', 20, 2, 12, 10]], [['shroomhouse', 0, -6, 38, 36], ['shroomhouse', -26, -2, 24, 22], ['shroom', 24, 0, 13, 13]], [['mill', 6, -5, 46, 36]], [['cabin', 0, -6, 44, 36], ['logs', 28, 0, 18, 12]], [['cherry', -20, -12, 34, 34], ['cherry', 18, -10, 32, 32], ['cherry', 0, -5, 42, 42]], [['willow', -14, -8, 36, 40], ['reed', 24, -4, 12, 16]], [['bamboo', -14, -8, 20, 42], ['bamboo', 14, -8, 20, 42], ['bamboo', 0, -5, 22, 48]], [['web', 0, -6, 44, 38], ['grave', 26, 0, 10, 12]], [['arch', 0, -6, 44, 38], ['pillar', -28, -4, 10, 22]], [['elder', 0, -4, 74, 74]]] },
  { P: [[38, 66], [102, 78], [172, 70], [238, 62], [286, 104], [236, 146], [172, 156], [100, 146], [44, 190], [160, 226]],
    M: [[], [['stag', -14, -2, 14, 20], ['stag', 14, -2, 16, 26], ['stag', 2, -5, 10, 14]], [], [['nest', 0, -14, 30, 26]], [['mine', 0, -4, 40, 32], ['cart', -20, 1, 20, 14]], [['glow', -12, -4, 24, 32], ['glow', 14, -3, 20, 24]], [], [['ribs', 0, -4, 50, 28], ['skull', -26, 0, 14, 12]], [], [['throne', 0, -3, 50, 44], ['brazier', -34, -1, 12, 20], ['brazier', 34, -1, 12, 20]]] },
  { P: [[34, 220], [94, 206], [158, 222], [224, 212], [286, 186], [226, 152], [158, 162], [92, 144], [36, 130], [128, 94]],
    M: [[['cactus', -8, -6, 24, 36], ['cactus', 18, -2, 16, 24]], [['palm', -22, -6, 28, 34], ['palm', 20, -8, 28, 36]], [['tent', 0, -5, 42, 34], ['tent', 28, -1, 24, 20], ['flag', -26, -2, 12, 24]], [['rockarch', 0, -5, 48, 40]], [['pyramid', -20, -16, 40, 32], ['pyramid', 16, -12, 44, 36], ['pyramid', -4, -5, 34, 26]], [['sphinx', 0, -5, 46, 36], ['pillar', -30, -4, 9, 26]], [['buried', 0, -5, 46, 32], ['jar', 28, 0, 9, 10]], [['camel', -8, -6, 30, 24]], [['market', 0, -5, 44, 32], ['lamp', 25, -2, 9, 22]], [['gold', 0, -4, 66, 50], ['brazier', -42, -1, 10, 18], ['brazier', 42, -1, 10, 18]]] },
  { P: [[34, 220], [94, 224], [156, 208], [222, 218], [286, 196], [268, 136], [204, 144], [146, 156], [84, 144], [104, 92]],
    M: [[['pine', -14, -8, 22, 38], ['pine', 14, -7, 22, 36], ['pine', 0, -4, 24, 42]], [['igloo', 0, -5, 38, 26], ['snowman', 25, 0, 13, 20]], [], [['pine', -18, -5, 18, 30], ['pine', 18, -7, 16, 26]], [['icearch', 0, -5, 46, 42], ['icicle', -26, -3, 12, 24]], [['ship', 6, -5, 50, 38]], [['wolf', 0, -5, 42, 42]], [['bamboo', -22, -8, 12, 26], ['lamp', 24, -3, 9, 22]], [['tower', 0, -5, 30, 46]], [['castle', 0, -4, 72, 62]]] },
  { P: [[34, 220], [94, 204], [160, 216], [226, 220], [286, 200], [282, 146], [222, 152], [152, 160], [78, 146], [160, 98]],
    M: [[['spire', -12, -6, 22, 34], ['spire', 14, -4, 18, 26]], [['volcano', 0, -5, 58, 48]], [], [['burnt', -16, -7, 24, 36], ['burnt', 14, -6, 24, 34], ['burnt', 0, -3, 22, 30]], [['forge', 0, -5, 42, 38], ['anvil', -26, 0, 14, 10]], [['obsid', -12, -6, 20, 40], ['obsid', 12, -5, 20, 34]], [['skullgate', 0, -5, 50, 44], ['torch', -30, -2, 8, 20], ['torch', 30, -2, 8, 20]], [['torch', -26, -8, 8, 20], ['torch', 26, -8, 8, 20]], [['dragon', 0, -5, 58, 36]], [['heart', 0, -6, 44, 48]]] },
  { P: [[38, 220], [98, 208], [160, 224], [224, 210], [284, 182], [240, 140], [180, 154], [112, 150], [42, 132], [142, 92]],
    M: [[['gem', -10, -6, 24, 34], ['gem', 14, -4, 20, 26]], [['isle', 0, -14, 40, 34]], [['rune', 0, -5, 24, 38], ['rune', -20, -3, 14, 22]], [['eye', 0, -10, 42, 30]], [['planet', 0, -10, 42, 38]], [['shelf', 0, -5, 40, 34], ['candle', 26, -1, 8, 16]], [['clock', 0, -5, 28, 46]], [['mirror', 0, -5, 24, 40], ['mirror', 22, -3, 16, 28]], [['portal', 0, -4, 44, 44]], [['abyss', 0, -4, 66, 58]]] }
];
/* 도구 */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .47), by = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, css = c => `rgb(${c.map(v => Math.round(cl(v, 0, 255)))})`;
const vn = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, k = y - j, u = f * f * (3 - 2 * f), v = k * k * (3 - 2 * k), q = (a, b) => hash(a * 57 + b * 131 + s * 17 + .5); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v };
const fbm = (x, y, s) => vn(x / 44, y / 34, s) * .55 + vn(x / 19, y / 15, s + 3) * .3 + vn(x / 8, y / 7, s + 7) * .15;
/* 점들을 부드럽게 잇는 곡선 */
const curve = P => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.5); for (let k = 0; k < n; k++) { const t = k / n, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); o.push([f(0), f(1), i + t]) } } o.push([...P[P.length - 1], P.length - 1]); return o };
const cv = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c };
/* 외곽선을 두른 작은 그림 */
function stamp(x, f) { const a = cv(), b = cv(), p = b.getContext('2d'); f(a.getContext('2d')); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([i, j]) => p.drawImage(a, i, j)); p.globalCompositeOperation = 'source-in'; p.fillStyle = '#1b1426'; p.fillRect(0, 0, W, H); x.drawImage(b, 0, 0); x.drawImage(a, 0, 0) }
const dab = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), w, h) };
/* 숲을 채우는 작은 것들: 둥근 나무, 침엽수, 마른 가지, 바위, 선인장, 수정 */
const oval = (x, cx, cy, rx, ry, c, l, d) => { for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) { const e = (i / (rx + .4)) ** 2 + (j / (ry + .4)) ** 2; if (e > 1) continue; const t = (-i / rx - j / ry * 1.3) * .5 + by(cx + i, cy + j) * .8; dab(x, t > .42 ? l : t < -.42 ? d : c, cx + i, cy + j, 1, 1) } };
const tone = (c, k) => css(k > 1 ? mix(c, [255, 246, 214], k - 1) : mix(c, [24, 16, 44], 1 - k));
const BIT = {
  tree: (x, a, b, c, z) => { dab(x, '#1b142655', a - 5, b - 1, 11, 2); dab(x, '#4a2f30', a - 1, b - 4, 2, 4); oval(x, a, b - 8, 5 + z, 5 + z, tone(c, 1), tone(c, 1.32), tone(c, .62)) },
  pine: (x, a, b, c, z) => { dab(x, '#1b142640', a - 4, b - 1, 9, 2); dab(x, '#4a2f30', a - 1, b - 3, 2, 3); for (let j = 0; j < 12 + z * 2; j++) { const w = 1 + (j % 5) + (j >> 2); dab(x, tone(c, .7), a - w, b - 15 - z * 2 + j, w * 2 + 1, 1); dab(x, tone(c, 1.1), a - w, b - 15 - z * 2 + j, w, 1); if (j % 5 === 0) dab(x, '#f4fbff', a - w, b - 15 - z * 2 + j, w + 1, 1) } },
  dead: (x, a, b, c) => { dab(x, tone(c, .6), a, b - 10, 2, 10); dab(x, tone(c, .6), a - 4, b - 9, 4, 1); dab(x, tone(c, .6), a - 4, b - 12, 1, 4); dab(x, tone(c, .6), a + 2, b - 7, 3, 1); dab(x, tone(c, .6), a + 5, b - 10, 1, 4) },
  rock: (x, a, b, c, z) => { dab(x, '#1b142640', a - 5, b - 1, 11, 2); oval(x, a, b - 3, 4 + z, 3, tone(c, .85), tone(c, 1.25), tone(c, .5)) },
  cactus: (x, a, b) => { dab(x, '#1b142640', a - 3, b - 1, 8, 2); dab(x, '#3f8a5a', a, b - 10, 3, 10); dab(x, '#6fc07a', a, b - 10, 1, 9); dab(x, '#3f8a5a', a - 3, b - 7, 2, 3); dab(x, '#3f8a5a', a - 2, b - 5, 2, 1); dab(x, '#3f8a5a', a + 4, b - 8, 2, 3) },
  gem: (x, a, b, c, z) => { for (let j = 0; j < 9 + z * 2; j++) { const w = j < 4 ? j >> 1 : 2; dab(x, '#7fd8ff', a - w, b - 9 - z * 2 + j, w + 1, 1); dab(x, '#5a6ae0', a + 1, b - 9 - z * 2 + j, w, 1) } }
};
const FILL = [['tree', 'tree', 'tree', 'tree', 'rock'], [], ['cactus', 'rock', 'rock'], ['pine', 'pine', 'pine', 'rock'], ['rock', 'dead', 'rock'], ['gem']];
/* 하늘과 먼 산이 있는 지상 지도의 색: 풀빛은 land.js의 장소 색을 그대로 쓴다 */
const SKY = [['#4b3a86', '#a5528c', '#f0955e', '#ffd08a'], 0, ['#b5486a', '#ee8a4a', '#fdc978', '#fff0c0'], ['#17254d', '#2c5a86', '#6fb0cc', '#d6f0f6'], ['#1d0d1c', '#4a1428', '#a8322e', '#ff8a3a']], HOR = 46;
function sky(I, A) { const C = SKY[A].map(rgb); for (let y = 0; y < HOR + 30; y++) for (let x = 0; x < W; x++) { const t = cl(y / HOR * 3 + by(x, y) * .9, 0, 2.99); I(x, y, C[Math.round(t)]) } }
/* 물길과 못 */
const RIVER = [{ L: [[176, 40], [156, 70], [152, 100], [184, 128], [172, 160], [160, 186], [190, 220], [186, 250]], w: 7, c: '#3f8fd0', l: '#9fe0ff' }, 0, 0, 0, { L: [[160, 92], [164, 112], [150, 132], [152, 158], [172, 186], [156, 206], [120, 226], [104, 250]], w: 8, c: '#ff6a1e', l: '#ffd84a' }];
const POND = [[[262, 146, 38, 15, '#2f7a78', '#8fe8c0']], [], [[96, 212, 26, 9, '#2f9fc0', '#a8f0f0']], [[156, 208, 40, 15, '#8fd4ee', '#f0fcff'], [312, 122, 50, 40, '#2f6a94', '#8fd0e8'], [148, 160, 20, 7, '#5ac0c8', '#ffe0ea']], [[160, 218, 30, 11, '#ff6a1e', '#ffe05a']]];
const cache = {};
function paint(A, loop) {
  const key = A + '_' + loop; if (cache[key]) return cache[key]; const m = MAPS[A], Ls = m.P.map((_, i) => LA.scene(A * 10 + i + 1 + loop * 60)), G = Ls.map(L => rgb(L.grass)), out = cv(), x = out.getContext('2d'), im = x.createImageData(W, H), d = im.data, road = curve(m.P), I = (a, b, c) => { const i = (b * W + a) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255 };
  const near = (a, b) => { let s = 0, c = [0, 0, 0]; m.P.forEach(([p, q], i) => { const w = 1 / (((a - p) ** 2 + ((b - q + 10) * 1.3) ** 2) / 300 + .35) ** 2; s += w; c[0] += G[i][0] * w; c[1] += G[i][1] * w; c[2] += G[i][2] * w }); return c.map(v => v / s) };
  const wet = new Float32Array(W * H), way = new Uint8Array(W * H), rv = RIVER[A] && curve(RIVER[A].L), disc = (arr, a, b, r, v) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const p = Math.round(a + i), q = Math.round(b + j); if (i * i + j * j <= r * r + 1 && p >= 0 && q >= 0 && p < W && q < H) arr[q * W + p] = v } };
  const deco = [];
  if (A === 1) cave(); else if (A === 5) abyss(); else {
    sky(I, A);
    if (rv) rv.forEach(([a, b], i) => disc(wet, a, b, Math.round(RIVER[A].w * (.45 + Math.min(1, i / rv.length * 1.2) * .55)), 1)); (POND[A] || []).forEach(([a, b, rx, ry], k) => { for (let j = -ry * 1.4 | 0; j < ry * 1.4; j++) for (let i = -rx * 1.4 | 0; i < rx * 1.4; i++) { const p = a + i, q = b + j; if (p < 0 || q < HOR || p >= W || q >= H) continue; if ((i / rx) ** 2 + (j / ry) ** 2 + (vn(p / 9, q / 7, 5) - .5) * .8 < 1) wet[q * W + p] = k + 2 } });
    road.forEach(([a, b]) => disc(way, a, b, 3, 1));
    /* 먼 산 두 겹 */
    const far = rgb(Ls[9].far), mid = mix(rgb(Ls[9].near), G[9], .35), peak = [[56, 0], 0, [128, 12], [104, 44], [160, 40]][A];
    for (let a = 0; a < W; a++) { const p = Math.exp(-(((a - peak[0]) / 58) ** 2)) * peak[1], t1 = HOR - 8 - vn(a / 30, 1, A + 9) * 26 - vn(a / 9, 2, A) * 6 - p, t2 = HOR + 3 - vn(a / 22, 5, A + 4) * 15 - vn(a / 6, 3, A) * 4 - p * .5; for (let b = Math.max(0, Math.round(t1)); b < HOR + 30; b++) { const lit = vn(a / 7 + b / 8, b / 9, 4) + by(a, b) * .3, c = b >= t2 ? mid : far; let k = lit > .55 ? 1.14 : lit < .34 ? .82 : 1; I(a, b, A === 3 && b < (b >= t2 ? t2 : t1) + 9 + lit * 7 ? (lit > .45 ? [246, 252, 255] : [186, 214, 236]) : mix(c, k > 1 ? [255, 230, 200] : [20, 12, 40], Math.abs(k - 1))) } }
    /* 땅: 높낮이에 빛을 비춰 물결치는 언덕으로 */
    for (let b = HOR; b < H; b++) for (let a = 0; a < W; a++) {
      const top = HOR + 6 + vn(a / 26, 8, A) * 12; if (b < top) continue; const i = b * W + a, h = fbm(a, b, A * 11), s = (h - fbm(a + 3, b + 4, A * 11)) * 7 + by(a, b) * .34, step = Math.round(cl(s, -1, 1) * 2) / 2; let c = near(a, b); c = step > 0 ? mix(c, [255, 246, 200], step * .2) : mix(c, [40, 20, 70], -step * .3); if (b < top + 2) c = mix(c, [255, 246, 214], .3);
      if (A === 2) { const w = Math.sin(a / 13 + b / 5 + h * 9); if (w > .82 + by(a, b) * .3) c = mix(c, [255, 244, 200], .3); else if (w < -.86) c = mix(c, [120, 60, 40], .16) }
      const w = wet[i]; if (w) { const q = w === 1 ? RIVER[A] : { c: POND[A][w - 2][4], l: POND[A][w - 2][5] }, e = !wet[i - W] || !wet[i - 1] || !wet[i + 1] || !wet[i + W]; c = e ? rgb(q.l) : mix(rgb(q.c), rgb(q.l), vn(a / 7, b / 2.6, 2) > .66 ? .5 : vn(a / 15, b / 6, 6) * .25); if (!wet[i - 2 * W] && !e) c = mix(c, [16, 16, 50], .28) }
      if (way[i]) { const e = !way[i - W] || !way[i + W] || !way[i - 1] || !way[i + 1]; c = w && !(A === 3 && w === 2) ? (a % 4 === 0 ? [70, 42, 44] : e ? [92, 58, 50] : [176, 122, 78]) : e ? mix(c, [60, 34, 40], .42 + by(a, b) * .3) : mix(c, A === 3 ? [150, 176, 206] : A === 4 ? [190, 140, 120] : [240, 208, 150], .55 + by(a, b) * .25) }
      I(a, b, c);
    }
    if (A === 3) for (let a = 0; a < W; a++) { const y0 = 13 + Math.sin(a / 24) * 6 + Math.sin(a / 9) * 2; for (let k = 0; k < 16; k++) { const y = Math.round(y0 + k), i = (y * W + a) * 4; if (by(a, y) + .5 < (1 - k / 16) * .75) I(a, y, mix([d[i], d[i + 1], d[i + 2]], k < 6 ? [110, 255, 190] : [170, 130, 255], .5)) } }
    /* 빈 땅을 숲과 바위로 채운다 */
    const F = FILL[A], big = m.M.flatMap((l, i) => l.map(([, dx, dy, w, h]) => [m.P[i][0] + dx - w / 2 - 3, m.P[i][1] + dy - h, m.P[i][0] + dx + w / 2 + 3, m.P[i][1] + dy + 5]));
    const gap = A === 0 || A === 3 ? 12 : 19; for (let b = HOR + 22; b < H + 4; b += gap * .62) for (let a = 4; a < W; a += gap) { const s = a * 3.1 + b * 7.7 + A, p = Math.round(a + hash(s) * gap), q = Math.round(b + hash(s + 1) * gap * .6), i = Math.min(H - 1, q) * W + Math.min(W - 1, p); if (fbm(p, q, 40 + A) < (A === 0 ? .36 : A === 3 ? .44 : .42) || big.some(o => p > o[0] - 5 && p < o[2] + 5 && q > o[1] - 1 && q < o[3] + 9)) continue; let bad = 0; for (let j = -13; j <= 3 && !bad; j += 2) for (let e = -7; e <= 7; e += 2) { const z = i + j * W + e; if (z > 0 && z < W * H && (way[z] || wet[z] && j > -5)) { bad = 1; break } } if (bad || m.P.some(([u, v]) => Math.abs(u - p) < 14 && Math.abs(v - q) < 12)) continue;
      let k = F[Math.floor(hash(s + 2) * F.length)], c = near(p, q); if (A === 0) { c = mix(c, [30, 90, 60], .3); if (Math.hypot(p - 36, q - 214) < 46) c = [[232, 120, 60], [240, 170, 70], [206, 80, 66]][Math.floor(hash(s + 4) * 3)]; else if (Math.hypot(p - 286, q - 180) < 44) c = [255, 158, 196]; else if (Math.hypot(p - 104, q - 116) < 42) k = 'dead' } else if (A === 3) c = [58, 116, 122]; else if (A === 4) c = [92, 66, 78]; else if (A === 2) c = [196, 140, 92]; deco.push([q, z => BIT[k](z, p, q, c, Math.floor(hash(s + 3) * 2.4))]) }
  }
  /* 동굴 단면: 바위 속에 방과 굴을 판다 */
  function cave() {
    const R = m.P.map(([p, q], i) => [p, q - [22, 20, 18, 22, 18, 20, 20, 17, 20, 24][i], [40, 33, 38, 34, 34, 36, 34, 40, 42, 56][i], [30, 27, 25, 29, 25, 27, 28, 24, 30, 31][i]]), inn = new Uint8Array(W * H), C = Ls.map(L => mix(rgb(L.sky[2]), rgb(L.grass), .2));
    for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { const n = (vn(a / 9, b / 8, 3) - .5) * .55 + (vn(a / 4, b / 4, 8) - .5) * .18; if (R.some(([p, q, rx, ry], i) => ((a - p) / rx) ** 2 + ((b - q) / ry) ** 2 + n < 1 && b < m.P[i][1] + 5 + n * 5)) inn[b * W + a] = 1 }
    road.forEach(([a, b]) => { for (let j = -15; j <= 3; j++) for (let i = -6; i <= 6; i++) { const p = Math.round(a + i), q = Math.round(b + j); if (p >= 0 && p < W && q >= 0 && q < H && Math.abs(i) < 7 - Math.max(0, -j - 11)) inn[q * W + p] = 1 } });
    for (let b = 66; b < 152; b++) for (let a = 162; a < 184; a++) if (Math.abs(a - 173) < 9 + vn(1, b / 6, a > 173 ? 1 : 2) * 3) inn[b * W + a] = 1; // 호수에서 떨어지는 폭포길
    for (let b = 0; b < 44; b++) for (let a = 6; a < 66; a++) if (Math.abs(a - 34) < 28 - b * .25 + vn(b / 5, 1, 4) * 5) inn[b * W + a] = 2; // 바깥 하늘
    const at = (a, b) => a < 0 || b < 0 || a >= W || b >= H ? 0 : inn[b * W + a];
    for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { const v = at(a, b); let c;
      if (v) { let s = 0; c = [0, 0, 0]; let glow = 0; m.P.forEach(([p, q], i) => { const e = ((a - p) ** 2 + ((b - q + 14) * 1.2) ** 2), w = 1 / (e / 260 + .3) ** 2; s += w; for (let k = 0; k < 3; k++) c[k] += C[i][k] * w; glow = Math.max(glow, Math.exp(-e / 520)) }); c = c.map(z => z / s); const t = cl(glow + by(a, b) * .3); c = t > .62 ? mix(c, [255, 240, 210], .26) : t > .34 ? c : mix(c, [14, 10, 34], t > .14 ? .34 : .55); if (vn(a / 6, b / 9, 6) < .3) c = mix(c, [10, 8, 30], .18);
        if (v === 2) { const u = cl(b / 40 + by(a, b) * .25); c = mix([92, 150, 214], [255, 214, 150], Math.round(u * 4) / 4) }
        if (!at(a, b + 1) || !at(a, b + 2)) c = mix(near(a, b), [255, 250, 230], .25); else if (!at(a, b + 3) || !at(a, b + 5)) c = near(a, b); if (!at(a, b - 1) || !at(a, b - 3)) c = mix(c, [8, 6, 24], .5) }
      else { const h = fbm(a, b, 21), s = (h - fbm(a + 3, b + 3, 21)) * 8 + by(a, b) * .4, l = Math.round(cl(s, -1, 1) * 2) / 2; c = mix([44, 46, 70], [70, 52, 82], vn(a / 60, b / 50, 9)); c = l > 0 ? mix(c, [150, 150, 190], l * .28) : mix(c, [10, 8, 26], -l * .5); if (at(a, b - 1) || at(a, b - 2)) c = mix(near(a, b), [20, 14, 40], .3); else if (at(a - 1, b) || at(a + 1, b) || at(a, b + 1)) c = [18, 14, 34] }
      I(a, b, c) }
    const lake = (p, q, rx, ry, c1, l1) => { for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) if ((i / rx) ** 2 + (j / ry) ** 2 < 1) I(p + i, q + j, rgb(j < -ry + 2 || (i / rx) ** 2 + (j / ry) ** 2 > .8 ? l1 : (vn((p + i) / 5, (q + j) / 1.6, 3) > .62 ? l1 : c1))) };
    lake(172, 64, 33, 6, '#1f8fb0', '#8ff0f0'); for (let b = 64; b < 150; b++) for (let a = 166; a < 181; a++) { const s = vn(a / 1.6, b / 16, 5); I(a, b, s > .62 ? [240, 252, 255] : s > .4 ? [150, 216, 250] : [74, 146, 220]) } lake(172, 150, 26, 5, '#2f7fd0', '#c8f4ff'); // 폭포는 땅속 호수에서 지하 폭포로 이어진다
    for (let b = 194; b < H; b++) for (let a = 16; a < 74; a++) if (Math.abs(a - 45) < 25 - (b - 194) * .16 + vn(b / 6, 1, a > 45 ? 3 : 6) * 5) I(a, b, mix([24, 30, 74], [8, 6, 24], cl((b - 194) / 34 + by(a, b) * .3))); // 낭떠러지
    [[82, 96, 116, 60], [206, 226, 258, 34], [262, 284, 306, 74], [60, 100, 132, 114], [122, 160, 196, 182]].forEach((l, k) => { const y = l[3]; l.slice(0, 3).forEach((a, i) => deco.push([1, z => { for (let j = 0; j < 9 + i * 2; j++) dab(z, j % 3 ? '#39406a' : '#5a6596', a - ((9 + i * 2 - j) >> 2), y + j - 12, Math.max(1, (9 + i * 2 - j) >> 1), 1) }])) });
    deco.push([190, z => { for (let a = 14; a < 76; a++) { const s = Math.round(Math.sin((a - 14) / 62 * Math.PI) * 5); dab(z, a % 4 === 0 ? '#5a3a34' : '#b88452', a, 189 + s, 1, 3); dab(z, '#7a5a44', a, 180 + s, 1, 1); if (a % 8 === 0) dab(z, '#7a5a44', a, 180 + s, 1, 9) } }]);
    deco.push([66, z => { for (let i = 0; i < 26; i++) { const a = 4 + hash(i) * 62; dab(z, i % 2 ? '#4c9a4a' : '#7ac860', a, 38 + hash(i + 40) * 8, 3, 2 + hash(i + 9) * 4 | 0) } }]);
  }
  /* 심연: 별바다에 뜬 섬들과 빛다리 */
  function abyss() {
    const C = [[16, 10, 44], [40, 24, 96], [96, 44, 150], [214, 96, 196]]; for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { const r = Math.hypot((a - 142) * .8, b - 70), an = Math.atan2(b - 70, a - 142), sw = Math.sin(an * 2 + r / 15) * .5 + .5, t = cl(fbm(a, b, 77) * 1.5 - .35 + sw * Math.exp(-r / 80) * .9 + by(a, b) * .28, 0, 1) * 3; I(a, b, C[Math.min(3, Math.round(t))]) }
    for (let k = 0; k < 170; k++) { const a = Math.floor(hash(k + 3) * W), b = Math.floor(hash(k + 700) * H), c = k % 5 ? [200, 214, 255] : [255, 255, 255]; I(a, b, c); if (k % 13 === 0) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([i, j]) => a + i >= 0 && a + i < W && b + j >= 0 && b + j < H && I(a + i, b + j, [150, 160, 240])) }
    road.forEach(([a, b], i) => { for (let j = -1; j <= 2; j++) for (let e = -2; e <= 2; e++) { const p = Math.round(a + e), q = Math.round(b + j); if (p >= 0 && p < W && q >= 0 && q < H) I(p, q, j === 2 ? [70, 60, 170] : i % 6 < 3 ? [190, 240, 255] : [130, 170, 250]) } });
    m.P.forEach(([p, q], i) => { const rx = i === 9 ? 46 : 28, dp = i === 9 ? 40 : 24, c = G[i]; for (let j = -7; j < dp; j++) for (let e = -rx; e <= rx; e++) { const a = p + e, b = q + j + 1; if (a < 0 || a >= W || b < 0 || b >= H) continue; const top = (e / rx) ** 2 + (j / 7) ** 2 < 1, w = rx * (1 - (j / dp)) ** .8 * (.82 + vn(a / 5, 2, i) * .3); if (top) I(a, b, (e / rx) ** 2 + (j / 7) ** 2 > .8 ? mix(c, [255, 255, 255], .4) : mix(c, vn(a / 6, b / 3, 4) > .55 ? [255, 255, 255] : [40, 20, 90], .14)); else if (j > 0 && Math.abs(e) < w) { const s = vn(a / 4, b / 9, i) - e / rx * .35 + by(a, b) * .2; I(a, b, s > .62 ? [130, 120, 220] : s > .36 ? [84, 70, 170] : [46, 34, 112]) } } });
  }
  x.putImageData(im, 0, 0);
  if (A === 4) { const gl = x.createRadialGradient(160, 40, 4, 160, 40, 90); gl.addColorStop(0, '#ff7a2ea0'); gl.addColorStop(1, '#ff4a1a00'); x.fillStyle = gl; x.fillRect(0, 0, W, 130) }
  if (A === 2) { const gl = x.createRadialGradient(92, 132, 6, 92, 132, 46); gl.addColorStop(0, '#1a1f6ac0'); gl.addColorStop(1, '#1a1f6a00'); x.fillStyle = gl; x.fillRect(30, 80, 130, 100) }
  m.M.forEach((l, i) => l.forEach(([k, dx, dy, w, h]) => { const [p, q] = m.P[i]; deco.push([q + dy + .5, z => { if (A !== 5) { z.fillStyle = '#140c2844'; for (let j = -2; j <= 2; j++) { const r = Math.round(w * .46 * Math.sqrt(1 - j * j / 6.5)); z.fillRect(p + dx - r, q + dy + j, r * 2, 1) } } stamp(z, t => LA.mark(t, Ls[i], p + dx, q + dy, w, h, k)) }]) }));
  deco.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f(x));
  const ag = LA.AGAIN[loop % LA.AGAIN.length]; if (ag[1]) { x.globalAlpha = ag[2] * .7; x.fillStyle = ag[1]; x.fillRect(0, 0, W, H); x.globalAlpha = 1 }
  /* 가장자리를 살짝 어둡게 */
  for (let k = 0; k < 7; k++) { x.strokeStyle = `rgba(24,14,40,${.34 - k * .045})`; x.lineWidth = 1; x.strokeRect(k + .5, k + .5, W - 1 - k * 2, H - 1 - k * 2) }
  return cache[key] = { c: out, road };
}
/* 고정 그림 + 지나온 길 점선 + 움직이는 것. stage: 지금 스테이지 */
function draw(x, area, stage, t) {
  const A = area % 6, m = paint(A, Math.floor(area / 6)), done = stage - 1 - area * 10; x.imageSmoothingEnabled = false; x.drawImage(m.c, 0, 0);
  m.road.forEach(([a, b, k], i) => { if (i % 7 > 2) return; const on = k < done; if (i % 7 === 0) { dab(x, '#2a1a30', a - 2, b - 2, 5, 5); dab(x, on ? '#fff3b8' : '#a596b4', a - 1, b - 1, 3, 3) } });
  const md = (v, n) => ((v % n) + n) % n, dot = (n, f) => { for (let k = 0; k < n; k++) f(k, hash(k + 11), hash(k + 57), hash(k + 91)) };
  if (A === 0) { dot(12, (k, a, b, c) => dab(x, k % 2 ? '#ffd0e4' : '#ff9ec4', 250 + md(a * 70 - t * 9 * (.6 + b), 70), 140 + md(b * 60 + t * 7, 60), 2, 1)); dot(9, (k, a, b) => Math.sin(t * 2 + k * 2) > 0 && dab(x, '#eaff8a', 232 + a * 70 + Math.sin(t + k) * 4, 112 + b * 36, 2, 2)); dot(26, (k, a, b) => dab(x, '#cfe8ffb0', 190 + a * 44, 76 + md(b * 46 + t * 90, 46), 1, 4)); smoke(212, 172) }
  if (A === 1) { dot(26, (k, a, b) => dab(x, k % 3 ? '#ffffff' : '#a8dcff', 166 + a * 14, 68 + md(b * 82 + t * 70, 82), 1, 5)); dot(12, (k, a, b) => dab(x, '#e8fbff90', 152 + a * 40 + Math.sin(t * 2 + k) * 2, 146 - md(b * 9 + t * 5, 9), 3, 2)); dot(10, (k, a, b) => Math.sin(t * 1.6 + k) > -.2 && dab(x, '#8ffff0', 212 + a * 46, 142 - md(b * 34 + t * 5, 34), 1, 2)); dot(3, (k, a) => { const p = 238 + Math.sin(t * 1.3 + k * 2) * 22, q = 32 + Math.cos(t * 1.7 + k * 3) * 8, w = Math.floor(t * 8 + k) % 2; dab(x, '#1a1230', p - 3, q - w, 3, 1); dab(x, '#1a1230', p, q, 2, 2); dab(x, '#1a1230', p + 2, q - w, 3, 1) }) }
  if (A === 2) { dot(16, (k, a, b) => dab(x, '#ffeec080', md(a * W + t * 22 * (.5 + b), W), 100 + b * 136, 5, 1)); dot(9, (k, a, b) => Math.sin(t * 3 + k * 1.7) > .5 && dab(x, '#fffbe0', 98 + a * 60, 46 + b * 40, 2, 2)); dot(9, (k, a, b) => Math.sin(t * 2 + k) > -.3 && dab(x, '#ffffff', 66 + a * 54, 98 + b * 26, 1, 1)); smoke(156, 188) }
  if (A === 3) { dot(46, (k, a, b, c) => dab(x, '#ffffff', md(a * W - t * 6 + Math.sin(t + k) * 5, W), md(b * H + t * 13 * (.6 + c), H), k % 4 ? 1 : 2, k % 4 ? 1 : 2)); smoke(142, 156); smoke(154, 154) }
  if (A === 4) { dot(34, (k, a, b, c) => dab(x, k % 3 ? '#ff9a3a' : '#ffe08a', md(a * W + Math.sin(t * 1.4 + k) * 6, W), H - md(b * H + t * 16 * (.5 + c), H), k % 4 ? 1 : 2, k % 4 ? 1 : 2)); smoke(94, 152, 1); if (Math.sin(t * 3) > 0) m.road.length && dot(12, (k, a, b) => dab(x, '#fff0a0', 136 + a * 48, 212 + b * 10, 3, 1)) }
  if (A === 5) { dot(30, (k, a, b) => Math.sin(t * 2.2 + k * 1.9) > .3 && dab(x, k % 3 ? '#ffffff' : '#ffc6f4', a * W, b * H, k % 5 ? 1 : 2, k % 5 ? 1 : 2)); dot(18, (k, a, b, c) => { const r = 56 - md(c * 56 + t * 9, 56), q = a * 6.28 + t * .5 + r / 14; dab(x, '#ffd0ff', 142 + Math.cos(q) * r, 62 + Math.sin(q) * r * .6, 1, 1) }) }
  if (A !== 1 && A !== 5) [[60, 18, 4, 0], [210, 60, 6, 9], [330, 176, 5, 4]].forEach(([a, b, v, s], k) => cloud(md(a + t * v, W + 90) - 50, b, s, A === 4 ? '#5a3444' : '#ffffff', k ? .3 : .6));
  function smoke(a, b, dark) { for (let k = 0; k < 4; k++) { const u = md(t * .35 + k / 4, 1), r = 1 + u * 3; x.globalAlpha = (1 - u) * .6; dab(x, dark ? '#4a3040' : '#ffffff', a + Math.sin(u * 5 + k) * 3 - r / 2, b - u * 18, Math.ceil(r), Math.ceil(r)); x.globalAlpha = 1 } }
  function cloud(a, b, s, c, o) { x.globalAlpha = o; [[0, 5, 38, 4], [5, 2, 24, 4], [11, 0, 12, 3], [-5, 7, 48, 2]].forEach(([p, q, w, h]) => dab(x, c, a + p, b + q, w + (q === 5 ? s : 0), h)); x.globalAlpha = 1 }
}
g.World = { W, H, MAPS, draw, paint };
})(window);
