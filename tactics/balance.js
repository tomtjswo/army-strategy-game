// 자동 플레이로 난이도를 잰다: node tactics/balance.js 판수
'use strict';
const E = require('./engine.js');
function value(b) {
  const c = E.forecast(b);
  if (c.phase === 'lost') return -1e4; let v = c.phase === 'won' ? 400 : 0;
  v += c.fire * 30;
  for (const e of c.es) {
    if (e.side === 'a') v += 30 + e.hp * 9 + e.sk * 6 - e.y * .2;
    if (e.side === 'e') v -= 9 + e.hp * (E.ENEMIES[e.type].boss ? 9 : 4) + E.ENEMIES[e.type].c * 4;
  }
  return v;
}
const st = {}, SLOP = +process.env.SLOP || 0, N = { seed: 5 }; // SLOP: 사람처럼 판단이 흔들리는 정도
const look = b => value(b) + (E.rnd(N) + E.rnd(N) - 1) * SLOP;
const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
function best(b, id) {
  let top = { v: look(b), b };
  const u0 = E.byId(b, id); if (!u0) return top;
  for (const p of E.reach(b, u0, E.moveOf(b, u0))) {
    const m = E.clone(b), u = E.byId(m, id); if (p.x !== u.x || p.y !== u.y) E.doMove(m, u, p.x, p.y);
    const v = look(m); if (v > top.v) top = { v, b: m };
    for (const k of [0, 1]) for (const t of E.targets(m, u, k)) { const c = E.clone(m); E.perform(c, E.byId(c, id), k, t.x, t.y); const w = look(c); if (w > top.v) top = { v: w, b: c }; }
  }
  return top;
}
function play(seed) {
  const r = { seed: seed * 7919 }, types = Object.keys(E.UNITS).sort(() => E.rnd(r) - .5).slice(0, 3), run = E.newRun(seed, types);
  for (let g = 0; g < 200; g++) {
    if (run.screen === 'route') { E.enter(run, run.routes[run.routes.length > 1 && run.fire >= 6 && run.team.length === 3 ? Math.floor(E.rnd(r) * 2) : 0]); E.begin(run.battle); }
    else if (run.screen === 'battle') {
      let b = run.battle, t = 0;
      while (b.phase === 'play' && t++ < 40) {
        let top = null; for (const o of perms(b.es.filter(e => e.side === 'a').map(e => e.id)).filter((_, i) => !SLOP || !i)) { let c = b; for (const id of o) { if (c.phase !== 'play') break; c = best(c, id).b; } const v = value(c); if (!top || v > top.v) top = { v, c }; }
        b = E.clone(top.c); E.endTurn(b);
      }
      if (b.phase === 'play') return { stage: run.stage, types, stuck: 1 };
      const S = st[run.stage] = st[run.stage] || { n: 0, turn: 0, kills: 0, lost: 0, took: 0 }; S.n++; S.turn += b.turn; S.kills += b.kills; S.lost += b.lost; S.took += b.took; S.fire = (S.fire || 0) + b.fire;
      run.battle = b; E.finish(run);
    } else if (run.screen === 'aug') { E.takeAug(run, run.offer[0]); if (process.env.NOAUG) run.augs = []; }
    else if (run.screen === 'camp') {
      const hurt = run.team.reduce((s, m) => s + m.max - m.hp, 0);
      if (run.team.length < 3) E.camp(run, 'recruit', run.recruits[0]); else if (hurt >= 3) E.camp(run, 'rest'); else if (run.fire < 6) E.camp(run, 'fire');
      else { const i = run.team.findIndex(m => !m.dmg); i >= 0 ? E.camp(run, 'train', i, 'dmg') : E.camp(run, 'train', 0, 'max'); }
    } else return { stage: run.stage, win: run.screen === 'clear', fire: run.fire, types };
  }
}
const n = +process.argv[2] || 30, off = +process.argv[3] || 0, out = [], T = Date.now();
for (let i = 1; i <= n; i++) out.push(play(i + off));
const h = {}; for (const o of out) { const k = o.stuck ? 'stuck' + o.stage : o.win ? '완주' : o.stage + '판에서 짐'; h[k] = (h[k] || 0) + 1; }
const by = {}; for (const o of out) for (const t of o.types) { by[t] = by[t] || [0, 0]; by[t][0]++; if (o.win) by[t][1]++; }
console.log(h, by, ((Date.now() - T) / n / 1000).toFixed(1) + '초/판');

for (const k in st) { const S = st[k]; console.log(k + '판', ['turn', 'kills', 'lost', 'took', 'fire'].map(x => x + ' ' + (S[x] / S.n).toFixed(1)).join('  ')); }
