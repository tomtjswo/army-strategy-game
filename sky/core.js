'use strict';
// 하늘섬 박치기: 물리와 규칙. 화면과 무관하며 node에서도 돈다.
const DT = 1 / 90, MAXT = 6, GRIP = 9;
const ALLY = {
  bear: { n: '곰', r: .82, m: 3, hp: 26, atk: 7, pw: 11.5, s: '포효', cd: 3, t: '출발할 때 둘레의 적을 세게 밀어낸다' },
  rabbit: { n: '토끼', r: .52, m: 1, hp: 13, atk: 7, pw: 15.5, s: '폴짝', cd: 2, t: '높이 뛰어 적과 구멍을 넘고, 내려앉으며 둘레를 친다' },
  hedgehog: { n: '고슴도치', r: .56, m: 1.3, hp: 15, atk: 9, pw: 13.5, s: '가시 세우기', cd: 2, t: '이번 턴 닿는 적마다 피해 6을 더 준다' },
  turtle: { n: '거북', r: .7, m: 2.1, hp: 24, atk: 6, pw: 12, s: '팽이 돌기', cd: 2, t: '잘 멈추지 않고, 부딪힐 때마다 더 빨라진다' },
  fox: { n: '여우', r: .56, m: 1.25, hp: 15, atk: 9, pw: 14.5, s: '꿰뚫기', cd: 2, t: '적을 뚫고 지나가며 모두에게 피해를 준다' },
  penguin: { n: '펭귄', r: .62, m: 1.6, hp: 18, atk: 6, pw: 13.5, s: '얼음판', cd: 3, t: '처음 부딪힌 곳을 얼린다. 얼음 위에서는 끝없이 미끄러진다' },
  sheep: { n: '양', r: .68, m: 1.6, hp: 20, atk: 5, pw: 12.5, s: '포근한 털', cd: 3, t: '멈춘 자리 가까운 아군을 7 회복한다' },
  raccoon: { n: '너구리', r: .6, m: 1.4, hp: 15, atk: 6, pw: 13.5, s: '폭죽', cd: 3, t: '처음 부딪힌 곳이 터져 둘레의 적을 날린다' },
};
const FOE = {
  jelly: { n: '말랑이', r: .58, m: 1.25, hp: 13, atk: 5, pw: 12, c: 1, t: '가볍고 잘 밀린다' },
  boar: { n: '뿔돌이', r: .68, m: 2, hp: 19, atk: 8, pw: 15, c: 2, t: '빠르고 아프게 들이받는다. 피하면 제 힘에 떨어진다' },
  golem: { n: '바위덩이', r: .92, m: 4.2, hp: 32, atk: 9, pw: 9.5, c: 2.6, t: '무거워서 좀처럼 밀리지 않는다' },
  bomb: { n: '펑펑이', r: .52, m: .9, hp: 7, atk: 2, pw: 13, c: 1.5, t: '우리에게 닿거나 쓰러지면 터진다. 적도 휘말린다' },
  cactus: { n: '선인장', r: .66, m: 2.8, hp: 17, atk: 6, pw: 17, c: 1.9, still: 1, t: '제자리에서 가시공을 쏜다' },
  seed: { n: '가시공', r: .26, m: .55, hp: 1, atk: 6, pw: 17, c: 0, t: '' },
  king: { n: '왕말랑이', r: 1.45, m: 5, hp: 46, atk: 8, pw: 10, c: 0, boss: 1, t: '쓰러지면 말랑이 셋으로 갈라진다' },
  storm: { n: '먹구름 대왕', r: 1.5, m: 6, hp: 72, atk: 8, pw: 10.5, c: 0, boss: 1, t: '돌진하면서 번개공을 두 갈래로 쏜다. 떨어져도 두 번은 다시 떠오른다' },
};
const AUG = {
  bank: ['쿠션샷', '바위나 버섯에 튕긴 아군은 그 턴 피해 두 배'],
  relay: ['이어달리기', '아군에게 받힌 아군은 1.6배로 튕겨 나간다'],
  rope: ['구명줄', '싸움마다 떨어지는 아군을 두 번까지 섬으로 끌어올린다'],
  thorn: ['뿌리내리기', '버티는 아군에게 부딪힌 적이 그 힘만큼 다친다'],
  cliff: ['벼랑 끝 승부', '섬 가장자리에 있는 적을 1.8배로 밀어낸다'],
  calm: ['숨 고르기', '버틴 아군은 체력 6을 회복한다'],
  cool: ['넘치는 기운', '모든 스킬이 한 턴 빨리 돌아온다'],
  feast: ['하늘의 배웅', '적을 섬 밖으로 떨어뜨리면 가장 다친 아군이 9 회복한다'],
  snow: ['눈덩이', '멀리 달려가 부딪힐수록 세다 (최대 피해 +120%)'],
  sight: ['멀리 보기', '미리보기가 두 배로 길어진다'],
  heavy: ['든든한 아침', '모든 아군이 50% 무거워진다'],
  feather: ['깃털 걸음', '모든 아군의 힘 +28%, 대신 10% 가벼워진다'],
  glass: ['유리 대포', '주는 피해 +70%, 받는 피해 +30%'],
  wall: ['가시 울타리', '바위나 버섯에 부딪힌 적이 7 다친다'],
  domino: ['도미노', '적끼리 부딪히면 둘 다 6 다친다'],
  ambush: ['기습', '싸움의 첫 턴에 주는 피해 두 배'],
  lone: ['배수진', '아군이 둘 이하로 남으면 피해와 무게 1.8배'],
};
const BIOME = { spring: '풀꽃섬', maple: '단풍섬', snow: '눈꽃섬', night: '버섯섬', storm: '폭풍섬' };
function rnd(o) { let t = o.seed = (o.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const ri = (o, n) => Math.floor(rnd(o) * n), pick = (o, a) => a[ri(o, a.length)];
function shuffle(o, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(o, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const has = (b, k) => b.augs.includes(k);

// ---------- 섬 ----------
function rim(b, th, scale) { let v = 1; for (const [k, a, p] of b.shape.w) v += a * Math.cos(k * th + p); return b.shape.R * (scale || b.scale) * v; }
function inside(b, x, y, pad = 0) {
  if (Math.hypot(x, y) > rim(b, Math.atan2(y, x)) - pad) return false;
  for (const h of b.holes) if (Math.hypot(x - h.x, y - h.y) < h.r + pad) return false;
  return true;
}
const cloneB = b => ({ ...b, ps: b.ps.map(p => ({ ...p })), zones: b.zones.map(z => ({ ...z })), objs: b.objs, ev: null });

// ---------- 한 턴의 물리 ----------
function launch(b) {
  const S = { t: 0, hit: {}, done: false };
  for (const p of b.ps.slice()) {
    p.vx = p.vy = 0; p.air = 0; p.fx = null; p.run = 0; p.bank = 0; p.first = 0; p.brace = false;
    const o = p.ord; if (!o) continue;
    if (o.brace) { p.brace = true; continue; }
    const v = p.pw * o.p * (p.side === 0 && has(b, 'feather') ? 1.28 : 1), vx = Math.cos(o.a) * v, vy = Math.sin(o.a) * v;
    if (o.skill && !p.cd) { p.fx = p.type; p.cd = p.maxcd - (has(b, 'cool') ? 1 : 0) + 1; }
    const shots = p.type === 'cactus' ? [0] : p.type === 'storm' ? [-.55, .55] : [];
    for (const d of shots) {
      const a = o.a + d + (p.type === 'storm' ? Math.PI * .5 * Math.sign(d) * .35 : 0), f = FOE.seed;
      b.ps.push({ id: b.nid++, side: 1, type: 'seed', x: p.x + Math.cos(a) * (p.r + .32), y: p.y + Math.sin(a) * (p.r + .32), vx: Math.cos(a) * f.pw * o.p, vy: Math.sin(a) * f.pw * o.p, r: f.r, m: f.m, hp: 1, max: 1, atk: p.type === 'storm' ? 5 : p.atk, pw: f.pw, air: 0, run: 0, ord: null, cd: 0, maxcd: 0, owner: p.id });
      emit(b, { t: 'shoot', id: p.id });
    }
    if (p.type !== 'cactus') { p.vx = vx; p.vy = vy; }
    if (p.fx === 'rabbit') p.air = .2 + .45 * o.p;
    if (p.fx === 'bear') { emit(b, { t: 'roar', x: p.x, y: p.y }); blast(b, p, p.x, p.y, 3.4, 8.5, 2, p); }
  }
  return S;
}
const emit = (b, e) => { if (b.ev) b.ev.push(e); };
function blast(b, src, x, y, R, force, dmg, skip, all) {
  for (const q of b.ps.slice()) {
    if (q === skip || q.out || q.air > 0 || (!all && q.side === src.side)) continue;
    const dx = q.x - x, dy = q.y - y, d = Math.hypot(dx, dy) || .01; if (d > R + q.r) continue;
    const k = force * (1.15 - .6 * d / (R + q.r)) / Math.sqrt(q.m * (q.brace ? 3 : 1)) * 1.25;
    q.vx += dx / d * k; q.vy += dy / d * k; harm(b, q, dmg, src);
  }
}
function harm(b, q, d, src) {
  if (q.out || d <= 0) return;
  if (q.brace) d *= .5;
  if (q.side === 0 && has(b, 'glass')) d *= 1.3;
  if (src && src.side === 0 && q.side === 1) { if (has(b, 'glass')) d *= 1.7; if (has(b, 'ambush') && b.turn === 1) d *= 2; }
  d = Math.max(1, Math.round(d)); q.hp -= d; if (q.side === 0) b.hurt += d;
  emit(b, { t: 'hurt', id: q.id, d, hp: Math.max(0, q.hp), x: q.x, y: q.y });
  if (q.hp <= 0) leave(b, q, 'ko', src);
}
function leave(b, q, how, src) {
  if (q.out) return;
  if (how === 'fall') {
    if (q.side === 0 && has(b, 'rope') && b.roped < 2) { b.roped++; return back(b, q); }
    if (q.type === 'storm' && (q.lives || 0) < 2) { q.lives = (q.lives || 0) + 1; harm(b, q, 14); if (!q.out) back(b, q); return; }
    if (q.side === 1 && q.type !== 'seed' && has(b, 'feast')) heal(b, b.ps.filter(p => p.side === 0 && !p.out).sort((a, c) => a.hp / a.max - c.hp / c.max)[0], 9);
  }
  q.out = how; emit(b, { t: how, id: q.id, x: q.x, y: q.y, vx: q.vx, vy: q.vy });
  if (q.type === 'bomb' && how === 'ko') boom(b, q);
  if (q.type === 'king') for (let i = 0; i < 3; i++) { const a = i * 2.1 + .5, n = how === 'fall' ? .55 : 1, l = Math.hypot(q.x, q.y) || 1; const k = how === 'fall' ? Math.max(0, l - 2.5) / l * n : 1; addFoe(b, 'jelly', q.x * k + Math.cos(a) * 1.1, q.y * k + Math.sin(a) * 1.1); }
}
function back(b, q) { const l = Math.hypot(q.x, q.y) || 1, a = Math.atan2(q.y, q.x); let R = rim(b, a) * .72, n = 0; while (!inside(b, Math.cos(a) * R, Math.sin(a) * R, .4) && n++ < 20) R *= .93; q.x = Math.cos(a) * R; q.y = Math.sin(a) * R; q.vx = q.vy = 0; emit(b, { t: 'rescue', id: q.id, x: q.x, y: q.y }); }
function heal(b, p, n) { if (!p || p.out) return; const d = Math.min(n, p.max - p.hp); if (d > 0) { p.hp += d; emit(b, { t: 'heal', id: p.id, d, hp: p.hp }); } }
function boom(b, q) { if (q.boomed) return; q.boomed = 1; emit(b, { t: 'boom', x: q.x, y: q.y, r: 2.5 }); blast(b, { side: -1 }, q.x, q.y, 2.5, 10, 7, q, true); if (!q.out) { q.hp = 0; leave(b, q, 'ko'); } }
function power(b, p, s) { // s: 상대 쪽으로 달려든 속도
  let d = p.atk * s / 10;
  if (p.side === 0) {
    if (has(b, 'bank') && p.bank) d *= 2;
    if (has(b, 'snow')) d *= 1 + Math.min(1.2, p.run * .2);
    if (has(b, 'lone') && alone(b, p)) d *= 1.8;
  }
  return d;
}
const alone = b => b.ps.filter(q => q.side === 0 && !q.out).length <= 2;
const mass = (b, p) => p.m * (p.brace ? 3 : 1) * (p.side === 0 ? (has(b, 'heavy') ? 1.5 : 1) * (has(b, 'feather') ? .9 : 1) * (has(b, 'lone') && alone(b, p) ? 1.8 : 1) : 1);
function touch(b, S, p, q) { // 처음 부딪힐 때 터지는 스킬
  for (const [a, o] of [[p, q], [q, p]]) {
    if (a.side === o.side) continue;
    if (a.type === 'bomb' && o.side === 0) boom(b, a);
    if (a.first) continue; if (!a.out) a.first = 1;
    const x = (a.x + o.x) / 2, y = (a.y + o.y) / 2;
    if (a.fx === 'penguin') { b.zones.push({ k: 'ice', x, y, r: 2.5, turns: 3 }); emit(b, { t: 'freeze', x, y, r: 2.5 }); }
    if (a.fx === 'raccoon') { emit(b, { t: 'boom', x, y, r: 2.7 }); blast(b, a, x, y, 2.7, 12, 7, a); }
  }
}
function step(b, S) {
  S.t += DT; let live = false; const ps = b.ps;
  for (const p of ps) {
    if (p.out) continue;
    if (p.air > 0) { p.air -= DT; if (p.air <= 0) { p.air = 0; if (inside(b, p.x, p.y)) { emit(b, { t: 'land', x: p.x, y: p.y }); blast(b, p, p.x, p.y, 1.5, 5, p.atk * .6, p); } } }
    let v = Math.hypot(p.vx, p.vy);
    if (v > 0) {
      let g = GRIP * (p.air > 0 ? .15 : p.fx === 'turtle' ? .45 : 1);
      if (!(p.air > 0)) for (const z of b.zones) if (Math.hypot(p.x - z.x, p.y - z.y) < z.r) { if (z.k === 'ice') g *= .22; else if (z.k === 'mud') g *= 2.4; else { p.vx += Math.cos(z.a) * 34 * DT; p.vy += Math.sin(z.a) * 34 * DT; v = Math.hypot(p.vx, p.vy); } }
      const nv = Math.max(0, v - g * DT); if (v) { p.vx *= nv / v; p.vy *= nv / v; }
      p.x += p.vx * DT; p.y += p.vy * DT; p.run += nv * DT; if (nv > .05) live = true; else p.vx = p.vy = 0;
    }
    if (p.air > 0) { live = true; continue; }
    for (const o of b.objs) {
      if (o.gone) continue; const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || .01, lim = p.r + o.r; if (d >= lim) continue;
      const nx = dx / d, ny = dy / d, vn = p.vx * nx + p.vy * ny; p.x = o.x + nx * lim; p.y = o.y + ny * lim;
      if (vn < 0) {
        const e = o.k === 'bump' ? 1.25 : .75, add = o.k === 'bump' ? 2.5 : 0; p.vx += nx * (-vn * (1 + e) + add); p.vy += ny * (-vn * (1 + e) + add);
        if (vn < -1.2) { p.bank = 1; emit(b, { t: 'tock', k: o.k, x: p.x - nx * p.r, y: p.y - ny * p.r, v: -vn }); if (o.k === 'spike') harm(b, p, 5); if (p.side === 1 && p.type !== 'seed' && has(b, 'wall')) harm(b, p, 7, { side: 0 }); }
      }
    }
  }
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const p = ps[i], q = ps[j]; if (p.out || q.out || p.air > 0 || q.air > 0) continue;
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || .01, lim = p.r + q.r; if (d >= lim) continue;
    if (p.owner === q.id || q.owner === p.id) continue;
    const key = p.id * 1000 + q.id, foe = p.side !== q.side, nx = dx / d, ny = dy / d;
    const sp = p.vx * nx + p.vy * ny, sq = -(q.vx * nx + q.vy * ny), vn = sp + sq;
    const fresh = S.t - (S.hit[key] === undefined ? -9 : S.hit[key]) > .22;
    const thru = foe && (p.fx === 'fox' || q.fx === 'fox');
    const mp = mass(b, p), mq = mass(b, q);
    if (!thru) { const ov = lim - d, t = mp + mq; p.x -= nx * ov * mq / t; p.y -= ny * ov * mq / t; q.x += nx * ov * mp / t; q.y += ny * ov * mp / t; }
    if (vn <= 0) continue;
    if (fresh && vn > 1.2) {
      S.hit[key] = S.t; emit(b, { t: 'clash', x: p.x + nx * p.r, y: p.y + ny * p.r, v: vn, foe });
      if (foe) {
        const dp = sp > 1.5 ? power(b, p, sp) : 0, dq = sq > 1.5 ? power(b, q, sq) : 0;
        if (dp) harm(b, q, dp, p); if (dq) harm(b, p, dq, q);
        for (const [a, o, s] of [[p, q, sq], [q, p, sp]]) { if (a.fx === 'hedgehog') harm(b, o, 6, a); if (a.brace && a.side === 0 && has(b, 'thorn') && s > 1.5) harm(b, o, s * 1.3, a); }
        touch(b, S, p, q);
      } else if (p.side === 1 && has(b, 'domino') && p.type !== 'seed' && q.type !== 'seed') { harm(b, p, 6, { side: 0 }); harm(b, q, 6, { side: 0 }); }
    }
    if (!thru) {
      let J = vn * 1.88 / (1 / mp + 1 / mq), kp = 1, kq = 1;
      if (!foe && p.side === 0 && has(b, 'relay')) { if (sp > sq) kq = 1.6; else kp = 1.6; }
      if (foe && has(b, 'cliff')) { if (p.side === 1 && !inside(b, p.x, p.y, 1.6)) kp = 1.8; if (q.side === 1 && !inside(b, q.x, q.y, 1.6)) kq = 1.8; }
      p.vx -= nx * J / mp * kp; p.vy -= ny * J / mp * kp; q.vx += nx * J / mq * kq; q.vy += ny * J / mq * kq;
      for (const a of [p, q]) if (a.fx === 'turtle' && fresh) { const v = Math.hypot(a.vx, a.vy), w = Math.min(19, v * 1.25 + 2.5); if (v > .1) { a.vx *= w / v; a.vy *= w / v; } }
    }
    if (foe && fresh) for (const a of [p, q]) if (a.type === 'seed' && !a.out) { a.out = 'ko'; emit(b, { t: 'pop', id: a.id, x: a.x, y: a.y }); }
    live = true;
  }
  for (const p of ps.slice()) if (!p.out && !(p.air > 0) && !inside(b, p.x, p.y)) leave(b, p, 'fall');
  if ((!live && !b.ps.some(p => !p.out && (p.vx || p.vy))) || S.t > MAXT) S.done = true;
  return S.done;
}
function settleTurn(b) { // 물리가 끝난 뒤
  for (const p of b.ps) {
    if (p.out) continue;
    if (p.type === 'seed') { p.out = 'ko'; emit(b, { t: 'pop', id: p.id, x: p.x, y: p.y }); continue; }
    if (p.fx === 'sheep') { emit(b, { t: 'wool', x: p.x, y: p.y }); for (const q of b.ps) if (q.side === 0 && !q.out && Math.hypot(q.x - p.x, q.y - p.y) < 3.6) heal(b, q, 7); }
    if (p.brace && p.side === 0 && has(b, 'calm')) heal(b, p, 6);
    if (p.cd) p.cd--;
  }
  b.ps = b.ps.filter(p => !p.out || p.side === 0);
  for (const p of b.ps) { p.vx = p.vy = 0; p.fx = null; p.brace = false; p.ord = null; p.air = 0; }
  b.zones = b.zones.filter(z => !z.turns || --z.turns > 0);
  const us = b.ps.some(p => p.side === 0 && !p.out), them = b.ps.some(p => p.side === 1 && !p.out);
  if (!us) b.phase = 'lost'; else if (!them) b.phase = 'won';
  if (b.phase !== 'play') return;
  if (willCrumble(b)) { // 무너진 땅 위에 있던 것은 떨어진다
    b.scale = nextScale(b); emit(b, { t: 'crumble' });
    b.objs = b.objs.map(o => o.gone || inside(b, o.x, o.y) ? o : { ...o, gone: 1 });
    for (const p of b.ps.slice()) if (!p.out && !inside(b, p.x, p.y)) leave(b, p, 'fall');
    b.ps = b.ps.filter(p => !p.out || p.side === 0);
    if (!b.ps.some(p => p.side === 0 && !p.out)) b.phase = 'lost'; else if (!b.ps.some(p => p.side === 1 && !p.out)) b.phase = 'won';
  }
  b.turn++;
}
const CRUMBLE = 4, willCrumble = b => b.turn >= CRUMBLE && b.scale > .2, nextScale = b => b.scale * .89;
function runTurn(b) { const S = launch(b); while (!step(b, S)); settleTurn(b); return S; }

// ---------- 적의 생각: 혼자 움직였을 때를 그려 보고 고른다. 결과는 화살표로 미리 보인다 ----------
function planFoes(b) {
  const noise = Math.max(1.5, 9 - b.layer * 1.1);
  for (const f of b.ps) {
    if (f.side !== 1 || f.out) continue; let best = null;
    for (const t of b.ps) {
      if (t.side !== 0 || t.out) continue; const a0 = Math.atan2(t.y - f.y, t.x - f.x);
      for (const da of [0, .16, -.16]) for (const p of FOE[f.type].still ? [1] : [1, .72]) {
        const a = a0 + da * (1 + rnd(b) * .5), c = cloneB(b); for (const q of c.ps) q.ord = null; const me = c.ps.find(q => q.id === f.id); me.ord = { a, p };
        const before = c.ps.reduce((s, q) => s + (q.side === 0 && !q.out ? q.hp : 0), 0); const S = launch(c); while (!step(c, S) && S.t < 2.6);
        let s = rnd(b) * noise; for (const q of c.ps) { if (q.side === 0 && q.out && !b.ps.find(o => o.id === q.id).out) s += 12; if (q.side === 1 && q.out && q.type !== 'seed') s -= q.id === f.id ? (f.type === 'bomb' ? 0 : 22) : 7; }
        s += before - c.ps.reduce((n, q) => n + (q.side === 0 && !q.out ? q.hp : 0), 0);
        if (!best || s > best.s) best = { s, a, p };
      }
    }
    f.ord = best ? { a: best.a, p: best.p } : null;
  }
}
// 앞일 미리보기: see초까지 각자의 길
function foresee(b, see) {
  const c = cloneB(b); c.ev = []; const paths = {}, S = launch(c); let n = 0;
  for (const p of c.ps) paths[p.id] = [[p.x, p.y]];
  while (S.t < see && !S.done) { step(c, S); if (++n % 4 === 0) for (const p of c.ps) if (!p.out) (paths[p.id] = paths[p.id] || [[p.x, p.y]]).push([p.x, p.y]); }
  return { paths, ev: c.ev, c };
}
const seeFor = b => has(b, 'sight') ? 2.2 : 1.05;

// ---------- 싸움터 만들기 ----------
const BUD = [2.3, 4.4, 5.4, 6.4, 1.2, 7.4, 8.4, 9.4, 2];
const TUNE = (typeof process !== 'undefined' && +process.env.TUNE) || 1;
function addFoe(b, type, x, y) { const f = FOE[type], k = (1 + b.layer * .07) * (b.elite && !f.boss ? 1.15 : 1), hp = Math.round(f.hp * k * (f.boss ? 1 : 1)); const p = { id: b.nid++, side: 1, type, x, y, vx: 0, vy: 0, r: f.r, m: f.m, hp, max: hp, atk: f.atk * (1 + b.layer * .035), pw: f.pw, air: 0, run: 0, cd: 0, maxcd: 0, ord: null }; b.ps.push(p); return p; }
function genBattle(seed, layer, type) {
  const o = { seed }, boss = type === 'boss' ? (layer < 6 ? 'king' : 'storm') : null, elite = type === 'elite';
  const biome = boss === 'storm' ? 'storm' : pick(o, ['spring', 'maple', 'snow', 'night']);
  const form = boss || !layer ? 'round' : pick(o, ['round', 'bean', 'tri', 'star', 'ring']), ph = rnd(o) * 6.28;
  const w = { round: [[3, .04, ph]], bean: [[2, .1, ph], [3, .09, 1]], tri: [[3, .16, ph]], star: [[5, .11, ph], [2, .05, 2]], ring: [[4, .05, ph]] }[form].concat([[2, .13, Math.PI]]); // 폰 화면에 맞게 앞뒤로 길다
  const b = { seed: o.seed, layer, elite, type, biome, form, shape: { R: boss ? 8.4 : 7.3 + rnd(o) * .6, w }, scale: 1, holes: form === 'ring' ? [{ x: 0, y: 0, r: 1.7 }] : [], objs: [], zones: [], ps: [], nid: 1, turn: 1, augs: [], phase: 'play', hurt: 0, roped: 0, ev: null };
  const place = (r, x0, x1, y0, y1, gap) => { for (let i = 0; i < 300; i++) { const x = x0 + rnd(b) * (x1 - x0), y = y0 + rnd(b) * (y1 - y0); if (inside(b, x, y, r + (i < 200 ? .7 : .2)) && [...b.objs, ...b.ps].every(q => Math.hypot(q.x - x, q.y - y) > q.r + r + (i < 200 ? gap : .1)) && b.zones.every(z => Math.hypot(z.x - x, z.y - y) > (gap > 1 ? z.r + r : 0))) return { x, y }; } return null; };
  const kinds = { spring: ['bump', 'rock', 'boost'], maple: ['rock', 'boost', 'mud', 'bump'], snow: ['ice', 'ice', 'rock', 'bump'], night: ['bump', 'bump', 'mud', 'spike'], storm: ['spike', 'boost', 'ice'] }[biome];
  for (let i = 0, n = 3 + ri(o, 3); i < n; i++) {
    const k = kinds[i % kinds.length], zone = ['ice', 'mud', 'boost'].includes(k), r = zone ? (k === 'boost' ? .95 : 1.5 + rnd(b) * .5) : .5 + rnd(b) * .2, s = place(r, -6, 6, -4.5, 4.5, 1.3); if (!s) continue;
    if (zone) b.zones.push({ k, ...s, r, a: rnd(b) * 6.28 }); else b.objs.push({ k, ...s, r });
  }
  b.seed = b.seed | 0;
  let money = BUD[layer] * TUNE * (elite ? 1.3 : 1); const pool = layer < 1 ? ['jelly', 'boar'] : layer < 2 ? ['jelly', 'boar', 'bomb'] : ['jelly', 'boar', 'bomb', 'golem', 'cactus'], list = boss ? [boss] : [];
  if (elite) { list.push('golem'); money -= 2.6; }
  while (money >= .9 && list.length < 8) { const c = pool.filter(t => FOE[t].c <= money + .2); if (!c.length) break; const t = pick(b, c); list.push(t); money -= FOE[t].c; }
  for (const t of list) { const s = t === boss ? { x: 0, y: -3.6 } : place(FOE[t].r, -7, 7, -8, -1.4, .35) || place(FOE[t].r, -7, 7, -7, 2, .1); if (s) { if (t === boss) b.objs = b.objs.filter(q => Math.hypot(q.x - s.x, q.y - s.y) > q.r + 2); addFoe(b, t, s.x, s.y); } }
  return b;
}
function enter(run, b0) {
  const b = cloneB(b0); b.augs = run.augs.slice(); const n = run.team.length;
  run.team.forEach((m, i) => {
    const A = ALLY[m.type]; let x = (i - (n - 1) / 2) * 1.9, y = 4.1, t = 0;
    while (t++ < 200 && (!inside(b, x, y, m.r || A.r + .5) || b.objs.some(q => Math.hypot(q.x - x, q.y - y) < q.r + A.r + .15) || b.ps.some(q => Math.hypot(q.x - x, q.y - y) < q.r + A.r + .2))) { x = (rnd(b) - .5) * 9; y = 1 + rnd(b) * 5; }
    b.ps.push({ id: b.nid++, side: 0, slot: i, type: m.type, x, y, vx: 0, vy: 0, r: A.r, m: A.m, hp: m.hp, max: m.max, atk: m.atk, pw: m.pw, air: 0, run: 0, cd: 0, maxcd: A.cd, ord: null });
  });
  planFoes(b); run.battle = b; run.screen = 'battle'; return b;
}

// ---------- 원정 ----------
const LAYERS = 9;
const recruit = t => ({ type: t, hp: ALLY[t].hp, max: ALLY[t].hp, atk: ALLY[t].atk, pw: ALLY[t].pw });
const NODE = { battle: '싸움', elite: '강적', rest: '쉼터', join: '새 친구', event: '수상한 섬', boss: '두목' };
function newRun(seed, types) {
  const run = { v: 2, seed, layer: 0, node: null, team: types.map(recruit), augs: [], screen: 'aug', battle: null, map: null, falls: 0, kills: 0 };
  run.map = makeMap(run); run.offer = offerAug(run); run.why = '떠나기 전에 증강을 하나 고르세요'; return run;
}
function makeMap(o) {
  const map = [];
  for (let l = 0; l < LAYERS; l++) {
    const one = l === 0 || l === 4 || l === 8, row = [];
    let types = one ? [l ? 'boss' : 'battle'] : shuffle(o, ['battle', rnd(o) < .75 ? 'elite' : 'battle', pick(o, l === 1 ? ['join', 'join', 'event'] : l === 3 || l === 7 ? ['rest'] : ['join', 'event', 'rest', 'join'])]);
    types.forEach((type, i) => { const n = { l, i, type, x: one ? 0 : i - 1, to: [] }; if (['battle', 'elite', 'boss'].includes(type)) n.b = genBattle(Math.floor(rnd(o) * 2 ** 31), l, type); row.push(n); });
    map.push(row);
  }
  for (let l = 0; l < LAYERS - 1; l++) for (const n of map[l]) n.to = map[l + 1].length === 1 ? [0] : map[l].length === 1 ? [0, 1, 2] : [0, 1, 2].filter(j => j === n.i || (Math.abs(j - n.i) === 1 && rnd(o) < .6));
  return map;
}
const nextNodes = run => run.node === null ? [run.map[0][0]] : run.map[run.layer][run.node].to.map(i => run.map[run.layer + 1][i]);
const offerAug = run => shuffle(run, Object.keys(AUG).filter(k => !run.augs.includes(k))).slice(0, 3);
function go(run, n) {
  run.layer = n.l; run.node = n.i;
  if (n.b) return enter(run, n.b);
  if (n.type === 'join') run.offer = shuffle(run, Object.keys(ALLY).filter(t => !run.team.some(m => m.type === t))).slice(0, 2);
  if (n.type === 'event') run.event = pick(run, Object.keys(EVENT));
  run.screen = n.type;
}
const hurtAll = (run, k) => run.team.forEach(m => m.hp = Math.max(1, Math.round(m.hp - m.max * k))), healAll = (run, k) => run.team.forEach(m => m.hp = Math.min(m.max, Math.round(m.hp + m.max * k)));
const toAug = (run, why) => { run.offer = offerAug(run); run.why = why; run.screen = 'aug'; };
const EVENT = {
  well: { n: '속삭이는 우물', t: '우물이 말한다. "피를 조금 주면 힘을 주지."', o: [['모두 체력 30%를 잃고 증강을 얻는다', r => { hurtAll(r, .3); toAug(r, '우물의 선물'); }], ['물만 마신다. 모두 20% 회복', r => healAll(r, .2)]] },
  statue: { n: '잠든 석상', t: '석상 앞에 무거운 돌과 가벼운 깃털이 놓여 있다.', o: [['돌을 먹는다. 모두 최대 체력 +5, 힘 −0.5', r => r.team.forEach(m => { m.max += 5; m.hp += 5; m.pw -= .5; })], ['깃털을 꽂는다. 모두 힘 +1, 최대 체력 −2', r => r.team.forEach(m => { m.pw += 1; m.max -= 2; m.hp = Math.min(m.hp, m.max); })]] },
  trade: { n: '떠돌이 장수', t: '"증강 하나를 주면 다른 것 셋 가운데 고르게 해 주지. 훈련도 시켜 줄까?"', o: [['마지막 증강을 바꾼다', r => { if (r.augs.length) { const k = r.augs.pop(); toAug(r, '새 증강을 고르세요'); r.offer = r.offer.map(q => q === k ? Object.keys(AUG).find(z => z !== k && !r.augs.includes(z) && !r.offer.includes(z)) : q); } }], ['훈련을 받는다. 모두 공격 +1', r => r.team.forEach(m => m.atk += 1)]] },
};
function afterStop(run) { if (run.screen !== 'aug') run.screen = 'map'; }
function chooseEvent(run, i) { const s = run.screen; EVENT[run.event].o[i][1](run); if (run.screen === s) run.screen = 'map'; }
function rest(run, what, i) { if (what === 'heal') healAll(run, .5); else { const m = run.team[i]; m.atk += 2; m.max += 4; m.hp += 4; } run.screen = 'map'; }
function join(run, t, out) { if (t) { if (run.team.length >= 4) run.team.splice(out, 1); const m = recruit(t), k = run.layer; m.max += k; m.hp += k; m.atk += Math.floor(k / 3); run.team.push(m); } else healAll(run, .25); run.screen = 'map'; }
function perk(run) { // 싸움 뒤 훈련 카드 셋
  const o = [], t = shuffle(run, run.team.map((_, i) => i)), kind = shuffle(run, ['atk', 'pw', 'max', 'all']);
  for (let i = 0; i < 3; i++) o.push({ k: kind[i], i: t[i % t.length] }); return o;
}
const PERK = { atk: ['공격 +2', m => { m.atk += 2; }], pw: ['힘 +1.2, 더 멀리 튕긴다', m => { m.pw += 1.2; }], max: ['최대 체력 +6', m => { m.max += 6; m.hp += 6; }] };
function takePerk(run, c) { if (c.k === 'all') healAll(run, .25); else PERK[c.k][1](run.team[c.i]); run.screen = 'map'; run.offer = null; }
const FIRSTHEAL = .2;
function finish(run) {
  const b = run.battle; run.battle = null;
  if (b.phase === 'lost') { run.screen = 'over'; run.lostAt = { layer: b.layer, biome: b.biome, turn: b.turn }; return; }
  run.hurtList = [];
  run.team.forEach((m, i) => { const p = b.ps.find(q => q.side === 0 && q.slot === i); if (p && !p.out) m.hp = Math.min(m.max, Math.round(p.hp + m.max * FIRSTHEAL)); else { m.max = Math.max(6, Math.round(m.max * .85)); m.hp = Math.max(1, Math.round(m.max * .4)); m.scar = (m.scar || 0) + 1; run.falls++; run.hurtList.push(m.type); } });
  if (b.layer === LAYERS - 1) { run.screen = 'clear'; return; }
  if (b.type !== 'battle') { if (b.type === 'boss') healAll(run, .4); toAug(run, b.type === 'boss' ? '두목을 쓰러뜨렸다! 증강을 고르세요' : '강적을 이겼다! 증강을 고르세요'); }
  else { run.offer = perk(run); run.screen = 'perk'; }
}
function takeAug(run, k) { if (!run.offer.includes(k)) return; run.augs.push(k); run.offer = null; run.screen = 'map'; }
if (typeof module !== 'undefined') module.exports = { ALLY, FOE, AUG, rnd, cloneB, launch, step, settleTurn, runTurn, planFoes, newRun, nextNodes, go, finish, takeAug, takePerk, rest, join, chooseEvent, genBattle, inside, rim, LAYERS, foresee, shuffle };
