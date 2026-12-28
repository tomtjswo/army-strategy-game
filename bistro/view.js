/* 3D 화면. 위에서 가게 전체를 내려다본다. 칸 (x,z)의 한가운데가 좌표 (x,0,z) */
(function () {
const T = THREE, { DISH, clamp, layout } = SIM, PI = Math.PI;

/* ───── 모양 만들기: 여러 조각을 색까지 합쳐 한 덩어리로 ───── */
const col = new T.Color();
function rbox(w, h, d, r) { // 모서리가 둥근 상자
  r = Math.min(r ?? .06, w / 2, h / 2, d / 2); const g = new T.BoxGeometry(2, 2, 2, 4, 4, 4), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2], v = [0, 0, 0], q = [0, 0, 0];
  for (let i = 0; i < p.count; i++) { let l = 0; for (let a = 0; a < 3; a++) { const c = p.getComponent ? p.getComponent(i, a) : p.array[i * 3 + a], s = Math.sign(c), m = Math.abs(c); v[a] = s * (m > .9 ? H[a] : m > .4 ? H[a] - r : 0); q[a] = v[a] - clamp(v[a], -(H[a] - r), H[a] - r); l += q[a] * q[a] }
    l = Math.sqrt(l) || 1; for (let a = 0; a < 3; a++) { const nn = q[a] / l; n.array[i * 3 + a] = nn; p.array[i * 3 + a] = v[a] - q[a] + nn * r } }
  return g;
}
const cyl = (a, b, h, s = 16) => new T.CylinderGeometry(a, b, h, s), sph = (r, s = 14) => new T.SphereGeometry(r, s, s * .7 | 0), tor = (r, t) => new T.TorusGeometry(r, t, 6, 20).rotateX(PI / 2), half = r => new T.SphereGeometry(r, 16, 8, 0, PI * 2, 0, PI / 2);
const m4 = new T.Matrix4(), eu = new T.Euler(), qu = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3();
function build(parts) { // [모양, 색, x, y, z, rx, ry, rz, 크기]
  let n = 0, ni = 0; for (const p of parts) { n += p[0].attributes.position.count; ni += p[0].index.count }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = new Uint32Array(ni); let o = 0, oi = 0;
  for (const [g0, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1] of parts) { const g = g0.clone(); Array.isArray(s) ? v2.set(...s) : v2.set(s, s, s); g.applyMatrix4(m4.compose(v1.set(x, y, z), qu.setFromEuler(eu.set(rx, ry, rz)), v2)); col.set(c); const k = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
    for (let i = 0; i < k; i++) { C[(o + i) * 3] = col.r; C[(o + i) * 3 + 1] = col.g; C[(o + i) * 3 + 2] = col.b } const ix = g.index.array; for (let i = 0; i < ix.length; i++) I[oi + i] = ix[i] + o; o += k; oi += ix.length }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(I, 1)); return g;
}
const MAT = new T.MeshLambertMaterial({ vertexColors: true });
const mesh = (parts, sh = true) => { const m = new T.Mesh(Array.isArray(parts) ? build(parts) : parts, MAT); m.castShadow = sh; m.receiveShadow = true; return m };
const geo = {}, G = (k, f) => geo[k] || (geo[k] = build(f()));

/* ───── 음식 ───── */
const plate = (c = '#ffffff') => [[cyl(.25, .17, .05, 20), c, 0, .025, 0], [cyl(.19, .19, .012, 20), '#eef1f4', 0, .053, 0]];
const bowl = (c, soup) => [[cyl(.24, .14, .16, 20), c, 0, .08, 0], [cyl(.215, .215, .01, 20), soup, 0, .161, 0]];
const FOOD = {
  ramen: () => [...bowl('#e2473c', '#f08a2c'), [tor(.11, .025), '#ffe08a', 0, .17, 0], [tor(.05, .025), '#ffe9a8', .02, .175, .01], [sph(.075, 10), '#ffffff', -.09, .17, .06, 0, 0, 0, [1, .5, 1]], [sph(.04, 8), '#ffb21f', -.09, .2, .06, 0, 0, 0, [1, .6, 1]], [rbox(.06, .02, .06, .01), '#4fae45', .1, .18, -.07, 0, .5, 0], [rbox(.05, .02, .05, .01), '#4fae45', .12, .18, .05]],
  pork: () => [...plate(), ...[-.1, 0, .1].flatMap((x, i) => [[rbox(.085, .035, .26, .017), '#c96a45', x, .085, 0, 0, .15, .1], [rbox(.025, .038, .25, .012), '#ffd9b8', x + .01, .087, 0, 0, .15, .1]]), [sph(.05, 8), '#5cb84a', .15, .08, .13]],
  rice: () => [...plate('#dff0ff'), [cyl(.03, .13, .17, 3), '#ffffff', -.07, .14, 0, 0, .3, 0], [rbox(.1, .07, .06, .01), '#26382c', -.07, .09, .09, 0, .1, 0], [cyl(.03, .12, .16, 3), '#fffdf5', .1, .135, -.04, 0, 1, 0], [sph(.03, 8), '#ff7a59', .1, .22, -.04]],
  egg: () => [...plate(), ...[-.12, -.04, .04, .12].map((x, i) => [cyl(.075, .075, .07, 14), i % 2 ? '#ffd23e' : '#ffc21f', x, .13, 0, 0, 0, PI / 2 - .25]), [sph(.035, 8), '#e2473c', .02, .1, .14]],
  jjigae: () => [[cyl(.24, .18, .18, 20), '#3b3431', 0, .09, 0], [cyl(.205, .205, .01, 20), '#d8381f', 0, .181, 0], [rbox(.09, .05, .09, .015), '#fff6e6', -.07, .19, .03], [rbox(.08, .05, .08, .015), '#fffaf0', .07, .19, .07, 0, .5, 0], [rbox(.1, .02, .05, .01), '#58b04a', .05, .2, -.08, 0, .7, 0], [rbox(.08, .03, .06, .01), '#f2794f', -.05, .19, -.1]],
  tonkatsu: () => [...plate('#fff3e0'), ...[-.09, -.02, .05].map(x => [rbox(.06, .07, .22, .025), '#d08a35', x, .09, 0, 0, 0, .15]), [rbox(.2, .02, .05, .01), '#6b2e18', -.02, .13, 0], [sph(.08, 8), '#a5dc7a', .15, .08, .02, 0, 0, 0, [.8, .7, 1.2]]],
  bibim: () => [[cyl(.25, .17, .17, 20), '#4a4340', 0, .085, 0], [cyl(.215, .215, .01, 20), '#fff7ea', 0, .172, 0], ...['#58b04a', '#ff8a2b', '#c9543c', '#ffe08a', '#8a5a3a'].map((c, i) => [sph(.06, 8), c, Math.cos(i * 1.257) * .13, .175, Math.sin(i * 1.257) * .13, 0, 0, 0, [1, .5, 1]]), [sph(.07, 10), '#ffffff', 0, .185, 0, 0, 0, 0, [1, .4, 1]], [sph(.04, 8), '#ffb21f', 0, .21, 0, 0, 0, 0, [1, .6, 1]]],
  chicken: () => [...plate('#ffe1d6'), ...[[-.08, .1, .04, .3], [.08, .1, .05, 2.4], [0, .1, -.1, 4], [.01, .19, 0, 1.2]].flatMap(([x, y, z, a]) => [[sph(.08, 9), '#d9822b', x, y, z, 0, a, 0, [1.15, .85, .9]], [cyl(.018, .018, .1, 6), '#fff3dc', x + Math.cos(a) * .1, y, z - Math.sin(a) * .1, 0, a, PI / 2]])],
  steak: () => [[rbox(.52, .04, .4, .02), '#7a4a2a', 0, .02, 0], [sph(.15, 12), '#7b3422', -.04, .075, 0, 0, .4, 0, [1.15, .38, .85]], [rbox(.2, .012, .02, .005), '#3d1a10', -.04, .135, -.03, 0, .4, 0], [rbox(.2, .012, .02, .005), '#3d1a10', -.03, .135, .04, 0, .4, 0], [sph(.045, 8), '#ffd76a', .16, .07, .08], [cyl(.02, .02, .13, 6), '#6bbf4f', .17, .07, -.07, PI / 2, .3, 0]],
  pizza: () => [[cyl(.29, .29, .025, 24), '#a8713f', 0, .012, 0], [cyl(.25, .25, .035, 24), '#e0a24e', 0, .04, 0], [cyl(.215, .215, .012, 24), '#ffd257', 0, .062, 0], ...[0, 1, 2, 3, 4].map(i => [cyl(.042, .042, .014, 10), '#d8402c', Math.cos(i * 1.257) * .13, .07, Math.sin(i * 1.257) * .13]), [sph(.03, 6), '#4fae45', .02, .07, .02], [sph(.025, 6), '#4fae45', -.17, .07, .03]],
  seafood: () => [[cyl(.29, .23, .14, 22), '#d7dde2', 0, .07, 0], [cyl(.26, .26, .01, 22), '#e8512a', 0, .142, 0], [tor(.07, .03), '#ff9a76', -.09, .16, .06], [tor(.06, .028), '#ffab8a', .1, .16, -.08], [sph(.07, 8), '#37455c', .1, .15, .09, 0, .4, 0, [1, .5, .7]], [sph(.065, 8), '#37455c', -.1, .15, -.1, 0, 1.2, 0, [1, .5, .7]], [rbox(.1, .02, .05, .01), '#58b04a', 0, .155, 0, 0, .7, 0]],
  lobster: () => [...plate('#24344d'), [sph(.09, 10), '#ee3f2b', 0, .11, .02, 0, 0, 0, [.85, .8, 1.5]], [sph(.07, 8), '#d93321', 0, .1, .17, 0, 0, 0, [.8, .6, 1]], [sph(.065, 8), '#ff5a40', -.13, .1, -.13, 0, .5, 0, [.8, .6, 1.3]], [sph(.065, 8), '#ff5a40', .13, .1, -.13, 0, -.5, 0, [.8, .6, 1.3]], [sph(.04, 8), '#ffe04d', .15, .08, .1]],
  box: () => [[rbox(.3, .16, .22, .03), '#d99a52', 0, .08, 0], [sph(.07, 8), '#e2473c', -.07, .17, 0], [sph(.07, 8), '#6bbf4f', .06, .17, .03], [sph(.05, 8), '#ffb21f', .02, .18, -.05]],
  raw: () => [[rbox(.34, .03, .24, .015), '#c98d52', 0, .015, 0], [sph(.06, 8), '#ff8a2b', -.08, .06, 0], [sph(.06, 8), '#6bbf4f', .03, .06, .04], [sph(.05, 8), '#f27a6a', .1, .05, -.04]],
  dirty: () => [[cyl(.25, .17, .05, 18), '#f4efe6', 0, .025, 0], [cyl(.24, .16, .05, 18), '#ffffff', .02, .07, 0], [sph(.05, 6), '#c98a4a', .03, .1, .02, 0, 0, 0, [1.3, .4, 1]], [sph(.03, 6), '#e2473c', -.06, .1, .05, 0, 0, 0, [1, .4, 1]]],
};
const food = id => mesh(G('f_' + id, FOOD[id]));

/* ───── 가구 ───── */
const DECO = [
  { wall: '#f6c98d', trim: '#c9753d', f1: '#dfa066', f2: '#d6955a', cloth: '#fff4dd', chair: '#e2573f' },
  { wall: '#ffd7a0', trim: '#cf5a3c', f1: '#dda063', f2: '#d39456', cloth: '#ffffff', chair: '#e2573f' },
  { wall: '#bfe3cf', trim: '#2f8f6f', f1: '#e3b27a', f2: '#d9a66c', cloth: '#ffffff', chair: '#2f9d78' },
  { wall: '#ffc7c2', trim: '#c23f55', f1: '#c98a5c', f2: '#bf7f51', cloth: '#fff1f1', chair: '#d1435b' },
  { wall: '#a9cfe8', trim: '#275d8c', f1: '#b87a4c', f2: '#ad6f42', cloth: '#ffffff', chair: '#2c6ca3' },
  { wall: '#7d3b4a', trim: '#e8b64c', f1: '#8c5638', f2: '#814d31', cloth: '#fff6df', chair: '#a72c42' },
];
const base = (c = '#f3ead9') => [[rbox(.98, .72, .9, .04), c, 0, .36, 0], [rbox(1, .07, .96, .03), '#b9c3cb', 0, .75, .01]];
const FURN = {
  fridge: () => [[rbox(.94, 1.35, .86, .08), '#7cc6d6', 0, .68, 0], [rbox(.86, .75, .05, .02), '#92d5e3', 0, .95, .42], [rbox(.86, .42, .05, .02), '#92d5e3', 0, .32, .42], [rbox(.05, .3, .05, .02), '#ffffff', .32, .85, .47], [rbox(.05, .18, .05, .02), '#ffffff', .32, .4, .47], [rbox(.6, .02, .5, .01), '#a9e2ec', 0, 1.36, 0]],
  board: () => [...base('#e9b872'), [rbox(.66, .05, .44, .02), '#d99a52', 0, .81, .06], [rbox(.3, .02, .07, .005), '#e8eef2', .1, .85, .1, 0, .4, 0], [rbox(.14, .03, .05, .01), '#40332c', .28, .855, .02, 0, .4, 0], [sph(.07, 8), '#e2473c', -.2, .88, .1], [sph(.06, 8), '#6bbf4f', -.12, .87, -.05]],
  pot: () => [...base('#e76b4a'), [cyl(.3, .3, .03, 20), '#3a3f45', 0, .8, 0], [cyl(.26, .23, .24, 20), '#dbe2e7', 0, .93, 0], [cyl(.235, .235, .01, 20), '#8a6248', 0, 1.045, 0], [tor(.25, .018), '#f4f8fa', 0, 1.05, 0], [rbox(.12, .04, .07, .015), '#3a3f45', .3, .99, 0], [rbox(.12, .04, .07, .015), '#3a3f45', -.3, .99, 0]],
  grill: () => [...base('#f0a53c'), [rbox(.8, .09, .66, .03), '#33383d', 0, .82, 0], ...[-.24, -.12, 0, .12, .24].map(x => [rbox(.035, .03, .58, .01), '#5b636b', x, .875, 0]), [cyl(.04, .04, .03, 10), '#ffffff', -.25, .6, .46, PI / 2], [cyl(.04, .04, .03, 10), '#ffffff', 0, .6, .46, PI / 2], [cyl(.04, .04, .03, 10), '#ffffff', .25, .6, .46, PI / 2]],
  fry: () => [...base('#f7d154'), [rbox(.76, .16, .62, .04), '#c3ccd3', 0, .84, 0], [rbox(.62, .02, .48, .01), '#e8a430', 0, .92, 0], [rbox(.05, .04, .36, .01), '#3a3f45', .2, 1, .32]],
  oven: () => [[rbox(.98, .7, .92, .05), '#c2724c', 0, .35, 0], [half(.47), '#e9d3b3', 0, .68, 0], [cyl(.2, .2, .1, 16), '#3a201a', 0, .84, .4, PI / 2], [cyl(.14, .14, .11, 14), '#ff9a2e', 0, .8, .41, PI / 2], [cyl(.09, .11, .35, 12), '#a85c3a', 0, 1.25, -.12]],
  sink: () => [...base('#8fd0c0'), [rbox(.78, .03, .62, .01), '#98a6b0', 0, .785, .02], [rbox(.68, .02, .5, .01), '#7fd0ee', 0, .81, .04], [cyl(.03, .03, .3, 8), '#e6edf1', 0, .95, -.34], [cyl(.03, .03, .24, 8), '#e6edf1', 0, 1.09, -.24, PI / 2]],
  cab: () => [...base('#efdcc0'), [rbox(.4, .5, .02, .01), '#dcc4a2', -.22, .36, .455], [rbox(.4, .5, .02, .01), '#dcc4a2', .22, .36, .455]],
  counter: () => [[rbox(1, .7, .6, .02), '#f9efe0', 0, .35, 0], [rbox(1.01, .08, .74, .03), '#c9824a', 0, .74, 0], [rbox(1, .12, .02, .005), '#e2573f', 0, .54, .3]],
  washer: () => [[rbox(.6, .32, .5, .05), '#eef3f6', 0, .16, 0], [rbox(.44, .18, .02, .01), '#5bb7d8', 0, .17, .25]],
  bin: () => [[cyl(.24, .19, .52, 16), '#4f7f8f', 0, .28, 0], [cyl(.27, .27, .06, 16), '#6ba0b0', 0, .56, 0], [cyl(.2, .2, .02, 14), '#2c3f47', 0, .59, 0], [rbox(.2, .16, .02, .01), '#ffffff', 0, .3, .225]],
  litter: () => [[sph(.1, 7), '#f2ead8', -.1, .07, .1], [sph(.08, 7), '#ffffff', -.35, .06, -.05], [rbox(.16, .04, .1, .02), '#e2473c', -.28, .03, .24, 0, .6, 0], [sph(.07, 7), '#ffc21f', -.02, .05, .32, 0, 0, 0, [1.6, .5, .8]], [sph(.14, 8), '#6d6a78', .02, .08, -.22, 0, 0, 0, [1.2, .8, 1]], [rbox(.12, .03, .14, .01), '#8ecbe0', -.5, .02, .16, 0, 1.1, 0], [cyl(.12, .09, .03, 12), '#fff3dc', -.45, .03, -.24]],
  timer: () => [[cyl(.36, .36, .14, 24), '#e2473c', 0, .42, 0, PI / 2 - .3], [cyl(.29, .29, .15, 24), '#fffaf0', 0, .425, .01, PI / 2 - .3], [rbox(.04, .2, .03, .01), '#3a2a26', 0, .52, .11, -.3], [rbox(.14, .04, .03, .01), '#3a2a26', .06, .43, .1, -.3], [sph(.1, 8), '#ffc933', -.24, .78, -.08], [sph(.1, 8), '#ffc933', .24, .78, -.08]],
  fire: () => [[sph(.3, 14), '#ff6a2b', 0, .32, 0], [cyl(0, .26, .5, 14), '#ff6a2b', 0, .68, 0], [cyl(0, .13, .34, 10), '#ff8b3a', -.2, .55, .05, 0, 0, .25], [sph(.19, 12), '#ffd23e', 0, .28, .16], [cyl(0, .16, .32, 12), '#ffd23e', 0, .5, .15]],
  tree: () => [[cyl(.12, .16, .6, 8), '#8d5c3a', 0, .3, 0], [sph(.62, 12), '#6fbe58', 0, 1, 0], [sph(.42, 10), '#8ad06a', .22, 1.38, .12], [sph(.36, 10), '#5eae4c', -.36, .85, .22]],
  bush: () => [[sph(.34, 10), '#64b552', 0, .22, 0], [sph(.25, 10), '#7dc965', .27, .17, .06], [sph(.05, 6), '#ff8fa8', .05, .5, .15], [sph(.05, 6), '#fff', .3, .4, .15], [sph(.05, 6), '#ff8fa8', -.18, .42, .1]],
  plant: () => [[cyl(.17, .12, .24, 12), '#d8704a', 0, .12, 0], ...[0, 1, 2, 3, 4].map(i => [sph(.13, 8), i % 2 ? '#4fa84a' : '#6cc25a', Math.cos(i * 1.257) * .13, .4 + (i % 2) * .12, Math.sin(i * 1.257) * .13, 0, i, .5, [.6, 1.3, .6]])],
  lamp: () => [[cyl(.04, .06, 1.5, 8), '#4b4a57', 0, .75, 0], [sph(.17, 10), '#fff0b0', 0, 1.6, 0], [cyl(.05, .18, .1, 10), '#4b4a57', 0, 1.76, 0]],
  sign: () => [[rbox(.7, .85, .06, .03), '#8a5230', 0, .5, 0, -.2], [rbox(.58, .66, .03, .02), '#2f4a42', 0, .53, .04, -.2], [rbox(.36, .05, .02, .005), '#fff', 0, .7, .04, -.2], [rbox(.26, .05, .02, .005), '#ffd257', 0, .56, .07, -.2], [rbox(.32, .05, .02, .005), '#fff', 0, .43, .1, -.2]],
};
const furn = k => mesh(G(k, FURN[k]));
function tableMesh(d, dv) { const c = DECO[dv]; return mesh([[cyl(.09, .09, .5, 10), '#8a5a38', 0, .25, 0], [cyl(.26, .28, .05, 14), '#8a5a38', 0, .03, 0], [rbox(1.04, .08, .98, .04), '#b8733f', 0, .54, 0], [rbox(.94, .03, .88, .012), c.cloth, 0, .585, 0], [rbox(.95, .032, .12, .01), c.chair, 0, .586, .28], [rbox(.95, .032, .12, .01), c.chair, 0, .586, -.28],
  ...(dv > 0 ? [[cyl(.05, .04, .12, 8), '#8ecbe0', 0, .66, 0], [sph(.06, 7), '#ff7f9b', .03, .77, 0], [sph(.05, 7), '#ffd257', -.04, .76, .03]] : [[cyl(.04, .04, .12, 8), '#e2473c', 0, .66, 0]]),
  ...[-1, 1].flatMap(s => [[rbox(.5, .09, .5, .04), c.chair, s, .3, 0], [rbox(.09, .46, .5, .04), c.chair, s * 1.24, .52, 0], [cyl(.2, .22, .26, 10), '#7b4e30', s, .13, 0]])]) }

/* ───── 사람 ───── */
const SKIN = ['#ffd9b8', '#f7c69c', '#e8ac7e', '#c98a5e'], HAIR = ['#3b2a26', '#6b4128', '#a8622f', '#f0b94a', '#2b2f45', '#d9583c', '#8c4a78'], SHIRT = ['#5aa9e6', '#ff7f6b', '#7cc96f', '#ffc83d', '#b48ae0', '#ff9ec0', '#4fc1b0', '#f4f1ea', '#f29a4a'], AP = ['#e2473c', '#2f9d78', '#2c7fc0', '#e08a1e', '#8a56c9', '#d1436f'];
class Person {
  constructor(look, kind) { // kind: guest | staff | boss
    let r = look; const n = a => { const v = a[r % a.length]; r = (r * 7919 + 13) % 1000003; return v }, skin = n(SKIN), hair = n(HAIR), shirt = kind === 'staff' || kind === 'mgr' ? '#ffffff' : kind === 'boss' ? '#2f3f6b' : n(SHIRT), pants = kind === 'boss' ? '#26304f' : n(['#4a5a78', '#6b5646', '#3f6b63', '#7a6a9a']), style = r % 5, ap = n(AP); this.ap = kind === 'boss' ? '#f2b632' : ap;
    const B = [[rbox(.38, .36, .28, .12), shirt, 0, .4, 0]], H = [[sph(.27, 16), skin, 0, .26, 0], [sph(.028, 6), '#2b2220', -.09, .25, .25], [sph(.028, 6), '#2b2220', .09, .25, .25], [sph(.04, 6), '#ff9f8f', -.16, .18, .2, 0, 0, 0, [1, .6, .5]], [sph(.04, 6), '#ff9f8f', .16, .18, .2, 0, 0, 0, [1, .6, .5]], [half(.295), hair, 0, .27, -.02, -.25], [sph(.27, 12), hair, 0, .25, -.05, 0, 0, 0, [1.04, 1, .96]]];
    if (kind === 'staff') { B.push([rbox(.34, .3, .05, .02), ap, 0, .37, .14], [rbox(.4, .06, .3, .02), ap, 0, .3, 0]); H.push([cyl(.27, .27, .1, 16), ap, 0, .44, -.02], [sph(.25, 12), ap, 0, .5, -.02, 0, 0, 0, [1, .55, 1]], [rbox(.3, .03, .16, .014), ap, 0, .42, .27]) }
    else if (kind === 'mgr') { B.push([rbox(.34, .32, .05, .02), '#33302f', 0, .37, .14], [rbox(.4, .06, .3, .02), '#33302f', 0, .3, 0], [rbox(.12, .06, .03, .01), '#ffc933', .08, .48, .16], [rbox(.14, .06, .04, .02), '#e2473c', 0, .56, .15]); H.push([cyl(.25, .25, .16, 16), '#ffffff', 0, .47, -.02], ...[0, 1, 2, 3, 4].map(i => [sph(.14, 9), '#ffffff', Math.cos(i * 1.257) * .15, .62, Math.sin(i * 1.257) * .15 - .02]), [sph(.16, 9), '#ffffff', 0, .66, -.02]) }
    else if (kind === 'boss') { B.push([rbox(.12, .2, .03, .01), '#ffffff', 0, .46, .135], [rbox(.12, .06, .04, .015), '#e2473c', 0, .54, .15], [rbox(.4, .1, .3, .04), '#f2b632', 0, .27, 0]); H.push([cyl(.19, .16, .09, 14), '#ffc933', 0, .53, -.02], ...[0, 1, 2, 3, 4, 5].map(i => [cyl(0, .055, .12, 6), '#ffc933', Math.cos(i * 1.047) * .15, .62, Math.sin(i * 1.047) * .15 - .02]), [sph(.035, 6), '#e2473c', 0, .54, .17]) }
    else { if (style === 0) H.push([sph(.13, 8), hair, 0, .56, -.08]); if (style === 1) H.push([sph(.11, 8), hair, -.27, .3, -.08], [sph(.11, 8), hair, .27, .3, -.08]); if (style === 2) H.push([half(.29), shirt, 0, .32, -.02], [rbox(.26, .03, .16, .014), shirt, 0, .34, .29]); if (style === 3) H.push([sph(.16, 8), hair, 0, .1, -.24, 0, 0, 0, [1, 1.5, .7]]); if (style === 4) H.push([rbox(.14, .07, .06, .02), '#ff7f9b', .16, .5, .05]) }
    this.g = new T.Group(); this.b = mesh(B); this.h = mesh(H); this.h.position.y = .56; this.g.add(this.b, this.h);
    const leg = G('leg' + pants, () => [[rbox(.13, .22, .14, .05), pants, 0, -.1, 0], [rbox(.14, .07, .2, .03), '#4a3a34', 0, -.2, .03]]), arm = G('arm' + shirt + skin, () => [[rbox(.11, .24, .12, .05), shirt, 0, -.1, 0], [sph(.06, 8), skin, 0, -.24, 0]]);
    this.l = [-1, 1].map(s => { const m = mesh(leg); m.position.set(s * .09, .24, 0); this.g.add(m); return m }); this.a = [-1, 1].map(s => { const m = mesh(arm); m.position.set(s * .23, .52, 0); this.g.add(m); return m });
    this.hold = new T.Group(); this.hold.position.set(0, .42, .36); this.g.add(this.hold); this.ph = Math.random() * 6; this.carry = null; this.ang = 0;
    if (kind === 'boss') { const c = new T.Mesh(new T.RingGeometry(.4, .52, 28).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#ffd23e', transparent: true, opacity: .9 })); c.position.y = .025; this.g.add(c); this.ring = c }
    this.g.scale.setScalar(1.12);
  }
  setCarry(a, b) { const k = (a || '') + '|' + (b || ''); if (k === this.carry) return; this.carry = k; this.hold.clear(); [a, b].filter(Boolean).forEach((id, i, l) => { const m = food(id); m.position.x = l.length > 1 ? (i ? .22 : -.22) : 0; this.hold.add(m) }) }
  pose(dt, o) { // o: x z ang move work sit eat mad
    this.ph += dt * (o.move ? 13 : 3); const p = this.ph, s = Math.sin(p); let d = ((o.ang - this.ang + PI) % (PI * 2) + PI * 2) % (PI * 2) - PI; this.ang += d * Math.min(1, dt * 12);
    this.g.rotation.y = this.ang; this.g.position.set(o.x, o.sit ? .16 : o.move ? Math.abs(s) * .05 : 0, o.z); this.b.scale.y = 1 + (o.move ? 0 : Math.sin(p * .7) * .02);
    const L = o.sit ? [-1.45, -1.45] : o.move ? [s * .75, -s * .75] : [0, 0]; this.l[0].rotation.x = L[0]; this.l[1].rotation.x = L[1];
    const c = this.carry !== '|' && this.carry; const A = c ? [-1.25, -1.25] : o.work ? [-1.1 + Math.sin(p * 5) * .45, -1.1 - Math.sin(p * 5) * .45] : o.eat ? [-.5, -1.2 + Math.sin(p * 2.4) * .6] : o.move ? [-s * .7, s * .7] : [0, 0]; this.a[0].rotation.x = A[0]; this.a[1].rotation.x = A[1];
    this.h.rotation.x = o.eat ? .18 + Math.sin(p * 2.4) * .1 : o.work ? .22 : 0; this.h.rotation.z = o.mad ? Math.sin(p * 6) * .12 : o.move ? Math.sin(p) * .05 : 0; if (this.ring) this.ring.rotation.y = -this.ang;
  }
}

/* ───── 장면 ───── */
function canvasTex(w, h, f, rx, ry) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t }
class View {
  constructor(cv) {
    this.cv = cv; this.r = new T.WebGLRenderer({ canvas: cv, antialias: true }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFSoftShadowMap;
    this.sc = new T.Scene(); this.sc.background = new T.Color('#8fc972'); this.cam = new T.PerspectiveCamera(26, 1, 1, 200); this.zoom = 1; this.pan = [0, 0]; this.pad = [0, 0, 0, 0];
    this.hemi = new T.HemisphereLight('#ffffff', '#e0b48c', .72); this.sun = new T.DirectionalLight('#fff2d8', .5); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0008; this.sun.shadow.normalBias = .03; this.sc.add(this.hemi, this.sun, this.sun.target);
    this.shop = new T.Group(); this.dyn = new T.Group(); this.sc.add(this.shop, this.dyn); this.people = new Map(); this.items = new Map(); this.fx = []; this.icons = this.thumbs();
  }
  thumbs() { // 음식 3D를 작은 그림으로 찍어 메뉴판과 말풍선에 쓴다
    const s = new T.Scene(), c = new T.PerspectiveCamera(24, 1, .1, 10), o = {}; c.position.set(0, 1.25, 1.05); c.lookAt(0, .07, 0); s.add(new T.HemisphereLight('#fff', '#e8c8a8', .8)); const d = new T.DirectionalLight('#fff', .45); d.position.set(-1, 2, 1); s.add(d); const R = this.tr = new T.WebGLRenderer({ antialias: true, alpha: true }); R.setSize(128, 128, false); const shot = this.shot = cam => { R.render(s, cam); return R.domElement.toDataURL() };
    for (const id in FOOD) { const m = food(id); s.add(m); o[id] = shot(c); s.remove(m) }
    c.position.set(0, 2.5, 4.6); c.lookAt(0, .52, 0); for (const id in FURN) { if (id === 'tree') continue; const m = furn(id); m.rotation.y = .45; m.scale.setScalar(id === 'fridge' || id === 'oven' || id === 'lamp' ? 1 : 1.35); s.add(m); o['k_' + id] = shot(c); s.remove(m) }
    { const m = tableMesh(0, 1); m.rotation.y = .4; m.scale.setScalar(.72); m.position.y = .2; s.add(m); o.k_table = shot(c); s.remove(m) }
    this.ps = s; this.pc = new T.PerspectiveCamera(30, 1, .1, 20); this.pc.position.set(0, 1.45, 2.4); this.pc.lookAt(0, .74, 0); this.faces = {}; return o;
  }
  face(look, kind) { const k = kind + look; if (this.faces[k]) return this.faces[k]; const p = new Person(look, kind); p.pose(0, { x: 0, z: 0, ang: 0 }); p.g.rotation.y = 0; if (p.ring) p.ring.visible = false; this.ps.add(p.g); this.faces[k] = this.shot(this.pc); this.ps.remove(p.g); return this.faces[k] }

  /* 가게 짓기 */
  buildShop(s) {
    this.shop.traverse(o => { if (o.geometry && !Object.values(geo).includes(o.geometry)) o.geometry.dispose(); if (o.material && o.material !== MAT) { o.material.map && o.material.map.dispose(); o.material.dispose() } }); this.shop.clear(); this.clearDyn();
    const L = this.L = layout(s), { W, D } = L, dv = s.up.deco, c = DECO[dv], put = (m, x, z, y = 0, ry = 0, k = 1) => { m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(k); this.shop.add(m); return m };
    const flat = (w, d, x, z, y, tex, color) => { const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-PI / 2), new T.MeshLambertMaterial(tex ? { map: tex } : { color })); m.position.set(x, y, z); m.receiveShadow = true; this.shop.add(m); return m }, cx = W / 2 - .5;
    // 바깥: 잔디, 보도, 찻길
    flat(90, 90, cx, D / 2, -.06, canvasTex(128, 128, g => { g.fillStyle = '#9bd47c'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#92cb73'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64) }, 18, 18));
    flat(90, 2.9, cx, D + .95, -.03, canvasTex(128, 128, g => { g.fillStyle = '#f0d9bb'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#dfc29f'; g.lineWidth = 5; g.strokeRect(0, 0, 128, 128) }, 92, 3));
    flat(90, 3.4, cx, D + 4.1, -.03, null, '#7f8796'); flat(90, .12, cx, D + 2.45, -.02, null, '#ffffff'); for (let i = -12; i < 14; i++) flat(1.1, .13, cx + i * 2.4, D + 4.1, -.02, null, '#ffe28a');
    // 안쪽 바닥
    const kf = canvasTex(128, 128, g => { g.fillStyle = '#fbf4e8'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#b9dcd6'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64) }, W / 2, 1.75), wf = canvasTex(128, 128, g => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? c.f1 : c.f2; g.fillRect(0, i * 32, 128, 32); g.fillStyle = 'rgba(90,45,15,.22)'; g.fillRect(0, i * 32, 128, 2); g.fillRect((i % 2) * 64 + 10, i * 32, 2, 32) } }, W / 2, (D - 3) / 2);
    flat(W + .2, 3.7, cx, 1.15, 0, kf); flat(W + .2, D - 3.5, cx, 3 + (D - 3.5) / 2 - .001, 0, wf); if (dv >= 2) for (const t of L.tables) flat(3.3, 1.35, t.x, t.z, .008, null, c.trim);
    // 벽: 뒤는 높고 앞은 낮아 위에서 안이 다 보인다
    const wall = (w, h, d, x, z) => { put(mesh([[rbox(w, h, d, .04), c.wall, 0, h / 2, 0], [rbox(w + .06, .09, d + .08, .03), c.trim, 0, h, 0], [rbox(w + .03, .16, d + .04, .02), c.trim, 0, .08, 0]]), x, z) };
    wall(W + .4, 1.75, .2, cx, -.65); wall(.2, 1.05, D + .1, -.65, D / 2 - .55); wall(.2, 1.05, D + .1, W - .35, D / 2 - .55); const a = L.door - .6 + .75, b = W - 1 - L.door + .15; wall(a, .5, .2, -.75 + a / 2, D - .4); wall(b, .5, .2, W - .25 - b / 2, D - .4);
    for (let x = 1; x < W - 1; x += 3) put(mesh([[rbox(1.2, .7, .06, .03), '#ffffff', 0, 0, 0], [rbox(1.05, .56, .07, .02), '#a8e0f2', 0, 0, .01], [rbox(.05, .6, .09, .01), '#ffffff', 0, 0, .01]], false), x + .5, -.53, 1.25);
    put(mesh([[rbox(1.15, .05, .7, .02), '#c23f33', 0, 0, 0], [rbox(.9, .052, .5, .02), '#e2574a', 0, .004, 0]]), L.door, D + .15, 0);
    for (const x of [L.door - .78, L.door + .78]) put(mesh([[rbox(.2, 1.15, .22, .05), c.trim, 0, .57, 0], [sph(.14, 10), '#fff0b0', 0, 1.24, 0]]), x, D - .4);
    // 주방
    put(furn('fridge'), L.fridge, 0); for (const x of L.boards) put(furn('board'), x, 0); for (const x of L.sinks) put(furn('sink'), x, 0); for (const v of L.stoves) put(furn(v.kind), v.x, 0); for (const x of L.free) put(furn('cab'), x, 0); for (const x of L.counter) put(furn('counter'), x, 3); if (s.up.washer) put(furn('washer'), L.sinks[L.sinks.length - 1] - 1 >= 0 && L.free.length ? L.free[L.free.length - 1] : L.sinks[0], -.1, .79, 0, .8);
    this.bin = put(furn('bin'), L.bin[0] + .22, L.bin[1] - .1); this.litter = put(furn('litter'), L.bin[0] - .1, L.bin[1] + .1, .01); this.litter.visible = false;
    // 홀
    for (const t of L.tables) put(tableMesh(t, dv), t.x, t.z);
    if (dv >= 1) { put(furn('plant'), W - .72, D - .8, 0, 0, .9); put(furn('plant'), -.3, D - .8, 0, 1, .9) } if (dv >= 3) for (let i = 0; i < L.rows; i++) for (const x of [-.52, W - .48]) put(mesh([[sph(.13, 10), '#ffdf8a', 0, 0, 0], [rbox(.1, .16, .1, .02), '#b8863a', 0, .14, 0]], false), x, 5 + i * 2, 1.1);
    if (dv >= 4) put(mesh([[rbox(W * .6, .06, .5, .02), c.trim, 0, 0, 0], ...Array.from({ length: W }, (_, i) => [sph(.09, 8), i % 2 ? '#ffd257' : '#ff7f6b', -W * .28 + i * .56 * W / W * (W / 16 + .5), .1, .2])], false), cx, -.6, 1.85);
    put(furn('sign'), L.door - 1.7, D + .35, 0, .25); for (const [x, z, k] of [[-2.1, .5, 1.25], [-1.9, 3.6, 1], [-2.3, 6.6, 1.2], [W + 1.2, 1.6, 1.15], [W + 1.4, 5, 1.05], [W + 1, D - 1.6, .95], [1, -2, 1.1], [W - 2.4, -2.1, 1.2], [-3.9, 2, 1.3], [W + 3.2, 3.2, 1.3], [-4.2, 8.6, 1.1], [W + 3.6, 7.5, 1.2], [-6, 5, 1.3], [W + 5.8, 1, 1.3]]) put(furn('tree'), x, z, 0, x * 3, k);
    for (const [x, z] of [[-1.35, 2], [-1.3, D - 1.2], [W + .5, 3.4], [W * .5, -1.5], [W + .6, D - 3.6], [-3, D - 2], [W + 2.5, D - 2.6]]) put(furn('bush'), x, z, 0, z); for (const x of [-1.6, W + .8]) put(furn('lamp'), x, D + 2.15);
    this.sun.position.set(cx - 5, 15, D / 2 + 3); this.sun.target.position.set(cx, 0, D / 2); const q = this.sun.shadow.camera, R = Math.max(W, D) * .75 + 2; q.left = -R; q.right = R; q.top = R; q.bottom = -R; q.near = 1; q.far = 40; q.updateProjectionMatrix(); this.fit();
  }

  /* 카메라: 가게 전체가 pad 안쪽에 꼭 차게 */
  resize(w, h, pad) { this.w = w; this.h = h; this.pad = pad; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.r.setSize(w, h, false); this.fit() }
  fit() {
    if (!this.L || !this.w) return; const { W, D } = this.L, [t, r, b, l] = this.pad, w = Math.max(80, this.w - l - r), h = Math.max(80, this.h - t - b), c = this.cam, th = 63 * PI / 180, F = c.fov * PI / 360;
    // 방향 고정, 거리와 중심만 푼다
    const pts = [[-.8, 1.8, -.8], [W - .2, 1.8, -.8], [-.8, 0, D + 1.7], [W - .2, 0, D + 1.7], [W - .2, 1.1, D / 2], [-.8, 1.1, D / 2]], s = Math.sin(th), k = Math.cos(th), ty = Math.tan(F), tx = ty * w / h, cx = W / 2 - .5; let cz = D / 2, R = 20;
    for (let i = 0; i < 40; i++) { let hi = -9, lo = 9, mx = 0; for (const [x, y, z] of pts) { const dz = z - cz, up = y * k - dz * s, dep = R - y * s - dz * k; hi = Math.max(hi, up / dep / ty); lo = Math.min(lo, up / dep / ty); mx = Math.max(mx, Math.abs(x - cx) / dep / tx) } cz -= (hi + lo) / 2 * R * ty / s * .8; R *= 1 + (Math.max(mx, (hi - lo) / 2) - .985) * .7 }
    this.base = { cx, cz, R, s, k }; c.aspect = w / h; c.setViewOffset(w, h, -l, -t, this.w, this.h); this.place();
  }
  place() { const { cx, cz, R, s, k } = this.base, { W, D } = this.L, z = this.zoom, f = 1 - 1 / z; this.pan[0] = clamp(this.pan[0], -W / 2 * f * 1.1, W / 2 * f * 1.1); this.pan[1] = clamp(this.pan[1], -D / 2 * f * 1.2, D / 2 * f * 1.2); const x = cx + this.pan[0], y = cz + this.pan[1], d = R / z; this.cam.position.set(x, d * s, y + d * k); this.cam.lookAt(x, 0, y); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld() }
  toScreen(x, y, z) { v1.set(x, y, z).project(this.cam); return [(v1.x + 1) / 2 * this.w, (1 - v1.y) / 2 * this.h] }
  toFloor(px, py, y = 0) { v1.set(px / this.w * 2 - 1, 1 - py / this.h * 2, .5).unproject(this.cam).sub(this.cam.position); const t = (y - this.cam.position.y) / v1.y; return [this.cam.position.x + v1.x * t, this.cam.position.z + v1.z * t] }
  cell() { const a = this.toScreen(0, 0, 4), b = this.toScreen(1, 0, 4); return b[0] - a[0] }

  /* 매 장면: 규칙 쪽 상태를 그대로 옮겨 그린다 */
  clearDyn() { for (const p of this.people.values()) this.freeP(p); this.people.clear(); this.items.clear(); this.dyn.clear(); this.fx = [] }
  freeP(p) { this.dyn.remove(p.g); p.b.geometry.dispose(); p.h.geometry.dispose() }
  who(id, look, kind) { let p = this.people.get(id); if (!p) { p = new Person(look, kind); this.people.set(id, p); this.dyn.add(p.g); p.fresh = true } p.seen = true; return p }
  item(key, id, x, y, z, k = 1) { let m = this.items.get(key); if (!m || m.userData.id !== id) { if (m) this.dyn.remove(m); m = food(id); m.userData.id = id; this.items.set(key, m); this.dyn.add(m) } m.position.set(x, y, z); m.scale.setScalar(k); m.userData.seen = true; return m }
  sync(day, dt, now) {
    for (const p of this.people.values()) p.seen = false; for (const m of this.items.values()) m.userData.seen = false;
    for (const a of day.actors) { const p = this.who(a.id, a.p.look, a.boss ? 'boss' : a.p.mgr ? 'mgr' : 'staff'), f = a.face && a.job && !a.path.length; p.setCarry(a.carry, a.carry2); p.pose(dt, { x: a.x, z: a.z, ang: f ? Math.atan2(a.face[0] - a.x, a.face[1] - a.z) : a.moving ? a.dir : a.job ? p.ang : 0, move: a.moving && a.path.length, work: a.work > 0 && !a.carry || a.work > 0 && a.job && a.job.type === 'cook' }) }
    for (const q of day.parties) q.guests.forEach((g, i) => { const p = this.who(g.id, g.look, 'guest'), t = q.table; p.setCarry(null); p.pose(dt, { x: g.sit ? t.x + (i ? .92 : -.92) : g.x, z: g.z, ang: g.sit ? (i ? -PI / 2 : PI / 2) : g.moving ? g.dir : 0, move: g.moving, sit: g.sit, eat: q.state === 'eat', work: q.state === 'rude', mad: q.pat < .25 || q.mad || q.state === 'rude' }); if (q.state === 'rude' && Math.random() < dt * 4) this.puff(g.x, 1.3, g.z, '#e2473c'); if (g.served && q.state !== 'leave') this.item('g' + g.id, q.state === 'eat' && q.eat < 2 ? 'dirty' : g.dish, t.x + (i ? .27 : -.27), .6, t.z, .85) });
    for (const t of day.tables) if (t.dirty && !t.party) for (let i = 0; i < t.dirty; i++) this.item('d' + t.i + i, 'dirty', t.x + (i ? .26 : -.26), .6, t.z + (i ? .1 : -.06), .8);
    for (const k of day.tickets) if (k.state === 'counter') this.item('c' + k.id, k.dish, day.slotX(k.slot), .78, 3);
    for (const v of day.stoves) if (v.item) { const b = v.item.state === 'burnt', y = v.kind === 'pot' ? .96 : v.kind === 'oven' ? .72 : .84, m = this.item('s' + v.i, v.item.dish, v.x, y, v.kind === 'oven' ? .5 : 0, .85); if (Math.random() < dt * (b ? 9 : v.item.state === 'ready' ? 6 + v.item.danger * 8 : 3)) this.puff(v.x, 1.15, 0, b || v.item.danger > .6 ? '#5a5350' : '#ffffff') }
    const n = Math.min(6, day.dirty); for (let i = 0; i < n; i++) this.item('w' + i, 'dirty', day.sinks[0].x + (i % 2 ? .1 : -.08), .8 + i * .075, .05, .75);
    for (const [k, p] of this.people) if (!p.seen) { this.freeP(p); this.people.delete(k) } for (const [k, m] of this.items) if (!m.userData.seen) { this.dyn.remove(m); this.items.delete(k) }
    this.tip(day.mess, dt); this.light(day.t / SIM.DAY_T); this.stepFx(dt);
  }
  idle(s, dt) { // 장사 전: 사장과 알바가 가게에 서 있다
    const L = this.L; for (const p of this.people.values()) p.seen = false; [{ id: 'boss', look: s.boss.look, k: 'boss' }, ...s.staff.map(p => ({ id: p.id, look: p.look, k: p.mgr ? 'mgr' : 'staff' }))].forEach((a, i) => { const p = this.who(a.id, a.look, a.k); p.setCarry(null); const n = s.staff.length + 1, x = (L.W - 1) / 2 + (i - (n - 1) / 2) * Math.min(1, (L.W - 1) / n); p.pose(dt, { x, z: 4, ang: 0 }) });
    for (const [k, p] of this.people) if (!p.seen) { this.freeP(p); this.people.delete(k) } this.tip(false, dt); this.light(.12); this.stepFx(dt);
  }
  tip(on, dt) { const b = this.bin, t = on ? PI / 2 - .1 : 0; b.rotation.z += (t - b.rotation.z) * Math.min(1, dt * 9); b.position.y = Math.abs(Math.sin(b.rotation.z)) * .24; this.litter.visible = on }
  light(t) { const e = clamp((t - .62) / .38, 0, 1); this.sun.color.set('#fff4de').lerp(col.set('#ff9a5c'), e); this.sun.intensity = .42 - e * .14; this.hemi.color.set('#ffffff').lerp(col.set('#c3b4f2'), e * .75); this.hemi.intensity = .6 - e * .05 }
  puff(x, y, z, c) { const m = new T.Mesh(geo.puff || (geo.puff = new T.SphereGeometry(.1, 7, 5)), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .55 })); m.position.set(x + (Math.random() - .5) * .3, y, z + (Math.random() - .5) * .3); this.dyn.add(m); this.fx.push({ m, t: 0, T: 1.1 }) }
  stepFx(dt) { this.fx = this.fx.filter(f => { f.t += dt; const k = f.t / f.T; f.m.position.y += dt * .7; f.m.scale.setScalar(.6 + k * 1.5); f.m.material.opacity = .5 * (1 - k); if (k >= 1) { this.dyn.remove(f.m); f.m.material.dispose() } return k < 1 }) }
  render() { this.r.render(this.sc, this.cam) }
}
window.VIEW = { View };
})();
