/* 가게 바깥 도시: 건물, 인도, 사거리, 신호등, 차, 행인. view.js가 모양 도구(kit)를 넘겨 준다 */
window.CITY = kit => {
const T = THREE, { rbox, cyl, sph, build, mesh, G, MAT, FURN, TREE, FLOWER, CAR, PET, canvasTex, clamp, Person, PALM, HANOK } = kit, PI = Math.PI;
const GLOW = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#ffc566', emissiveIntensity: 0 }); // 해가 지면 불이 켜지는 창문
const GLASS = new T.MeshLambertMaterial({ color: '#d5f2fb', transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide });
const box = (w, h, d) => new T.BoxGeometry(w, h, d);
const WALL = ['#e8b48c', '#d98d74', '#f1d9b0', '#b9cdd6', '#c9a58a', '#e9c9c0', '#a8bfa8', '#d8cfc2', '#c97f64', '#f0e4d0'], SIGN = ['#e2473c', '#2f9d78', '#2c6ca3', '#c9753d', '#8a6fd1', '#cf5a8a'];
const NAME = ['카페 구름', '동네빵집', '꽃다방', '책방 달', '튼튼약국', '하루마트', '사진관', '문구점', '세탁소', '떡집', '안경점', '악기점'];

/* 글자가 든 간판. 글꼴이 늦게 오면 다시 그린다 */
function label(text, bg, fg, w, h) {
  const cv = document.createElement('canvas'); cv.width = Math.round(w / h * 96); cv.height = 96; const g = cv.getContext('2d'), tx = new T.CanvasTexture(cv);
  const draw = () => { g.fillStyle = bg; g.fillRect(0, 0, cv.width, 96); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 62; do g.font = '700 ' + s + 'px NSR, sans-serif'; while (g.measureText(text).width > cv.width - 30 && --s > 18); g.fillText(text, cv.width / 2, 51); tx.needsUpdate = true };
  draw(); if (document.fonts) document.fonts.load('700 62px NSR', text).then(draw).catch(() => { }); tx.anisotropy = 4;
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx, color: '#f2ece6' }));
}

// 지역마다 다른 거리: 벽 색, 간판 이름, 높이 배수, 땅 색
const TOWN = {
  home: {}, hanok: { wall: ['#f4ead6', '#efe2c8', '#e8d8b8'], name: ['전통찻집', '한지공방', '떡집', '한복집', '엿가게', '도자기'], h: .55, floor: ['#cdbf9f', '#b9aa88'] },
  uni: { wall: ['#c4785d', '#d6a07e', '#e9d9b8', '#b9cdb0', '#cf8f73'], name: ['복사집', '서점', '떡볶이집', '카페 과제', '오락실', '문구점', '만화방', '빵집'], h: .9 },
  beach: { wall: ['#ffffff', '#d9f1fb', '#ffe9c9', '#ffd9cc', '#cfeee4'], name: ['튜브 빌려요', '조개구이', '서핑 학교', '기념품', '횟집', '아이스크림'], h: .7, floor: ['#ecdcb8', '#dcc89c'] },
  office: { wall: ['#8fb0c8', '#a9c3d4', '#7d97ae', '#c3d0d8', '#93a7b5'], name: ['은행', '커피 회사', '우체국', '편의점', '세무사', '빌딩약국'], h: 1.7, floor: ['#cfd4d8', '#bcc3c9'], glass: 1 },
  city: { wall: ['#5b4d80', '#7a5f94', '#45507d', '#8a5a80', '#4f5f86'], name: ['극장', '노래방', '백화점', '패션몰', '볼링장', '야시장', '클럽 달'], h: 1.55, floor: ['#a9a3b5', '#968fa5'], neon: 1 },
};
function building(A, B, o) { // A 벽 조각, B 창문 조각
  if (o.th === 'hanok') { const { x, z, w, d, k, h } = o; for (const q of HANOK(w * .82, Math.min(d, 3.2) * .8, Math.min(1.5, h), k)) { const c = q.slice(); c[2] += x; c[4] += z; A.push(c) } if (o.shop) o.put(label(o.shop, '#6b4630', '#fff6e2', Math.min(w * .6, 1.9), .36), x, z + Math.min(d, 3.2) * .4 + .35, 1.2); return }
  const { x, z, w, d, h, c, sn } = o, k = o.th === 'office' || o.th === 'city' ? o.k * 5 + 3 - (o.k % 3) : o.k, snow = sn === 3, fl = Math.max(1, Math.round(h / 1.45)), fh = h / fl, tr = k % 2 ? '#fff6e6' : '#7a5a48', roof = snow ? '#f4f8fa' : ['#8d9aa3', '#a99b8c', '#7f9a7c', '#b06b52'][k % 4];
  A.push([box(w, h, d), c, x, h / 2, z]);
  if (k % 5 === 4) { const r = w > d ? d : w; A.push([new T.CylinderGeometry(.01, r * .74, r * .42, 4, 1), snow ? '#ffffff' : '#b5563f', x, h + r * .21, z, 0, PI / 4, 0, w > d ? [w / d, 1, 1.02] : [1.02, 1, d / w]]) } // 지붕 있는 집
  else {
    A.push([box(w + .14, .22, d + .14), tr, x, h + .04, z], [box(w - .24, .06, d - .24), roof, x, h + .14, z]);
    if (k % 3 === 0) A.push([cyl(.42, .42, .6, 14), '#5aa9c9', x - w * .22, h + .55, z - d * .15], [box(.95, .1, .95), '#6b6f78', x - w * .22, h + .2, z - d * .15]);
    if (k % 3 === 1) A.push([box(.7, .4, .5), '#dfe4e6', x + w * .2, h + .35, z], [box(.7, .4, .5), '#dfe4e6', x + w * .2, h + .35, z - .8], [cyl(.18, .18, .03, 12), '#7f8890', x + w * .2, h + .56, z]);
    if (k % 3 === 2) { A.push([box(w * .5, .16, .5), '#8a5a38', x, h + .22, z + d * .22]); for (let i = 0; i < 4; i++) A.push([sph(.24, 8), i % 2 ? '#5cae52' : '#7cc562', x - w * .2 + i * w * .13, h + .42, z + d * .22]) }
  }
  for (let f = 0; f < fl; f++) { const y = f * fh, g = f === 0;
    if (f) A.push([box(w + .08, .07, d + .08), tr, x, y, z]);
    if (o.th === 'office' && !(g && o.shop)) { B.push([box(w - .3, fh * .62, .1), '#8fd4f2', x, y + fh * .54, z + d / 2]); for (let i = 1; i < 4; i++) A.push([box(.05, fh * .62, .14), '#eef4f7', x - w / 2 + w * i / 4, y + fh * .54, z + d / 2]) }
    const n = Math.max(1, Math.floor(w / 1.15)); if (!(g && o.shop) && o.th !== 'office') for (let i = 0; i < n; i++) { const X = x + (i - (n - 1) / 2) * w / n; A.push([box(.66, .84, .06), tr, X, y + fh * .56, z + d / 2]); B.push([box(.54, .72, .09), '#a9d8ea', X, y + fh * .56, z + d / 2]) }
    const m = Math.max(1, Math.floor(d / 1.3)); for (let i = 0; i < m; i++) for (const s of [-1, 1]) { const Z = z + (i - (m - 1) / 2) * d / m; A.push([box(.06, .84, .66), tr, x + s * w / 2, y + fh * .56, Z]); B.push([box(.09, .72, .54), '#a9d8ea', x + s * w / 2, y + fh * .56, Z]) } }
  if (o.th === 'city' && h > 4) { const N = ['#ff5f9e', '#5fe0d0', '#ffd23e', '#ff8a3a']; B.push([box(.5, h * .4, .1), N[k % 4], x + w * .3, h * .6, z + d / 2 + .12], [box(w * .55, .7, .1), N[(k + 1) % 4], x - w * .12, h * .82, z + d / 2 + .12], [box(w + .1, .08, .1), N[(k + 2) % 4], x, h - .1, z + d / 2 + .08]) }
  if (o.shop) { const s = SIGN[k % 6], F = z + d / 2; // 1층 가게: 통유리, 문, 줄무늬 차양
    B.push([box(w * .56, .8, .08), '#bfe6f2', x - w * .14, .62, F]); A.push([box(w * .6, .2, .1), tr, x - w * .14, .12, F], [box(.62, 1.05, .1), s, x + w * .32, .53, F]); B.push([box(.4, .6, .12), '#d9f1f7', x + w * .32, .68, F]);
    const n = Math.round(w / .4); for (let i = 0; i < n; i++) A.push([box(w / n, .05, .6), i % 2 ? '#fffaf0' : s, x + (i - (n - 1) / 2) * w / n, 1.16, F + .26, .42]);
    o.put(label(o.shop, s, '#ffffff', Math.min(w * .8, 2.4), .4), x, F + .06, 1.48) }
}

class City {
  constructor(view) { this.v = view; this.t = 0; this.g = new T.Group(); view.sc.add(this.g); this.cars = []; this.peds = []; this.pets = []; this.max = 14 }
  /* 가게 크기에 맞춰 도시를 다시 놓는다 */
  build(L, sn, put, flat, th = 'home') {
    const TW = TOWN[th], WL = TW.wall || WALL, NM = TW.name || NAME, hk = TW.h || 1, sea = th === 'beach', hill = th === 'hanok';
    const { W } = L, D = L.F + .8, cx = W / 2 - .5, R0 = D + 2.6, R1 = D + 6.6, C0 = W + 6.4, C1 = W + 10.4, A = [], B = []; Object.assign(this, { W, D, C0, C1, AZ: D + 1.15, BZ: D + 7.5, EX: W + 5.5, FX: W + 11.3 });
    const tile = (a, b, n) => canvasTex(128, 128, g => { g.fillStyle = a; g.fillRect(0, 0, 128, 128); g.strokeStyle = b; g.lineWidth = 3; for (const y of [0, 64]) for (const x of [0, 64]) g.strokeRect(x + (y ? 32 : 0), y, 64, 64), g.strokeRect(x - 32, 64, 64, 64) }, n, n);
    flat(240, 240, cx, D / 2, -.07, tile(sn === 3 ? '#e6ebee' : TW.floor ? TW.floor[0] : '#d9d2c6', sn === 3 ? '#d6dde1' : TW.floor ? TW.floor[1] : '#c9c0b2', 170));
    const road = '#6d737e', line = '#fdfdfb', yel = '#ffcf4a';
    flat(240, 4, cx, D + 4.6, -.05, null, road); flat(4, 240, W + 8.4, D / 2, -.049, null, road);
    const curb = (w, d, x, z) => A.push([box(w, .1, d), '#eee9df', x, -.03, z]); // 연석
    for (const z of [R0 - .06, R1 + .06]) { curb(120, .14, C0 - 60.6, z); curb(80, .14, C1 + 40.6, z) } for (const x of [C0 - .06, C1 + .06]) { curb(.14, 80, x, R0 - 40.6); curb(.14, 80, x, R1 + 40.6) }
    const P = (w, d, x, z, c) => A.push([box(w, .012, d), c, x, -.042, z]); // 노면 표시
    for (let i = 0; i < 22; i++) { P(1.2, .1, W + 4 - 1.4 - i * 2.3, D + 4.6, yel); P(1.2, .1, C1 + 3.4 + i * 2.3, D + 4.6, yel); if (i < 16) { P(.1, 1.2, W + 8.4, D - .8 - i * 2.3, yel); P(.1, 1.2, W + 8.4, D + 10.4 + i * 2.3, yel) } }
    for (let i = 0; i < 6; i++) { const o = .42 + i * .63; for (const x of [this.EX, this.FX]) P(1.15, .36, x, R0 + o, line); for (const z of [this.AZ - .1, this.BZ + .1]) P(.36, 1.15, C0 + o, z, line) }
    P(.16, 1.8, W + 4.45, D + 5.6, line); P(.16, 1.8, W + 12.35, D + 3.6, line); P(1.8, .16, C0 + 1, D + .3, line); P(1.8, .16, C1 - 1, D + 8.65, line);
    // 건물: 뒤쪽은 높고, 카메라가 도는 옆쪽과 앞쪽은 낮다
    const H = (i, a, b) => a + (i * 7 % 5) / 4 * (b - a), at = (o, i) => { o.h *= hk; if (o.shop) o.shop = NM[NAME.indexOf(o.shop) % NM.length]; building(A, B, { c: WL[(i * 3 + 1) % WL.length], k: sea ? i * 5 + 4 : i, sn, put, th, ...o }) };
    // 가게 뒤: 바다, 산, 학교는 건물 대신 풍경을 놓는다
    if (sea) { const s = sn === 3 ? '#f0ece0' : '#f3dfae'; for (const [a, b] of [[-60, C0 - .3], [C1 + .3, 70]]) { const x = (a + b) / 2, w = b - a; A.push([box(w, .05, 6), s, x, -.05, -6.4], [box(w, .06, 90), '#3fa9d6', x, -.05, -54], [box(w, .062, 1.6), '#7fd0ea', x, -.045, -9.6], [box(w, .066, .35), '#ffffff', x, -.043, -8.9]); for (let i = 0; i < 26; i++) { const X = a + (i * 37 % 100) / 100 * w; A.push([box(1.2 + i % 3 * .5, .02, .1), '#bfeaf7', X, -.005, -11 - i * 1.1]) } }
      for (let i = 0; i < 7; i++) { const x = -15 + i * 4.3; if (x > C0 - 1.4) break; const c = ['#ff7f5a', '#ffd23e', '#3fb6a8', '#e2574a'][i % 4]; A.push([cyl(.03, .03, 1.3, 6), '#ffffff', x, .6, -6], [cyl(.04, .85, .32, 8), c, x, 1.3, -6], [cyl(.05, .45, .17, 8), '#ffffff', x, 1.4, -6], [box(.6, .06, 1.3), i % 2 ? '#ffffff' : c, x + .9, .06, -6, 0, .1]); if (i % 2) put(mesh(PALM(1.35)), x + 2.1, -4.6, 0, i) }
      for (const [x, z, c] of [[-9, -17, '#e2473c'], [1, -23, '#ffffff'], [W + 1, -15, '#ffb52e'], [W + 17, -20, '#3fb6a8']]) A.push([box(1.9, .4, .8), c, x, .15, z], [box(.7, .4, .6), '#fffaf0', x - .3, .5, z], [cyl(.03, .03, 1.7, 6), '#7a4e32', x + .3, 1, z], [new T.CylinderGeometry(.01, .7, 1.3, 3, 1), '#ffffff', x + .55, 1.2, z, 0, 0, 0, [1, 1, .1]]);
      A.push([cyl(.55, .75, 3.6, 14), '#ffffff', -13, 1.8, -13], [cyl(.63, .68, .6, 14), '#e2473c', -13, 1.6, -13], [cyl(.4, .4, .5, 12), '#ffe38f', -13, 3.8, -13], [cyl(.03, .55, .4, 12), '#e2473c', -13, 4.2, -13], [sph(1.6, 10), '#a99b8c', -13, -.6, -13]) }
    if (hill) { const g = [['#8cc46f', '#6faa5c'], ['#5fa552', '#4a8c45'], ['#d59a4a', '#c0763a'], ['#eef4f6', '#dbe6ea']][sn]; [[-20, -21, 11, 7], [-7, -25, 12, 9.5], [6, -23, 11, 7.5], [W + 6, -27, 14, 10], [W + 20, -22, 11, 7], [W + 33, -26, 13, 9], [-34, -24, 13, 8]].forEach(([x, z, r, h], i) => A.push([new T.ConeGeometry(r, h, 9, 1), g[i % 2], x, h / 2 - .2, z, 0, i]));
      A.push([box(120, .1, 13), g[0], cx, -.08, -12.2]); for (let i = 0; i < 6; i++) { const x = -17 + i * 5.3; if (x < C0 - 2.4 || x > C1 + 2.4) at({ x, z: -6.6 - (i % 2) * 1.6, w: 4.4, d: 3.4, h: 2.4 }, i) } for (let i = 0; i < 15; i++) { const x = -19 + i * 2.6, z = -9.8 - (i * 7 % 5) * .8; if (x < C0 - 1 || x > C1 + 1) put(mesh(G('tree' + sn + 3, () => TREE(sn, 3))), x, z, 0, i, 1.2 + (i % 3) * .25) } }
    if (th === 'uni') { const g = ['#9bd47c', '#83cc62', '#d8c272', '#f2f7f9'][sn], x0 = Math.min(cx - 2, C0 - 9.5); A.push([box(34, .1, 7), g, C0 - 18, -.03, -6.2], [box(2.4, .12, 7), '#e9d8b8', x0, -.03, -6.2]); building(A, B, { x: x0, z: -11.6, w: 15, d: 4, h: 4.4, c: '#c4785d', k: 7, sn, put, th }); A.push([box(3, 7.4, 3), '#d08a6e', x0, 3.7, -9.8], [box(3.3, .25, 3.3), '#fff6e6', x0, 7.4, -9.8], [new T.CylinderGeometry(.01, 2.3, 2.2, 4, 1), '#4f7f68', x0, 8.6, -9.8, 0, PI / 4], [cyl(.85, .85, .1, 22), '#fffaf0', x0, 5.9, -8.28, PI / 2], [box(.07, .6, .06), '#43231a', x0, 6.15, -8.2], [box(.45, .07, .06), '#43231a', x0 + .2, 5.9, -8.2], [box(1.5, 1.8, .1), '#7a4e32', x0, .9, -8.28]); put(label('꼬마 대학교', '#2f6b52', '#fffaf0', 3.4, .62), x0, -8.2, 2.5); for (let i = 0; i < 8; i++) { const x = x0 - 8.4 + i * 2.4; if (Math.abs(x - x0) > 1.5 && x < C0 - 1.2) put(mesh(G('tree' + sn + i % 3, () => TREE(sn, i % 3))), x, -4.7 - (i % 2) * 2, 0, i, 1.15) } }
    let i = 0; if (!sea && !hill && th !== 'uni') for (let x = -26; x < W + 5; i++) { const w = 3 + (i * 5 % 4) * .7; if (x + w > W + 5.2) break; at({ x: x + w / 2, z: -6.2, w: w - .15, d: 4.4, h: H(i, 3.6, 7.2) }, i); x += w } // 뒷골목 건너
    for (let x = -4.6, j = 0; x > -30; j++) { const w = 3.6 + (j % 3) * .6; at({ x: x - w / 2, z: D - 3.1, w: w - .12, d: 4.6, h: H(j + 2, 2.9, 3.8), shop: NAME[j % 12] }, j + 1); if (D > 9) at({ x: x - w / 2, z: D - 8.6, w: w - .3, d: 3.6, h: H(j, 2.4, 3.4) }, j + 4); x -= w }
    for (let x = W + 12.6, j = 0; x < W + 38; j++) { const w = 3.8 + (j % 3) * .6; at({ x: x + w / 2, z: D - 1.9, w: w - .12, d: 4.8, h: H(j + 1, 2.9, 4), shop: NAME[(j + 6) % 12] }, j + 3); at({ x: x + w / 2, z: D + 11.2, w: w - .15, d: 4.4, h: H(j, 2.4, 3) }, j + 2); x += w }
    for (let z = D - 7.4, j = 0; z > (sea || hill ? -1 : -20); j++, z -= 4.6) at({ x: W + 15.2, z, w: 4.6, d: 4.4, h: H(j + 3, 3, 4.6) }, j + 5);
    for (let x = -17, j = 0; x > -34; j++, x -= 4.4) at({ x, z: D + 11.4, w: 4.2, d: 4.4, h: H(j + 1, 2.2, 3) }, j + 6);
    // 길 건너 공원
    const GR = ['#9bd47c', '#83cc62', '#d8c272', '#f2f7f9'][sn], pw = W + 17, px = (W + 3.6 - 13.4) / 2; A.push([box(pw, .12, 11), GR, px, -.02, D + 14.2], [box(pw, .14, 1.1), '#e9d8b8', px, -.02, D + 12.6], [cyl(1.9, 1.9, .16, 28), '#d5cbbb', cx, 0, D + 12.6], [cyl(1.6, 1.6, .18, 28), '#7cc8e6', cx, .01, D + 12.6], [cyl(.3, .4, .5, 14), '#d5cbbb', cx, .25, D + 12.6], [sph(.2, 10), '#dff4fb', cx, .6, D + 12.6]);
    const tree = (x, z, k = 1) => { if (sea) return put(mesh(G('palm', () => PALM(1))), x, z, 0, x * 3, k * 1.15); const q = Math.abs(Math.round(x * 7 + z * 13)) % 8; put(mesh(G('tree' + sn + q, () => TREE(sn, q))), x, z, 0, x * 3, k) }, fl = (x, z) => { const q = Math.abs(Math.round(x * 5 + z * 3)) % 3; put(mesh(G('fl' + sn + q, () => FLOWER(sn, q))), x, z, 0, z) }, furn = (k, x, z, r = 0, s = 1) => put(mesh(G(k, FURN[k])), x, z, 0, r, s);
    for (let j = 0; j < 9; j++) { tree(-11.5 + j * (pw - 3) / 8, D + 10.2 + (j % 2) * .3, 1.05); if (j % 2) tree(-10 + j * (pw - 3) / 8, D + 16, 1.25) } for (const s of [-3.4, 3.4]) furn('bench', cx + s, D + 11.6, PI, .95); fl(cx - 2.5, D + 14); fl(cx + 2.6, D + 14.2); fl(cx - 5, D + 11);
    // 인도의 가로수, 가로등, 버스 정류장. 문 앞은 비운다
    const pit = (x, z, k) => { A.push([box(.95, .05, .95), '#8a6a4c', x, -.03, z], [box(1.08, .04, 1.08), '#f3eee4', x, -.035, z]); tree(x, z, k) };
    for (const x of [-15.5, -11, -3, W + 1.4]) pit(x, D + 2.02, .78); for (const x of [W + 16, W + 21]) pit(x, D + 2.02, .85); for (const z of [D - 5, D - 9.5]) { pit(W + 5.75, z, .85); pit(W + 11.1, z - 1, .85) } for (const x of [-9, -3, W - 2]) furn('lamp', x, D + 7.15, 0, 1.25);
    for (const x of [-1.2, W + 3.4]) furn('lamp', x, D + 2.3, 0, 1.25); furn('post', -5.4, D + 2.2); furn('hydrant', W - 1.2, D + 2.3); for (const [x, z] of [[-3.6, 1.2], [-3.4, 4.6], [-3.7, -2.2]]) { tree(x, z, .85); A.push([cyl(.42, .36, .34, 14), '#a8674a', x, .12, z]) } fl(-3.5, 2.9); fl(W + 5.4, D - 2.6); furn('bench', -3.6, 6, PI / 2, .85); A.push([box(.6, .7, .5), '#4f8a6a', -3.7, .33, -.5], [box(.66, .08, .56), '#3d6f54', -3.7, .71, -.5], [box(.6, .7, .5), '#5a7fa8', -3.7, .33, .1], [box(.66, .08, .56), '#46668a', -3.7, .71, .1]); furn('bike', -2.2, D - .4, .2); furn('bike', -2.5, D - 1.1, .3);
    A.push([box(2.3, .07, .9), '#2f9d78', -7.4, 1.42, D + 2.05], [box(2.1, .06, .3), '#c9824a', -7.4, .34, D + 2.2], ...[-1.05, 1.05].map(s => [box(.07, 1.4, .07), '#4b4a57', -7.4 + s, .7, D + 2.4]), ...[-.8, .8].map(s => [box(.06, .34, .2), '#4b4a57', -7.4 + s, .17, D + 2.2]), [box(.06, 1.7, .06), '#4b4a57', -8.9, .85, D + 2.3], [cyl(.26, .26, .05, 16), '#2c6ca3', -8.9, 1.75, D + 2.3, PI / 2]);
    // 신호등: 기둥은 한 덩어리, 켜진 불만 따로
    this.lamps = []; const lamp = (x, z, dx, dz, main) => { A.push([cyl(.05, .07, 2.3, 8), '#4b4a57', x, 1.15, z], [box(dx ? 1.1 : .06, .06, dz ? 1.1 : .06), '#4b4a57', x + dx * .55, 2.26, z + dz * .55], [box(.3, .5, .3), '#33383d', x + dx, 2.1, z + dz]); const m = new T.Mesh(G('siglamp', () => [[sph(.17, 10), '#ffffff', 0, 0, 0]]), new T.MeshBasicMaterial()); put(m, x + dx, z + dz, 2.38); m.castShadow = false; this.lamps.push([m, main]) };
    lamp(C0 - .35, R0 - .3, 0, .9, 1); lamp(C1 + .35, R1 + .3, 0, -.9, 1); lamp(C1 + .35, R0 - .3, -.9, 0, 0); lamp(C0 - .35, R1 + .3, .9, 0, 0);
    put(mesh(A), 0, 0); const b = new T.Mesh(kit.build(B), GLOW); put(b, 0, 0);
    this.spawn();
  }
  sig() { const t = this.t % 24; return t < 11 ? [1, 0, 11 - t] : t < 13.5 ? [0, 0, 0] : t < 21.5 ? [0, 1, 21.5 - t] : [0, 0, 0] } // [찻길 초록, 옆길 초록, 남은 초]
  spawn() {
    const { W, D } = this; this.lo = -34; this.hi = W + 40; this.zlo = -26; this.zhi = D + 34;
    if (!this.cars.length) { const K = [['sedan', '#e2473c', 1.7], ['bus', '#2f9d78', 2.6], ['taxi', '#ffb52e', 1.8], ['truck', '#5aa9e6', 2.2], ['sedan', '#f4f1ea', 1.7], ['scooter', '#ff9ec0', .9], ['sedan', '#3f5f8a', 1.7], ['van', '#fffaf0', 2], ['taxi', '#ff8f3a', 1.8], ['sedan', '#7cc96f', 1.7], ['truck', '#b48ae0', 2.2], ['sedan', '#4b4a57', 1.7]];
      K.forEach(([k, c, len], i) => { const m = mesh(CAR[k](c)); m.scale.setScalar(1.08); this.g.add(m); this.cars.push({ m, len: len * 1.08, ln: i % 4 === 3 ? 2 + (i >> 2) % 2 : i % 2, max: k === 'bus' ? 2.6 : 2.9 + i % 3 * .35, v: 2 }) }) }
    const n = [0, 0, 0, 0]; for (const c of this.cars) { const o = this.lane(c.ln); c.s = o.a + 3 + n[c.ln]++ * (o.b - o.a) / 5.4 }
    if (!this.peds.length) for (let i = 0; i < 16; i++) { const p = new Person(Math.random() * 1e6 | 0, 'guest', { k: i === 5 ? 'student' : i === 9 ? 'slow' : null, kid: i === 3 }); p.g.traverse(m => { m.castShadow = false }); this.g.add(p.g); this.peds.push({ p, i, sp: .85 + Math.random() * .45, off: (Math.random() - .5) * .5, wait: 0 }) }
    if (!this.pets.length) { const dog = mesh(PET('#d9a066')), cat = mesh(PET('#5b5566')); this.g.add(dog, cat); this.pets = [{ m: dog, dog: 1, x: 0, z: 0 }, { m: cat, x: -1.5, to: 2, wait: 2 }] }
    const { AZ, BZ, EX, FX } = this, N = this.N = [[-24, AZ], [EX, AZ], [EX, -18], [FX, AZ], [W + 28, AZ], [FX, -18], [-24, BZ], [EX, BZ], [EX, D + 24], [FX, BZ], [W + 28, BZ], [FX, D + 24]]; this.E = [[1], [0, 0, 2, 3, 7], [1], [1, 4, 5, 9], [3], [3], [7], [6, 6, 8, 9, 1], [7], [7, 10, 11, 3], [9], [9]];
    this.peds.forEach((q, i) => { const a = i < 9 ? (i % 3 === 2 ? 7 : 1) : i % 12, E = this.E[a]; q.a = a; q.b = i < 9 ? (a === 7 ? 6 : 0) : E[i % E.length]; if (i % 2) [q.a, q.b] = [q.b, q.a]; const f = this.cross(q.a, q.b) ? 0 : (i * .37 + .1) % 1, A = N[q.a], B = N[q.b]; q.x = A[0] + (B[0] - A[0]) * f; q.z = A[1] + (B[1] - A[1]) * f; q.go = !this.cross(q.a, q.b); q.hv = 0 });
  }
  cross(a, b) { const k = Math.min(a, b) + '-' + Math.max(a, b); return k === '1-7' || k === '3-9' ? 2 : k === '1-3' || k === '7-9' ? 1 : 0 } // 2: 찻길을 건넌다(옆길이 초록일 때), 1: 옆길을 건넌다
  lane(l) { const { W, D } = this; return l === 0 ? { a: this.lo, b: this.hi, stop: W + 4.3, dir: 1, at: D + 5.6 } : l === 1 ? { a: -this.hi, b: -this.lo, stop: -(W + 12.5), dir: -1, at: D + 3.6 } : l === 2 ? { a: this.zlo, b: this.zhi, stop: D + .1, dir: 1, at: this.C0 + 1, z: 1 } : { a: -this.zhi, b: -this.zlo, stop: -(D + 8.8), dir: -1, at: this.C1 - 1, z: 1 } }
  step(dt, guests) {
    dt = Math.min(dt, .1); this.t += dt; const [gm, gc, left] = this.sig(); for (const [m, main] of this.lamps) m.material.color.set((main ? gm : gc) ? (left < 2.2 ? '#ffc62e' : '#3fd07a') : '#ff4a3c');
    for (let l = 0; l < 4; l++) { const o = this.lane(l), Q = this.cars.filter(c => c.ln === l).sort((a, b) => b.s - a.s), ok = l < 2 ? gm && left > 1.2 : gc && left > 1.2;
      Q.forEach((c, i) => { const f = c.s + c.len / 2, brake = c.v * c.v / 14; let gap = i ? Q[i - 1].s - Q[i - 1].len / 2 - f - .55 : 99; const d = o.stop - f; if (!ok && d > -.05 && d >= brake - .05) gap = Math.min(gap, d); const vt = Math.min(c.max, Math.sqrt(Math.max(0, gap) * 6)); c.v += clamp(vt - c.v, -9 * dt, 1.8 * dt); if (c.v < .02) c.v = 0; c.s += Math.min(c.v * dt, Math.max(0, gap));
        if (c.s > o.b) { const last = Math.min(...Q.map(q => q.s)); c.s = Math.min(o.a, last - 6) } // 끝까지 가면 맨 뒤로 다시 들어온다
        const p = c.s * o.dir; o.z ? c.m.position.set(o.at, -.04, p) : c.m.position.set(p, -.04, o.at); c.m.rotation.y = o.z ? -o.dir * PI / 2 : o.dir > 0 ? 0 : PI }) }
    const seen = this.peds.slice(0, this.max), N = this.N;
    for (const q of this.peds) { q.p.g.visible = q.i < this.max; if (q.i >= this.max) continue;
      const cr = this.cross(q.a, q.b); if (!q.go) { if (cr === 2 ? gc && left > 5.4 : gm && left > 5.4) q.go = true } if (q.wait > 0) q.wait -= dt;
      const A = N[q.a], B = N[q.b], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L; let side = (q.x - A[0]) * -uz + (q.z - A[1]) * ux, al = (B[0] - q.x) * ux + (B[1] - q.z) * uz, vx = 0, vz = 0;
      if (q.go && q.wait <= 0) { const w = clamp((q.off + .22 + (q.dodge || 0) - side) * 1.6, -.6, .6); vx = (ux - uz * w) * q.sp; vz = (uz + ux * w) * q.sp; q.dodge = (q.dodge || 0) * (1 - dt * .8) }
      for (const o of [...seen, ...guests]) { if (o === q) continue; const dx = q.x - o.x, dz = q.z - o.z, d = Math.hypot(dx, dz) || .01; if (d > 1.3) continue; const ahead = -(dx * ux + dz * uz); if (q.go && ahead > .1) q.dodge = clamp((q.dodge || 0) + (dx * -uz + dz * ux >= 0 ? 1 : -1) * dt * 1.4, -.45, .45); if (d < .5) { const k = (.5 - d) * (o.p ? .5 : 1) * Math.min(1, dt * 12); q.x += dx / d * k; q.z += dz / d * k } }
      q.x += vx * dt; q.z += vz * dt; const sp = Math.hypot(vx, vz); if (sp > .05) { const a = Math.atan2(vx, vz); let e = a - q.p.ang; e = Math.atan2(Math.sin(e), Math.cos(e)); q.face = q.p.ang + e } else if (!q.go) q.face = Math.atan2(ux, uz);
      if (!cr && q.go && q.wait <= 0 && Math.random() < dt * .012) q.wait = 1.5 + Math.random() * 3; // 가끔 멈춰 두리번
      if (al < .25) { const E = this.E[q.b].filter(n => n !== q.a), from = q.a; q.a = q.b; q.b = E.length ? E[Math.random() * E.length | 0] : from; q.go = !this.cross(q.a, q.b) }
      q.p.pose(dt, { x: q.x, z: q.z, ang: q.face || 0, v: sp, move: sp > .05 }) }
    const [dog, cat] = this.pets, m = this.peds[0], a = m.p.ang; { const tx = m.x - Math.sin(a) * .1 + Math.cos(a) * .5, tz = m.z - Math.cos(a) * .1 - Math.sin(a) * .5, k = Math.min(1, dt * 5); dog.x += (tx - dog.x) * k; dog.z += (tz - dog.z) * k; dog.m.position.set(dog.x, m.wait > 0 || !m.go ? 0 : Math.abs(Math.sin(this.t * 9)) * .035, dog.z); dog.m.rotation.y = a - PI / 2 }
    const cz = -1.6; if (cat.wait > 0) cat.wait -= dt; else { const d = cat.to - cat.x; if (Math.abs(d) < .05) { cat.wait = 2 + Math.random() * 6; cat.to = Math.random() * (this.W + 2) - 1 } else { cat.x += Math.sign(d) * Math.min(Math.abs(d), dt * .9); cat.m.rotation.y = d > 0 ? 0 : PI } } cat.m.position.set(cat.x, Math.abs(Math.sin(cat.x * 9)) * .03, cz);
  }
}
return { City, GLOW, GLASS, label, box };
};
