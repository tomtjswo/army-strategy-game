/* 블록 스쿼드: 도트 배경. 하늘 띠 4색 + 달 + 먼 그림자 + 가까운 그림자 + 땅. 겹마다 다른 속도로 흐른다 */
(function (g) {
'use strict';
const LAND = [
  { sky: ['#3b2f6b', '#5a3f86', '#a5528c', '#e8815c'], moon: '#ffe08a', far: '#6a3563', near: '#3d2550', grass: '#58b04a', edge: '#377a3c', tuft: '#7fd05a', dirt: '#5b3a3a', speck: '#422a30', kind: 'wood' },
  { sky: ['#141a2e', '#1f2a44', '#2c3d5c', '#3f5a76'], moon: '', far: '#24304a', near: '#131a2b', grass: '#75859a', edge: '#4a5668', tuft: '#93a5ba', dirt: '#333b4d', speck: '#232938', kind: 'cave' },
  { sky: ['#c8553d', '#ee8a4a', '#f7b45e', '#fddc92'], moon: '#fff6cf', far: '#cf7d48', near: '#8f4a38', grass: '#e9c46a', edge: '#b5873a', tuft: '#f7dd92', dirt: '#8a5a35', speck: '#6b4229', kind: 'mesa' },
  { sky: ['#17254d', '#23406f', '#3f6f9c', '#8cbcd6'], moon: '#f6fcff', far: '#5583a6', near: '#274564', grass: '#eef7ff', edge: '#a9c8e0', tuft: '#ffffff', dirt: '#5d7a99', speck: '#48627f', kind: 'pine' },
  { sky: ['#1d0d1c', '#3f1426', '#7a2230', '#c8432f'], moon: '#ffb14a', far: '#4a1525', near: '#200b16', grass: '#80504c', edge: '#4f2c30', tuft: '#a86a5a', dirt: '#2f191e', speck: '#ff7a2e', kind: 'spike' },
  { sky: ['#120b2e', '#22145a', '#3b2588', '#6a45b8'], moon: '#8fe3ff', far: '#2c1a66', near: '#140b36', grass: '#6c5cc8', edge: '#41338f', tuft: '#9a8cf0', dirt: '#251a55', speck: '#8fe3ff', kind: 'gem' }];
const P = 256, cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }, hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) };
/* 한 바퀴 이어지는 물결 */
const wave = (x, a, b, c) => Math.sin(x / P * 6.2832 * a) * .55 + Math.sin(x / P * 6.2832 * b + 1.3) * .3 + Math.sin(x / P * 6.2832 * c + 4) * .15;
class Land {
  constructor() { this.c = cv(8, 8); this.x = this.c.getContext('2d') }
  build(i, w, h, gy, u) { // gy: 풀밭이 시작하는 높이, u: 1칸 크기(px)
    const key = [i, w, h, gy].join(); if (this.key === key) return; this.key = key; const L = this.L = LAND[i]; this.w = this.c.width = w; this.h = this.c.height = h; this.gy = gy; const band = Math.round(u * 1.75); this.band = band;
    const s = this.sky = cv(w, h), sx = s.getContext('2d'), R = (c, x, y, a, b, f) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)) };
    const cut = [0, .3, .56, .78, 1].map(v => Math.round(v * gy)); for (let k = 0; k < 4; k++) { R(sx, 0, cut[k], w, h, L.sky[k]); if (k) for (let x = 0; x < w; x += 4) { R(sx, x, cut[k] - 1, 2, 1, L.sky[k]); R(sx, x + 2, cut[k], 2, 1, L.sky[k - 1]) } }
    for (let k = 0; k < 26; k++) if (i !== 2) R(sx, hash(k) * w, hash(k + 50) * cut[2], 1, 1, k % 3 ? '#ffffff66' : '#ffffffcc');
    if (L.moon) { const r = Math.max(8, Math.round(gy * .11)), mx = Math.round(w * .72), my = Math.round(gy * .34); for (let y = -r; y <= r; y++) { const q = Math.round(Math.sqrt(r * r - y * y) / 2) * 2; R(sx, mx - q, my + y, q * 2, 1, L.moon) } R(sx, mx - r * .5, my - r * .3, 3, 2, '#00000014'); R(sx, mx + r * .1, my + r * .3, 4, 3, '#00000014') }
    const layer = (f, base, amp, step, seed) => { const c = cv(P, h), x = c.getContext('2d'); for (let a = 0; a < P; a += step) { const t = Math.round((base + wave(a + seed, 2, 5, 9) * amp) / step) * step; R(x, a, gy - t, step, t + 4, f) } return [c, x] };
    const [far, fx] = layer(L.far, gy * .3, gy * .13, 4, 0), [near, nx] = layer(L.near, gy * .11, gy * .05, 2, 90); this.far = far; this.near = near;
    const each = (n, fn) => { for (let k = 0; k < n; k++) fn(8 + (k + hash(k + i * 7) * .5) * (P - 24) / n, .7 + hash(k + 9 + i) * .6, k) }, b = gy;
    if (L.kind === 'wood') each(6, (x, z) => { const t = b * .3 * z; R(nx, x + 7, b - t, 4, t, L.near); R(nx, x, b - t - 6, 18, 14, L.near); R(nx, x + 3, b - t - 13, 12, 8, L.near); R(nx, x - 3, b - t, 24, 6, L.near) });
    if (L.kind === 'pine') each(8, (x, z) => { const t = b * .28 * z; for (let k = 0; k < 4; k++) { const q = 4 + k * 4; R(nx, x + 9 - q / 2, b - t + k * t * .2, q, t * .22, L.near); R(nx, x + 9 - q / 2, b - t + k * t * .2, Math.max(2, q / 3), 1, '#dff2ff') } R(nx, x + 8, b - 8, 2, 8, L.near) });
    if (L.kind === 'mesa') { each(3, (x, z) => { const t = b * .34 * z; R(fx, x, b - t, 34, t, L.far); R(fx, x + 4, b - t - 5, 26, 5, L.far); R(fx, x, b - t + 8, 34, 2, '#0000001a') }); each(5, (x, z) => { const t = b * .17 * z; R(nx, x + 5, b - t - 6, 4, t + 6, L.near); R(nx, x, b - t, 3, t * .4, L.near); R(nx, x, b - t + t * .35, 6, 3, L.near); R(nx, x + 11, b - t - 3, 3, t * .4, L.near); R(nx, x + 8, b - t + t * .2, 6, 3, L.near) }) }
    if (L.kind === 'cave') { each(9, (x, z) => { const t = b * .26 * z; for (let k = 0; k < t; k += 2) R(nx, x + k / t * 6, k, 14 - k / t * 12, 2, L.near) }); each(4, (x, z, k) => { const y = b * (.45 + hash(k) * .2); R(fx, x, y, 3, 9, k % 2 ? '#5fd6e8' : '#b48cff'); R(fx, x + 4, y + 3, 3, 6, k % 2 ? '#3a9ab4' : '#7f5bd0') }) }
    if (L.kind === 'spike') { each(7, (x, z) => { const t = b * .3 * z; for (let k = 0; k < t; k += 2) R(nx, x + 8 - k / t * 8, b - t + k, 2 + k / t * 16, 2, L.near) }); each(2, (x) => { const t = b * .5; for (let k = 0; k < t; k += 2) R(fx, x + 30 - k / t * 30, b - t + k, 12 + k / t * 60, 2, L.far); R(fx, x + 31, b - t, 10, 3, '#ff7a2e'); R(fx, x + 34, b - t + 3, 3, t * .4, '#ff7a2e'); R(fx, x + 39, b - t + 3, 2, t * .22, '#ffb14a') }) }
    if (L.kind === 'gem') each(8, (x, z, k) => { const t = b * .22 * z, c = ['#8fe3ff', '#d3a4ff', '#ff9ad6'][k % 3], y = k % 2 ? b - t : b * .5 - t; R(k % 2 ? nx : fx, x + 2, y, 5, t, c); R(k % 2 ? nx : fx, x, y + 4, 2, t - 7, c); R(k % 2 ? nx : fx, x + 5, y, 2, t, '#0000003a') });
    /* 땅: 풀밭 띠와 흙 */
    const gr = this.gr = cv(P, Math.max(8, h - gy + 4)), q = gr.getContext('2d'), o = 4; R(q, 0, o, P, band, L.grass); for (let x = 0; x < P; x += 3) if (hash(x + 3) > .45) R(q, x, o - 1 - Math.round(hash(x)), 1, 2, L.tuft); for (let k = 0; k < 40; k++) { const x = hash(k + 200) * P, y = o + 2 + hash(k + 300) * (band - 5); R(q, x, y, 3, 1, k % 3 ? L.edge : L.tuft); if (k % 4 === 0) R(q, x + 1, y - 1, 1, 1, L.tuft) }
    R(q, 0, o + band, P, 300, L.dirt); R(q, 0, o + band, P, 2, L.edge); for (let x = 0; x < P; x += 4) if (hash(x + 77) > .5) R(q, x, o + band + 2, 4, 1 + Math.round(hash(x) * 2), L.edge); for (let k = 0; k < 60; k++) R(q, Math.floor(hash(k + 400) * 62) * 4, o + band + 6 + Math.floor(hash(k + 500) * 22) * 4, 5, 2, L.speck);
  }
  draw(px, t) { const x = this.x, w = this.w, lay = (c, s, y) => { let o = -(Math.round(s) % P); for (; o < w; o += P) x.drawImage(c, o, y) }; x.imageSmoothingEnabled = false; x.drawImage(this.sky, 0, 0); lay(this.far, px * .12 + 40, 0); lay(this.near, px * .4, 0); lay(this.gr, px, this.gy - 4) }
}
g.LandArt = { LAND, Land };
})(window);
