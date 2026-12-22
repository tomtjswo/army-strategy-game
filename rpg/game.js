'use strict';
// ───────── 엔진: 월드 생성 · 전투 · AI · 자동사냥 · 저장 ─────────
let P = null, T = 0, mobs = [], minions = [], projs = [], aoes = [], hz = [], fx = [], txt = [], loot = [], later_ = [], npcs = [], props = [], shake = 0, curZone = null, running = false;
const cam = { x: 0, y: 0, z: 1 }, PG = new Map(), GS = 240;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), angTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const angD = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return Math.abs(d); };
const later = (t, f) => later_.push({ t: T + t, f });
const tierLv = () => P ? (P.tier || 0) * 38 : 0;
const UI = {}; // ui.js 가 채운다
const say = (...a) => UI.toast && UI.toast(...a);

// ───────── 소리 ─────────
let AC = null, sndOn = true, lastS = {};
function snd(n) {
  if (!sndOn || !AC || AC.state !== 'running') return; const now = AC.currentTime; if (now - (lastS[n] || 0) < .05) return; lastS[n] = now;
  const tone = (f, f2, d, v, ty = 'triangle', w = 0) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = ty; o.frequency.setValueAtTime(f, now + w); o.frequency.exponentialRampToValueAtTime(f2, now + w + d); g.gain.setValueAtTime(v, now + w); g.gain.exponentialRampToValueAtTime(.0008, now + w + d); o.connect(g).connect(AC.destination); o.start(now + w); o.stop(now + w + d); };
  ({ hit: () => tone(210, 70, .09, .07, 'square'), crit: () => { tone(420, 90, .13, .09, 'square'); }, cast: () => tone(320, 760, .16, .05), big: () => { tone(120, 34, .5, .2, 'sawtooth'); tone(70, 28, .6, .2); }, hurt: () => tone(150, 60, .14, .1, 'sawtooth'), coin: () => { tone(1150, 1500, .07, .03); tone(1600, 1900, .09, .03, 'triangle', .05); }, item: () => [660, 880, 1320].forEach((f, i) => tone(f, f, .16, .05, 'triangle', i * .07)), lvl: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .3, .08, 'triangle', i * .09)), quest: () => [440, 587, 880].forEach((f, i) => tone(f, f, .25, .06, 'triangle', i * .1)), click: () => tone(600, 500, .04, .03), die: () => tone(300, 50, .8, .12, 'sawtooth') })[n]();
}

// ───────── 월드 생성 (항상 같은 모양) ─────────
function addProp(t, v, x, y, rr) { const p = { t, v, x, y, r: rr === undefined ? PROP[t][2] : rr }; props.push(p); const k = Math.floor(x / GS) + ',' + Math.floor(y / GS); (PG.get(k) || PG.set(k, []).get(k)).push(p); return p; }
function nearProps(x, y, R, f) { for (let i = Math.floor((x - R) / GS); i <= Math.floor((x + R) / GS); i++) for (let j = Math.floor((y - R) / GS); j <= Math.floor((y + R) / GS); j++) { const l = PG.get(i + ',' + j); if (l) for (const p of l) f(p); } }
function genWorld() {
  const lair = new Set();
  for (const z of ZONES) {
    const s = z.i * 1000, h = n => hash(n, s, 77), town = z.i === 0;
    let sx, sy, bs = -9; for (const a of [-1, 1]) for (const b of [-1, 1]) { const vx = z.gx + (a + 1) / 2, vy = z.gy + (b + 1) / 2, sc = (lair.has(vx + ',' + vy) ? -5 : 0) - (vx % COLS ? 0 : 1) - (vy % ROWS ? 0 : 1) + h(vx * 5 + vy) * .5; if (sc > bs) { bs = sc; sx = a; sy = b; } } lair.add((z.gx + (sx + 1) / 2) + ',' + (z.gy + (sy + 1) / 2)); // 둥지가 바다나 이웃 둥지와 겹치지 않는 모서리를 고른다
    z.bx = z.cx + sx * 760; z.by = z.cy + sy * 760; z.ba = Math.atan2(sy, sx);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((d, i) => addProp(town ? 'house' : 'tent', i % 3, z.cx + d[0] * (town ? 235 : 185), z.cy + d[1] * (town ? 250 : 195) + (town ? 40 : 10)));
    if (town) { [[-430, -170], [420, 210], [-420, 230], [440, -180]].forEach((d, i) => addProp('house', (i + 1) % 3, z.cx + d[0], z.cy + d[1])); }
    addProp('board', 0, z.cx + 20, z.cy - 175); addProp('fire', 0, z.cx + 60, z.cy + 105); addProp('anvil', 0, z.cx + 190, z.cy - 45);
    const say2 = (o, k, x, y, n, r) => npcs.push({ k, z, n, r, x: z.cx + x, y: z.cy + y, o });
    say2(Object.assign({ sk: ['#f0c8a0', '#dba67c', '#f4d6b6'][z.i % 3] }, z.look), 'quest', -105, -75, z.npc, '퀘스트');
    say2({ sk: '#eec8a0', hr: ['#5a3a20', '#c8843a', '#2a2430'][z.i % 3], top: '#4a7a5a', trim: '#e8c868', h: 'turban', hc: '#c8574a' }, 'shop', -140, 65, '떠돌이 상인', '상점');
    say2({ sk: '#d8a478', hr: '#4a2f22', top: '#6a4a3a', trim: '#3a3438', h: 'band', hc: '#c8574a', beard: 1, w: 'mace', wc: '#8a929c' }, 'smith', 145, -20, '대장장이', '강화');
    npcs.push({ k: 'board', z, n: '의뢰 게시판', r: '반복 의뢰', x: z.cx + 20, y: z.cy - 160, hid: 1 }); npcs.push({ k: 'way', z, n: z.camp, r: '순간이동', x: z.cx, y: z.cy, hid: 1 });
    z.spots = [];
    for (let i = 0; i < 9; i++) { let a = i / 9 * TAU + h(i + 5) * .35, r = 520 + h(i + 20) * 460; if (angD(a, z.ba) < .45 && r > 700) r = 560; const x = z.cx + Math.cos(a) * r, y = z.cy + Math.sin(a) * r; z.spots.push({ x, y, m: z.mobs[i % 3] }); }
    const W = z.props.reduce((a, p) => a + p[1], 0); let n = 0;
    for (let i = 0; i < 420 && n < 135; i++) {
      const x = z.gx * ZS + h(i * 3 + 100) * ZS, y = z.gy * ZS + h(i * 3 + 101) * ZS; let q = h(i * 3 + 102) * W, t; for (const p of z.props) { q -= p[1]; if (q <= 0) { t = p[0]; break; } }
      const r = PROP[t][2]; if (edge(x, y) < 175 || onRoad(x, y) || Math.hypot(x - z.cx, y - z.cy) < (town ? 570 : 370) || Math.hypot(x - z.bx, y - z.by) < 270 || poolAt(x, y, z)) continue;
      let ok = 1; nearProps(x, y, 200, p => { if (Math.hypot(p.x - x, p.y - y) < p.r + r + 46) ok = 0; }); if (!ok) continue; addProp(t, Math.floor(h(i + 900) * 3), x, y); n++;
    }
  }
}
function spawnAll() {
  mobs = []; for (const z of ZONES) { for (const s of z.spots) for (let i = 0; i < 5; i++) mobs.push(mkMob(s.m, z, s.x + rnd(-120, 120), s.y + rnd(-120, 120))); mobs.push(mkMob(z.boss, z, z.bx, z.by)); }
}
function mkMob(id, z, x, y, add) { const m = { id, d: MOBS[id], z, hx: x, hy: y, add, w: 0, t: rnd(9), at: -1, face: 1 }; revive(m); return m; }
function revive(m) {
  const d = m.d; m.elite = !d.boss && !m.add && Math.random() < .06; m.lv = m.z.lv + (d.boss ? 3 : m.add ? 1 : m.z.mobs.indexOf(m.id)) + tierLv();
  m.mhp = Math.round(mobHp(m.lv) * d.hp * (d.boss ? 17 + m.z.lv * .5 : m.elite ? 3.2 : m.add ? .5 : 1)); m.hp = m.mhp; m.atk = mobAtk(m.lv) * (d.boss ? 1.55 : m.elite ? 1.35 : 1); m.r = (d.boss ? 22 : 17) * d.s; m.sc = d.s * (m.elite ? 1.3 : 1);
  m.x = m.hx; m.y = m.hy; m.st = 'idle'; m.dead = 0; m.cd = rnd(1); m.stun = m.slow = m.vuln = 0; m.dots = []; m.pi = 0; m.pcd = 2.5; m.wt = rnd(4); m.fade = 0; m.kx = m.ky = 0; m.tg = null; m.lock = 0; m.rage = 0;
}

// ───────── 플레이어 ─────────
const SAVE = 'arden-rpg-v1-';
function newP(cls) { return { cls, lv: 1, xp: 0, gold: 120, sk: [1, 0, 0, 0, 0, 0, 0, 0], pv: [0, 0], sp: 0, eq: {}, bag: [], mq: 0, ms: 'offer', mc: 0, side: [], wp: [0], x: ZONES[0].cx - 30, y: ZONES[0].cy + 120, pots: [10, 8], tier: 0, kills: 0, deaths: 0, grind: 0, seed: 1, set: { eq: 1, sell: 1, sk: 1, pot: 1 }, play: 0 }; }
const SKEYS = ['cls', 'lv', 'xp', 'gold', 'sk', 'pv', 'sp', 'eq', 'bag', 'mq', 'ms', 'mc', 'side', 'wp', 'x', 'y', 'pots', 'tier', 'kills', 'deaths', 'grind', 'seed', 'set', 'play'];
const snapP = () => { const o = {}; SKEYS.forEach(k => o[k] = P[k]); return o; };
function save() { if (!P) return; try { localStorage.setItem(SAVE + P.cls, JSON.stringify(snapP())); } catch (e) { } }
function loadP(cls) { try { const s = JSON.parse(localStorage.getItem(SAVE + cls)); return s && s.lv ? s : null; } catch (e) { return null; } }
function startGame(cls, data) {
  P = Object.assign(newP(cls), data || {}); P.C = CLASSES[cls]; if (!P.eq.wp) P.eq.wp = mkItem(1, 0, 'wp');
  Object.assign(P, { cds: P.C.sk.map(() => 0), buffs: [], sh: 0, sht: 0, w: 0, t: 0, at: -1, face: 1, acd: 0, tgt: null, mv: null, dash: null, inv: 0, auto: 0, potcd: [0, 0], dead: 0, combat: 0, goal: null, anchor: null, recall: 0, stk: 0, dots: [] });
  calc(); P.hp = P.s.hp; P.mp = P.s.mp; projs = []; aoes = []; hz = []; fx = []; txt = []; loot = []; later_ = []; minions = []; spawnAll(); cam.x = P.x; cam.y = P.y; curZone = null; running = true;
}
function calc() {
  const c = P.C, L = P.lv, g = { atk: 0, def: 0, hp: 0, mp: 0, crit: 0, as: 0, ms: 0, ls: 0 }, b = { atk: 0, def: 0, hp: 0, mp: 0, crit: 0, as: 0, ms: 0, ls: 0, eva: 0, reg: 0, mreg: 0, min: 0 };
  for (const s in P.eq) { const it = P.eq[s]; if (it) for (const k in it.st) g[k] += statUp(it, k); }
  c.pv.forEach((p, i) => { for (const k in p.b) b[k] += p.b[k] * P.pv[i]; }); P.buffs.forEach(x => { for (const k in x.b) b[k] += x.b[k]; });
  const r = P.hp / (P.s ? P.s.hp : 1);
  P.s = { atk: ((11 + 3 * L + .07 * L * L) * c.atk + g.atk) * (1 + b.atk), def: ((8 + 2.1 * L) * c.def + g.def) * (1 + b.def), hp: Math.round(((130 + 25 * L + .35 * L * L) * c.hp + g.hp) * (1 + b.hp)), mp: Math.round(((100 + 5 * L) * (c.mpx || 1) + g.mp) * (1 + b.mp)), crit: Math.min(.85, .05 + (c.crit || 0) + g.crit / 100 + b.crit), as: c.as * (1 + g.as / 100 + b.as), ms: (172 + (c.ms || 0) + g.ms) * (1 + b.ms), ls: g.ls / 100 + b.ls, eva: b.eva, reg: b.reg, mreg: b.mreg, min: 1 + b.min };
  if (P.hp > P.s.hp) P.hp = P.s.hp;
}
// 장비
const statUp = (it, k) => it.st[k] * (k === 'atk' || k === 'def' || k === 'hp' || k === 'mp' ? 1 + .09 * (it.up || 0) : 1);
let IID = Date.now() % 1e9;
function mkItem(lv, r, slot) {
  slot = slot || pick(Object.keys(SLOTS)); const m = RAR[r].m * rnd(.92, 1.1), st = {}, R = Math.round, ti = Math.min(3, Math.floor(lv / 11));
  if (slot === 'wp') st.atk = R((6 + 2.3 * lv) * m); if (slot === 'hd') { st.def = R((2 + .8 * lv) * m); st.hp = R((10 + 5 * lv) * m); } if (slot === 'ar') { st.def = R((4 + 1.3 * lv) * m); st.hp = R((18 + 8 * lv) * m); } if (slot === 'bt') { st.def = R((2 + .6 * lv) * m); st.ms = R(4 + 5 * m); } if (slot === 'rg') { st.atk = R((2 + .8 * lv) * m); st.crit = R(2 * m); } if (slot === 'am') { st.hp = R((14 + 6 * lv) * m); st.mp = R((10 + lv) * m); }
  const ex = ['atk', 'def', 'hp', 'crit', 'as', 'ls']; for (let i = 0; i < r; i++) { const k = pick(ex), v = { atk: (1 + .35 * lv) * m, def: (1 + .4 * lv) * m, hp: (8 + 3 * lv) * m, crit: 1.6 * m, as: 2.2 * m, ls: .6 * m }[k]; st[k] = +((st[k] || 0) + (PCT[k] ? +v.toFixed(1) : R(v))).toFixed(1); }
  return { id: ++IID, s: slot, lv, r, n: pick(PRE[r]) + (slot === 'wp' ? CLASSES[P.cls].wn : GEARN[slot])[ti], st, up: 0 };
}
const power = it => { if (!it) return 0; const a = k => it.st[k] ? statUp(it, k) : 0; return Math.round(a('atk') * 4 + a('def') * 2.4 + a('hp') * .55 + a('mp') * .3 + (a('crit') + a('as') + a('ls') * 3) * (3 + it.lv * .5) + a('ms') * 2); };
const totalPower = () => Math.round(P.s.atk * 5 + P.s.def * 3 + P.s.hp * .5 + P.s.crit * 300);
const rollR = b => { const x = Math.random() / b; return x < .006 ? 4 : x < .035 ? 3 : x < .13 ? 2 : x < .4 ? 1 : 0; };
const sellP = it => Math.round((4 + it.lv * 2) * [1, 2, 4, 9, 22][it.r] * (1 + it.up * .4));
const upCost = it => Math.round((25 + it.lv * 9) * Math.pow(1.32, it.up) * (1 + it.r * .35)), upRate = it => it.up < 5 ? 1 : Math.max(.2, 1 - (it.up - 4) * .1);
function equip(it) { const old = P.eq[it.s]; P.eq[it.s] = it; P.bag = P.bag.filter(b => b !== it); if (old) P.bag.push(old); calc(); snd('item'); }
function gain(it) {
  if (P.bag.length >= 40) { if (P.set.sell) sellJunk(); if (P.bag.length >= 40) { P.gold += sellP(it); say('가방이 가득 차 바로 팔았습니다'); return; } }
  P.bag.push(it); if (it.r >= 2) say(`<b style="color:${RAR[it.r].c}">${it.n}</b> 획득`); if (P.set.eq && power(it) > power(P.eq[it.s])) { equip(it); say(`<b style="color:${RAR[it.r].c}">${it.n}</b> 자동 장착`); }
}
function sellJunk() { let g = 0, n = 0; P.bag = P.bag.filter(i => { if (power(i) <= power(P.eq[i.s])) { g += sellP(i); n++; return false; } return true; }); P.gold += g; if (n) { say(`장비 ${n}개 판매 · ${g.toLocaleString()} 골드`); snd('coin'); } return n; }
const potCost = () => 8 + P.lv * 3;
function buyPot(i, n) { const c = potCost() * n; if (P.gold < c) return false; P.gold -= c; P.pots[i] += n; snd('coin'); return true; }
function drink(i) { if (P.dead || P.pots[i] < 1 || P.potcd[i] > 0) return; if (i ? P.mp >= P.s.mp : P.hp >= P.s.hp) return; P.pots[i]--; P.potcd[i] = 7; if (i) P.mp = Math.min(P.s.mp, P.mp + P.s.mp * .5); else healP(P.s.hp * .4); fx.push({ k: 'up', e: P, t: 0, d: .8, c: i ? '#5ab0ff' : '#7dff8a' }); snd('cast'); }

function addXp(n) {
  P.xp += Math.round(n); let up = 0; while (P.xp >= need(P.lv)) { P.xp -= need(P.lv); P.lv++; P.sp++; up = 1; }
  if (up) { calc(); P.hp = P.s.hp; P.mp = P.s.mp; fx.push({ k: 'lvl', e: P, t: 0, d: 1.6 }); snd('lvl'); UI.big && UI.big('레벨 ' + P.lv, P.C.sk.filter(s => s.lv === P.lv).map(s => `새 스킬: ${s.n}`)[0] || '모든 능력치가 올랐습니다'); if (P.set.sk) autoSk(); save(); }
}
const skMax = 5, pvMax = 20;
function learn(i, pv) { if (P.sp < 1) return false; if (pv) { if (P.pv[i] >= pvMax) return false; P.pv[i]++; } else { if (P.lv < P.C.sk[i].lv || P.sk[i] >= skMax) return false; P.sk[i]++; } P.sp--; calc(); return true; }
function autoSk() { let g = 60; while (P.sp > 0 && g--) { let i = P.C.sk.findIndex((s, i) => P.lv >= s.lv && !P.sk[i]); if (i >= 0) { learn(i); continue; } const c = P.C.sk.map((s, i) => i).filter(i => P.sk[i] && P.sk[i] < skMax), tot = P.pv[0] + P.pv[1], sum = P.sk.reduce((a, b) => a + b, 0); if (c.length && sum <= tot * 2.5 + 3) { c.sort((a, b) => P.sk[a] - P.sk[b]); learn(c[0]); } else if (!learn(P.pv[0] <= P.pv[1] ? 0 : 1, 1)) { if (c.length) learn(c[0]); else break; } } }

// ───────── 피해 ─────────
function num(x, y, s, c, big) { if (txt.length > 70) txt.shift(); txt.push({ x: x + rnd(-12, 12), y, s, c, t: 0, big, vx: rnd(-18, 18) }); }
function hit(m, k, s = {}, src) {
  if (!m || m.dead) return 0; if (m.st === 'back') { if (!src) num(m.x, m.y - 40 * m.sc / K, '무적', '#b8c8e0'); return 0; } const S = P.s; let d = S.atk * k * rnd(.92, 1.08), cr = s.sure || Math.random() < S.crit; if (src) cr = false; if (cr) d *= 1.8; if (s.exec && m.hp < m.mhp * .35) d *= 2; if (m.vuln > 0) d *= 1.3; if (P.lv < m.lv - 4) d *= .8;
  d = Math.max(1, Math.round(d)); m.hp -= d; m.fl = .1; num(m.x, m.y - 40 * m.sc / K, d, cr ? '#ffd84a' : src ? '#c8e8d8' : '#fff', cr); if (!src) snd(cr ? 'crit' : 'hit');
  const boss = m.d.boss; if (s.st && !(boss && m.imm > 0)) { m.stun = Math.max(m.stun, boss ? s.st * .35 : s.st); if (boss) m.imm = 6; } if (s.sl) m.slow = Math.max(m.slow, s.sl); if (s.vu) m.vuln = s.vu; if (s.dot) { m.dots = m.dots.filter(q => q.id !== s.n); m.dots.push({ id: s.n, m: s.dot[0], t: s.dot[1], n: .5 }); } if (s.kb && !boss) { const a = angTo(P, m); m.kx = Math.cos(a) * s.kb * 8; m.ky = Math.sin(a) * s.kb * 8; }
  const ls = S.ls + (s.ls || 0); if (ls && !src) healP(d * ls * .5, 1);
  if (fx.length < 220) for (let i = 0; i < (cr ? 7 : 3); i++) spark(m.x, m.y, 26 * m.sc, s.col || (cr ? '#ffd84a' : '#fff'));
  if (m.st !== 'fight') { m.st = 'fight'; mobs.forEach(q => { if (q !== m && !q.dead && q.st === 'idle' && !q.d.boss && dist(q, m) < 130) q.st = 'fight'; }); } P.combat = 4; if (m.hp <= 0) kill(m); return d;
}
function spark(x, y, h, c, v = 120) { fx.push({ k: 'dot', x, y, h, vx: rnd(-v, v), vy: rnd(-v, v), vh: rnd(20, 130), t: 0, d: rnd(.25, .55), c, r: rnd(1.5, 3.6) }); }
function healP(v, q) { if (P.dead) return; const b = P.hp; P.hp = Math.min(P.s.hp, P.hp + v); if (!q && P.hp - b > 1) num(P.x, P.y - 70, '+' + Math.round(P.hp - b), '#7dff8a'); }
function hurt(d, lv, src) {
  if (P.dead || P.inv > 0) return; if (Math.random() < P.s.eva) { num(P.x, P.y - 60, '회피', '#b8c8e0'); return; }
  const k = 60 + 12 * lv; d = Math.max(1, Math.round(d * k / (k + P.s.def) * rnd(.9, 1.1))); P.combat = 4; if (P.recall > 0) { P.recall = 0; }
  if (P.sh > 0) { const a = Math.min(P.sh, d); P.sh -= a; d -= a; if (d <= 0) { num(P.x, P.y - 60, '막음', '#9fd8ff'); return; } }
  P.hp -= d; P.fl = .12; num(P.x, P.y - 60, '-' + d, '#ff6a5a'); snd('hurt'); if (d > P.s.hp * .15) shake = Math.max(shake, 7);
  if (P.hp <= 0) { P.hp = 0; P.dead = 5; P.deaths++; P.tgt = P.mv = P.goal = null; const g = Math.floor(P.gold * .05); P.gold -= g; snd('die'); const q = MQ[P.mq]; if (P.auto === 2 && q && P.ms === 'act') P.grind = P.lv + 1; UI.death && UI.death(src, g); mobs.forEach(m => { if (m.st === 'fight') m.st = 'back'; }); save(); }
}
function kill(m) {
  m.dead = m.d.boss ? 60 : rnd(9, 14); m.fade = .7; m.hp = 0; if (P.tgt === m) P.tgt = null; const d = m.d, dl = P.lv - m.lv, k = dl > 6 ? Math.max(.1, 1 - (dl - 6) * .12) : 1; P.kills++;
  addXp(mobXp(m.lv) * (d.boss ? 14 : m.elite ? 4 : m.add ? .3 : d.hp > 1.3 ? 1.25 : 1) * k); for (let i = 0; i < 12; i++) spark(m.x, m.y, 20 * m.sc, d.c || (d.o && d.o.top) || '#fff', 170);
  if (d.boss) { shake = 14; snd('big'); UI.big && UI.big(d.n + ' 처치', '전리품을 획득했습니다'); hz = hz.filter(h => h.src !== m); mobs.forEach(q => { if (q.add && q.z === m.z && !q.dead) kill(q); }); }
  if (!m.add) { const g = Math.round((3 + m.lv * 1.7) * rnd(.7, 1.3) * (d.boss ? 18 : m.elite ? 4 : 1)); drop(m, { gold: g }); const n = d.boss ? 3 : m.elite ? 1 : Math.random() < .13 ? 1 : 0; for (let i = 0; i < n; i++) drop(m, { it: mkItem(Math.max(1, m.lv), d.boss ? Math.max(i ? 1 : 2, rollR(5)) : rollR(m.elite ? 3 : 1)) }); if (Math.random() < .07) drop(m, { pot: Math.random() < .6 ? 0 : 1 }); }
  const q = MQ[P.mq]; if (q && P.ms === 'act' && q.m === m.id && !m.add && (q.t !== 'item' || Math.random() < .8)) { P.mc++; if (q.t === 'item') num(m.x, m.y - 30, q.it, '#ffe9a8'); if (P.mc >= q.c) { P.ms = 'done'; snd('quest'); say(`퀘스트 완료: <b>${q.n}</b><br>${ZONES[q.z].npc}에게 돌아가세요`); } UI.quest && UI.quest(); }
  if (!m.add) P.side.forEach(s => { if (s.m === m.id && s.n < s.c) { s.n++; if (s.n >= s.c) { P.gold += s.g; addXp(s.x); snd('quest'); say(`의뢰 완료 · ${s.g.toLocaleString()} 골드, 경험치 ${s.x.toLocaleString()}`); } UI.quest && UI.quest(); } }); P.side = P.side.filter(s => s.n < s.c);
  if (m.add) later(.8, () => { mobs = mobs.filter(q => q !== m); });
}
function drop(m, o) { const a = rnd(TAU), r = rnd(20, 60); loot.push(Object.assign({ x: m.x, y: m.y, tx: m.x + Math.cos(a) * r, ty: m.y + Math.sin(a) * r, t: 0 }, o)); if (loot.length > 60) loot.shift(); }

// ───────── 스킬 ─────────
const alive = m => m && !m.dead, foes = (x, y, r, f) => { for (const m of mobs) if (!m.dead && Math.hypot(m.x - x, m.y - y) < r + m.r) f(m); };
function nearest(x, y, R, f) { let b = null, bd = R; for (const m of mobs) { if (m.dead) continue; const d = Math.hypot(m.x - x, m.y - y); if (d < bd && (!f || f(m))) { bd = d; b = m; } } return b; }
const skK = (s, i) => 1 + .2 * (P.sk[i] - 1), skCd = (s, i) => s.cd * (1 - .05 * (P.sk[i] - 1));
function skRange(s) { return s.t === 'cone' || s.t === 'nova' ? s.r * .8 : s.t === 'dash' ? (s.back ? 260 : s.len * .85) : s.t === 'proj' ? (s.len || 480) * .85 : s.t === 'aoe' ? (s.self ? s.r * .8 : s.range) : s.t === 'chain' ? s.range : s.t === 'blink' ? s.len : s.t === 'strikes' ? s.r * .8 : 500; }
// 스킬 사용. aim 이 없으면 가장 가까운 적을 조준한다
function cast(i, aim) {
  const s = P.C.sk[i]; if (P.dead || P.dash || P.recall > 0 && (P.recall = 0, 0) || !s) return false; if (!P.sk[i]) { UI.hint && UI.hint(P.lv < s.lv ? `레벨 ${s.lv}에 배울 수 있습니다` : '스킬 창에서 먼저 배우세요'); return false; } if (P.cds[i] > 0) return false; if (P.mp < s.mp) { UI.hint && UI.hint('마나가 부족합니다'); return false; }
  const tg = alive(P.tgt) && dist(P, P.tgt) < 700 ? P.tgt : nearest(P.x, P.y, 650); let A = aim || (tg ? { x: tg.x, y: tg.y } : { x: P.x + P.face * 200, y: P.y }), an = angTo(P, A); if (s.strike && !tg) { UI.hint && UI.hint('대상이 없습니다'); return false; }
  P.mp -= s.mp; P.cds[i] = skCd(s, i); P.at = 0; P.ats = 2.6; P.face = Math.cos(an) < 0 ? -1 : 1; snd(s.big ? 'big' : 'cast'); const k = s.m * skK(s, i), col = P.C.c; if (s.big) shake = Math.max(shake, 8); num(P.x, P.y - 95, s.n, '#ffe9b0');
  if (s.t === 'cone') { fx.push({ k: 'arc', x: P.x, y: P.y, r: s.r, a: an, w: s.a, t: 0, d: .3, c: s.dot ? '#8ae04a' : shade(col, .4) }); later(.1, () => foes(P.x, P.y, s.r, m => { if (angD(angTo(P, m), an) < s.a / 2 + .25 || dist(P, m) < m.r + 20) hit(m, k, s); })); }
  if (s.t === 'nova') for (let n = 0; n < (s.reps || 1); n++) later((s.wind || 0) + n * (s.iv || 0), () => { fx.push({ k: s.reps ? 'spin' : 'ring', e: P, x: P.x, y: P.y, r: s.r, t: 0, d: s.reps ? .25 : .5, c: s.look === 'ice' ? '#a8e8ff' : shade(col, .35), s: n }); if (s.big) { fx.push({ k: 'crack', x: P.x, y: P.y, r: s.r, t: 0, d: 1.6, s: rnd(9) }); shake = 12; } if (s.look === 'ice') for (let q = 0; q < 16; q++) fx.push({ k: 'shard', x: P.x + Math.cos(q / 16 * TAU) * s.r * .8, y: P.y + Math.sin(q / 16 * TAU) * s.r * .8, t: 0, d: .8 }); foes(P.x, P.y, s.r, m => hit(m, k, s)); });
  if (s.t === 'dash') { const a = s.back ? an + Math.PI : an, L = s.back || aim ? s.len : Math.min(s.len, Math.max(120, dist(P, A) + 40)); P.dash = { a, v: 950, t: L / 950, hs: new Set(), k, s }; P.inv = Math.max(P.inv, L / 950); if (s.b) buff(s); }
  if (s.t === 'blink') { let d = Math.min(s.len, dist(P, A)); for (let q = 0; q < 14; q++) spark(P.x, P.y, 25, shade(col, .4)); if (s.strike) { const f = tg; if (dist(P, f) > s.len + 40) d = s.len; else { an = angTo(P, f); d = dist(P, f) + f.r + 20; } } P.x += Math.cos(an) * d; P.y += Math.sin(an) * d; bound(P); if (s.strike) P.face *= -1; fx.push({ k: 'ring', x: P.x, y: P.y, r: s.r, t: 0, d: .4, c: shade(col, .4) }); foes(P.x, P.y, s.r, m => hit(m, k, s)); P.mv = null; }
  if (s.t === 'proj') { const one = (a) => projs.push({ x: P.x + Math.cos(a) * 20, y: P.y + Math.sin(a) * 20, a, v: s.sp, l: s.len || 620, k, s, w: s.w || 16, hs: new Set(), look: s.look, hm: s.homing, t: 0, tg }); if (s.reps) for (let n = 0; n < s.reps; n++) later(n * s.iv, () => { if (P.dead) return; const g = alive(P.tgt) ? P.tgt : nearest(P.x, P.y, 600); one((g ? angTo(P, g) : an) + rnd(-.12, .12)); P.at = .3; }); else { const n = s.ct || 1; for (let q = 0; q < n; q++) one(an + (n > 1 ? s.spread >= 6 ? q / n * TAU : (q / (n - 1) - .5) * s.spread : 0)); } }
  if (s.t === 'aoe') { let x = P.x, y = P.y; if (!s.self) { const d = Math.min(s.range, dist(P, A)); x += Math.cos(an) * d; y += Math.sin(an) * d; } aoes.push({ x, y, s, k, t: -s.delay, n: 0, reps: s.reps || 1, iv: s.iv || .1, r: s.r }); }
  if (s.t === 'chain') { let f = tg && dist(P, tg) < s.range + 60 ? tg : nearest(P.x, P.y, s.range), h = new Set(), from = { x: P.x, y: P.y, h: 34 }; for (let n = 0; n < s.ct && f; n++) { h.add(f); const g = f, fr = from; later(n * .06, () => { fx.push({ k: 'bolt', x: fr.x, y: fr.y, h: fr.h, x2: g.x, y2: g.y, t: 0, d: .28, c: s.col || '#a8dcff' }); hit(g, k, s); }); from = { x: f.x, y: f.y, h: 24 }; f = nearest(f.x, f.y, 240, m => !h.has(m)); } }
  if (s.t === 'strikes') { P.inv = s.ct * .11 + .2; const h = { x: P.x, y: P.y }; for (let n = 0; n < s.ct; n++) later(n * .11, () => { const l = []; foes(h.x, h.y, s.r, m => l.push(m)); if (!l.length) return; const m = pick(l), a = rnd(TAU); P.x = m.x + Math.cos(a) * (m.r + 22); P.y = m.y + Math.sin(a) * (m.r + 22); bound(P); P.face = m.x < P.x ? -1 : 1; P.at = .35; fx.push({ k: 'cut', x: m.x, y: m.y, a: rnd(TAU), t: 0, d: .3, c: '#e0b0ff', z: m.sc }); hit(m, k, s); }); }
  if (s.t === 'buff') { buff(s); fx.push({ k: 'up', e: P, t: 0, d: 1, c: shade(col, .35) }); }
  if (s.t === 'heal') { healP(P.s.hp * (s.pct + .03 * (P.sk[i] - 1))); fx.push({ k: 'up', e: P, t: 0, d: 1, c: '#a8ffb0' }); }
  if (s.t === 'shield') { P.sh = Math.round(P.s.hp * (s.pct + .04 * (P.sk[i] - 1))); P.sht = s.dur; }
  if (s.t === 'summon') { minions = minions.filter(m => m.kind !== s.kind); for (let n = 0; n < s.ct; n++) { const a = n / s.ct * TAU, M = { skel: [.55, .45, 1, 160], shade: [.6, .5, 1, 220], golem: [.95, 2.2, 1.35, 130] }[s.kind], q = skK(s, i) * P.s.min; minions.push({ kind: s.kind, x: P.x + Math.cos(a) * 60, y: P.y + Math.sin(a) * 60, hp: P.s.hp * M[1] * q, mhp: P.s.hp * M[1] * q, k: M[0] * q, sc: M[2], sp: M[3], t: 0, life: s.dur, w: 0, at: -1, cd: 0, face: 1, r: 14 }); for (let z = 0; z < 8; z++) spark(P.x + Math.cos(a) * 60, P.y + Math.sin(a) * 60, 10, '#7fe8c0'); } }
  return true;
}
function buff(s) { P.buffs = P.buffs.filter(b => b.n !== s.n); P.buffs.push({ n: s.n, i: s.i, b: s.b, t: s.dur, d: s.dur }); calc(); }
function basic(m) {
  const C = P.C; P.acd = 1.05 / P.s.as; P.at = 0; P.ats = Math.max(1.8, P.s.as * 1.7); P.face = m.x < P.x ? -1 : 1; const a = angTo(P, m);
  later(.16, () => { if (P.dead) return; if (C.proj) projs.push({ x: P.x + Math.cos(a) * 18, y: P.y + Math.sin(a) * 18, a, v: 720, l: 600, k: 1, s: {}, w: 14, hs: new Set(), look: C.proj, hm: 1, tg: m, t: 0 }); else { fx.push({ k: 'arc', x: P.x, y: P.y, r: C.r, a, w: 1.5, t: 0, d: .18, c: '#ffffff' }); if (alive(m) && dist(P, m) < C.r + m.r + 50) hit(m, 1); } });
}

// ───────── 이동 ─────────
function bound(e) { if (edge(e.x, e.y) < 78) { e.x += (WW / 2 - e.x) * .004; e.y += (WH / 2 - e.y) * .004; } e.x = clamp(e.x, 90, WW - 90); e.y = clamp(e.y, 90, WH - 90); nearProps(e.x, e.y, 90, p => { if (!p.r) return; const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1, R = p.r + 14; if (d < R) { e.x = p.x + dx / d * R; e.y = p.y + dy / d * R; } }); }
function step(e, dx, dy, sp, dt) {
  const l = Math.hypot(dx, dy); if (l < .01) return; dx /= l; dy /= l;
  nearProps(e.x, e.y, 100, p => { if (!p.r) return; const cx = p.x - e.x, cy = p.y - e.y, d = Math.hypot(cx, cy), dt2 = cx * dx + cy * dy; if (d < p.r + 24 && dt2 > 0) { let s = dx * cy - dy * cx > 0 ? 1 : -1; const nx = cx / d, ny = cy / d; dx = ny * s; dy = -nx * s; } });
  e.x += dx * sp * dt; e.y += dy * sp * dt; if (Math.abs(dx) > .15) e.face = dx < 0 ? -1 : 1; e.up = dy < -.75; e.w += dt * sp * .062; e.mvg = 1; bound(e);
}
const go = (e, t, sp, dt, stop = 6) => { const d = dist(e, t); if (d <= stop) return true; step(e, t.x - e.x, t.y - e.y, Math.min(sp, d / dt), dt); return false; };

// ───────── 자동 플레이 ─────────
const nearWp = (x, y) => { let b = null, bd = 1e9; for (const i of P.wp) { const z = ZONES[i], d = Math.hypot(z.cx - x, z.cy - y); if (d < bd) { bd = d; b = z; } } return [b, bd]; };
function teleport(z) { P.recall = 1.6; P.rz = z; P.mv = P.tgt = P.goal = null; }
function travel(t, stop) { P.tgt = null; const d = dist(P, t); if (d > 1500 && P.combat <= 0) { const [z, wd] = nearWp(t.x, t.y); if (z && wd + 700 < d) { teleport(z); return; } } P.mv = { x: t.x, y: t.y, stop }; }
function dangerDir() { for (const h of hz) { if (h.t < .22) continue; if (inHz(h, P.x, P.y, 16)) { if (h.sh === 'circle') { const a = Math.atan2(P.y - h.y, P.x - h.x) || .1; return [Math.cos(a), Math.sin(a)]; } if (h.sh === 'ring') { return [Math.cos(angTo(P, h)), Math.sin(angTo(P, h))]; } const a = h.a, s = Math.sin(Math.atan2(P.y - h.y, P.x - h.x) - a) >= 0 ? 1 : -1; return [-Math.sin(a) * s, Math.cos(a) * s]; } } return null; }
function autoFight(m) {
  const d = dist(P, m); P.tgt = m; P.mv = null; if (m.d.boss && m.st === 'fight' && Math.hypot(P.x - m.hx, P.y - m.hy) > 600) { P.tgt = null; P.mv = { x: m.hx, y: m.hy, stop: 300 }; return; } if (P.castl > 0 || P.dash) return; const cnt = r => { let n = 0; foes(P.x, P.y, r, () => n++); return n; }, boss = m.d.boss || m.elite;
  for (let i = 7; i >= 0; i--) {
    const s = P.C.sk[i]; if (!P.sk[i] || P.cds[i] > 0 || P.mp < s.mp) continue; if (s.back && d > 150) continue; let ok = d < skRange(s) + m.r;
    if (s.t === 'heal') ok = P.hp < P.s.hp * .6; if (s.t === 'shield') ok = P.hp < P.s.hp * .75 && d < 400; if (s.t === 'summon') ok = !minions.some(q => q.kind === s.kind) && d < 500; if (s.t === 'buff') ok = d < 350 && (boss || cnt(300) > 1); if (s.big) ok = ok && (boss || cnt(300) > 2); if (s.t === 'blink' && !s.strike) ok = boss && d < 60;
    if (ok && cast(i, s.back ? null : { x: m.x, y: m.y })) { P.castl = .4; return; }
  }
}
function auto(dt) {
  P.castl = (P.castl || 0) - dt; P.ait = (P.ait || 0) - dt; const dg = dangerDir(); if (dg) { P.dodge = dg; } else P.dodge = null;
  if (P.recall > 0) return;
  if (P.tgt && !alive(P.tgt)) P.tgt = null; if (P.ait > 0) return; P.ait = .12;
  const camp = zoneAt(P.x, P.y), at = Math.hypot(P.x - camp.cx, P.y - camp.cy) < 265 ? null : nearest(P.x, P.y, 330, m => m.st === 'fight'), q = MQ[P.mq];
  // 멈춤 감지
  if (P.mv || P.tgt) { const moved = Math.hypot(P.x - (P.lx || 0), P.y - (P.ly || 0)); P.stk = moved < 2 && P.acd < -.5 ? P.stk + 1 : 0; P.lx = P.x; P.ly = P.y; if (P.stk > 12) { P.stk = 0; const a = rnd(TAU); P.side_ = { x: Math.cos(a), y: Math.sin(a), t: .6 }; } }
  let want = null, F = null, home = null;
  if (P.auto === 2 && q) {
    const z = ZONES[q.z]; if (P.ms !== 'act') { if (at && dist(P, at) < 200) return autoFight(at); const n = npcs.find(n => n.k === 'quest' && n.z === z); if (dist(P, n) < 75) { P.mv = null; talkQuest(); restock(); P.ait = .8; } else travel(n, 60); return; }
    const low = P.lv < Math.max(q.lv + (q.t === 'boss' ? 3 : -1) + tierLv(), P.grind || 0); if (q.t === 'boss' && low) { F = m => m.z === z && !m.d.boss && !m.add; home = z.spots; } else { F = m => m.id === q.m && !m.add; home = q.t === 'boss' ? [{ x: z.bx, y: z.by }] : z.spots.filter(s => s.m === q.m); }
    if (P.pots[0] < 3 && P.gold > potCost() * 12 && P.combat <= 0) { const [wz] = nearWp(P.x, P.y); if (Math.hypot(wz.cx - P.x, wz.cy - P.y) < 200) restock(); else { travel({ x: wz.cx, y: wz.cy + 40 }, 80); return; } }
    if (q.t === 'boss' && !low && P.combat <= 0 && P.hp < P.s.hp * .9 && Math.hypot(P.x - z.bx, P.y - z.by) < 700) { P.mv = null; return; }
  } else { if (!P.anchor) P.anchor = { x: P.x, y: P.y }; F = m => !m.d.boss && Math.hypot(m.x - P.anchor.x, m.y - P.anchor.y) < 650; home = [P.anchor]; }
  if (alive(P.tgt) && P.tgt.st !== 'back' && dist(P, P.tgt) < 700 && (P.tgt.st === 'fight' || F(P.tgt))) want = P.tgt; if (!want || want.d.boss && at && at.add && dist(P, at) < 120) want = at || nearest(P.x, P.y, 750, m => m.st !== 'back' && F(m));
  if (want) return autoFight(want);
  const l = loot.find(l => l.t > .4 && dist(P, l) < 350); if (l) { P.mv = { x: l.x, y: l.y, stop: 10 }; return; }
  if (P.auto === 1 && !nearest(P.anchor.x, P.anchor.y, 650, m => !m.d.boss)) { let b = null, bd = 1e9; for (const s of zoneAt(P.x, P.y).spots) { const d = Math.hypot(s.x - P.anchor.x, s.y - P.anchor.y); if (d < bd) { bd = d; b = s; } } if (bd > 300) P.anchor = { x: b.x, y: b.y }; }
  if (!P.hs_ || !home.includes(P.hs_) || dist(P, P.hs_) < 90) { const o = home.length > 1 ? home.filter(h => h !== P.hs_ || home.length < 2) : home; o.sort((a, b) => dist(P, a) - dist(P, b)); P.hs_ = o[dist(P, o[0]) < 90 && o[1] ? 1 : 0]; } if (dist(P, P.hs_) > 60) travel(P.hs_, 50); else P.mv = null;
}
// 원거리 직업의 거리 벌리기. 둥지에서 멀어지면 보스가 돌아가 회복하므로 안쪽으로 돌아 나온다
function kite(m, sp, dt) {
  let x = P.x - m.x, y = P.y - m.y; const l = Math.hypot(x, y) || 1, hx = m.hx - P.x, hy = m.hy - P.y, h = Math.hypot(hx, hy) || 1, k = clamp((h - 220) / 260, 0, 1.6); x /= l; y /= l;
  if (k > 0) { const s = -y * hx + x * hy > 0 ? 1 : -1; x = x * (1 - k * .5) - y * s * k + hx / h * k * .5; y = y * (1 - k * .5) + (P.x - m.x) / l * s * k + hy / h * k * .5; } step(P, x, y, sp * (k > .5 ? 1.5 : 1), dt);
}
function restock() { if (!P.set.pot) return; if (P.set.sell && P.bag.length > 12) sellJunk(); for (const [i, n] of [[0, 25], [1, 15]]) { const w = Math.min(n - P.pots[i], Math.floor(P.gold * .5 / potCost())); if (w > 0) buyPot(i, w); } }
function setAuto(v) { P.auto = P.auto === v ? 0 : v; P.anchor = P.auto === 1 ? { x: P.x, y: P.y } : null; P.mv = P.goal = null; P.dodge = null; if (!P.auto) P.tgt = null; UI.auto && UI.auto(); }

// ───────── 퀘스트 ─────────
const qRew = q => { const L = q.lv + tierLv(); return { xp: Math.round(need(L) * (q.t === 'boss' ? .6 : .4)), gold: Math.round((30 + 22 * L) * (q.t === 'boss' ? 3 : 1)), it: q.t === 'boss' ? 3 : q.t === 'item' ? 1 : 0 }; };
function talkQuest() {
  const q = MQ[P.mq]; if (!q) return; if (P.ms === 'offer') { P.ms = 'act'; P.mc = 0; P.grind = 0; snd('quest'); say(`퀘스트 수락: <b>${q.n}</b>`); }
  else if (P.ms === 'done') { const r = qRew(q); P.gold += r.gold; if (r.it) gain(mkItem(q.lv + 1 + tierLv(), Math.max(r.it - 1, Math.min(4, rollR(4))), ['wp', 'ar', 'rg', 'hd', 'am', 'bt'][P.mq % 6])); P.mq++; P.ms = 'offer'; P.mc = 0; P.grind = 0; snd('quest'); say(`보상: 경험치 ${r.xp.toLocaleString()} · 골드 ${r.gold.toLocaleString()}`); addXp(r.xp); if (P.mq >= MQ.length) { P.auto = 0; UI.auto && UI.auto(); UI.ending && UI.ending(); } }
  UI.quest && UI.quest(); save();
}
function nextTier() { P.tier++; P.mq = 0; P.ms = 'offer'; P.mc = 0; P.side = []; spawnAll(); P.x = ZONES[0].cx; P.y = ZONES[0].cy + 70; save(); UI.quest(); }
function boardList(z) { const L = tierLv(), h = n => hash(z.i, P.seed, n); return [0, 1, 2].map(i => { const b = i === 2, m = b ? z.boss : z.mobs[(i + Math.floor(h(1) * 3)) % 3], lv = z.lv + (b ? 3 : 1) + L, c = b ? 1 : 10 + Math.floor(h(i + 5) * 3) * 5; return { m, z: z.i, c, n: 0, g: Math.round((3 + lv * 1.7) * (b ? 26 : c * 1.6)), x: Math.round(mobXp(lv) * (b ? 16 : c * .8)) }; }); }

// ───────── 적 AI ─────────
function inHz(h, x, y, r = 0) { const d = Math.hypot(x - h.x, y - h.y); if (h.sh === 'circle') return d < h.r + r; if (h.sh === 'ring') return d < h.r + r && d > h.r2 - r; if (h.sh === 'cone') return d < h.r + r && angD(Math.atan2(y - h.y, x - h.x), h.a) < h.w / 2 + r / Math.max(60, d); const dx = x - h.x, dy = y - h.y, u = dx * Math.cos(h.a) + dy * Math.sin(h.a), v = -dx * Math.sin(h.a) + dy * Math.cos(h.a); return u > -r && u < h.r + r && Math.abs(v) < h.w / 2 + r; }
const tele = (m, o) => hz.push(Object.assign({ t: 0, d: 1.1, src: m, dmg: m.atk * 1.7, lv: m.lv, c: m.d.pc || '#ff8a4a' }, o));
const PAT = {
  slam: m => { tele(m, { sh: 'circle', x: m.x, y: m.y, r: 190, d: 1.1, dmg: m.atk * 2 }); return 1.3; },
  multi: m => { for (let i = 0; i < 5 + m.rage * 3; i++) later(i * .28, () => { if (m.dead) return; const a = rnd(TAU), r = i ? rnd(150) : 0; tele(m, { sh: 'circle', x: m.tx + Math.cos(a) * r, y: m.ty + Math.sin(a) * r, r: 85, d: 1 }); }); return 1.2; },
  cone: m => { const a = Math.atan2(m.ty - m.y, m.tx - m.x); tele(m, { sh: 'cone', x: m.x, y: m.y, a, w: 1.2, r: 380, d: 1.15, dmg: m.atk * 2.1 }); return 1.5; },
  line: m => { const a = Math.atan2(m.ty - m.y, m.tx - m.x); for (let i = m.rage ? -1 : 0; i <= (m.rage ? 1 : 0); i++) tele(m, { sh: 'line', x: m.x, y: m.y, a: a + i * .45, w: 80, r: 620, d: 1, dmg: m.atk * 2 }); return 1.3; },
  charge: m => { const a = Math.atan2(m.ty - m.y, m.tx - m.x), L = 420; tele(m, { sh: 'line', x: m.x, y: m.y, a, w: 100, r: L, d: .9, dmg: m.atk * 1.9 }); later(.85, () => { if (!m.dead && m.stun <= 0) m.ch = { a, t: L / 1100 }; }); return 1.4; },
  quake: m => { for (let i = 0; i < 3; i++) tele(m, i ? { sh: 'ring', x: m.x, y: m.y, r2: i * 140, r: (i + 1) * 140, d: 1 + i * .55 } : { sh: 'circle', x: m.x, y: m.y, r: 140, d: 1 }); return 2.2; },
  barrage: m => { const n = 14 + m.rage * 6; for (let w = 0; w < 2 + m.rage; w++) later(.5 + w * .5, () => { if (m.dead) return; for (let i = 0; i < n; i++) projs.push({ x: m.x, y: m.y, a: (i + w * .5) / n * TAU, v: 230, l: 620, en: m, dmg: m.atk * .9, w: 15, t: 0, c: m.d.pc || '#ffb06a', big: 1 }); }); return 1.5; },
  spawn: m => { if (mobs.filter(q => q.add && q.z === m.z && !q.dead).length > 5) return PAT.slam(m); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + rnd(1), q = mkMob(m.d.add, m.z, m.x + Math.cos(a) * 110, m.y + Math.sin(a) * 110, 1); q.st = 'fight'; mobs.push(q); for (let z = 0; z < 8; z++) spark(q.x, q.y, 10, '#c8a0ff'); } return 1; },
};
function mobAI(m, dt) {
  const d = m.d; m.t += dt; m.mvg = 0; m.fl = (m.fl || 0) - dt; if (m.at >= 0) { m.at += dt * (d.boss ? 1.4 : 2.2); if (m.at > 1) m.at = -1; } m.imm = (m.imm || 0) - dt;
  if (m.kx || m.ky) { m.x += m.kx * dt; m.y += m.ky * dt; m.kx *= .82; m.ky *= .82; if (Math.abs(m.kx) + Math.abs(m.ky) < 5) m.kx = m.ky = 0; bound(m); }
  m.slow -= dt; m.vuln -= dt; for (const q of m.dots) { q.t -= dt; q.n -= dt; if (q.n <= 0) { q.n = .5; hit(m, q.m * .5, {}, 'dot'); if (m.dead) return; } } m.dots = m.dots.filter(q => q.t > 0);
  if (m.stun > 0) { m.stun -= dt; return; } if (m.ch) { m.ch.t -= dt; m.x += Math.cos(m.ch.a) * 1100 * dt; m.y += Math.sin(m.ch.a) * 1100 * dt; m.mvg = 1; m.w += dt * 20; bound(m); if (m.ch.t <= 0) m.ch = null; return; }
  let sp = 105 * d.sp * (m.slow > 0 ? .5 : 1), pd = dist(m, P);
  if (m.st === 'idle') { m.wt -= dt; if (m.wt < 0) { m.wt = rnd(2, 6); m.wx = d.boss ? null : { x: m.hx + rnd(-90, 90), y: m.hy + rnd(-90, 90) }; } if (m.wx && go(m, m.wx, sp * .4, dt)) m.wx = null; if (d.ag && !P.dead && pd < (d.boss ? 300 : 175) && P.lv < m.lv + 12) m.st = 'fight'; return; }
  if (m.st === 'back') { m.hp = Math.min(m.mhp, m.hp + m.mhp * dt * .5); if (go(m, { x: m.hx, y: m.hy }, 260, dt, 20)) { m.st = 'idle'; m.hp = m.mhp; } return; }
  if (d.boss) { // 보스는 둥지 구역 안에서만 싸운다. 플레이어가 구역을 떠나면 돌아가 회복한다
    const h = Math.hypot(m.x - m.hx, m.y - m.hy); if (h > 480) { m.x = m.hx + (m.x - m.hx) / h * 480; m.y = m.hy + (m.y - m.hy) / h * 480; } m.away = Math.hypot(P.x - m.hx, P.y - m.hy) > 720 ? (m.away || 0) + dt : 0; if (m.away > 3 || P.dead) { m.away = 0; m.rage = 0; m.st = 'back'; return; }
  } else if (Math.hypot(m.x - m.hx, m.y - m.hy) > 620 && !m.add || P.dead) { m.st = 'back'; return; }
  // 대상: 플레이어 또는 가까운 소환수
  let tg = P, td = pd; for (const q of minions) { const e = dist(m, q) * (q.kind === 'golem' ? .4 : .9); if (e < td) { td = e; tg = q; } } td = dist(m, tg); m.tx = tg.x; m.ty = tg.y;
  if (d.boss) { if (!m.rage && m.hp < m.mhp * .4) { m.rage = 1; num(m.x, m.y - 150, '격노!', '#ff5a4a', 1); shake = 8; } if (m.lock > 0) { m.lock -= dt; return; } m.pcd -= dt; if (m.pcd <= 0 && td < 520) { m.lock = PAT[d.p[m.pi++ % d.p.length]](m); m.pcd = m.rage ? 2.4 : 3.6; m.at = 0; m.face = m.tx < m.x ? -1 : 1; return; } }
  m.cd -= dt; const R = d.rng ? 260 : m.r + 34; if (td > R) step(m, tg.x - m.x, tg.y - m.y, sp * (d.boss ? 1.25 : 1.15), dt);
  else { m.face = tg.x < m.x ? -1 : 1; if (m.cd <= 0) { m.cd = d.boss ? 1.7 : 1.6 + rnd(.3); m.at = 0; later(.22, () => { if (m.dead || m.stun > 0) return; if (d.rng) { const a = angTo(m, tg); projs.push({ x: m.x, y: m.y, a, v: 330, l: 420, en: m, dmg: m.atk, w: 13, t: 0, c: d.rng }); } else if (dist(m, tg) < R + 40) { if (tg === P) hurt(m.atk, m.lv, d.n); else tg.hp -= m.atk * .7; } }); } }
  for (const q of near_) if (q !== m && !q.dead) { const dx = m.x - q.x, dy = m.y - q.y, dd = Math.hypot(dx, dy), mn = (m.r + q.r) * .8; if (dd < mn && dd > .1) { const f = (mn - dd) * (d.boss ? .02 : .12); m.x += dx / dd * f; m.y += dy / dd * f; } }
  const zd = Math.hypot(m.x - m.z.cx, m.y - m.z.cy); if (zd < 290) { m.x = m.z.cx + (m.x - m.z.cx) / zd * 290; m.y = m.z.cy + (m.y - m.z.cy) / zd * 290; if (Math.hypot(P.x - m.z.cx, P.y - m.z.cy) < 250) m.st = 'back'; }
}
let near_ = [];

// ───────── 매 틱 ─────────
const input = { x: 0, y: 0 };
function update(dt) {
  T += dt; P.play += dt; for (let i = 0; i < later_.length; i++) if (later_[i].t <= T) { const f = later_[i].f; later_.splice(i--, 1); f(); }
  if (P.dead) { P.dead -= dt; if (P.dead <= 0) { P.dead = 0; const [z] = nearWp(P.x, P.y); P.x = z.cx; P.y = z.cy + 70; calc(); P.hp = P.s.hp; P.mp = P.s.mp; P.inv = 2; P.combat = 0; hz = []; projs = []; if (P.auto === 1) { P.auto = 0; UI.auto && UI.auto(); } if (P.auto) restock(); UI.alive && UI.alive(); } }
  else playerTick(dt);
  near_ = mobs.filter(m => m.dead ? 0 : Math.abs(m.x - P.x) < 1300 && Math.abs(m.y - P.y) < 1300);
  for (const m of mobs) if (m.dead) { m.dead -= dt; m.fade -= dt; if (m.dead <= 0 && !m.add) revive(m); else if (!m.dead) m.dead = .01; }
  for (const m of near_) if (!m.dead) mobAI(m, dt);
  for (const m of mobs) if (!m.dead && m.st === 'fight' && !near_.includes(m)) m.st = 'back', m.hp = m.mhp, m.x = m.hx, m.y = m.hy;
  minTick(dt); projTick(dt);
  for (const a of aoes) { a.t += dt; while (a.n < a.reps && a.t >= a.n * a.iv) { a.n++; if (a.s.self) { a.x = P.x; a.y = P.y; } foes(a.x, a.y, a.r, m => hit(m, a.k, a.s)); if (a.s.big && a.reps === 1) { shake = 13; snd('big'); fx.push({ k: 'crack', x: a.x, y: a.y, r: a.r, t: 0, d: 1.6, s: rnd(9) }); } if (a.reps === 1) { fx.push({ k: 'ring', x: a.x, y: a.y, r: a.r, t: 0, d: .5, c: shade(P.C.c, .4) }); for (let i = 0; i < 22; i++) spark(a.x + rnd(-60, 60), a.y + rnd(-60, 60), 10, a.s.look === 'meteor' ? '#ff9a3a' : shade(P.C.c, .4), 260); } } } aoes = aoes.filter(a => a.t < a.reps * a.iv + .25);
  for (const h of hz) { h.t += dt; if (h.t >= h.d && !h.x_) { h.x_ = 1; if (inHz(h, P.x, P.y, 8)) hurt(h.dmg, h.lv, h.src.d.n); minions.forEach(q => { if (inHz(h, q.x, q.y)) q.hp -= h.dmg * .5; }); shake = Math.max(shake, 4); snd('big'); if (h.sh === 'circle') for (let i = 0; i < 10; i++) spark(h.x, h.y, 8, h.c, 200); } } hz = hz.filter(h => h.t < h.d + .22 && !(h.src.dead && !h.x_));
  for (const f of fx) { f.t += dt; if (f.k === 'dot') { f.x += f.vx * dt; f.y += f.vy * dt; f.h += f.vh * dt; f.vh -= 420 * dt; if (f.h < 0) f.h = 0; } } fx = fx.filter(f => f.t < f.d); for (const t of txt) { t.t += dt; } txt = txt.filter(t => t.t < .9);
  for (const l of loot) { l.t += dt; if (l.t < .4) { l.x = lerp(l.x, l.tx, dt * 9); l.y = lerp(l.y, l.ty, dt * 9); continue; } const d = dist(l, P); if (!P.dead && d < 130) { const v = Math.min(d, 620 * dt); l.x += (P.x - l.x) / (d || 1) * v; l.y += (P.y - l.y) / (d || 1) * v; if (d < 26) { l.got = 1; if (l.gold) { P.gold += l.gold; num(P.x, P.y - 40, '+' + l.gold, '#ffd84a'); snd('coin'); } else if (l.it) { gain(l.it); snd('item'); } else { P.pots[l.pot]++; snd('coin'); } } } } loot = loot.filter(l => !l.got && l.t < 60);
  shake = Math.max(0, shake - dt * 28);
}
function playerTick(dt) {
  const S = P.s; P.t += dt; P.mvg = 0; P.fl = (P.fl || 0) - dt; P.inv -= dt; P.combat -= dt; P.acd -= dt; if (P.at >= 0) { P.at += dt * (P.ats || 2); if (P.at > 1) P.at = -1; }
  for (let i = 0; i < 8; i++) if (P.cds[i] > 0) P.cds[i] -= dt; P.potcd[0] -= dt; P.potcd[1] -= dt; if (P.sh > 0) { P.sht -= dt; if (P.sht <= 0) P.sh = 0; }
  let ch = 0; for (const b of P.buffs) { b.t -= dt; if (b.t <= 0) ch = 1; } if (ch) { P.buffs = P.buffs.filter(b => b.t > 0); calc(); }
  const z = zoneAt(P.x, P.y), cd = Math.hypot(P.x - z.cx, P.y - z.cy), safe = cd < 270; P.hp = Math.min(S.hp, P.hp + S.hp * dt * (safe ? .12 : P.combat > 0 ? .004 + S.reg : .035)); P.mp = Math.min(S.mp, P.mp + S.mp * dt * (safe ? .15 : (P.combat > 0 ? .032 : .06) + S.mreg * .06));
  if (z !== curZone) { curZone = z; UI.zone && UI.zone(z); } if (cd < 280 && !P.wp.includes(z.i)) { P.wp.push(z.i); snd('quest'); say(`순간이동 지점 발견: <b>${z.camp}</b>`); save(); }
  if (P.set.pot && P.auto) { if (P.hp < S.hp * .45) drink(0); if (P.mp < S.mp * .25) drink(1); }
  if (P.recall > 0) { P.recall -= dt; if (input.x || input.y) P.recall = 0; else if (P.recall <= 0) { for (let i = 0; i < 24; i++) spark(P.x, P.y, 20, '#8ae8ff', 200); P.x = P.rz.cx; P.y = P.rz.cy + 70; cam.x = P.x; cam.y = P.y; for (let i = 0; i < 24; i++) spark(P.x, P.y, 20, '#8ae8ff', 200); minions.forEach(m => { m.x = P.x + rnd(-50, 50); m.y = P.y + rnd(20, 60); }); if (P.auto === 1) setAuto(1); snd('cast'); save(); } return; }
  if (P.dash) { const d = P.dash; d.t -= dt; P.x += Math.cos(d.a) * d.v * dt; P.y += Math.sin(d.a) * d.v * dt; bound(P); P.w += dt * 22; P.mvg = 1; fx.push({ k: 'ghost', x: P.x, y: P.y, t: 0, d: .22, f: P.face }); if (d.k) foes(P.x, P.y, 48, m => { if (!d.hs.has(m)) { d.hs.add(m); hit(m, d.k, d.s); } }); if (d.t <= 0) { P.dash = null; P.mv = null; if (d.s.endR) { fx.push({ k: 'ring', x: P.x, y: P.y, r: d.s.endR, t: 0, d: .4, c: '#ffe9a0' }); foes(P.x, P.y, d.s.endR, m => { if (!d.hs.has(m)) hit(m, d.k, d.s); }); shake = 6; } } return; }
  if (input.x || input.y) { P.mv = P.goal = null; if (!P.auto) P.tgt = null; if (P.auto === 1) P.anchor = { x: P.x, y: P.y }; step(P, input.x, input.y, S.ms * Math.min(1, Math.hypot(input.x, input.y)), dt); return; }
  if (P.auto) { auto(dt); if (P.recall > 0) return; if (P.dodge) { const m = P.tgt; let [x, y] = P.dodge; if (m && m.d.boss) { const h = Math.hypot(m.hx - P.x, m.hy - P.y); if (h > 380) { x += (m.hx - P.x) / h * .6; y += (m.hy - P.y) / h * .6; } } step(P, x, y, S.ms * 1.05, dt); return; } if (P.side_ && P.side_.t > 0) { P.side_.t -= dt; step(P, P.side_.x, P.side_.y, S.ms, dt); return; } }
  if (P.goal) { if (dist(P, P.goal) < 80) { const g = P.goal; P.goal = null; P.mv = null; UI.npc && UI.npc(g); } else P.mv = { x: P.goal.x, y: P.goal.y, stop: 60 }; }
  if (!P.tgt && !P.mv && P.combat > 0 && !P.auto) { const m = nearest(P.x, P.y, P.C.r + 60, m => m.st === 'fight'); if (m) P.tgt = m; }
  if (P.tgt) { if (!alive(P.tgt)) P.tgt = null; else { const m = P.tgt, d = dist(P, m), R = P.C.r + m.r * .8; if (d > R) go(P, m, S.ms, dt, R - 6); else if (P.acd <= 0) basic(m); else if (P.C.proj && d < 130 && P.auto && m.st === 'fight' && !m.d.rng && P.at < 0 && m.sp !== 0 && P.acd > .25) kite(m, S.ms * .6, dt); return; } }
  if (P.mv && go(P, P.mv, S.ms, dt, P.mv.stop || 6)) P.mv = null;
}
function minTick(dt) {
  minions.forEach((m, i) => { m.life -= dt; m.t += dt; m.mvg = 0; m.cd -= dt; if (m.at >= 0) { m.at += dt * 2.2; if (m.at > 1) m.at = -1; } const d = dist(m, P); if (d > 700) { m.x = P.x + rnd(-40, 40); m.y = P.y + 40; } let t = alive(P.tgt) ? P.tgt : nearest(P.x, P.y, 380, q => q.st === 'fight'); if (t && dist(t, P) < 550) { if (dist(m, t) > t.r + 36) step(m, t.x - m.x + (i % 3 - 1) * 20, t.y - m.y, m.sp * 1.3, dt); else { m.face = t.x < m.x ? -1 : 1; if (m.cd <= 0) { m.cd = 1.15; m.at = 0; later(.2, () => hit(t, m.k, {}, 'min')); } } } else { const a = i / Math.max(1, minions.length) * TAU, q = { x: P.x + Math.cos(a) * 65, y: P.y + Math.sin(a) * 65 }; if (dist(m, q) > 30) go(m, q, m.sp * 1.35, dt, 12); } });
  minions = minions.filter(m => { if (m.life <= 0 || m.hp <= 0) { for (let i = 0; i < 8; i++) spark(m.x, m.y, 20, '#7fe8c0'); return false; } return true; });
}
function projTick(dt) {
  for (const p of projs) {
    p.t += dt; if (p.hm) { if (!alive(p.tg)) p.tg = nearest(p.x, p.y, 420, m => !p.hs.has(m)); if (p.tg && p.t > (p.s.spread >= 6 ? .25 : 0)) { let d = (angTo(p, p.tg) - p.a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; p.a += clamp(d, -11 * dt, 11 * dt); } }
    const v = p.v * dt; p.x += Math.cos(p.a) * v; p.y += Math.sin(p.a) * v; p.l -= v;
    if (p.en) { if (!P.dead && dist(p, P) < p.w + 14) { p.l = 0; hurt(p.dmg, p.en.lv, p.en.d.n); continue; } for (const q of minions) if (dist(p, q) < p.w + 14) { p.l = 0; q.hp -= p.dmg * .7; break; } }
    else for (const m of near_) if (!m.dead && !p.hs.has(m) && dist(p, m) < p.w + m.r) { p.hs.add(m); if (p.s.ex) { p.l = 0; fx.push({ k: 'boom', x: p.x, y: p.y, r: p.s.ex, t: 0, d: .45, look: p.look }); if (p.s.big) { shake = 12; snd('big'); } foes(p.x, p.y, p.s.ex, q => hit(q, p.k, p.s)); } else { hit(m, p.k, p.s); if (!p.s.pierce) p.l = 0; } if (p.l <= 0) break; }
  } projs = projs.filter(p => p.l > 0);
}
