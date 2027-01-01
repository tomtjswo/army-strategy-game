'use strict';
const $ = id => document.getElementById(id), KEY = 'sky-run', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const ink = $('ink'), kx = ink.getContext('2d'), ui = $('ui');
let gl, scene, cam, sun, hemi, sky, run = null, B = null, V = null, play = null, sel = 0, drag = null, mode = '', vw = 1, vh = 1, dpr = 1, yaw = 0, shake = 0, slow = 1, rush = false, seen = null, dirty = false, sound = true, now = 0, mapY = 0, mapSel = null, turned = false, squad = [];
const world = { root: null, pieces: new Map(), arrows: new Map(), deco: [], zones: [] };
const pop = $('pop');

// ---------- 저장 ----------
const save = () => { try { if (run) localStorage.setItem(KEY, JSON.stringify(run)); } catch (e) { } };
const wipe = () => { try { localStorage.removeItem(KEY); } catch (e) { } };
const load = () => { try { const r = JSON.parse(localStorage.getItem(KEY)); return r && r.v === 2 ? r : null; } catch (e) { return null; } };

// ---------- 소리 ----------
let ac = null;
function tone(f, len, type = 'sine', to, vol = .12, at = 0) {
  if (!sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); } catch (e) { }
}
const chord = (...n) => n.forEach((f, i) => tone(f, .35, 'triangle', 0, .1, i * .09));

// ---------- 무대 ----------
const thumbs = {};
function setup() {
  gl = new T3.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); gl.outputEncoding = T3.sRGBEncoding; gl.shadowMap.enabled = true; gl.shadowMap.type = T3.PCFSoftShadowMap;
  scene = new T3.Scene(); cam = new T3.PerspectiveCamera(34, 1, .5, 400);
  hemi = new T3.HemisphereLight(0xffffff, 0xffffff, .8); sun = new T3.DirectionalLight(0xffffff, 1.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 3; scene.add(hemi, sun, sun.target);
  sky = new T3.Mesh(new T3.SphereGeometry(300, 32, 20), new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, uniforms: { a: { value: new T3.Color() }, b: { value: new T3.Color() }, c: { value: new T3.Color() }, s: { value: new T3.Vector3(.4, .1, -.9).normalize() } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b,c,s;void main(){vec3 d=normalize(p);float h=d.y;vec3 k=h>-.12?mix(b,a,smoothstep(-.12,.5,h)):mix(b,c,smoothstep(-.12,-.75,h));float g=max(0.,dot(d,s));k+=vec3(1.,.9,.7)*(pow(g,220.)*.9+pow(g,12.)*.16);gl_FragColor=vec4(k,1.);}' })); scene.add(sky);
  // 초상화
  const r2 = new T3.WebGLRenderer({ antialias: true, alpha: true }); r2.setSize(144, 144); r2.outputEncoding = T3.sRGBEncoding; const s2 = new T3.Scene(), c2 = new T3.PerspectiveCamera(28, 1, .1, 50); s2.add(new T3.HemisphereLight(0xffffff, 0xd8c8e8, .95)); const l2 = new T3.DirectionalLight(0xfff4e0, .8); l2.position.set(2, 4, 5); s2.add(l2);
  for (const t in MODEL) { const g = creature(t); g.rotation.y = .38; s2.add(g); const tall = t === 'rabbit' ? 2.75 : t === 'king' || t === 'storm' || t === 'golem' ? 2.35 : 2.1; c2.position.set(0, tall * .62, 5.4 * tall / 2.1); c2.lookAt(0, tall * .46, 0); r2.render(s2, c2); thumbs[t] = r2.domElement.toDataURL(); s2.remove(g); }
  r2.dispose(); if (r2.forceContextLoss) r2.forceContextLoss();
  parts.init(); resize();
}
function resize() { vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); gl.setPixelRatio(dpr); gl.setSize(vw, vh, false); ink.width = vw * dpr; ink.height = vh * dpr; cam.aspect = vw / vh; cam.updateProjectionMatrix(); }
addEventListener('resize', () => { if (gl) { resize(); if (mode === 'battle') fit(); } });
function paint(biome) { const p = PAL[biome]; const u = sky.material.uniforms; u.a.value.copy(new T3.Color(p.top)); u.b.value.copy(new T3.Color(p.mid)); u.c.value.copy(new T3.Color(p.low)); hemi.color.copy(C(p.amb)); hemi.groundColor.copy(C(p.low)); hemi.intensity = p.dark ? 1.1 : .78; sun.color.copy(C(p.sun)); sun.intensity = p.dark ? 1.05 : 1; scene.fog = new T3.Fog(C(p.mid), 45, 150); document.querySelector('meta[name=theme-color]').content = p.top; }
function clear() { if (world.root) { scene.remove(world.root); world.root.traverse(o => { if (o.own) { o.geometry.dispose(); o.material.dispose(); } }); } world.root = new T3.Group(); scene.add(world.root); world.pieces.clear(); world.arrows.clear(); world.deco = []; world.zones = []; world.extra = []; parts.reset(); world.isle = world.warn = null; floats = []; }
function light(x, z, r) { sun.position.set(x + r * .7, r * 1.9, z + r * .55); sun.target.position.set(x, 0, z); const c = sun.shadow.camera; c.left = c.bottom = -r * 1.25; c.right = c.top = r * 1.25; c.near = 1; c.far = r * 5; c.updateProjectionMatrix(); }
function scenery(biome, far) { // 둘레의 작은 섬과 구름바다
  const p = PAL[biome], o = { seed: 77 };
  const n = 9; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + .3, d = far + rnd(o) * far * 1.3, s = 1.2 + rnd(o) * 2.6, g = new T3.Group(), ph = rnd(o) * 6; g.add(islandMesh(t => s * (1 + .12 * Math.sin(3 * t + ph)), 0, p, 40)); for (let k = 0; k < 2 + s; k++) { const t = tree(p, k + i, biome), b = rnd(o) * 6.28, r = rnd(o) * s * .7; t.position.set(Math.cos(b) * r, 0, Math.sin(b) * r); t.scale.setScalar(.7 + rnd(o) * .5); g.add(t); } g.position.set(Math.cos(a) * d, -6 + rnd(o) * 7 - (Math.sin(a) > .2 ? 9 : 0), Math.sin(a) * d); g.y0 = g.position.y; g.ph = ph; world.root.add(g); world.deco.push(g); }
  for (let i = 0; i < 22; i++) { const a = rnd(o) * 6.28, d = far * (.2 + rnd(o) * 2.4), c = cloud(p.deco, 1.6 + rnd(o) * 3.4, .92); c.position.set(Math.cos(a) * d, -13 - rnd(o) * 9, Math.sin(a) * d); c.vx = .15 + rnd(o) * .35; world.root.add(c); world.deco.push(c); }
}
const V3 = new T3.Vector3();
function at2(x, y, z) { V3.set(x, y, z).project(cam); return { x: (V3.x + 1) / 2 * vw, y: (1 - V3.y) / 2 * vh, z: V3.z }; }
const view = { x: 0, y: 0, z: 0, d: 30, tilt: .9, tx: 0, ty: 0, tz: 0, td: 30, tt: .9, ox: 0, oy: 0 };
function fit() { // 섬이 위아래 판 사이에 꽉 차게
  const wide = vw / vh > 1, top = 58, bot = wide ? 12 : ($('dock') ? Math.max($('dock').offsetHeight + 14, vw < 360 ? 268 : 258) : 258), right = wide && $('dock') ? $('dock').offsetWidth + 26 : 0, w = vw - right - 12, h = vh - top - bot;
  view.ox = right / 2; view.oy = (bot - top) / 2; view.tt = wide ? .84 : 1.02; view.tx = 0; view.ty = 0; view.tz = 0;
  const pts = []; for (let i = 0; i < 24; i++) { const a = i * .2618, r = rim(B, a) + .5; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const keep = { ...view }; let d = 12; for (; d < 90; d += .5) { Object.assign(view, { x: 0, y: 0, z: 0, d, tilt: view.tt }); place(); let ok = true; for (const [x, z] of pts) { const q = at2(x, .6, z); if (q.x < 6 || q.x > w + 6 || q.y < top - 6 || q.y > top + h) { ok = false; break; } } if (ok) break; }
  Object.assign(view, { x: keep.x, y: keep.y, z: keep.z, d: keep.d, tilt: keep.tilt, td: d });
}
function place() { const sh = calm ? 0 : shake; cam.position.set(view.x + Math.sin(yaw) * Math.cos(view.tilt) * view.d + (Math.random() - .5) * sh, view.y + Math.sin(view.tilt) * view.d + (Math.random() - .5) * sh, view.z + Math.cos(yaw) * Math.cos(view.tilt) * view.d); cam.lookAt(view.x, view.y, view.z); cam.setViewOffset(vw, vh, view.ox, view.oy, vw, vh); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); }

// ---------- 알갱이와 파동 ----------
const parts = {
  n: 260, a: [], rings: [], init() { this.m = new T3.InstancedMesh(new T3.IcosahedronGeometry(1, 0), new T3.MeshBasicMaterial({ color: 0xffffff }), this.n); this.m.frustumCulled = false; for (let i = 0; i < this.n; i++) { this.a.push({ l: 0 }); this.m.setColorAt(i, new T3.Color(1, 1, 1)); } scene.add(this.m); this.k = 0; this.o = new T3.Object3D(); },
  reset() { this.a.forEach(p => p.l = 0); this.rings.forEach(r => r.parent && r.parent.remove(r)); this.rings = []; },
  puff(x, y, z, c, n, v, s = .16, up = 3) { const col = C(c); for (let i = 0; i < (calm ? n / 4 : n); i++) { const p = this.a[this.k], a = Math.random() * 6.28, q = v * (.4 + Math.random() * .6); Object.assign(p, { x, y, z, vx: Math.cos(a) * q, vz: Math.sin(a) * q, vy: up * (.3 + Math.random()), l: .45 + Math.random() * .4, s: s * (.6 + Math.random() * .8) }); p.L = p.l; this.m.setColorAt(this.k, col); this.k = (this.k + 1) % this.n; } this.m.instanceColor.needsUpdate = true; },
  ring(x, z, R, c, t = .5) { const r = new T3.Mesh(geo('ring', () => new T3.RingGeometry(.86, 1, 48)), new T3.MeshBasicMaterial({ color: C(c), transparent: true, side: T3.DoubleSide, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.set(x, .12, z); r.R = R; r.t = r.T = t; world.root.add(r); this.rings.push(r); },
  tick(dt) { const o = this.o; for (let i = 0; i < this.n; i++) { const p = this.a[i]; if (p.l > 0) { p.l -= dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } const s = p.l > 0 ? p.s * Math.min(1, p.l / p.L * 1.6) : 0; o.position.set(p.x || 0, p.y || 0, p.z || 0); o.scale.setScalar(s); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); } this.m.instanceMatrix.needsUpdate = true; this.rings = this.rings.filter(r => { r.t -= dt; const k = 1 - r.t / r.T; r.scale.setScalar(Math.max(.01, r.R * (1 - (1 - k) ** 3))); r.material.opacity = 1 - k; if (r.t <= 0) { r.parent && r.parent.remove(r); r.material.dispose(); return false; } return true; }); },
};
const TINT = ['#ffffff', '#ffe45c', '#7df0ff', '#dcb0ff']; // 동물마다 점선 색
let floats = [];
const float = (x, y, s, c, big) => floats.push({ x, y, s: String(s), c, t: now, k: big ? 1.5 : 1, dx: (Math.random() - .5) * 16 });
let toastT = 0; const toast = (s, ms = 950) => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), ms); };

// ---------- 싸움터 세우기 ----------
function addPiece(p) {
  const g = creature(p.type); g.scale.setScalar(p.r); g.position.set(p.x, 0, p.y);
  const r = new T3.Mesh(geo('pr', () => new T3.RingGeometry(1.02, 1.24, 40)), new T3.MeshBasicMaterial({ color: C(p.side ? '#ff4d57' : '#22a9ff'), transparent: true, opacity: .95 })); r.rotation.x = -Math.PI / 2; r.position.y = .07 / p.r; if (p.type !== 'seed') g.add(r); g.ring = r;
  g.face = 0; g.rot = 0; g.sq = 0; g.pid = p.id; g.r = p.r; g.hp = p.hp; world.root.add(g); world.pieces.set(p.id, g); return g;
}
function island() { if (world.isle) { world.root.remove(world.isle); world.isle.traverse(o => { if (o.own) { o.geometry.dispose(); o.material.dispose(); } }); } world.isle = islandMesh(a => rim(V, a), V.holes.length ? V.holes[0].r : 0, PAL[V.biome]); world.root.add(world.isle); warn(); }
function warn() { // 이번 턴이 끝나면 무너질 땅
  if (world.warn) { world.root.remove(world.warn); world.warn.geometry.dispose(); world.warn.material.dispose(); world.warn = null; } if (!B || B.phase !== 'play' || !willCrumble(B) || play) return;
  const N = 84, p = [], ix = [], s = nextScale(B); for (let j = 0; j <= N; j++) { const a = j / N * 6.28319; for (const r of [rim(B, a, s), rim(B, a) + .05]) p.push(Math.cos(a) * r, .035, Math.sin(a) * r); if (j < N) { const k = j * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const q = new T3.BufferGeometry(); q.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); q.setIndex(ix); world.warn = new T3.Mesh(q, new T3.MeshBasicMaterial({ color: C('#ff4a2b'), transparent: true, opacity: .45, side: T3.DoubleSide, depthWrite: false })); world.root.add(world.warn);
}
function zones() { world.zones.forEach(z => world.root.remove(z)); world.zones = V.zones.map(z => { const g = zoneMesh(z); world.root.add(g); return g; }); }
function battleScene() {
  mode = 'battle'; B = run.battle; V = cloneB(B); play = null; sel = 0; clear(); paint(B.biome); light(0, 0, 10); island(); zones(); scenery(B.biome, 20);
  const pal = PAL[B.biome], tuft = new T3.InstancedMesh(new T3.ConeGeometry(.05, .26, 4), mat(pal.g2), 150), ob = new T3.Object3D(), o = { seed: 5 }; for (let i = 0; i < 150; i++) { const a = rnd(o) * 6.28, r = Math.sqrt(rnd(o)) * 7, x = Math.cos(a) * r, z = Math.sin(a) * r, ok = inside(B, x, z, .4) && B.zones.every(q => Math.hypot(q.x - x, q.y - z) > q.r); ob.position.set(x, .1, z); ob.rotation.set((rnd(o) - .5) * .6, 0, (rnd(o) - .5) * .6); ob.scale.setScalar(ok ? .7 + rnd(o) * .7 : 0); ob.updateMatrix(); tuft.setMatrixAt(i, ob.matrix); } tuft.receiveShadow = true; world.root.add(tuft); world.tuft = tuft;
  world.props = B.objs.map(q => { const g = prop(q, pal); g.visible = !q.gone; world.root.add(g); return g; });
  for (const p of B.ps) if (!p.out) addPiece(p);
  hud(); fit(); Object.assign(view, { d: view.td * 1.5, tilt: view.tt * .7, x: 0, y: 0, z: 0 }); yaw = calm ? 0 : .5; turned = false; look(); dirty = true;
  toast(B.type === 'boss' ? FOE[B.ps.find(p => p.side && FOE[p.type].boss) ? B.ps.find(p => p.side && FOE[p.type].boss).type : 'king'].n : B.elite ? '강적이다!' : BIOME[B.biome], 1300);
}
function look() { for (const p of B.ps) { const g = world.pieces.get(p.id); if (g) g.face = p.ord && !p.ord.brace ? Math.atan2(Math.cos(p.ord.a), Math.sin(p.ord.a)) : p.side ? 0 : p.ord ? Math.PI : .25; } }

// ---------- 조준 화살표 ----------
function arrowGeo() { return geo('arw', () => { const s = new T3.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(.5, 1); s.lineTo(-.5, 1); return new T3.ShapeGeometry(s); }); }
const headGeo = () => geo('hed', () => { const s = new T3.Shape(); s.moveTo(-.5, 0); s.lineTo(0, .8); s.lineTo(.5, 0); return new T3.ShapeGeometry(s); });
function arrows() {
  const live = new Set();
  if (B && B.phase === 'play' && !play && mode === 'battle') for (const p of B.ps) {
    if (p.out || !p.ord || p.ord.brace) continue; live.add(p.id); let g = world.arrows.get(p.id);
    if (!g) { const c = p.side ? '#ff3d4a' : '#13b5ff', m = new T3.MeshBasicMaterial({ color: C(c), transparent: true, opacity: p.side ? .8 : .95, side: T3.DoubleSide, depthWrite: false }); g = new T3.Group(); const f = new T3.Group(); f.rotation.x = -Math.PI / 2; g.s = new T3.Mesh(arrowGeo(), m); g.h = new T3.Mesh(headGeo(), m); f.add(g.s, g.h); g.add(f); world.root.add(g); world.arrows.set(p.id, g); }
    const L = .5 + p.ord.p * p.pw * .17, w = p.side ? .26 : .34; g.position.set(p.x + Math.cos(p.ord.a) * (p.r * 1.15), .1, p.y + Math.sin(p.ord.a) * (p.r * 1.15)); g.rotation.y = -p.ord.a - Math.PI / 2; g.s.scale.set(w, L, 1); g.h.position.y = L; g.h.scale.set(w * 2.5, w * 2.3, 1); const mats2 = p.ord.skill ? '#ffc400' : p.side ? '#ff3d4a' : '#13b5ff'; g.s.material.color.copy(C(mats2));
  }
  for (const [id, g] of world.arrows) if (!live.has(id)) { world.root.remove(g); world.arrows.delete(id); }
}

// ---------- 화면 글씨 ----------
function say(s, x, y, px, col, line) { kx.font = `${px}px Jua,"IBM Plex Sans KR",sans-serif`; kx.textAlign = 'center'; kx.textBaseline = 'middle'; kx.lineJoin = 'round'; kx.lineWidth = px * .28; kx.strokeStyle = line || '#26304f'; kx.strokeText(s, x, y); kx.fillStyle = col; kx.fillText(s, x, y); }
function pill(x, y, w, h, c) { kx.fillStyle = c; kx.beginPath(); kx.moveTo(x + h / 2, y); kx.arcTo(x + w, y, x + w, y + h, h / 2); kx.arcTo(x + w, y + h, x, y + h, h / 2); kx.arcTo(x, y + h, x, y, h / 2); kx.arcTo(x, y, x + w, y, h / 2); kx.fill(); }
function inkDraw() {
  kx.setTransform(dpr, 0, 0, dpr, 0, 0); kx.clearRect(0, 0, vw, vh);
  if (mode === 'battle' && !$('ui').querySelector('.sheet')) {
    if (!play && seen && B.phase === 'play') { // 앞일
      for (const id in seen.paths) { const pt = seen.paths[id], p = B.ps.find(q => q.id === +id), foe = p ? p.side : 1, n = pt.length; if (n < 3) continue; for (let i = 2; i < n; i += 2) { const q = at2(pt[i][0], .15, pt[i][1]), r = 2.4 + 1.8 * (i / n); kx.beginPath(); kx.arc(q.x, q.y, r + 1.3, 0, 7); kx.fillStyle = '#26304f99'; kx.fill(); kx.beginPath(); kx.arc(q.x, q.y, r, 0, 7); kx.fillStyle = foe ? '#ff8d8a' : TINT[p.slot]; kx.fill(); } }
      const sum = {}; for (const e of seen.ev) { if (e.t === 'hurt' && B.ps.some(p => p.id === e.id)) { const s = sum[e.id] = sum[e.id] || { d: 0 }; s.d += e.d; } if ((e.t === 'fall' || e.t === 'ko') && B.ps.some(p => p.id === e.id)) { const q = at2(e.x, .4, e.y); say(e.t === 'fall' ? '떨어짐!' : '쓰러짐!', Math.max(36, Math.min(vw - 36, q.x)), q.y, 17, B.ps.find(p => p.id === e.id).side ? '#ffe45c' : '#ff9d97'); } }
      for (const id in sum) { const p = B.ps.find(q => q.id === +id), q = at2(p.x, p.r * 2.1, p.y); say('−' + sum[id].d, q.x + 26, q.y - 4, 17, p.side ? '#ffe45c' : '#ff9d97'); }
    }
    for (const g of world.pieces.values()) { if (g.gone || g.type === 'seed') continue; const src = (play ? V : B).ps.find(p => p.id === g.pid); if (!src) continue; const q = at2(g.position.x, g.position.y + g.r * (g.type === 'rabbit' ? 2.75 : g.type === 'storm' || g.type === 'king' ? 2.35 : 2.25), g.position.z), w = Math.max(34, g.r * 52); g.show = g.show === undefined ? g.hp : g.show + (g.hp - g.show) * .15; pill(q.x - w / 2 - 2, q.y - 6, w + 4, 11, '#26304f'); const k = Math.max(0, g.show / src.max); if (k > .02) pill(q.x - w / 2, q.y - 4, Math.max(7, w * k), 7, src.side ? '#ff5d5d' : k < .35 ? '#ffb02e' : '#3ddc77'); say(Math.max(0, g.hp), q.x, q.y - 1, 13, '#fff'); if (!play && src.ord && src.ord.brace) say('버팀', q.x, q.y - 18, 14, '#ffe45c'); if (!play && src.ord && src.ord.skill) say(ALLY[src.type].s, q.x, q.y - 18, 14, '#ffe45c'); }
    if (drag && drag.far) { const q = at2(drag.p.x, .1, drag.p.y); kx.strokeStyle = '#ffffffd9'; kx.lineWidth = 4; kx.setLineDash([2, 9]); kx.lineCap = 'round'; kx.beginPath(); kx.moveTo(q.x, q.y); kx.lineTo(drag.sx, drag.sy); kx.stroke(); kx.setLineDash([]); kx.beginPath(); kx.arc(drag.sx, drag.sy, 15, 0, 7); kx.lineWidth = 3; kx.stroke(); say(Math.round(drag.p.ord.p * 100) + '%', drag.sx, drag.sy - 32, 19, '#fff'); }
  }
  if (mode === 'map') for (const n of world.nodes) { const q = at2(n.g.position.x, -.2, n.g.position.z + 1.9); if (q.z < 1 && q.y > 20 && q.y < vh) say(n.can || n.n.l >= run.layer ? NODE[n.n.type] : '', q.x, q.y + 6, n.can ? 18 : 14, n.can ? '#fff' : '#e3ebf7', n === mapSel ? '#ff5a4f' : n.can ? '#26304f' : '#5a6a90'); }
  if (mode === 'squad') for (const g of world.extra) { const q = at2(g.position.x, 0, g.position.z + 1.15); say(ALLY[g.type].n, q.x, q.y + 4, 18, squad.includes(g.type) ? '#ffe45c' : '#fff'); }
  floats = floats.filter(f => now - f.t < .95); for (const f of floats) { const k = now - f.t, q = at2(f.x, 1.5, f.y), pop2 = k < .12 ? .6 + k * 5 : 1.2 - Math.min(.2, k); kx.globalAlpha = Math.min(1, (.95 - k) * 4); say(f.s, q.x + f.dx, q.y - k * 46, 23 * f.k * pop2, f.c); kx.globalAlpha = 1; }
}

// ---------- 손: 잡아서 뒤로 당기기 ----------
const caster = new T3.Raycaster(), pl = new T3.Plane(new T3.Vector3(0, 1, 0), -.3), P2 = new T3.Vector2(), HIT = new T3.Vector3();
function ground(e) { P2.set(e.clientX / vw * 2 - 1, 1 - e.clientY / vh * 2); caster.setFromCamera(P2, cam); return caster.ray.intersectPlane(pl, HIT) ? { x: HIT.x, y: HIT.z } : null; }
const cv = $('gl'), touches = new Set();
cv.addEventListener('pointerdown', e => {
  touches.add(e.pointerId); if (touches.size > 1) { drag = null; return; } try { cv.setPointerCapture(e.pointerId); } catch (x) { }
  if (play) { rush = true; return; }
  if (mode === 'battle') {
    const g = ground(e); if (!g || B.phase !== 'play') return; let best = null, bd = 1e9; for (const p of B.ps) { if (p.out) continue; const c = at2(p.x, p.r * .9, p.y), d = Math.hypot(c.x - e.clientX, c.y - e.clientY) - (p.side ? 0 : 8), lim = Math.max(30, Math.abs(at2(p.x + p.r, 0, p.y).x - at2(p.x, 0, p.y).x) * 1.35); if (d < lim && d < bd) { best = p; bd = d; } }
    if (best) { sel = best.id; hud(); if (!best.side) { drag = { p: best, old: best.ord ? { ...best.ord } : null, x0: e.clientX, y0: e.clientY, sx: e.clientX, sy: e.clientY, far: false, g0: g }; tone(500, .06, 'sine', 700, .05); } } else drag = { cam: 1, x0: e.clientX, yaw };
  } else drag = { cam: 2, x0: e.clientX, y0: e.clientY, y: mapY, moved: false };
});
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  if (drag.cam === 1) { turned = true; yaw = drag.yaw - (e.clientX - drag.x0) * .006; return; }
  if (drag.cam === 2) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 9) drag.moved = true; if (mode === 'map') mapY = Math.max(-2, Math.min(LAYERS * 6, drag.y + (e.clientY - drag.y0) * .035)); return; }
  const g = ground(e); if (!g) return; drag.sx = e.clientX; drag.sy = e.clientY; const dx = drag.g0.x - g.x, dy = drag.g0.y - g.y, d = Math.hypot(dx, dy), px = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0);
  drag.far = px > 14; if (drag.far) { const was = drag.p.ord; drag.p.ord = { a: Math.atan2(dy, dx), p: Math.max(.12, Math.min(1, d / 4)), skill: !!(was && was.skill) }; look(); dirty = true; } else { drag.p.ord = drag.old; look(); dirty = true; }
});
function up(e) { touches.delete(e.pointerId); const d = drag; drag = null; if (!d) return; if (d.cam === 2 && !d.moved) return tapScene(e); if (d.p) { if (d.far) tone(300, .1, 'triangle', 420, .07); hud(); } }
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { touches.delete(e.pointerId); if (drag && drag.p) { drag.p.ord = drag.old; dirty = true; } drag = null; });
function tapScene(e) { P2.set(e.clientX / vw * 2 - 1, 1 - e.clientY / vh * 2); caster.setFromCamera(P2, cam); const list = mode === 'map' ? world.nodes.map(n => n.g) : mode === 'squad' ? world.extra : []; const h = caster.intersectObjects(list, true)[0]; if (!h) return; let o = h.object; while (o && !list.includes(o)) o = o.parent; if (mode === 'map') { mapSel = world.nodes.find(n => n.g === o); tone(560, .07, 'sine', 760, .06); mapDock(); } else pickAnimal(o.type); }

// ---------- 전투 판 ----------
const josa = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 44032) % 28 ? a : b), esc2 = n => Math.round(n * 10) / 10;
const hpBar = (h, m) => `<span class="hp"><i style="width:${Math.max(0, h / m * 100)}%;${h / m < .35 ? 'background:#ffb02e' : ''}"></i></span>`;
function hud() {
  if (mode !== 'battle') return; const p = B.ps.find(q => q.id === sel && !q.out), us = B.ps.filter(q => !q.side && !q.out), set = us.filter(q => q.ord).length; let me = '';
  if (play) me = '<p class="j" style="text-align:center;padding:16px 0">화면을 누르면 빨리 봅니다</p>';
  else if (!p) me = `<div class="me"><img src="${thumbs[us[0] ? us[0].type : 'bear']}" alt=""><div><h3>${B.layer === 0 && B.turn === 1 ? '동물을 잡고 뒤로 당기세요' : '누구부터 움직일까'}</h3><p>${B.layer === 0 ? '놓으면 방향과 힘이 정해지고, 출발하면 적과 동시에 움직입니다.' : '빨간 화살표가 적이 갈 길입니다. 적을 눌러도 설명이 나옵니다.'}</p></div></div>`;
  else if (p.side) { const f = FOE[p.type]; me = `<div class="me"><img src="${thumbs[p.type]}" alt=""><div><h3>${f.n}</h3><p>${f.t}<br>체력&nbsp;${p.hp}/${p.max}, 공격&nbsp;${Math.round(p.atk)}, 무게&nbsp;${esc2(p.m)}</p></div></div>`; }
  else { const a = ALLY[p.type]; me = `<div class="me"><img src="${thumbs[p.type]}" alt=""><div><h3>${a.n}</h3><p>체력&nbsp;${p.hp}/${p.max}, 공격&nbsp;${p.atk}, 힘&nbsp;${esc2(p.pw)}, 무게&nbsp;${esc2(mass(B, { ...p, brace: false }))}</p></div></div><p style="font-size:14px;color:var(--soft);margin:4px 2px 9px"><b class="j" style="color:var(--ink)">${a.s}</b> ${a.t}</p><div class="row"><button type="button" data-h="skill" class="${p.ord && p.ord.skill ? 'on' : ''}" ${p.cd || !p.ord || p.ord.brace ? 'disabled' : ''}>${a.s}<small>${p.cd ? p.cd + '턴 뒤' : !p.ord || p.ord.brace ? '먼저 당기기' : p.ord.skill ? '쓴다' : '쓸 수 있다'}</small></button><button type="button" data-h="brace" class="${p.ord && p.ord.brace ? 'on' : ''}">버티기<small>무게 3배, 피해 절반</small></button>${p.ord && !p.ord.brace ? '<button type="button" data-h="none">취소<small>가만히 있기</small></button>' : ''}</div>`; }
  const wide = vw / vh > 1;
  ui.innerHTML = `<div class="top"><div class="tag"><span class="j" style="color:var(--ink)">${B.layer + 1}/${LAYERS} ${BIOME[B.biome]}</span><span>${B.turn}턴째${willCrumble(B) ? ', 이번 턴 뒤 섬이 깎인다' : B.turn < CRUMBLE ? `, ${CRUMBLE - B.turn}턴 뒤부터 섬이 깎인다` : ''}</span></div><button type="button" data-h="menu">메뉴</button></div><div class="dock ${wide ? 'side' : ''}" id="dock"><div class="card">${me}</div>${play ? '' : `<button type="button" class="go" data-h="go" ${set ? '' : 'disabled'}>출발!<small>${set < us.length ? `${us.length}마리 중 ${set}마리 정함. 나머지는 가만히 있는다` : '모두 정했다'}</small></button>`}</div>`;
}
ui.addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (!b || b.disabled) return; const h = b.dataset.h, p = B && B.ps.find(q => q.id === sel);
  if (h === 'menu') return menu(); if (h === 'go') return depart();
  if (h === 'skill' && p && p.ord) { p.ord.skill = !p.ord.skill; tone(p.ord.skill ? 660 : 440, .12, 'triangle', p.ord.skill ? 990 : 330, .08); } if (h === 'brace' && p) { p.ord = p.ord && p.ord.brace ? null : { brace: 1 }; tone(200, .12, 'square', 150, .04); } if (h === 'none' && p) p.ord = null;
  look(); dirty = true; hud(); });
function depart() {
  if (play || !B || B.phase !== 'play' || !B.ps.some(p => !p.side && p.ord)) return; drag = null;
  V = cloneB(B); V.ev = []; for (const p of V.ps) if (p.ord) p.ord = { ...p.ord };
  runTurn(B); if (B.phase === 'play') planFoes(B); save(); // 결과는 먼저 저장된다. 새로고침으로 무를 수 없다
  sel = 0; rush = false; slow = 1; play = { S: launch(V), t: 0, wait: calm ? 0 : .28, end: 0 }; play.S.t0 = 0; seen = null; warn(); hud(); tone(180, .35, 'sawtooth', 620, .06); for (const p of V.ps) { const g = world.pieces.get(p.id); if (g) g.sq = -.28; } events();
}
function events() {
  const ev = V.ev; V.ev = [];
  for (const e of ev) {
    const g = world.pieces.get(e.id), v = e.v || 0;
    switch (e.t) {
      case 'clash': parts.puff(e.x, .8, e.y, e.foe ? '#ffe45c' : '#ffffff', 4 + v * .8, 2 + v * .35, .1 + v * .007); if (e.foe) { shake = Math.max(shake, Math.min(.5, v * .022)); if (v > 13) slow = .3; } tone(120 + v * 14, .13, 'triangle', 70, Math.min(.2, .05 + v * .009)); tone(700 + v * 20, .05, 'square', 300, .025); for (const o of world.pieces.values()) if (Math.hypot(o.position.x - e.x, o.position.z - e.y) < o.r + .35) o.sq = -Math.min(.35, v * .025); break;
      case 'hurt': if (g) { g.hp = e.hp; const ally = (V.ps.find(p => p.id === e.id) || {}).side === 0; if (g.type !== 'seed') float(e.x, e.y, '−' + e.d, ally ? '#ff9d97' : '#ffe45c', e.d >= 10); } break;
      case 'heal': if (g) { g.hp = e.hp; float(g.position.x, g.position.z, '+' + e.d, '#8dffae'); parts.puff(g.position.x, .8, g.position.z, '#7dffa5', 8, 1.5, .1, 5); tone(660, .2, 'sine', 990, .07); } break;
      case 'tock': parts.puff(e.x, .6, e.y, e.k === 'bump' ? '#ff8f8f' : '#d9cfc2', 6, 2.5, .1); tone(e.k === 'bump' ? 320 : 190, .16, 'sine', e.k === 'bump' ? 760 : 90, .12); { const q = world.props[V.objs.findIndex(o => Math.hypot(o.x - e.x, o.y - e.y) < o.r + .2)]; if (q) q.bop = 1; } break;
      case 'fall': if (g) { g.gone = { vx: e.vx, vz: e.vy, vy: 2.4, t: 0 }; g.ring.visible = false; float(e.x, e.y, g.type === 'seed' ? '' : '휘익!', '#ffffff'); if (g.type !== 'seed') { tone(900, .7, 'sine', 130, .12); slow = Math.min(slow, .4); } } break;
      case 'ko': if (g) { g.gone = { poof: 1, t: 0 }; parts.puff(e.x, .8, e.y, '#ffffff', 20, 3.5, .22, 4); parts.ring(e.x, e.y, 1.8, '#ffffff', .4); tone(240, .3, 'square', 60, .07); } break;
      case 'pop': if (g) { g.gone = { poof: 1, t: 0 }; parts.puff(e.x, .5, e.y, '#a6f06a', 8, 2.5, .1); } break;
      case 'boom': parts.puff(e.x, .8, e.y, '#ff8a2b', 34, 7, .28, 6); parts.puff(e.x, .8, e.y, '#ffe45c', 20, 5, .2, 7); parts.ring(e.x, e.y, e.r, '#fff0b0', .45); shake = .7; slow = .35; tone(110, .6, 'sawtooth', 28, .2); break;
      case 'roar': parts.ring(e.x, e.y, 3.9, '#ffe45c', .5); parts.ring(e.x, e.y, 2.6, '#ffffff', .4); shake = .35; tone(150, .5, 'sawtooth', 70, .13); break;
      case 'land': parts.ring(e.x, e.y, 2, '#ffffff', .4); parts.puff(e.x, .2, e.y, '#fff3cf', 14, 4, .14); shake = Math.max(shake, .25); tone(140, .2, 'sine', 60, .16); break;
      case 'freeze': parts.ring(e.x, e.y, e.r, '#b6f0ff', .6); parts.puff(e.x, .4, e.y, '#d9f8ff', 26, 5, .15, 5); zones(); tone(1400, .4, 'sine', 500, .07); break;
      case 'wool': parts.ring(e.x, e.y, 3.6, '#a8ffc4', .6); break;
      case 'shoot': tone(600, .12, 'square', 200, .05); break;
      case 'rescue': if (g) { g.gone = null; g.fly = { x: g.position.x, z: g.position.z, t: 0 }; float(e.x, e.y, '살았다!', '#8dffae', true); chord(523, 784); } break;
      case 'crumble': { shake = .8; tone(70, .9, 'sawtooth', 35, .16); const old = V.scale / .89; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = rim(V, a, old * .95); parts.puff(Math.cos(a) * r, 0, Math.sin(a) * r, PAL[V.biome][i % 2 ? 'rock' : 'g2'], 3, 1.6, .34, .6); } island(); V.objs.forEach((o, i) => { world.props[i].visible = !o.gone; }); toast('섬이 무너진다!', 800); } break;
    }
  }
  for (const p of V.ps) if (!world.pieces.has(p.id) && !p.out) { const g = addPiece(p); g.sq = .4; }
}
function tickPlay(dt) {
  if (play.wait > 0) { play.wait -= dt; return; }
  slow += (1 - slow) * Math.min(1, dt * 3.2); play.t += dt * (rush ? 3.5 : calm ? 1 : slow) * 1.05;
  while (!play.S.done && play.t >= DT) { play.t -= DT; step(V, play.S); if (V.ev.length) events(); }
  for (const p of V.ps) { const g = world.pieces.get(p.id); if (!g || g.gone) continue; const v = Math.hypot(p.vx, p.vy); if (!g.fly) { g.position.x = p.x; g.position.z = p.y; } g.position.y = p.air > 0 ? Math.sin(Math.min(1, p.air / .65) * Math.PI) * 2.3 + .1 : v > 1 ? Math.abs(Math.sin(now * 16 + p.id)) * Math.min(.22, v * .02) : 0; if (v > 1) { g.face = Math.atan2(p.vx, p.vy); if (Math.random() < v * .02) parts.puff(p.x, .1, p.y, p.fx ? '#ffe45c' : '#fff6df', 1, .5, .13, 1); } g.spin = p.fx === 'turtle' ? v : 0; }
  if (play.S.done && !play.end) { settleTurn(V); events(); zones(); play.end = now + (calm || rush ? .25 : .7); }
  if (play.end && now > play.end) {
    play = null; V = cloneB(B); for (const p of B.ps) { const g = world.pieces.get(p.id); if (g && !p.out) { g.hp = p.hp; g.fly = null; if (!g.gone) g.position.set(p.x, 0, p.y); } } warn(); look(); dirty = true; hud(); fit();
    if (B.phase !== 'play') { const win = B.phase === 'won'; toast(win ? '이겼다!' : '모두 떨어졌다…', 1500); win ? chord(523, 659, 784, 1047) : chord(392, 330, 262); if (win) for (const g of world.pieces.values()) g.joy = 1; play = { over: now + 1.7 }; hud(); }
  }
}

// ---------- 지도 ----------
function mapScene() {
  mode = 'map'; B = V = null; clear(); const biome = run.layer >= 4 && run.node !== null ? (run.layer >= 8 ? 'storm' : 'maple') : 'spring'; paint(biome); scenery(biome, 26); world.nodes = []; const can = nextNodes(run), pos = n => [n.x * 4.3, n.l * .25, -n.l * 6];
  for (const row of run.map) for (const n of row) {
    const g = new T3.Group(), past = n.l <= run.layer && run.node !== null, here = run.node !== null && n.l === run.layer && n.i === run.node, pal = PAL[n.b ? n.b.biome : n.type === 'rest' ? 'spring' : n.type === 'event' ? 'night' : 'maple'], ph = n.l * 2 + n.i, big = n.type === 'boss' ? 2.1 : 1.45;
    g.add(islandMesh(t => big * (1 + .1 * Math.sin(3 * t + ph)), 0, pal, 36)); const put = (o, x, z, s, y = 0) => { o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); return o; };
    if (here) { run.team.forEach((m, i) => put(creature(m.type), [-.6, .6, 0, 0][i], [0, .1, .75, -.7][i], .42)); } else if (!past || n.l > run.layer) {
      if (n.b) { const f = n.b.ps.filter(p => p.side), t = n.type === 'boss' ? f[0].type : n.type === 'elite' ? 'golem' : f[0].type; put(creature(t), 0, 0, n.type === 'boss' ? 1.15 : n.type === 'elite' ? .8 : .6); if (n.type === 'elite') { add(g, CYL(), mat('#fff3dc'), .95, .9, -.3, .05, 1.8, .05); add(g, CONE(), mat('#ff3d4a'), 1.3, 1.55, -.3, .3, .7, .06, 0, 0, -1.57); } }
      else if (n.type === 'rest') { add(g, geo('pyr', () => new T3.ConeGeometry(1, 1, 4)), mat('#ff8f5c', { flatShading: true }), -.3, .55, -.2, .85, 1.1, .85, 0, .8, 0); add(g, geos.pyr, mat('#5a3340'), -.18, .35, .2, .32, .7, .32, 0, .8, 0); ball(g, '#ffc933', .75, .25, .5, .15, .26, .15, { emissive: '#ff6a00' }); add(g, CYL(), mat('#7a4a35'), .75, .07, .5, .07, .55, .07, 0, .5, 1.57); add(g, CYL(), mat('#7a4a35'), .75, .07, .5, .07, .55, .07, 1.57, .3, 0); }
      else if (n.type === 'join') { const e = put(new T3.Group(), 0, 0, .75); ball(e, '#fff6e2', 0, .9, 0, .75, .95, .75); for (let i = 0; i < 8; i++) { const a = i * 2.4; ball(e, ['#ff8fb0', '#7fd0ff', '#ffd25c'][i % 3], Math.cos(a) * .62, .5 + i * .12, Math.sin(a) * .62, .17, .17, .17); } for (let i = 0; i < 9; i++) add(e, CYL(), mat('#c08a4f'), Math.cos(i * .7) * .7, .15, Math.sin(i * .7) * .7, .1, .9, .1, 1.57, 0, i * .7); }
      else { for (const [x, z, h] of [[0, 0, 1.9], [-.55, .25, 1.1], [.5, .3, .9]]) add(g, geo('cry', () => new T3.ConeGeometry(1, 1, 5)), mat('#a873ff', { flatShading: true, emissive: '#5a1fc4' }), x, h / 2, z, .32, h, .32); ball(g, '#ffe98a', .1, 2.25, 0, .16, .16, .16, { emissive: '#ffb300' }); }
    }
    if (past && !here) g.children.forEach(c => { c.scale.multiplyScalar(.75); });
    for (let i = 0; i < 2 && !here; i++) { const t = tree(pal, i + n.i, n.b ? n.b.biome : 'spring'); put(t, big * (i ? .72 : -.75), -big * .45, .48); }
    const p = pos(n); g.position.set(p[0], p[1], p[2]); g.y0 = p[1]; g.ph = ph; world.root.add(g); const N = { n, g, can: can.includes(n), here }; world.nodes.push(N);
    if (N.can) { const r = new T3.Mesh(geo('ring', () => new T3.RingGeometry(.86, 1, 48)), new T3.MeshBasicMaterial({ color: C('#ffe45c'), side: T3.DoubleSide, transparent: true })); r.rotation.x = -Math.PI / 2; r.position.y = .06; r.scale.setScalar(big * 1.3); g.add(r); N.ring = r; }
    for (const j of n.to) { const q = pos(run.map[n.l + 1][j]), live = here || (run.node === null && n.l === 0), dead = n.l < run.layer && run.node !== null; for (let k = 1; k < 7; k++) { const t = k / 7, s = new T3.Mesh(CYL(), mat(live ? '#ffe45c' : '#ffffff', live ? { emissive: '#b57a00' } : {})); if (dead) continue; if (t < .26 || t > .76) continue; s.position.set(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - .25 - Math.sin(t * 3.14) * .25, p[2] + (q[2] - p[2]) * t); s.scale.set(live ? .2 : .13, .1, live ? .2 : .13); world.root.add(s); } }
  }
  yaw = 0; mapY = run.node === null ? 0 : run.layer * 6 + 3; Object.assign(view, { tt: .82, ox: 0, oy: vw / vh > 1 ? 0 : 90 }); mapSel = world.nodes.find(n => n.can); mapDock(); mapCam(1);
}
function mapCam(k) { const narrow = vw / vh < 1; view.td = narrow ? Math.min(34, 15 / (vw / vh) + 4) : 24; view.tx = narrow ? 0 : 2.6; view.ty = 0; view.tz = -mapY - 1; if (k) { Object.assign(view, { x: view.tx, y: 0, z: view.tz, d: view.td, tilt: view.tt }); } light(0, view.z, 14); }
function foeList(b) { const m = {}; for (const p of b.ps) if (p.side) m[p.type] = (m[p.type] || 0) + 1; return `<div class="foes">${Object.keys(m).map(t => `<span><img src="${thumbs[t]}" alt="">${FOE[t].n}${m[t] > 1 ? ' ' + m[t] : ''}</span>`).join('')}</div>`; }
const teamBar = () => `<div class="team">${run.team.map(m => `<div><img src="${thumbs[m.type]}" alt=""><span><b>${ALLY[m.type].n}</b> ${m.hp}/${m.max}${hpBar(m.hp, m.max)}</span></div>`).join('')}</div>`;
const FORM = { round: '둥근 섬', bean: '길쭉한 섬', tri: '세모난 섬', star: '별 모양 섬', ring: '가운데가 뚫린 섬' };
const WHAT = { battle: '이기면 훈련 카드를 고른다', elite: '적이 세다. 이기면 증강을 고른다', rest: '쉬거나 한 마리를 훈련한다', join: '새 동물을 데려온다 (최대 4마리)', event: '무슨 일이 있을지 모른다', boss: '이기면 크게 회복하고 증강을 고른다' };
function mapDock() {
  const s = mapSel, n = s && s.n;
  ui.innerHTML = `<div class="top"><div class="tag"><span class="j" style="color:var(--ink)">${run.node === null ? '첫 섬으로' : `${run.layer + 1}번째 섬을 지났다`}</span><span>위아래로 밀면 앞길이 보인다</span></div><button type="button" data-m="menu">메뉴</button></div><div class="dock ${vw / vh > 1 ? 'side' : ''}" id="dock">${teamBar()}<div class="card">${n ? `<h3>${NODE[n.type]}${n.b ? `, ${BIOME[n.b.biome]}` : ''}</h3><p style="font-size:14px;color:var(--soft)">${n.b ? FORM[n.b.form] + '. ' : ''}${n.l === 8 ? '마지막 싸움이다' : WHAT[n.type]}</p>${n.b ? foeList(n.b) : ''}` : '<p>섬을 누르세요</p>'}</div><button type="button" class="go" data-m="go" ${s && s.can ? '' : 'disabled'}>${s && s.can ? '이 섬으로 간다' : s && s.here ? '지금 있는 곳' : '아직 갈 수 없다'}</button></div>`;
  ui.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { if (b.dataset.m === 'menu') return menu(); go(run, mapSel.n); save(); chord(440, 660); screen(); });
}

// ---------- 고르는 화면들 ----------
function sheet(h) { ui.innerHTML = `<div class="sheet"><div>${h}</div></div>`; }
const on = (q, f) => ui.querySelectorAll(q).forEach(b => b.addEventListener('click', () => f(b)));
function backdrop() { if (mode !== 'back') { clear(); mode = 'back'; const b = run && run.layer >= 4 ? 'maple' : 'spring'; paint(b); scenery(b, 15); Object.assign(view, { x: 0, y: 3, z: 0, d: 24, tilt: .18, tx: 0, ty: 3, tz: 0, td: 24, tt: .18, ox: 0, oy: 0 }); light(0, 0, 20); } B = V = null; }
function screen() { pop.hidden = true; seen = null; if (!run) return title(); save(); if (run.screen === 'battle') { if (run.battle.phase !== 'play') { finish(run); return screen(); } return battleScene(); } if (run.screen === 'map') return mapScene(); if (run.screen === 'over' || run.screen === 'clear') return ending(run.screen === 'clear'); backdrop(); ({ aug: augS, perk: perkS, rest: restS, join: joinS, event: eventS })[run.screen](); }
const fell = () => run.hurtList && run.hurtList.length ? `<p class="lead">떨어졌던 ${run.hurtList.map(t => ALLY[t].n).join(', ')}: 상처를 입어 최대 체력이 15% 줄었다.</p>` : '';
function augS() { sheet(`<h2>${run.why}</h2>${run.layer || run.node !== null ? fell() : ''}<div class="pick big">${run.offer.map(k => `<button type="button" data-k="${k}"><h3 class="x">${AUG[k][0]}</h3><p class="x">${AUG[k][1]}</p></button>`).join('')}</div>${teamBar()}${mine()}`); on('[data-k]', b => { takeAug(run, b.dataset.k); chord(523, 659, 880); screen(); }); }
const mine = () => run.augs.length ? `<div class="card augs">가진 증강: ${run.augs.map(k => `<b>${AUG[k][0]}</b> ${AUG[k][1]}`).join(' / ')}</div>` : '';
function perkS() { sheet(`<h2>훈련 카드를 고르세요</h2>${fell()}<div class="pick big">${run.offer.map((c, i) => c.k === 'all' ? `<button type="button" data-k="${i}"><h3 class="x">다 같이 낮잠</h3><p class="x">모두 체력 25% 회복</p></button>` : `<button type="button" data-k="${i}"><img src="${thumbs[run.team[c.i].type]}" alt=""><h3>${ALLY[run.team[c.i].type].n}</h3><p>${PERK[c.k][0]}</p></button>`).join('')}</div>${teamBar()}${mine()}`); on('[data-k]', b => { takePerk(run, run.offer[+b.dataset.k]); chord(523, 784); screen(); }); }
function restS() { sheet(`<h2>쉼터</h2><p class="lead">모닥불이 따뜻하다. 하나만 할 수 있다.</p><div class="pick"><button type="button" data-r="heal"><h3 class="x">푹 쉰다</h3><p class="x">모두 체력 50% 회복</p></button>${run.team.map((m, i) => `<button type="button" data-r="${i}"><img src="${thumbs[m.type]}" alt=""><h3>${ALLY[m.type].n} 훈련</h3><p>공격 +2, 최대 체력 +4</p></button>`).join('')}</div>${teamBar()}`); on('[data-r]', b => { const r = b.dataset.r; rest(run, r === 'heal' ? 'heal' : 'train', +r); chord(392, 523, 659); screen(); }); }
const animalCard = t => { const a = ALLY[t]; return `<img src="${thumbs[t]}" alt=""><h3>${a.n}</h3><p>체력&nbsp;${a.hp}, 공격&nbsp;${a.atk}, 힘&nbsp;${a.pw}, 무게&nbsp;${a.m}</p><p class="x"><b>${a.s}</b> ${a.t}</p>`; };
function joinS() {
  let who = null; const full = run.team.length >= 4, paint2 = () => { sheet(who ? `<h2>누구와 바꿀까</h2><div class="pick">${run.team.map((m, i) => `<button type="button" data-o="${i}"><img src="${thumbs[m.type]}" alt=""><h3>${ALLY[m.type].n}</h3><p>체력&nbsp;${m.hp}/${m.max}, 공격&nbsp;${m.atk}</p></button>`).join('')}</div>` : `<h2>같이 갈래?</h2><p class="lead">${full ? '네 마리가 꽉 찼다. 데려가려면 한 마리와 바꿔야 한다.' : '한 마리를 데려갈 수 있다.'}</p><div class="pick">${run.offer.map(t => `<button type="button" data-t="${t}">${animalCard(t)}</button>`).join('')}<button type="button" data-t=""><h3 class="x">우리끼리 간다</h3><p class="x">도시락만 나눠 먹는다. 모두 체력 25% 회복</p></button></div>${teamBar()}`);
    on('[data-t]', b => { const t = b.dataset.t; if (t && full) { who = t; return paint2(); } join(run, t || null); chord(523, 659, 784); screen(); }); on('[data-o]', b => { join(run, who, +b.dataset.o); chord(523, 659, 784); screen(); }); }; paint2();
}
function eventS() { const e = EVENT[run.event]; sheet(`<h2>${e.n}</h2><p class="lead">${e.t}</p><div class="pick big">${e.o.map((o, i) => `<button type="button" data-e="${i}" ${run.event === 'trade' && !i && !run.augs.length ? 'disabled' : ''}><h3 class="x">${o[0]}</h3></button>`).join('')}</div>${teamBar()}${mine()}`); on('[data-e]', b => { chooseEvent(run, +b.dataset.e); chord(440, 554, 659); screen(); }); }
function stageOf(types, biome, cols) { clear(); paint(biome); light(0, 0, 9); const g = islandMesh(t => 5.6 * (1 + .07 * Math.sin(3 * t + 1)), 0, PAL[biome]); world.root.add(g); scenery(biome, 17); world.extra = types.map((t, i) => { const c = creature(t), n = Math.ceil(types.length / cols), r = Math.floor(i / cols), k = i % cols, inRow = Math.min(cols, types.length - r * cols); c.position.set((k - (inRow - 1) / 2) * (cols > 4 ? 2 : 2.25), 0, (r - (n - 1) / 2) * (mode === 'squad' ? 3.35 : 2.9) + .4); c.scale.setScalar(ALLY[t] ? .55 + ALLY[t].r * .5 : .9); c.ph = i; world.root.add(c); return c; }); }
function title() {
  const old = load(); mode = 'title'; B = V = null; stageOf(['rabbit', 'bear', 'fox', 'penguin', 'hedgehog'], 'spring', 3); for (const t of [1, 3, 4, 6, 8]) { const q = tree(PAL.spring, t, 'spring'), a = 3.4 + t * .35; q.position.set(Math.cos(a) * 4.4, 0, Math.sin(a) * 4.4); q.scale.setScalar(1.25); world.root.add(q); }
  const P = vw / vh < 1; yaw = .1; Object.assign(view, { x: 0, y: P ? -.3 : vh < 480 ? 3.6 : 2, z: 0, d: P ? Math.min(34, 13.5 / (vw / vh)) : 25, tilt: .36, tx: 0, ty: P ? -.3 : vh < 480 ? 3.6 : 2, tz: 0, td: P ? Math.min(34, 13.5 / (vw / vh)) : 25, tt: .36, ox: 0, oy: 0 });
  ui.innerHTML = `<div class="title"><div><h1>하늘섬<br>박치기</h1><p>당겨서, 튕겨서, 떨어뜨려라. 지면 처음부터.</p></div><div class="b">${old ? `<button type="button" class="go" data-a="old">이어서 하기<small>${old.node === null ? 1 : old.layer + 1}/${LAYERS}번째 섬</small></button><button type="button" data-a="new">새로 시작</button>` : '<button type="button" class="go" data-a="new">시작</button>'}<button type="button" data-a="help">하는 법</button></div></div>`;
  on('[data-a]', b => { const a = b.dataset.a; if (a === 'help') return help(); if (a === 'old') { run = old; return screen(); } if (!old) return squadS(); show('<h2>새로 시작할까요?</h2><p>지금 하던 모험은 사라집니다.</p><div class="row"><button type="button" class="go" id="yes">새로 시작</button><button type="button" data-x>돌아가기</button></div>'); $('yes').onclick = () => { wipe(); pop.hidden = true; squadS(); }; });
}
function squadS() { mode = 'squad'; squad = []; world.cur = null; const P = vw / vh < 1; stageOf(Object.keys(ALLY), 'spring', P ? 3 : 4); yaw = 0; const d = P ? Math.min(36, 12.6 / (vw / vh)) : 21; Object.assign(view, { x: 0, y: .5, z: 0, d: d * 1.2, tilt: .8, tx: 0, ty: .5, tz: 0, td: d, tt: P ? .76 : .8, ox: P ? 0 : 150, oy: P ? 105 : 0 }); squadDock(); }
function squadDock() { const t = world.cur; ui.innerHTML = `<div class="top"><div class="tag"><span class="j" style="color:var(--ink)">함께 갈 셋을 고르세요</span><span>무거운 친구와 빠른 친구를 섞어 보세요</span></div><button type="button" data-q="back">뒤로</button></div><div class="dock ${vw / vh > 1 ? 'side' : ''}" id="dock"><div class="card">${t ? `<div class="me"><img src="${thumbs[t]}" alt=""><div><h3>${ALLY[t].n}</h3><p>체력&nbsp;${ALLY[t].hp}, 공격&nbsp;${ALLY[t].atk}, 힘&nbsp;${ALLY[t].pw}, 무게&nbsp;${ALLY[t].m}</p></div></div><p style="font-size:14px;color:var(--soft);margin-top:4px"><b class="j" style="color:var(--ink)">${ALLY[t].s}</b> ${ALLY[t].t}</p>` : '<p style="padding:14px 4px">동물을 누르면 설명이 나오고 뽑힙니다. 한 번 더 누르면 빠집니다.</p>'}</div><button type="button" class="go" data-q="go" ${squad.length === 3 ? '' : 'disabled'}>${squad.length === 3 ? '출발하기' : `${3 - squad.length}마리 더`}</button></div>`; on('[data-q]', b => { if (b.dataset.q === 'back') { run = null; return title(); } run = newRun(Math.floor(Math.random() * 2 ** 31), squad); chord(523, 659, 784); mode = ''; screen(); }); }
function pickAnimal(t) { world.cur = t; if (squad.includes(t)) squad = squad.filter(q => q !== t); else if (squad.length < 3) squad.push(t); tone(squad.includes(t) ? 620 : 380, .12, 'triangle', squad.includes(t) ? 930 : 260, .08); const g = world.extra.find(q => q.type === t); if (g) g.sq = .3; squadDock(); }
function ending(win) {
  const r = run; run = null; wipe(); mode = 'end'; B = V = null; stageOf(win ? r.team.map(m => m.type) : ['jelly', 'boar', 'golem'], win ? 'spring' : 'storm', 4); const P = vw / vh < 1, d = P ? Math.min(34, 13.5 / (vw / vh)) : 21; if (win) world.extra.forEach(g => g.joy = 1); yaw = 0; Object.assign(view, { x: 0, y: 0, z: 0, d, tilt: .36, tx: 0, ty: P ? 0 : 1, tz: 0, td: d, tt: .36, ox: 0, oy: 0 });
  ui.innerHTML = `<div class="title"><div><h1 style="font-size:clamp(38px,10vw,80px)">${win ? '하늘섬을 되찾았다!' : '모험이 끝났다'}</h1><p>${win ? `먹구름 대왕을 떨어뜨리고 아홉 섬을 모두 지났다.` : `${r.lostAt.layer + 1}번째 ${BIOME[r.lostAt.biome]}에서 ${r.lostAt.turn}턴 만에 모두 떨어졌다. 남는 것은 없다.`}</p><p style="font-size:16px">함께한 동물 ${r.team.map(m => ALLY[m.type].n).join(', ')}${r.augs.length ? `<br>증강 ${r.augs.map(k => AUG[k][0]).join(', ')}` : ''}</p></div><div class="b"><button type="button" class="go" data-a>처음부터 다시</button></div></div>`; on('[data-a]', squadS);
}
function show(h) { $('popIn').innerHTML = h; pop.hidden = false; $('popIn').scrollTop = 0; }
pop.addEventListener('click', e => { if (e.target === pop || e.target.closest('[data-x]')) pop.hidden = true; });
function help() { const row = (i, t) => `<div>${i}<span>${t}</span></div>`, im = t => `<img src="${thumbs[t]}" alt="">`, dot = c => `<i style="background:${c}"></i>`; show(`<h2>하는 법</h2><ul><li>우리 동물을 <b>잡고 뒤로 당겼다 놓으면</b> 방향과 힘이 정해집니다. 몇 번이고 다시 당겨도 됩니다.</li><li><b>빨간 화살표</b>는 적이 갈 길입니다. 출발하면 <b>모두가 동시에</b> 움직입니다. 적이 달려올 길에서 비키거나, 먼저 들이받거나, 버티세요.</li><li>점선은 잠깐 뒤까지의 앞일입니다. 그다음은 스스로 읽어야 합니다.</li><li><b>섬 밖으로 떨어지면</b> 체력이 얼마든 탈락입니다. 빠를수록 아프게, 무거울수록 세게 밉니다.</li><li>4턴부터 섬이 바깥부터 무너집니다.</li><li>싸움 중 떨어진 동물은 이기면 돌아오지만 상처로 최대 체력이 줄어듭니다. <b>모두 떨어지면 처음부터</b>입니다.</li></ul><h3>섬에 있는 것</h3><div class="leg">${row(dot('#a9e9ff'), '<b>얼음</b> 끝없이 미끄러진다')}${row(dot('#7a4f35'), '<b>진흙</b> 금세 멈춘다')}${row(dot('#ffd23f'), '<b>바람길</b> 화살표 쪽으로 세게 밀려난다')}${row(dot('#ff5b5b'), '<b>버섯</b> 통통 더 세게 튕긴다')}${row(dot('#c95bff'), '<b>가시 수정</b> 부딪히면 5 다친다')}</div><h3>적</h3><div class="leg">${Object.keys(FOE).filter(t => t !== 'seed').map(t => row(im(t), `<b>${FOE[t].n}</b> ${FOE[t].t}`)).join('')}</div><button type="button" class="go" data-x>알겠다</button>`); }
function menu() { if (!run) return help(); show(`<h2>메뉴</h2>${mine() || '<p class="augs">아직 증강이 없다</p>'}<button type="button" id="mh">하는 법</button><button type="button" id="ms">소리 ${sound ? '끄기' : '켜기'}</button>${mode === 'battle' ? '<button type="button" id="mv">화면 방향 되돌리기</button>' : ''}<button type="button" id="mq">모험 포기</button><button type="button" class="go" data-x>계속하기</button>`); $('mh').onclick = help; $('ms').onclick = () => { sound = !sound; menu(); }; if ($('mv')) $('mv').onclick = () => { turned = false; pop.hidden = true; }; let n = 0; $('mq').onclick = e => { if (!n++) { e.target.textContent = '정말 포기할까요? 처음부터입니다'; return; } wipe(); run = null; play = null; screen(); }; }

// ---------- 매 순간 ----------
let last = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (document.hidden) return; now += dt; shake = Math.max(0, shake - dt * 1.6);
  if (play) { if (play.over) { if (now > play.over) { play = null; finish(run); screen(); } } else tickPlay(dt); }
  if (mode === 'battle' && dirty && !play && B) { dirty = false; arrows(); seen = B.phase === 'play' && B.ps.some(p => !p.side && p.ord) ? foresee(B, seeFor(B)) : null; } else if (play && world.arrows.size) arrows();
  if (mode === 'map') mapCam(); if (mode === 'battle' && !turned) yaw *= 1 - Math.min(1, dt * 3);
  const k = Math.min(1, dt * 4.5); for (const [a, b] of [['x', 'tx'], ['y', 'ty'], ['z', 'tz'], ['d', 'td'], ['tilt', 'tt']]) view[a] += (view[b] - view[a]) * k; place();
  const wob = calm ? 0 : 1;
  for (const [id, g] of world.pieces) {
    if (g.gone) { g.gone.t += dt; if (g.gone.poof) { g.scale.setScalar(g.r * Math.max(.001, 1 - g.gone.t * 6)); if (g.gone.t > .2) { world.root.remove(g); world.pieces.delete(id); } } else { const q = g.gone; q.vy -= 16 * dt; g.position.x += q.vx * dt; g.position.z += q.vz * dt; g.position.y += q.vy * dt; g.body.rotation.x += dt * 6; g.body.rotation.z += dt * 4; if (q.t > 2) { world.root.remove(g); world.pieces.delete(id); } } continue; }
    if (g.fly) { const p = V.ps.find(q => q.id === id), f = g.fly; f.t += dt * 2; const s = Math.min(1, f.t); if (p) { g.position.set(f.x + (p.x - f.x) * s, Math.sin(s * 3.14) * 3, f.z + (p.y - f.z) * s); } if (s >= 1) g.fly = null; }
    let d = g.face - g.rot; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rot += d * Math.min(1, dt * 12); g.body.rotation.y = g.rot + (g.spin ? (g.tw = (g.tw || 0) + g.spin * dt * 2) : (g.tw = 0)); g.sq += (0 - g.sq) * Math.min(1, dt * 7); const br = Math.sin(now * 3 + id * 1.3) * .025 * wob, src = B && !play && B.ps.find(p => p.id === id), pull = src && src.ord && !src.side ? (src.ord.brace ? -.14 : -.1 * src.ord.p) : 0, y = 1 + br + g.sq + pull; g.body.scale.set(1 / Math.sqrt(y), y, 1 / Math.sqrt(y)); if (g.joy) g.position.y = Math.abs(Math.sin(now * 7 + id)) * .7 * wob; g.ring.material.opacity = id === sel ? 1 : .8; g.ring.scale.setScalar(id === sel ? 1.12 + Math.sin(now * 6) * .05 : 1);
  }
  if (world.extra) for (const g of world.extra) { g.sq = (g.sq || 0) * (1 - Math.min(1, dt * 6)); const on2 = mode === 'squad' && squad.includes(g.type), hop = (on2 || mode === 'title' || g.joy) ? Math.abs(Math.sin(now * (on2 ? 5 : 3) + g.ph * 1.1)) * (on2 ? .5 : .3) * wob : 0, y = 1 + Math.sin(now * 3 + g.ph) * .03 * wob + g.sq; g.position.y = hop; g.body.scale.set(1 / Math.sqrt(y), y, 1 / Math.sqrt(y)); g.body.rotation.y = Math.sin(now * .8 + g.ph) * .25 * wob; if (mode === 'squad') { if (!g.ring) { const r = g.ring = new T3.Mesh(geo('pr', () => new T3.RingGeometry(1.02, 1.24, 40)), mat('#ffe45c', { emissive: '#c48d00' })); r.rotation.x = -Math.PI / 2; world.root.add(r); } g.ring.visible = on2; g.ring.position.set(g.position.x, .05, g.position.z); } }
  for (const g of world.deco) { if (g.vx) { g.position.x += g.vx * dt * wob; if (g.position.x > 70) g.position.x = -70; } else g.position.y = g.y0 + Math.sin(now * .6 + g.ph) * .35 * wob; }
  if (mode === 'map') for (const n of world.nodes) { n.g.position.y = n.g.y0 + Math.sin(now * (n.can ? 2.2 : .8) + n.g.ph) * (n.can ? .16 : .1) * wob; if (n.ring) n.ring.material.opacity = .55 + Math.sin(now * 5) * .35; }
  for (const z of world.zones) if (z.arr) z.arr.forEach((m, i) => { m.position.z = .0; m.position.z = -((now * 1.1 * wob + i / 3) % 1 - .5) * z.z.r * 1.1; m.scale.setScalar(z.z.r * .55); });
  if (world.props) for (const g of world.props) if (g.bop) { g.bop = Math.max(0, g.bop - dt * 3); const s = 1 + Math.sin(g.bop * 12) * .16 * g.bop; g.scale.set(1 / s, s, 1 / s); }
  if (world.warn) world.warn.material.opacity = .34 + Math.sin(now * 5) * .16;
  parts.tick(dt); sky.position.copy(cam.position); gl.render(scene, cam); inkDraw();
}
try { setup(); title(); requestAnimationFrame(frame); } catch (e) { ui.innerHTML = '<div class="sheet"><div><h2>화면을 그릴 수 없습니다</h2><p class="lead">이 브라우저에서 3D(WebGL)가 꺼져 있습니다.</p></div></div>'; console.error(e); }
