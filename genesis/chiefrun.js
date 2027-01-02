'use strict';
// 창세: 족장이 부족을 부리는 규칙. 일손 나누기, 연구 차례, 민심 기록. 화면과 무관하다. chiefwalk.js 다음에 온다.
// 일손은 지은 건물과 모자란 자원에 맞춰 저절로 나뉜다. W.ch에 더하는 것 = { gl 병사 많고 적음(0 적게, 1 보통, 2 많이), rs 지금 연구 [{k, v 쌓인 것, c 드는 것}], rv 멈춘 연구에 쌓인 것, auto 짓기 맡김(0 모두 직접, 1 집만 알아서, 2 모두 알아서), plan 연구 차례, ml 민심 기록 }
const TEAM = { // 일손 무리: [이름, 그림, 일들, 못 맡기는 까닭]
  food: ['식량', 'grain', ['farm', 'food', 'hunt', 'fish', 'herd'], ''], wood: ['나무', 'forest', ['wood'], '둘레에 벨 나무가 없다', '나무 없음'], stone: ['돌', 'ore', ['stone'], '둘레에 돌이 없다', '돌 없음'], iron: ['철', 'iron', ['iron'], '청동을 익히고 철이 난 땅이 있어야 한다', '청동 필요'],
  gold: ['금과 장사', 'coin', ['gold', 'salt', 'trade'], '금맥이나 시장이 있어야 한다', '시장 필요'], build: ['목수', 'build', ['build'], '지을 것이 없다', '공사 없음'], craft: ['장인', 'war', ['smith', 'weaver', 'tavern', 'healer', 'mill', 'herb'], '대장간이나 직조소 같은 일터가 있어야 한다', '일터 필요'], study: ['학자', 'muse', ['study'], ''], guard: ['병사', 'shield', ['guard'], ''] };
const crewOf = r => Object.keys(TEAM).find(k => TEAM[k][2].includes(r)) || '', hands = W => adults(W).filter(p => p.id !== W.ch.p && !p.vs);
const crew = W => { const c = { idle: 0 }; for (const k in TEAM) c[k] = 0; for (const p of hands(W)) { const k = p.g ? 'guard' : crewOf(p.ro); c[k || 'idle']++; } return c; };
function can_(W, t, k) { // 이 마을에서 그 일을 할 수 있나
  const s = t._src || {}, B = t._at || {}, T = meF(W).tech, h = q => s[q] && s[q].length; return k === 'wood' ? !!h('wood') : k === 'stone' ? !!h('stone') : k === 'iron' ? !!(h('iron') && T.bronze) : k === 'gold' ? !!(h('gold') && T.bronze || h('salt') || B.market) : k === 'build' ? t._sites.length > 0 : k === 'craft' ? !!(B.smith || B.weaver || B.tavern || B.healer || B.mill || h('herb') && T.medic) : true; }
const GUARD_ = [.04, .12, .25], guardOf = W => W.ch.gl ?? 1;
function portion(W, t, g) { // 지은 건물을 보고 학자와 병사 몫을 정하고, 나머지는 마을이 모자란 것부터 채운다
  const a = t._ad, B = t._b || {}, f = meF(W), cap = f.cap === t.id; if (W.t < W.ch.emg) return; if (B.mine) for (const k of ['stone', 'iron']) if (g[k]) g[k] *= 1 + .35 * Math.min(2, B.mine);
  const F = focusOf(W), st = nTech(f) >= Object.keys(TECH).length ? 0 : a * Math.min(.36, (cap ? F === 'wise' ? .16 : .08 : .02) + (F === 'wise' ? .11 : .08) * (B.library || 0)), gd = a * (F === 'def' ? .14 : .05); delete g.study; delete g.guard; const s = Object.values(g).reduce((n, v) => n + v, 0), rest = Math.max(0, a - st - gd); for (const k in g) g[k] *= s ? rest / s : 0; if (st) g.study = st; g.guard = gd; }
function reshuf(W) { // 새 몫에 맞춰 남는 사람부터 바로 옮긴다
  const c = chiefOf(W); for (const t of myT(W)) { if (!t._ro || !t._src) continue; t._po = posts(W, t); t._pt = W.t; const n = {}, l = t._p.filter(p => !p.dead && !p.g && p !== c && !p.sc && W.t - p.b > ADULT && p.ro !== 'lead' && !p.mis && !p.vs), go = p => { if ((p.st === 1 || p.st === 6) && !p.c && !p.in) { drop(W, p, t); Object.assign(p, { st: 0, w: 0, path: null, g_: null }); } };
    for (const p of l) if (p.ro) n[p.ro] = (n[p.ro] || 0) + 1; t._ro = { ...n }; for (const p of l.sort((a, b) => (a.st ? 1 : 0) - (b.st ? 1 : 0))) if (p.ro && n[p.ro] > Math.ceil((t._po[p.ro] || 0) - .35)) { n[p.ro]--; hire(W, p, t); go(p); } } }
function soldiers(W, v) { W.ch.gl = v; reshuf(W); }
const short_ = W => Object.keys(TEAM).slice(0, 4).filter(k => myT(W).some(t => t.want && { wood: t.want.w, stone: t.want.m, iron: t.want.i }[k] > t[k]));
// ---------- 연구 차례 ----------
const pathTo = (f, k) => { const l = []; for (let q = k; q && !f.tech[q]; q = TECH[q].q) l.unshift(q); return l; };
// 부족이 커질수록 여러 가지를 한꺼번에 연구한다. 나란히 하면 저마다는 조금 느려도 모두 합치면 더 빠르다
const LABS = [0, 30, 70, 130], labMax = W => LABS.filter(n => mineP(W).length >= n).length || 1, labNext = W => LABS.find(n => n > mineP(W).length), labOf = (W, k) => (W.ch.rs || []).find(z => z.k === k), labLeft = W => Object.keys(TECH).filter(k => !meF(W).tech[k] && !labOf(W, k)).length;
function labAdd(W, k) { const H = W.ch, f = meF(W); H.rv = H.rv || {}; H.rs.push({ k, v: H.rv[k] || 0, c: COST[Math.min(COST.length - 1, nTech(f) + H.rs.length)] || 1800 }); delete H.rv[k]; H.idle = 0; }
function labFill(W) { // 빈 자리를 차례표에서 채운다. 하루 넘게 비면 학자들이 알아서 고른다
  const H = W.ch, f = meF(W); H.rs = (H.rs || (f.next ? [{ k: f.next, v: 0, c: COST[nTech(f)] || 1800 }] : [])).filter(z => !f.tech[z.k]); H.plan = (H.plan || []).filter(k => !f.tech[k] && !labOf(W, k)); const m = labMax(W); let k; while (H.rs.length < m && (k = H.plan.find(k => !TECH[k].q || f.tech[TECH[k].q]))) { H.plan = H.plan.filter(q => q !== k); labAdd(W, k); }
  if (H.rs.length < m && labLeft(W)) { H.idle = H.idle || W.t; if (W.t < 30 || (H.auto ?? 1) > 1 || W.t - H.idle >= DAY) { CHIEF.raw = 1; f.next = null; chooseTech(W, f); CHIEF.raw = 0; if (f.next && !labOf(W, f.next)) labAdd(W, f.next); } } else H.idle = 0; f.next = H.rs[0] ? H.rs[0].k : null; }
function labs(W) { const H = W.ch, f = meF(W); labFill(W); const n = H.rs.length; if (!n) return; const g = f.sci * (1 + .5 * (n - 1)) / n; f.sci = 0; for (const z of H.rs.slice()) { z.v += g; if (z.v < z.c) continue; H.rs = H.rs.filter(q => q !== z); f.next = z.k; f.sci = COST[nTech(f)] || 1800; CHIEF.lab = 1; learn(W, f); CHIEF.lab = 0; f.sci = z.v - z.c; } }
function research(W, k) { // 고르면 연구하거나 차례에 넣고, 다시 누르면 뺀다
  const H = W.ch, f = meF(W), z = labOf(W, k); labFill(W); if (z) { H.rs = H.rs.filter(q => q !== z); (H.rv = H.rv || {})[k] = z.v; H.plan = H.plan.filter(q => !pathTo(f, q).includes(k)); H.idle = W.t; f.next = H.rs[0] ? H.rs[0].k : null; return `${TECH[k].n} 연구를 멈췄다. 쌓은 것은 남는다.`; } if (H.plan.includes(k)) { H.plan = H.plan.filter(q => !pathTo(f, q).includes(k)); return `${josa(TECH[k].n, '을', '를')} 차례에서 뺐다.`; } for (const q of pathTo(f, k)) if (!labOf(W, q) && !H.plan.includes(q)) H.plan.push(q); labFill(W); return labOf(W, k) ? '' : H.rs.length >= labMax(W) ? `지금은 한꺼번에 ${labMax(W)}개까지 연구한다. 자리가 나면 이어서 한다.` : ''; }
function hasten(W) { const f = meF(W), c = 20 + 5 * nTech(f); if (!(W.ch.rs || []).length) return '먼저 연구할 것을 고른다.'; if (f.gold < c) return `금이 모자란다. ${c}이 있어야 한다.`; f.gold -= c; f.sci += COST[nTech(f)] * .25; return `금 ${c}을 들여 연구를 앞당겼다.`; }
// ---------- 군대 ----------
const stock_ = (W, k) => myT(W).reduce((n, t) => n + (t[k] || 0), 0);
// ---------- 민심 ----------
const mood_ = W => { const A = adults(W).filter(p => p.id !== W.ch.p), n = Math.max(1, A.length), up = A.filter(p => mindOf(p) >= 58).length, dn = A.filter(p => mindOf(p) < 42).length; return { up, dn, mid: A.length - up - dn, n: A.length, v: Math.round(A.reduce((s, p) => s + mindOf(p), 0) / n) || 62 }; };
const MSAY = { war: '전쟁을 일으켰다', harsh: '까닭 없이 쳐들어갔다', fresh: '새 터로 사람을 보냈다' };
{ const old = sway; sway = function (W, tags, m = 1) { const H = W.ch, a = mood_(W).v, like = {}, hate = {}; for (const p of adults(W)) { if (p.id === H.p) continue; const v = feel(p, tags) * m; if (v > 2) like[p.m || 0] = 1; else if (v < -2) hate[p.m || 0] = 1; } old(W, tags, m); const s = H.lb || MSAY[tags[0]]; H.lb = ''; const L = Object.keys(like).map(Number), D = Object.keys(hate).map(Number); H.last = null; if (s && (L.length || D.length)) { H.last = { t: W.t, s, d: mood_(W).v - a, up: L, dn: D }; (H.ml = H.ml || []).push(H.last); if (H.ml.length > 12) H.ml.shift(); } };
  const ans = answer; answer = function (W, id, i) { const q = W.ch.q.find(q => q.id === id), v = q && view_(W, q); W.ch.lb = v && v.o[i] ? `${v.h.replace(/[?!]$/, '')}: ${v.o[i].n}` : ''; W.ch.last = null; const r = ans(W, id, i); W.ch.lb = ''; W.ch.am = r; return r; }; }
const lastSay = W => { const l = W.ch.last; W.ch.last = null; return l ? [l.up.length && `${l.up.map(m => MIND[m]).slice(0, 2).join(', ')} 사람들이 반긴다.`, l.dn.length && `${l.dn.map(m => MIND[m]).slice(0, 2).join(', ')} 사람들이 싫어한다.`].filter(Boolean).join(' ') : ''; };
// ---------- 마을이 알아서 하는 몫을 줄인다 ----------
{ const posts_ = CHIEF.posts; CHIEF.posts = (W, t, g) => { posts_(W, t, g); portion(W, t, g); };
  CHIEF.full = () => false; CHIEF.busy = (W, k) => !!labOf(W, k); CHIEF.pick = W => { if (CHIEF.raw) return false; labFill(W); return true; };
  const tick_ = CHIEF.tick; CHIEF.tick = W => { tick_(W); if (W.t % 10 === 0 && !W.ch.over && !W.ch.won && capT(W)) labs(W); };
  CHIEF.cull = (W, t, b) => { const g = muster(W, t, 'cull', clamp(Math.round(t._ad * .28), 5, 12), { tx: Math.round(b.x), ty: Math.round(b.y), kill: 0, bk: b.k }); if (g) { t.cull = W.t + YEAR * 5; t.bit = 0; } return true; }; }
