/* 블록 스쿼드: 도트 전투 화면. 관절 모델을 옆에서 아주 낮은 해상도로 찍고 외곽선을 둘러 도트로 만든다 */
(function (g) {
'use strict';
const T3 = g.THREE, C = g.Core, { Hero, Monster, geo, lin, shade, clamp, mix, EASE } = g.Rig;
const HYAW = -.62, MYAW = -2.5, INK = '#20182c', TILT = .2;
/* 옆에서 보면 겹치는 자리를 화면에서만 벌린다: 마법사, 궁수, 힐러, 탱커 순서 */
const SHIFT = { tank: .15, heal: 2.55, bow: -.45, mage: -1.95 };
const { LAND, Land } = g.LandArt;
const rnd = (a, b) => a + Math.random() * (b - a);

class View {
  constructor(gl, ov, S) {
    this.gl = gl; this.ov = ov; this.cx = ov.getContext('2d'); this.R = new T3.WebGLRenderer({ canvas: gl, antialias: false, alpha: true, powerPreference: 'high-performance' });
    this.R.outputEncoding = T3.sRGBEncoding; this.R.autoClear = false; this.scene = new T3.Scene(); this.cam = new T3.OrthographicCamera(-5, 5, 5, -5, .1, 60);
    this.mat = new T3.MeshLambertMaterial({ vertexColors: true }); const hm = new T3.HemisphereLight(0xffffff, 0x8f86a8, .66); hm.layers.enableAll(); this.scene.add(hm);
    const s = this.sun = new T3.DirectionalLight(0xfff0dc, .5); s.position.set(3, 9, 7); s.layers.enableAll(); this.scene.add(s);
    this.art = new Land(); this.bgT = new T3.CanvasTexture(this.art.c); Object.assign(this.bgT, { magFilter: T3.NearestFilter, minFilter: T3.NearestFilter, generateMipmaps: false });
    const quad = (u, f) => { const q = new T3.Scene(), m = new T3.Mesh(new T3.PlaneGeometry(2, 2), new T3.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent: true, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: f })); m.frustumCulled = false; q.add(m); q.u = u; return q };
    this.qBg = quad({ t: { value: this.bgT } }, 'varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,1.);}');
    /* 외곽선: 빈 칸 옆이 몸이면 검은 점, 앞뒤로 떨어진 몸 사이에도 검은 점. 색은 단계로 끊는다 */
    this.qPx = quad({ t: { value: null }, d: { value: null }, p: { value: new T3.Vector2() }, k: { value: new T3.Color(INK) } }, 'varying vec2 v;uniform sampler2D t,d;uniform vec2 p;uniform vec3 k;void main(){vec4 c=texture2D(t,v);float z=texture2D(d,v).r;float a=0.,n=1.;for(int i=0;i<4;i++){vec2 o=i==0?vec2(p.x,0.):i==1?vec2(-p.x,0.):i==2?vec2(0.,p.y):vec2(0.,-p.y);a=max(a,texture2D(t,v+o).a);n=min(n,texture2D(d,v+o).r);}if(c.a<.5){if(a>.5)gl_FragColor=vec4(k,1.);else discard;}else if(z-n>.013)gl_FragColor=vec4(mix(c.rgb,k,.85),1.);else gl_FragColor=vec4(floor(c.rgb*15.+.5)/15.,1.);}');
    this.pc0 = new T3.Camera();
    this.units = new Map(); this.fx = []; this.dmg = []; this.shake = 0; this.stop = 0; this.time = 0; this.rects = []; this.top = 60; this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const N = this.N = 420; this.pm = new T3.InstancedMesh(new T3.BoxGeometry(1, 1, 1), new T3.MeshBasicMaterial(), N); this.pm.frustumCulled = false; this.pm.layers.set(2); this.ps = []; const w = new T3.Color(1, 1, 1); for (let i = 0; i < N; i++) { this.pm.setColorAt(i, w) } this.scene.add(this.pm);
    this.O = new T3.Object3D(); this.V = new T3.Vector3(); this.cube = new T3.BoxGeometry(1, 1, 1); this.ringG = new T3.RingGeometry(.86, 1, 28); this.ringG.rotateX(-Math.PI / 2); this.discG = new T3.CircleGeometry(1, 28); this.discG.rotateX(-Math.PI / 2);
    this.arrowG = geo([[0, 0, 0, .8, .05, .05, '#d9b98a'], [.44, 0, 0, .14, .11, .11, '#f2f6ff'], [-.36, 0, 0, .16, .13, .03, '#e0483e'], [-.36, 0, 0, .16, .03, .13, '#e0483e']]);
    this.S = S;
  }
  size(w, h) {
    const d = Math.min(2, g.devicePixelRatio || 1), D = g.devicePixelRatio || 1, k = Math.max(1, Math.round(w * D / (w < 560 ? 178 : 214))); this.w = w; this.h = h; this.ov.width = w * d; this.ov.height = h * d; this.cx.setTransform(d, 0, 0, d, 0, 0);
    const lw = this.lw = Math.ceil(w * D / k), lh = this.lh = Math.ceil(h * D / k); this.cw = lw * k / D; this.ch = lh * k / D; this.R.setPixelRatio(1); this.R.setSize(lw, lh, false); this.gl.style.width = this.cw + 'px'; this.gl.style.height = this.ch + 'px';
    if (this.rtA) { this.rtA.depthTexture.dispose(); this.rtA.dispose() } const rt = this.rtA = new T3.WebGLRenderTarget(lw, lh, { minFilter: T3.NearestFilter, magFilter: T3.NearestFilter }); rt.texture.encoding = T3.sRGBEncoding; rt.depthTexture = new T3.DepthTexture(lw, lh); rt.depthTexture.type = T3.UnsignedIntType; this.qPx.u.t.value = rt.texture; this.qPx.u.d.value = rt.depthTexture; this.qPx.u.p.value.set(1 / lw, 1 / lh);
    const a = lw / lh, hw = this.hw = Math.max(5.7, 2.75 * a), hh = hw / a; this.hh = hh; this.ppu = lw / (hw * 2); Object.assign(this.cam, { left: -hw, right: hw, top: hh, bottom: -hh }); this.cam.updateProjectionMatrix();
    this.cy = hh * (hh < 3.4 ? .5 : .46); this.li = -1; // 발밑이 화면 아래쪽 4분의 1에 오게
  }
  setLand(i) { if (this.li === i) return; this.li = i; const L = LAND[i]; this.dirt = L.dirt; this.grass = L.grass; const y = this.lh * (.5 + this.cy * Math.cos(TILT) / this.hh / 2) - .85 * this.ppu; this.art.build(i, this.lw, this.lh, Math.round(y), this.ppu); this.bgT.dispose() }
  /* 작은 그림: 화면을 건드리지 않고 따로 그려서 사진으로 만든다. 장비 그림은 실제 3D 장비 그대로다. */
  snap(obj, cx, cy, half) {
    const N = 34; if (!this.rt) { this.rt = new T3.WebGLRenderTarget(N, N, { minFilter: T3.NearestFilter, magFilter: T3.NearestFilter }); this.rt.texture.encoding = T3.sRGBEncoding; const s = this.ps2 = new T3.Scene(); s.add(new T3.HemisphereLight(0xffffff, 0x8f86a8, .72)); const d = new T3.DirectionalLight(0xffffff, .5); d.position.set(3, 7, 6); s.add(d); this.pc = new T3.OrthographicCamera(-1, 1, 1, -1, .1, 30); this.buf = new Uint8Array(N * N * 4); this.c1 = document.createElement('canvas'); this.c1.width = this.c1.height = N }
    half *= N / (N - 3); const R = this.R, c = this.pc, b = this.buf; Object.assign(c, { left: cx - half, right: cx + half, top: cy + half, bottom: cy - half }); c.position.set(0, 0, 12); c.updateProjectionMatrix(); this.ps2.add(obj); R.setRenderTarget(this.rt); R.setClearColor(0, 0); R.clear(); R.render(this.ps2, c); R.readRenderTargetPixels(this.rt, 0, 0, N, N, b); R.setRenderTarget(null); this.ps2.remove(obj);
    const x = this.c1.getContext('2d'), im = x.createImageData(N, N), on = (a, y) => a >= 0 && y >= 0 && a < N && y < N && b[(y * N + a) * 4 + 3] > 127, q = v => Math.min(255, Math.round(v / 17) * 17); for (let y = 0; y < N; y++) for (let a = 0; a < N; a++) { const i = (y * N + a) * 4, o = ((N - 1 - y) * N + a) * 4; if (on(a, y)) im.data.set([q(b[i]), q(b[i + 1]), q(b[i + 2]), 255], o); else if (on(a + 1, y) || on(a - 1, y) || on(a, y + 1) || on(a, y - 1)) im.data.set([32, 24, 44, 255], o) } x.putImageData(im, 0, 0); return this.c1.toDataURL();
  }
  face(r) { const k = this.sig(r); this.fc = this.fc || {}; if (this.fc[r] && this.fc[r].k === k) return this.fc[r].u; const e = this.S.eq[r], h = new Hero(r, { helm: e.helm, armor: e.armor, ring: null, weapon: null }, this.mat); h.update(0, 0, 0); h.aR.visible = h.aL.visible = false; const w = new T3.Group(); h.root.rotation.y = -.75; w.add(h.root); w.rotation.x = .24; const u = this.snap(w, .02, r === 'mage' ? 1.62 : 1.5, .88); h.dispose(); this.fc[r] = { k, u }; return u }
  icon(it) {
    const k = [it.r, it.s, it.t % 12, it.q].join(); this.ic = this.ic || new Map(); if (this.ic.has(k)) return this.ic.get(k); const G = g.Gear.build(it.r, it.s, it.t, it.q), w = new T3.Group(), v = new T3.Group(), geos = []; w.add(v);
    const put = (p, x, y, z, rz = 0, ry = 0) => { if (!G[p]) return; const m = new T3.Mesh(geo(G[p]), this.mat); geos.push(m.geometry); m.position.set(x, y, z); m.rotation.set(0, ry, rz); v.add(m); return m };
    if (it.s === 'weapon') { if (it.r === 'tank') { put('fL', -.35, .05, -.3, 0, -1.1); const a = put('wR', -.12, -.42, .5, 0); a.rotation.set(-1.1, 0, .95) } else if (it.r === 'bow') { const a = put('wL', 0, 0, 0); a.rotation.set(.35, .3, -.9); const s = new T3.Mesh(geo([[0, .15, 0, 1.16, .025, .025, '#ffffff']]), this.mat); geos.push(s.geometry); a.add(s) } else { const a = put('wR', 0, 0, 0); a.rotation.set(-1.05, 0, .85) } }
    else if (it.s === 'armor') { v.rotation.y = -.7; put('tor', 0, 0, 0); if (G.pel) put('pel', 0, 0, 0); const c = { tank: '#3f77d6', heal: '#f6f3ff', bow: '#3fa35b', mage: '#7a4fd0' }[it.r], b = new T3.Mesh(geo([[0, .26, 0, .46, .54, .64, c], ...(it.r === 'heal' || it.r === 'mage' ? [[0, -.1, 0, .56, .3, .72, c]] : [])]), this.mat); geos.push(b.geometry); v.add(b); put('f', 0, .2, .52); put('f', 0, .2, -.52) }
    else if (it.s === 'helm') { v.rotation.y = -.7; put('head', 0, 0, 0) } else { v.rotation.y = it.r === 'mage' ? -.8 : 2.35; put('back', 0, 0, 0); put('float', 0, 0, 0) }
    const staff = it.s === 'weapon' && (it.r === 'heal' || it.r === 'mage'); w.rotation.x = .3; w.updateMatrixWorld(true); const b = new T3.Box3(); v.children.forEach(m => { const p = m.geometry.attributes.position, q = new T3.Vector3(); for (let i = 0; i < p.count; i++) if (!staff || p.getX(i) > .4) b.expandByPoint(q.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)) });
    const u = this.snap(w, (b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, Math.max(b.max.x - b.min.x, b.max.y - b.min.y) / 2 * 1.06); geos.forEach(x => x.dispose()); if (this.ic.size > 400) this.ic.clear(); this.ic.set(k, u); return u;
  }
  sig(r) { const e = this.S.eq[r]; return C.SLOTS.map(s => e[s] ? e[s].t % 12 + '.' + e[s].q : 'x').join() }
  /* 발밑 그림자 */
  foot(v, r) { const m = new T3.Mesh(this.discG, this.fm = this.fm || new T3.MeshBasicMaterial({ color: 0x0c0614, transparent: true, opacity: .36, depthWrite: false })); m.layers.set(1); m.scale.set(r, 1, r * 1.5); m.position.y = .02; v.root.add(m) }
  sync(B) {
    const live = new Set();
    for (const u of B.heroes) { live.add(u.id); const s = this.sig(u.r); let v = this.units.get(u.id); if (v && v.sig !== s) { this.scene.remove(v.root); v.dispose(); v = null } if (!v) { v = new Hero(u.r, this.S.eq[u.r], this.mat); v.sig = s; v.root.rotation.y = HYAW; this.foot(v, .55); if (u.r === 'tank') v.trail = this.trail('#ffffff'); this.scene.add(v.root); const old = this.units.get(u.id); if (old && old.trail) this.scene.remove(old.trail.m); this.units.set(u.id, v) } }
    for (const u of B.mon) { if (u.dead) continue; live.add(u.id); if (!this.units.has(u.id)) { const v = new Monster(u, this.mat); v.root.rotation.y = MYAW; this.foot(v, .58); this.scene.add(v.root); this.units.set(u.id, v) } }
    for (const [id, v] of this.units) if (!live.has(id)) { if (!v.gone) { this.scene.remove(v.root); v.dispose() } this.units.delete(id) }
  }
  /* 칼 궤적 */
  trail(col) { const n = 44, G = new T3.BufferGeometry(), p = new Float32Array(n * 6), c = new Float32Array(n * 8), ix = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } G.setAttribute('position', new T3.BufferAttribute(p, 3)); G.setAttribute('color', new T3.BufferAttribute(c, 4)); G.setIndex(ix); const m = new T3.Mesh(G, new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, side: T3.DoubleSide, depthWrite: false })); m.frustumCulled = false; m.layers.set(2); this.scene.add(m); return { m, h: [], n, c: lin(col) } }
  trailUp(v, on, dt) {
    const t = v.trail; t.h.forEach(q => q.l -= dt * 6.5); t.h = t.h.filter(q => q.l > 0); if (on) { const a = new T3.Vector3(), b = new T3.Vector3(); v.grip.getWorldPosition(a); v.tip.getWorldPosition(b); t.h.unshift({ a, b, l: 1 }); if (t.h.length > t.n) t.h.pop() }
    const p = t.m.geometry.attributes.position, c = t.m.geometry.attributes.color, L = t.h[t.h.length - 1]; t.m.visible = t.h.length > 1; if (!t.m.visible) return; for (let i = 0; i < t.n; i++) { const q = t.h[i] || L, al = t.h[i] ? q.l : 0; p.setXYZ(i * 2, q.a.x, q.a.y, q.a.z); p.setXYZ(i * 2 + 1, q.b.x, q.b.y, q.b.z); c.setXYZW(i * 2, t.c.r, t.c.g, t.c.b, al * .1); c.setXYZW(i * 2 + 1, t.c.r, t.c.g, t.c.b, al * .85) } p.needsUpdate = c.needsUpdate = true;
  }
  /* 효과 */
  puff(x, y, z, n, col, o = {}) { const { v = 2.4, up = 2, s = .13, l = .55, g = 7, sp = .15 } = o; for (let i = 0; i < n && this.ps.length < this.N; i++) { const a = Math.random() * 6.283, k = v * rnd(.4, 1); this.ps.push({ x: x + rnd(-sp, sp), y: y + rnd(-sp, sp), z: z + rnd(-sp, sp), vx: Math.cos(a) * k + (o.dx || 0), vy: up * rnd(.4, 1.2), vz: Math.sin(a) * k, l: l * rnd(.7, 1.2), m: l, s: s * rnd(.6, 1.3), g, c: lin(Array.isArray(col) ? col[i % col.length] : col), r: rnd(0, 6) }) } }
  mesh(G, col, op = 1) { const m = new T3.Mesh(G, new T3.MeshBasicMaterial({ color: lin(col), transparent: op < 1, opacity: op, depthWrite: op >= 1, side: T3.DoubleSide })); m.layers.set(G === this.ringG || G === this.discG ? 1 : 2); this.scene.add(m); return m }
  tween(d, f, done, m) { this.fx.push({ t: 0, d, f, done, m }) }
  ring(x, z, r, col, d = .5, y = .06) { const m = this.mesh(this.ringG, col, .85); m.position.set(x, y, z); this.tween(d, p => { m.scale.setScalar(.2 + r * EASE.o(p)); m.material.opacity = .85 * (1 - p) }, null, m) }
  flash(x, y, z, s, col = '#ffffff') { const m = this.mesh(this.cube, col, .95), q = this.mesh(this.cube, col, .95), a = rnd(0, 3); [m, q].forEach((o, i) => { o.position.set(x, y, z); o.quaternion.copy(this.cam.quaternion); o.rotateZ(a + i * 1.57) }); this.tween(.14, p => { const w = s * (.5 + p * 1.1); m.scale.set(w, .13 * (1 - p) * s, .01); q.scale.set(w * .7, .1 * (1 - p) * s, .01) }, () => { this.scene.remove(q); q.material.dispose() }, m) }
  pillar(x, z, col, d = .9, r = .55) { const m = this.mesh(this.cube, col, .4); m.layers.set(1); this.tween(d, p => { const w = r * 2 * Math.sin(Math.min(1, p * 3) * 1.57) * (1 - p * .4); m.scale.set(w, 5 * EASE.o(p), w); m.position.set(x, 2.5 * EASE.o(p), z); m.rotation.y = p * 2; m.material.opacity = .42 * (1 - p) }, null, m) }
  rune(x, z, r, col, d) { const g1 = [this.mesh(this.ringG, col, .9), this.mesh(this.ringG, col, .7)], b = [0, 1].map(() => { const m = this.mesh(this.cube, col, .5); m.layers.set(1); return m }); this.tween(d, p => { const s = r * EASE.o(Math.min(1, p * 3)), a = p > .85 ? (1 - p) / .15 : 1; g1[0].scale.setScalar(s); g1[1].scale.setScalar(s * .72); b.forEach((m, i) => { m.scale.set(s * 1.02, .02, s * 1.02); m.position.set(x, .045, z); m.rotation.y = (i ? -.78 : 0) + p * 3; m.material.opacity = .22 * a }); g1.forEach(m => { m.position.set(x, .07, z); m.material.opacity = .8 * a }) }, () => [g1[1], ...b].forEach(m => { this.scene.remove(m); m.material.dispose() }), g1[0]) }
  jolt(s, stop = 0) { if (this.calm) return; this.shake = Math.max(this.shake, s); this.stop = Math.max(this.stop, stop) }
  pos(u, y) { const v = this.units.get(u.id), k = v && v.size || 1; return [u.x, y * k, u.z] }
  tipOf(u) { const v = this.units.get(u.id); if (v && v.tip) { v.root.updateMatrixWorld(true); const p = v.tip.getWorldPosition(new T3.Vector3()); return [p.x, p.y, p.z] } const [x, y, z] = this.pos(u, .9); return [x - .5, y, z + .4] }
  shot(e) {
    const a = this.tipOf(e.a), tgt = () => this.pos(e.b, e.b.side ? .6 : .8), k = e.k;
    if (k === 'arrow') { const m = new T3.Mesh(this.arrowG, this.mat); this.scene.add(m); this.fly(m, a, tgt, e.fl, .12, () => this.stick(e.b, m)); this.puff(...a, 3, '#ffffff', { v: .8, up: .4, l: .2, s: .07, g: 0 }); return }
    if (k === 'rain') { const m = new T3.Mesh(this.arrowG, this.mat), b = tgt(), top = [mix(a[0], b[0], .75), 7, mix(a[2], b[2], .75)]; this.scene.add(m); const up = e.fl * .45; this.fly(m, a, () => top, up, 0, () => this.fly(m, [b[0] - .7, 7, b[2] - .3], tgt, e.fl - up, 0, () => { this.stick(e.b, m); const q = tgt(); this.ring(q[0], q[2], .7, '#ffe9a0', .3); this.puff(q[0], .1, q[2], 5, ['#d9c49a', '#fff'], { v: 1.6 }) }, '#ffe9a0')); return }
    const col = { orb: '#b98aff', holy: '#ffe88a', heal: '#7af0a8', dark: shade(e.a.col || '#884488', .8) }[k], m = this.mesh(this.cube, col), in1 = this.mesh(this.cube, '#ffffff'); m.add(in1); this.scene.remove(in1); m.add(in1); in1.scale.setScalar(.55); in1.position.set(.3, .3, .3); const s = k === 'dark' ? .2 * (e.a.rank ? 1.4 : 1) : .28; m.scale.setScalar(s);
    this.flash(...a, .6, col); this.fly(m, a, k === 'heal' ? () => [e.b.x, 1.2, e.b.z] : tgt, e.fl, k === 'heal' ? 1 : .25, () => { const q = k === 'heal' ? [e.b.x, .9, e.b.z] : tgt(); this.kill(m); if (k === 'heal') { this.puff(...q, 9, ['#7af0a8', '#d9ffe6'], { v: .7, up: 2, g: -1, l: .7, s: .11 }); this.ring(q[0], q[2], .8, '#7af0a8') } else { this.puff(...q, k === 'orb' ? 12 : 7, [col, '#ffffff'], { v: 3 }); if (k === 'orb') this.ring(q[0], q[2], 1.6, col, .35, .3) } }, col, 1);
  }
  kill(m) { this.scene.remove(m); if (m.material !== this.mat) m.material.dispose(); m.children.forEach(c => c.material && c.material.dispose()) }
  fly(m, a, to, d, arc, done, trail, spin) { let l = a; m.position.set(...a); this.tween(d, p => { const b = to(), q = [mix(a[0], b[0], p), mix(a[1], b[1], p) + Math.sin(p * Math.PI) * arc, mix(a[2], b[2], p)]; const dx = q[0] - l[0], dy = q[1] - l[1], dz = q[2] - l[2]; if (spin) { m.rotation.x += .3; m.rotation.y += .35 } else if (dx * dx + dy * dy + dz * dz > 1e-6) { m.rotation.order = 'YZX'; m.rotation.set(0, -Math.atan2(dz, dx), Math.atan2(dy, Math.hypot(dx, dz))) } m.position.set(...q); l = q; if (trail) this.puff(...q, 1, trail, { v: .3, up: .2, l: .28, s: .12, g: 0, sp: .06 }) }, done) }
  stick(u, m) { const v = this.units.get(u.id); if (!v || v.gone) { this.scene.remove(m); return } v.root.attach(m); this.tween(1.2, () => { }, () => m.parent && m.parent.remove(m)) }
  /* 부서지며 쓰러지기: 몸 조각이 각자 튕겨 나간다 */
  shatter(u) {
    const v = this.units.get(u.id); if (!v || v.gone) return; v.gone = 1; v.root.updateMatrixWorld(true); const c = [u.x, .5 * v.size, u.z]; v.mat.emissive.setRGB(0, 0, 0);
    const bits = v.meshes.map(m => { this.scene.attach(m); m.geometry.computeBoundingBox(); const w = m.geometry.boundingBox.getCenter(new T3.Vector3()).applyMatrix4(m.matrixWorld); return { m, vx: 2.2 + (w.x - c[0]) * 2 + rnd(-1, 1), vy: rnd(2.2, 4.4), vz: (w.z - c[2]) * 2.4 + rnd(-1, 1), rx: rnd(-6, 6), rz: rnd(-8, 2), s: m.scale.x } }); this.scene.remove(v.root);
    this.fx.push({ t: 0, d: 1, dt: 1, f: (p, dt) => bits.forEach(b => { b.vy -= 13 * dt; const q = b.m.position; q.x += b.vx * dt; q.y += b.vy * dt; q.z += b.vz * dt; if (q.y < .1) { q.y = .1; b.vy *= -.35; b.vx *= .55; b.vz *= .55; b.rx *= .5; b.rz *= .5 } b.m.rotation.x += b.rx * dt; b.m.rotation.z += b.rz * dt; b.m.scale.setScalar(b.s * (p > .6 ? (1 - p) / .4 : 1)) }), done: () => { bits.forEach(b => this.scene.remove(b.m)); v.dispose() } });
    this.puff(...c, u.rank === 2 ? 40 : 14, [u.col, shade(u.col, 1.4), '#ffffff'], { v: 3 * v.size, up: 3.4, s: .15 }); if (u.rank) { this.ring(u.x, u.z, 2.6, '#ffffff'); this.jolt(.16 * u.rank, .05) }
  }
  drop(it, from) {
    const c = C.RAR[it.q].c, m = new T3.Mesh(geo([[0, 0, 0, .5, .36, .4, '#9a6238'], [0, .22, 0, .54, .14, .44, c], [.27, .14, 0, .04, .14, .12, '#ffd95a']]), this.mat); m.rotation.y = -.9; const a = from || [2, .5, 0]; this.scene.add(m);
    const x = a[0] + rnd(-.8, .2), z = clamp(a[2] + rnd(-.8, .8), -2.6, 2.8); if (it.q >= 2) this.tween(1.5, () => { }, null); this.tween(1.9, p => { const q = Math.min(1, p / .28), h = p < .28 ? Math.sin(q * Math.PI) * 1.4 : p < .38 ? Math.sin((p - .28) / .1 * Math.PI) * .22 : 0; m.position.set(mix(a[0], x, q), .2 + h, mix(a[2], z, q)); m.rotation.y = -.9 + (1 - q) * 5; const s = p > .85 ? (1 - p) / .15 : 1; m.scale.setScalar(Math.max(.01, s)) }, () => { this.scene.remove(m); m.geometry.dispose() }); if (it.q >= 2) this.pillar(x, z, c, 1.9, .16);
  }
  shifted(B, f) { B.heroes.forEach(h => { h.x += SHIFT[h.r] }); try { return f() } finally { B.heroes.forEach(h => { h.x -= SHIFT[h.r] }) } }
  event(e, B) { return this.shifted(B, () => this.event1(e, B)) }
  render(B, dt) { return this.shifted(B, () => this.render1(B, dt)) }
  event1(e, B) {
    const u = e.u, v = u && this.units.get(u.id);
    if (e.e === 'act' && v) {
      v.play(e.k, e.dur, e.c, e.n); const t = e.dur * e.c;
      if (e.k === 'mage' || e.k === 'heal') this.charge(u, t, e.k === 'mage' ? '#b98aff' : '#ffe88a', .26);
      if (e.k === 'mageS') { this.charge(u, t, '#ff9a4a', .5); this.rune(u.x, u.z, 1, '#c79bff', e.dur); this.rune(e.x.x, e.x.z, 2.2, '#ff7a3a', t + .5) }
      if (e.k === 'healS') { this.charge(u, t, '#8affb8', .45); this.rune(u.x, u.z, 1.3, '#7af0a8', e.dur) }
      if (e.k === 'bowS') { this.puff(u.x, .1, u.z, 8, '#ffffff', { v: 1.6, up: .8 }) }
      if (e.k === 'slam') { this.rune(u.x - .6, u.z, 2.4, '#ff4b3a', t); }
    }
    if (e.e === 'shot') { if (e.k === 'rain') { this.flash(...this.tipOf(e.a), 1, '#ffe9a0') } this.shot(e) }
    if (e.e === 'hit') {
      if (v) { v.hit(e.crit ? 1 : .7); const [x, y, z] = this.pos(u, .65), s = u.side ? -1 : 1, mel = e.src && (e.src.r === 'tank' || e.src.side && !e.src.ranged); this.flash(x + s * .3, y, z + .3, mel ? 1.2 : .8, e.crit ? '#ffd84a' : '#ffffff'); this.puff(x + s * .2, y, z + .2, e.crit ? 12 : 5, u.side ? [u.col, '#ffffff'] : ['#ff8a70', '#ffffff'], { v: 2.2, up: 1.8, s: .1, dx: -s * 1.6 }); if (e.crit) this.jolt(.07, .045); else if (e.src && e.src.r === 'tank') this.jolt(.025, .025) }
      const o = this.dmg.find(d => d.u === u && d.t < .12 && d.k === 'hit'); if (o) { o.v += e.d; o.crit = o.crit || e.crit; o.txt = C.fmt(o.v) } else this.dmg.push({ u, v: e.d, txt: C.fmt(e.d), t: 0, crit: e.crit, k: 'hit', side: u.side });
    }
    if (e.e === 'heal') { const o = this.dmg.find(d => d.u === u && d.t < .2 && d.k === 'heal'); if (o) { o.v += e.d; o.txt = '+' + C.fmt(o.v) } else this.dmg.push({ u, v: e.d, txt: '+' + C.fmt(e.d), t: 0, k: 'heal', side: 0 }) }
    if (e.e === 'die') { this.last = [u.x, .5, u.z]; if (u.side) this.shatter(u); else { this.puff(u.x, .8, u.z, 14, ['#dfe6f5', '#8b95a5']); this.jolt(.1) } }
    if (e.e === 'drop') this.drop(e.it, this.last);
    if (e.e === 'quake') { const x = u.x + (u.side ? -1 : .5), big = u.side; this.jolt(big ? .3 : .2, .06); this.ring(x, u.z, big ? 3.4 : 2.8, big ? '#ff7a5a' : '#8fc4ff', .5); this.ring(x, u.z, 1.8, '#ffffff', .35); this.puff(x, .15, u.z, 26, [this.dirt, this.grass, '#ffffff'], { v: 4, up: 3.4, s: .2, sp: .4 }) }
    if (e.e === 'bless') { B.heroes.forEach(h => { if (h.dead) return; this.pillar(h.x, h.z, '#9affc0'); this.puff(h.x, .3, h.z, 12, ['#7af0a8', '#ffffff', '#ffe88a'], { v: .8, up: 2.6, g: -1.5, l: .9, s: .11, sp: .4 }) }) }
    if (e.e === 'meteor') { const m = new T3.Mesh(geo([[0, 0, 0, 1.1, 1.1, 1.1, '#5a3230'], [.3, .3, .2, .8, .8, .8, '#ff7a2e'], [-.3, -.1, .3, .7, .7, .7, '#8a3a2a'], [.1, -.4, -.2, .7, .6, .8, '#ffb14a']]), this.mat); this.scene.add(m); this.fly(m, [e.x - 4, 9.5, e.z - 2], () => [e.x, .4, e.z], e.fl, 0, () => { this.scene.remove(m); m.geometry.dispose() }, null, 1); this.tween(e.fl, () => this.puff(m.position.x, m.position.y, m.position.z, 4, ['#ff7a2e', '#ffd84a', '#6a4a48'], { v: .8, up: .6, s: .3, l: .4, g: 0, sp: .4 })) }
    if (e.e === 'boom') { this.jolt(.42, .08); this.flash(e.x, .7, e.z, 4, '#fff3c0'); this.ring(e.x, e.z, 3, '#ffb14a', .5); this.ring(e.x, e.z, 2, '#ffffff', .3); this.puff(e.x, .4, e.z, 46, ['#ff7a2e', '#ffd84a', '#6a4a48', this.dirt], { v: 5, up: 5, s: .26, l: .8, sp: .5 }); const d = this.mesh(this.discG, '#2a1a18', .5); d.position.set(e.x, .02, e.z); this.tween(1.3, p => { d.scale.setScalar(1.5); d.material.opacity = .5 * (1 - p) }, null, d) }
    if (e.e === 'level') { B.heroes.forEach(h => { if (!h.dead) this.pillar(h.x, h.z, '#ffe88a', 1.1) }) }
    if (e.e === 'start') { this.dmg = [] }
  }
  /* 지팡이 끝에 기운이 모인다 */
  charge(u, d, col, s) { const m = this.mesh(this.cube, col, .85); this.tween(d, p => { const t = this.tipOf(u); m.position.set(...t); m.scale.setScalar(.02 + s * p * (1 + Math.sin(p * 40) * .12)); m.rotation.set(p * 9, p * 11, 0); if (Math.random() < .5) { const a = Math.random() * 6.28, r = .7 * (1 - p) + .2; this.ps.length < this.N && this.ps.push({ x: t[0] + Math.cos(a) * r, y: t[1] + Math.sin(a) * r, z: t[2], vx: -Math.cos(a) * r * 4, vy: -Math.sin(a) * r * 4, vz: 0, l: .22, m: .22, s: .09, g: 0, c: lin(col), r: 0 }) } }, null, m) }

  render1(B, dt) {
    this.time += dt; this.setLand(C.tierOf(B.S.stage) % LAND.length); this.sync(B);
    const snap = x => Math.round(x * this.ppu) / this.ppu;
    for (const u of B.heroes) { const v = this.units.get(u.id); v.root.position.set(snap(u.x), 0, u.z); if (!v.trail) v.update(dt, u.moving, u.dead); else for (let i = 0; i < 5; i++) { v.update(dt / 5, u.moving, u.dead); const a = v.act, p = a ? a.t / a.dur : 0; v.root.updateMatrixWorld(true); this.trailUp(v, a && (a.k === 'tankS' || a.n % 3 !== 2) && p > a.c - .1 && p < a.c + .13, dt / 5) } if (u.guard > 0 && !u.dead) { if (!v.dome) { v.dome = this.mesh(new T3.BoxGeometry(1.7, 2.3, 1.7), '#7db8ff', .22); this.scene.remove(v.dome); v.dome.layers.set(1); v.root.add(v.dome); v.dome.position.y = 1.1 } v.dome.visible = true; const s = 1 + Math.sin(this.time * 6) * .02; v.dome.scale.set(s, s, s); v.dome.rotation.y += dt * .6; v.dome.material.opacity = .24 * Math.min(1, u.guard * 2) } else if (v.dome) v.dome.visible = false }
    for (const u of B.heroes) { const w = this.S.eq[u.r].weapon; if (w && w.q >= 3 && !u.dead && Math.random() < dt * (w.q === 4 ? 14 : 6)) { const p = this.tipOf(u); if (u.r === 'bow') { p[0] = u.x + .5; p[1] = 1 } this.puff(...p, 1, w.q === 4 ? ['#ffd84a', '#fff6c8'][Math.random() * 2 | 0] : C.RAR[3].c, { v: .3, up: .5, g: -.6, l: .6, s: .08, sp: .22 }) } }
    for (const u of B.mon) { const v = this.units.get(u.id); if (v && !v.gone) { v.root.position.set(snap(u.x), 0, u.z); v.update(dt, u.moving) } }
    const F = this.fx; this.fx = []; for (const f of F) { f.t += dt; const p = Math.min(1, f.t / f.d); f.f(p, dt); if (p >= 1) { if (f.m) { this.scene.remove(f.m); f.m.material.dispose() } if (f.done) f.done() } else this.fx.push(f) }
    const O = this.O; this.ps = this.ps.filter(p => (p.l -= dt) > 0); this.ps.forEach((p, i) => { p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .05 && p.g > 0) { p.y = .05; p.vy *= -.4; p.vx *= .7; p.vz *= .7 } O.position.set(p.x, p.y, p.z); O.rotation.set(p.r, p.r + p.l * 5, 0); O.scale.setScalar(p.s * Math.min(1, p.l / p.m * 1.6)); O.updateMatrix(); this.pm.setMatrixAt(i, O.matrix); this.pm.setColorAt(i, p.c) }); this.pm.count = this.ps.length; this.pm.instanceMatrix.needsUpdate = true; this.pm.instanceColor.needsUpdate = true;
    this.shake *= Math.exp(-dt * 9); const k = this.shake, a = this.time * 70; const cx = .95 + Math.sin(a) * k * .5, cy = this.cy + Math.cos(a * 1.3) * k; this.cam.position.set(cx, cy + 30 * Math.sin(TILT), 30 * Math.cos(TILT)); this.cam.lookAt(cx, cy, 0); this.art.draw(B.scroll * this.ppu, this.time); this.bgT.needsUpdate = true;
    const R = this.R, c = this.cam, lay = n => { c.layers.set(n); R.render(this.scene, c) }; R.setClearColor(0, 0); R.setRenderTarget(this.rtA); R.clear(); lay(0); R.setRenderTarget(null); R.clear(); R.render(this.qBg, this.pc0); lay(1); R.render(this.qPx, this.pc0); R.clearDepth(); lay(2);
    this.labels(B, dt);
  }
  scr(x, y, z) { const v = this.V.set(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.cw, (1 - v.y) / 2 * this.ch] }
  /* 머리 위 글자: 이미 그린 글자와 겹치면 위로 밀고, 자리가 없으면 그리지 않는다 */
  labels(B, dt) {
    const c = this.cx, R = this.rects = []; c.clearRect(0, 0, this.w, this.h); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const over = r => R.find(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
    const text = (t, x, y, f, col) => { c.font = f; c.lineWidth = 4; c.strokeStyle = INK; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y) };
    const bar = (x, y, w, p, col) => { c.fillStyle = INK; c.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, 8); c.fillStyle = col; c.fillRect(x - w / 2, y, Math.max(0, w * p), 5) };
    const place = (u, r) => { let up = 0, h; for (let i = 0; i < 12; i++) { h = over([r[0], r[1] - up, r[2], r[3] - up]); if (!h) break; up += r[3] - up - h[1] + 1 } u.lift = u.lift === undefined ? up : up > u.lift ? up : mix(u.lift, up, Math.min(1, dt * 6)); const q = [r[0], r[1] - u.lift, r[2], r[3] - u.lift]; if (over(q)) { u.lift = up; q[1] = r[1] - up; q[3] = r[3] - up } if (over(q) || q[1] < this.top) return null; R.push(q); return u.lift };
    for (const h of B.heroes) { if (h.dead) continue; const [x, y] = this.scr(h.x, this.units.get(h.id).pose.py + { tank: 2.2, heal: 2, bow: 2.3, mage: 2.65 }[h.r], h.z), l = place(h, [x - 24, y - 4, x + 24, y + 8]); if (l !== null) bar(x, y - l, 42, h.hp / h.max, '#5fe07a') }
    for (const m of B.mon) { if (m.dead) continue; const v = this.units.get(m.id); if (!v) continue; const [x0, y] = this.scr(m.x, { slime: 1.25, beast: 1.4, bat: 1.95, ghost: 1.75, plant: 1.85, golem: 1.75 }[m.kind] * v.size, m.z), f = '700 12px G11,sans-serif'; c.font = f; const t = (m.rank === 2 ? '보스 ' : m.rank ? '정예 ' : '') + m.name, w = Math.max(c.measureText(t).width + 8, m.rank ? 76 : 48); if (x0 > this.w - 14) continue; const x = Math.min(x0, this.w - w / 2 - 4), l = place(m, [x - w / 2, y - 21, x + w / 2, y + 8]); if (l !== null) { text(t, x, y - 12 - l, f, m.rank === 2 ? '#ffb1a0' : m.rank ? '#ffe08a' : '#fff'); bar(x, y - l, w - 10, m.hp / m.max, '#ff5a4e') } }
    this.dmg = this.dmg.filter(d => (d.t += dt) < .85);
    for (const d of this.dmg) { const v = this.units.get(d.u.id), sz = d.crit ? 24 : d.side ? 16 : 13; if (!d.at) d.at = this.scr(d.u.x, 1.9 * (v && v.size || 1) + .5, d.u.z); const pop = d.t < .1 ? 1.35 - d.t * 3.5 : 1, f = '700 ' + sz * pop + 'px G11,sans-serif'; c.font = f; const w = c.measureText(d.txt).width / 2 + 4; const x = Math.min(Math.max(d.at[0], w + 4), this.w - w - 4); let y = Math.min(d.at[1] - 26 - EASE.o(d.t / .85) * 26, d.y === undefined ? 1e9 : d.y), r; for (let i = 0; i < 10; i++) { r = [x - w, y - sz * .62, x + w, y + sz * .62]; const h = over(r); if (!h) break; y = h[1] - sz * .62 - 1 } if (over(r) || r[1] < this.top) continue; d.y = y; R.push(r); c.globalAlpha = d.t > .6 ? (.85 - d.t) / .25 : 1; text(d.txt, x, y, f, d.k === 'heal' ? '#8dffb0' : d.crit ? '#ffd23a' : d.side ? '#fff' : '#ff9a8a'); c.globalAlpha = 1 }
  }
}
g.View = View;
})(window);
