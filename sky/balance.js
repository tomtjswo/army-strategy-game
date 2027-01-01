// 자동 플레이로 난이도를 잰다: node sky/balance.js 판수 첫씨앗. TRY=한 턴에 그려 보는 수 (많을수록 고수), NOAUG=1
'use strict';
const E = require('./core.js'), TRY = +process.env.TRY || 120, st = {}, aw = {};
const scoreB = (b, me) => { let s = b.phase === 'lost' ? -500 : b.phase === 'won' ? 200 : 0; for (const p of b.ps) { if (p.out) continue; const edge = E.inside(b, p.x, p.y, 1.1) ? 0 : 1; if (p.side === 0) s += 22 + p.hp - edge * 5; else s -= 16 + p.hp - edge * 4; } return s; };
function think(b, o) {
  const us = b.ps.filter(p => p.side === 0 && !p.out), them = b.ps.filter(p => p.side === 1 && !p.out); let best = null;
  for (let i = 0; i < TRY; i++) {
    const ords = us.map((p, k) => { if (best && i > TRY * .5 && E.rnd(o) < .6) { const q = best.ords[k]; return q.brace ? q : { ...q, a: q.a + (E.rnd(o) - .5) * .2 }; } if (E.rnd(o) < .12) return { brace: 1 }; const t = them[Math.floor(E.rnd(o) * them.length)]; return { a: Math.atan2(t.y - p.y, t.x - p.x) + (E.rnd(o) - .5) * .7, p: E.rnd(o) < .6 ? 1 : .4 + E.rnd(o) * .6, skill: !p.cd && E.rnd(o) < .6 }; });
    const c = E.cloneB(b); us.forEach((p, k) => c.ps.find(q => q.id === p.id).ord = ords[k]); E.runTurn(c); const s = scoreB(c); if (!best || s > best.s) best = { s, ords };
  }
  us.forEach((p, k) => p.ord = best.ords[k]);
}
function play(seed) {
  const o = { seed: seed * 101 + 7 }, types = E.shuffle(o, Object.keys(E.ALLY)).slice(0, 3), run = E.newRun(seed * 31, types);
  for (let g = 0; g < 60; g++) {
    if (run.screen === 'aug') { E.takeAug(run, run.offer[Math.floor(E.rnd(o) * run.offer.length)]); if (process.env.NOAUG) run.augs = []; }
    else if (run.screen === 'perk') E.takePerk(run, run.offer[0]);
    else if (run.screen === 'rest') E.rest(run, run.team.some(m => m.hp < m.max * .6) ? 'heal' : 'train', 0);
    else if (run.screen === 'join') run.team.length < 4 ? E.join(run, run.offer[0]) : E.join(run);
    else if (run.screen === 'event') E.chooseEvent(run, Math.floor(E.rnd(o) * 2));
    else if (run.screen === 'map') { const n = E.nextNodes(run), low = run.team.reduce((s, m) => s + m.hp / m.max, 0) / run.team.length < .6; E.go(run, n.find(x => x.type === 'join' && run.team.length < 4) || (low && n.find(x => x.type === 'rest')) || (!low && n.find(x => x.type === 'elite')) || n[Math.floor(E.rnd(o) * n.length)]); }
    else if (run.screen === 'battle') {
      const b = run.battle, k = b.layer + b.type[0], S = st[k] = st[k] || { n: 0, turn: 0, won: 0, out: 0, hurt: 0, foes: 0 }; S.n++; S.foes += b.ps.filter(p => p.side).length;
      let t = 0; while (b.phase === 'play' && t++ < 25) { think(b, o); E.runTurn(b); if (b.phase === 'play') E.planFoes(b); }
      if (b.phase === 'play') { console.log('안 끝남', seed, k); b.phase = 'lost'; }
      S.turn += b.turn; S.won += b.phase === 'won'; S.out += b.ps.filter(p => p.side === 0 && p.out).length; S.hurt += b.hurt; E.finish(run);
    } else { const win = run.screen === 'clear'; for (const a of run.augs) { aw[a] = aw[a] || [0, 0]; aw[a][0]++; aw[a][1] += win; } return { win, l: run.layer, types }; }
  }
}
const n = +process.argv[2] || 20, off = +process.argv[3] || 0, out = [], T = Date.now(), LIM = (+process.env.SEC || 50) * 1000;
for (let i = 1; i <= n && Date.now() - T < LIM; i++) out.push(play(i + off));
const by = {}; for (const r of out) for (const t of r.types) { by[t] = by[t] || [0, 0]; by[t][0]++; by[t][1] += r.win; }
const rows = Object.keys(st).sort().map(k => { const S = st[k]; return `${k} ${S.n}번 이김${(S.won / S.n * 100).toFixed(0)}% 턴${(S.turn / S.n).toFixed(1)} 적${(S.foes / S.n).toFixed(1)} 탈락${(S.out / S.n).toFixed(1)} 피해${(S.hurt / S.n).toFixed(0)}`; });
if (process.env.JSON) console.log(JSON.stringify({ n: out.length, w: out.filter(r => r.win).length, by, aw })); else { console.log(`완주 ${out.filter(r => r.win).length}/${out.length}`, '진 곳', JSON.stringify(out.filter(r => !r.win).reduce((h, r) => (h[r.l] = (h[r.l] || 0) + 1, h), {})), ((Date.now() - T) / out.length / 1000).toFixed(1) + '초/판'); console.log(rows.join('\n')); console.log(JSON.stringify(by)); }
