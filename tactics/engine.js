'use strict';
// 마지막 봉화: 규칙 엔진. 화면과 무관하며 node에서도 돈다.
// 전투에는 운이 없다. 난수는 지도, 적 구성, 적의 동점 선택에만 쓰고 저장에 같이 들어간다.
const W = 7, H = 8, DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]], LAST = 8;

const UNITS = {
  spear: { n: '창병', hp: 3, mv: 3, a: [
    { n: '찌르기', shape: 'line', min: 1, max: 2, d: 2, t: '한 방향 두 칸을 꿰뚫어 피해 2' },
    { n: '돌격', shape: 'charge', d: 3, t: '곧게 달려가 처음 부딪힌 상대에게 피해 3, 한 칸 밀기' }] },
  shield: { n: '방패병', hp: 4, mv: 3, a: [
    { n: '밀치기', shape: 'line', min: 1, max: 1, d: 1, t: '옆 칸 상대에게 피해 1, 한 칸 밀기' },
    { n: '철벽', shape: 'self', t: '나와 옆 칸의 아군, 건물이 이번 턴 피해를 한 번 막는다' }] },
  archer: { n: '궁수', hp: 2, mv: 3, a: [
    { n: '쏘기', shape: 'ray', min: 2, max: 9, d: 2, t: '곧은 줄에서 처음 만나는 상대에게 피해 2. 바로 옆은 못 쏜다' },
    { n: '화살비', shape: 'area', max: 4, d: 1, t: '네 칸 안 한 곳과 그 둘레 네 칸의 적에게 피해 1' }] },
  hook: { n: '갈고리꾼', hp: 3, mv: 3, a: [
    { n: '끌기', shape: 'ray', min: 2, max: 4, d: 1, t: '곧은 줄 네 칸 안의 상대를 내 앞까지 끌고 피해 1' },
    { n: '휘두르기', shape: 'self', d: 1, t: '둘레 네 칸을 피해 1로 치고 두 칸씩 밀기' }] },
  cannon: { n: '포수', hp: 2, mv: 2, a: [
    { n: '포격', shape: 'line', min: 2, max: 4, d: 1, t: '곧은 줄 2~4칸 떨어진 곳에 피해 1, 그 둘레는 바깥으로 밀기. 장애물을 넘는다' },
    { n: '바위 쌓기', shape: 'area', max: 3, t: '세 칸 안 빈 땅에 바위를 세운다' }] },
  mage: { n: '도사', hp: 2, mv: 4, a: [
    { n: '자리 바꿈', shape: 'area', max: 3, d: 1, t: '세 칸 안의 병사나 적과 자리를 바꾼다. 적이면 피해 1' },
    { n: '부적', shape: 'area', max: 4, t: '네 칸 안 적 하나의 이번 공격을 없앤다' }] },
};
const ENEMIES = {
  imp: { n: '잡귀', hp: 3, mv: 3, d: 1, k: 'melee', bw: 11, aw: 6, c: 1, t: '옆 칸을 할퀸다. 집을 먼저 노린다' },
  fox: { n: '불여우', hp: 3, mv: 3, d: 1, k: 'shot', bw: 8, aw: 9, c: 2, t: '곧은 줄로 불을 쏜다. 처음 만나는 것에 맞는다' },
  ogre: { n: '도깨비', hp: 5, mv: 2, d: 2, k: 'melee', push: 1, bw: 8, aw: 9, c: 2, t: '방망이로 치고 한 칸 민다. 물가를 조심할 것' },
  bomb: { n: '폭귀', hp: 1, mv: 3, d: 2, k: 'boom', bw: 10, aw: 8, c: 1.5, t: '터져서 둘레 네 칸에 피해 2. 잡아도 그 자리에서 터진다' },
  statue: { n: '돌장승', hp: 4, mv: 2, d: 2, k: 'melee', armor: 1, bw: 10, aw: 7, c: 3, t: '받는 공격 피해가 1 준다. 부딪힘과 물에는 약하다' },
  drum: { n: '북귀신', hp: 3, mv: 2, d: 0, k: 'none', bw: 0, aw: 0, c: 2, t: '살아 있는 동안 다른 적의 피해가 1 늘어난다' },
  general: { n: '장군귀', hp: 12, mv: 2, d: 2, k: 'cleave', heavy: 1, boss: 1, bw: 9, aw: 9, c: 9, t: '앞 세 칸을 한꺼번에 벤다. 밀리지 않는다' },
  serpent: { n: '이무기', hp: 18, mv: 3, d: 2, k: 'beam', heavy: 1, boss: 1, bw: 9, aw: 9, c: 9, t: '한 줄을 끝까지 꿰뚫어 태운다. 바위만이 막는다. 밀리지 않는다' },
};
const AUGS = {
  crush: ['모난 바위', '적이 부딪힐 때 받는 피해 +1'],
  soft: ['낙법', '우리 병사는 부딪혀도 다치지 않는다'],
  drown: ['물길잡이', '적을 물에 빠뜨리면 그 병사의 기술이 한 번 찬다'],
  ridge: ['높은 자리', '언덕에서 공격하면 피해가 1 더 늘어난다'],
  first: ['선봉', '턴마다 첫 번째로 행동하는 병사의 피해 +1'],
  alone: ['외톨이', '옆 칸에 아군이 없는 병사의 피해 +1'],
  armor: ['누비옷', '싸움마다 병사가 처음 받는 피해를 막는다'],
  wind: ['날랜 발', '모든 병사의 이동 +1'],
  gate: ['길목 차단', '적이 나올 자리를 밟고 막아도 다치지 않는다'],
  feud: ['이간질', '적끼리 때릴 때 피해 +2'],
  again: ['되새김', '모든 병사의 기술 횟수 +1'],
  guts: ['버티기', '싸움마다 병사가 쓰러질 피해를 한 번 체력 1로 버틴다'],
  brink: ['배수진', '체력이 1인 병사의 피해 +2'],
  ghost: ['그림자 걸음', '병사가 적을 지나 걸을 수 있다'],
  mend: ['약초 주머니', '싸움이 시작될 때 모든 병사의 체력 +1'],
};
const KINDS = {
  hill: { n: '고갯길', t: '언덕과 바위가 많다', R: 5, W: 1, F: 3, H: 7, houses: 3 },
  river: { n: '강나루', t: '물이 많다. 밀면 끝이다', R: 2, W: 9, F: 3, H: 2, houses: 3 },
  forest: { n: '솔숲', t: '숲이 피해를 한 번씩 막는다', R: 3, W: 2, F: 12, H: 2, houses: 3 },
  village: { n: '마을', t: '지킬 집이 많다', R: 3, W: 2, F: 4, H: 3, houses: 5 },
};
const BONUS = {
  house: '집과 봉화대를 하나도 다치지 않기',
  kill: '적을 일정 수 이상 잡기',
  safe: '병사가 받은 피해 2 이하',
};

function rnd(o) {
  let t = o.seed = (o.seed + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
const ri = (o, n) => Math.floor(rnd(o) * n);
const pick = (o, a) => a[ri(o, a.length)];
function shuffle(o, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(o, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const tile = (b, x, y) => b.tiles[y * W + x];
const at = (b, x, y) => b.es.find(e => e.x === x && e.y === y);
const byId = (b, id) => b.es.find(e => e.id === id);
const info = e => e.side === 'a' ? UNITS[e.type] : e.side === 'e' ? ENEMIES[e.type] : { n: e.type === 'beacon' ? '봉화대' : '집' };
const has = (b, k) => b.augs.includes(k);
const emit = (b, o) => { b.ev.push(o); };
const dist = (a, c) => Math.abs(a.x - c.x) + Math.abs(a.y - c.y);
function clone(b) {
  return { ...b, tiles: b.tiles.slice(), es: b.es.map(e => ({ ...e, it: e.it && { ...e.it } })), spawns: b.spawns.map(s => ({ ...s })), ev: [] };
}

// ---------- 피해, 밀기 ----------
function hurt(b, e, d, kind) {
  if (d <= 0 || e.hp <= 0) return;
  if (e.side === 'a' && kind === 'bump' && has(b, 'soft')) return;
  if (e.sh) { e.sh = 0; return emit(b, { t: 'block', id: e.id }); }
  if (e.side === 'a' && has(b, 'armor') && !e.used) { e.used = 1; return emit(b, { t: 'block', id: e.id }); }
  if (kind !== 'bump') {
    if (info(e).armor) d--;
    if (d > 0 && tile(b, e.x, e.y) === 'F') { d--; b.tiles[e.y * W + e.x] = '.'; emit(b, { t: 'tile', x: e.x, y: e.y, v: '.' }); }
  }
  if (d <= 0) return emit(b, { t: 'block', id: e.id });
  d = Math.min(d, e.hp);
  if (e.side === 'a' && d >= e.hp && has(b, 'guts') && !e.guts) { e.guts = 1; d = e.hp - 1; if (!d) return emit(b, { t: 'block', id: e.id }); }
  e.hp -= d;
  if (e.side === 'b') { b.fire = Math.max(0, b.fire - d); b.lost += d; }
  if (e.side === 'a') b.took += d;
  emit(b, { t: 'hit', id: e.id, d, hp: e.hp, fire: b.fire });
  if (e.hp <= 0) die(b, e);
}
function die(b, e, how) {
  e.hp = 0; b.es = b.es.filter(o => o !== e);
  emit(b, { t: 'die', id: e.id, how });
  if (e.side === 'e') {
    b.kills++;
    if (how === 'water' && has(b, 'drown')) { const u = byId(b, b.actor); if (u) { u.sk++; emit(b, { t: 'charge', id: u.id }); } }
    if (e.type === 'bomb') {
      emit(b, { t: 'boom', x: e.x, y: e.y });
      for (const o of DIRS.map(([x, y]) => at(b, e.x + x, e.y + y)).filter(Boolean)) hurt(b, o, 2, 'atk');
    }
  }
}
function push(b, e, dx, dy, n) {
  if (e.hp <= 0 || e.side === 'b' || info(e).heavy) return;
  const bump = o => hurt(b, o, o.side === 'e' && has(b, 'crush') ? 2 : 1, 'bump');
  while (n-- > 0 && e.hp > 0) {
    const x = e.x + dx, y = e.y + dy;
    if (!inb(x, y)) return;
    const o = at(b, x, y);
    if (o || tile(b, x, y) === 'R') { emit(b, { t: 'bump', id: e.id, dx, dy }); bump(e); if (o) bump(o); return; }
    e.x = x; e.y = y; emit(b, { t: 'push', id: e.id, x, y });
    if (tile(b, x, y) === 'W') return die(b, e, 'water');
  }
}

// ---------- 우리 병사 ----------
function reach(b, u, mv) {
  const out = new Map([[u.y * W + u.x, 0]]), q = [[u.x, u.y]], ghost = u.side === 'a' && has(b, 'ghost');
  while (q.length) {
    const [x, y] = q.shift(), c = out.get(y * W + x);
    if (c >= mv) continue;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy, k = ny * W + nx;
      if (!inb(nx, ny) || out.has(k) || 'RW'.includes(tile(b, nx, ny))) continue;
      const o = at(b, nx, ny);
      if (o && o.side !== u.side && !(ghost && o.side === 'e')) continue;
      out.set(k, c + 1); q.push([nx, ny]);
    }
  }
  return [...out.keys()].map(k => ({ x: k % W, y: Math.floor(k / W) })).filter(p => { const o = at(b, p.x, p.y); return !o || o === u; });
}
const moveOf = (b, u) => u.mv + (has(b, 'wind') ? 1 : 0);
function power(b, u, d) {
  d += u.dmg || 0;
  if (tile(b, u.x, u.y) === 'H') d += has(b, 'ridge') ? 2 : 1;
  if (has(b, 'first') && !b.acted) d++;
  if (has(b, 'alone') && !b.es.some(o => o !== u && o.side === 'a' && dist(o, u) === 1)) d++;
  if (has(b, 'brink') && u.hp === 1) d += 2;
  return d;
}
function ray(b, u, dx, dy, max) {
  for (let i = 1; i <= max; i++) {
    const x = u.x + dx * i, y = u.y + dy * i;
    if (!inb(x, y) || tile(b, x, y) === 'R') return null;
    const o = at(b, x, y); if (o) return { o, i };
  }
  return null;
}
function candidates(b, u, k) {
  const s = UNITS[u.type].a[k], out = [];
  if (s.shape === 'self') return [{ x: u.x, y: u.y }];
  if (s.shape === 'area') {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const r = dist(u, { x, y }); if (r && r <= s.max) out.push({ x, y }); }
    return out;
  }
  for (const [dx, dy] of DIRS) {
    if (s.shape === 'line') { for (let i = s.min; i <= s.max; i++) if (inb(u.x + dx * i, u.y + dy * i)) out.push({ x: u.x + dx * i, y: u.y + dy * i }); continue; }
    const r = ray(b, u, dx, dy, s.max || 9);
    if (!r || r.i < (s.min || 1)) continue;
    if (s.shape === 'charge') { let wet = 0; for (let i = 1; i < r.i; i++) if (tile(b, u.x + dx * i, u.y + dy * i) === 'W') wet = 1; if (wet) continue; }
    out.push({ x: r.o.x, y: r.o.y });
  }
  return out;
}
function perform(b, u, k, x, y) {
  const key = u.type + k, s = UNITS[u.type].a[k], d = s.d ? power(b, u, s.d) : 0;
  const dx = Math.sign(x - u.x), dy = Math.sign(y - u.y);
  b.actor = u.id;
  emit(b, { t: 'act', id: u.id, x, y, key });
  const o = at(b, x, y);
  switch (key) {
    case 'spear0': for (const t of [1, 2].map(i => at(b, u.x + dx * i, u.y + dy * i)).filter(Boolean)) hurt(b, t, d, 'atk'); break;
    case 'spear1': {
      const nx = o.x - dx, ny = o.y - dy;
      if (nx !== u.x || ny !== u.y) { u.x = nx; u.y = ny; emit(b, { t: 'push', id: u.id, x: nx, y: ny }); }
      hurt(b, o, d, 'atk'); push(b, o, dx, dy, 1); break;
    }
    case 'shield0': if (o) { hurt(b, o, d, 'atk'); push(b, o, dx, dy, 1); } break;
    case 'shield1': for (const t of b.es) if (t.side !== 'e' && dist(t, u) <= 1) { t.sh = 1; emit(b, { t: 'ward', id: t.id }); } break;
    case 'archer0': hurt(b, o, d, 'atk'); break;
    case 'archer1': for (const t of b.es.filter(t => t.side === 'e' && dist(t, { x, y }) <= 1)) hurt(b, t, d, 'atk'); break;
    case 'hook0': { const n = dist(o, u) - 1; hurt(b, o, d, 'atk'); push(b, o, -dx, -dy, n); break; }
    case 'hook1': for (const [ax, ay] of DIRS) { const t = at(b, u.x + ax, u.y + ay); if (t) { hurt(b, t, d, 'atk'); push(b, t, ax, ay, 2); } } break;
    case 'cannon0': {
      const ring = DIRS.map(([ax, ay]) => [at(b, x + ax, y + ay), ax, ay]).filter(r => r[0]);
      if (o) hurt(b, o, d, 'atk');
      for (const [t, ax, ay] of ring) push(b, t, ax, ay, 1); break;
    }
    case 'cannon1': if (!o && tile(b, x, y) !== 'R' && tile(b, x, y) !== 'W') { b.tiles[y * W + x] = 'R'; emit(b, { t: 'tile', x, y, v: 'R' }); } break;
    case 'mage0':
      if (o && o.side !== 'b' && !info(o).heavy) {
        const ux = u.x, uy = u.y; u.x = x; u.y = y; o.x = ux; o.y = uy;
        emit(b, { t: 'swap', id: u.id, x, y, id2: o.id, x2: ux, y2: uy });
        if (o.side === 'e') hurt(b, o, d, 'atk');
      } break;
    case 'mage1': if (o && o.it) { o.it = null; emit(b, { t: 'calm', id: o.id }); } break;
  }
  if (k === 1) u.sk--;
  u.acted = 1; b.acted++; b.actor = 0;
  settle(b);
}
const canAct = (b, u, k) => b.phase === 'play' && u.hp > 0 && !u.acted && (k === 0 || u.sk > 0);
function targets(b, u, k) {
  if (!canAct(b, u, k)) return [];
  return candidates(b, u, k).filter(p => { const c = clone(b); perform(c, byId(c, u.id), k, p.x, p.y); return c.ev.some(e => e.t !== 'act'); });
}
function doMove(b, u, x, y) {
  if (b.phase !== 'play' || u.acted || u.moved) return false;
  if (!reach(b, u, moveOf(b, u)).some(p => p.x === x && p.y === y) || (x === u.x && y === u.y)) return false;
  u.px = u.x; u.py = u.y; u.x = x; u.y = y; u.moved = 1;
  emit(b, { t: 'move', id: u.id, x, y }); return true;
}
function canUndo(b, u) { return b.phase === 'play' && u.moved && !u.acted && !at(b, u.px, u.py) && !'RW'.includes(tile(b, u.px, u.py)); }
function undoMove(b, u) { if (!canUndo(b, u)) return false; u.x = u.px; u.y = u.py; u.moved = 0; emit(b, { t: 'move', id: u.id, x: u.x, y: u.y }); return true; }

// ---------- 적 ----------
function eDmg(b, e) {
  const d = ENEMIES[e.type].d; if (!d) return 0;
  if (e.type === 'bomb') return d;
  return d + (tile(b, e.x, e.y) === 'H' ? 1 : 0) + (b.es.some(o => o.type === 'drum' && o !== e) ? 1 : 0);
}
function intentTiles(b, e, it = e.it) {
  if (!it) return [];
  const k = ENEMIES[e.type].k, out = [], add = (x, y) => { if (inb(x, y)) out.push({ x, y }); };
  if (k === 'melee') add(e.x + it.dx, e.y + it.dy);
  else if (k === 'boom') for (const [x, y] of DIRS) add(e.x + x, e.y + y);
  else if (k === 'cleave') for (const i of [0, -1, 1]) add(e.x + it.dx + it.dy * i, e.y + it.dy + it.dx * i);
  else if (k === 'shot' || k === 'beam') for (let i = 1; i < 9; i++) {
    const x = e.x + it.dx * i, y = e.y + it.dy * i;
    if (!inb(x, y) || tile(b, x, y) === 'R') break;
    add(x, y); if (k === 'shot' && at(b, x, y)) break;
  }
  return out;
}
function strike(b, e) {
  const ts = intentTiles(b, e), it = e.it, d = eDmg(b, e); e.it = null;
  emit(b, { t: 'strike', id: e.id, tiles: ts, dx: it.dx, dy: it.dy, k: ENEMIES[e.type].k });
  if (e.type === 'bomb') return die(b, e);
  for (const o of ts.map(p => at(b, p.x, p.y)).filter(Boolean)) {
    hurt(b, o, d + (o.side === 'e' && has(b, 'feud') ? 2 : 0), 'atk');
    if (ENEMIES[e.type].push) push(b, o, it.dx, it.dy, 1);
  }
}
function field(b, goals) { // 목표까지의 걸음 수 (유닛은 무시)
  const m = new Array(W * H).fill(99), q = [];
  for (const g of goals) { m[g.y * W + g.x] = 0; q.push(g); }
  while (q.length) { const p = q.shift(); for (const [dx, dy] of DIRS) { const x = p.x + dx, y = p.y + dy, k = y * W + x; if (inb(x, y) && !'RW'.includes(tile(b, x, y)) && m[k] === 99) { m[k] = m[p.y * W + p.x] + 1; q.push({ x, y }); } } }
  return m;
}
function plan(b, e, danger) {
  const T = ENEMIES[e.type], foes = b.es.filter(o => o.side === 'a'), prey = b.es.filter(o => o.side !== 'e');
  const near = field(b, prey); let best = null;
  const ox = e.x, oy = e.y;
  for (const p of reach(b, e, T.mv)) {
    e.x = p.x; e.y = p.y; e.it = null;
    let base = rnd(b) * 2.5 - (danger.has(p.y * W + p.x) ? 7 : 0) + (tile(b, p.x, p.y) === 'H' ? 2 : 0);
    if (T.k === 'none') { const r = Math.min(...foes.map(f => dist(f, p)), 9); base += Math.min(r, 5) * 3; if (!best || base > best.s) best = { s: base, ...p, it: null }; continue; }
    base -= near[p.y * W + p.x] * 2;
    if (!best || base > best.s) best = { s: base, ...p, it: null };
    const d = eDmg(b, e);
    for (const [dx, dy] of T.k === 'boom' ? [[0, 0]] : DIRS) {
      let s = 0, any = 0;
      for (const t of intentTiles(b, e, { dx, dy })) {
        const o = at(b, t.x, t.y); if (!o || o === e) continue;
        if (o.side === 'e') { s -= 9; continue; }
        any = 1; const dd = Math.min(d, o.hp);
        s += o.side === 'b' ? T.bw + dd * 2 : T.aw + dd * 2 + (dd >= o.hp ? 4 : 0);
        if (o.type === 'beacon') s += 1;
      }
      if (any && s > 0 && base + s + 8 > best.s) best = { s: base + s + 8, ...p, it: { dx, dy } };
    }
  }
  e.x = best.x; e.y = best.y; e.it = best.it;
  if (e.x !== ox || e.y !== oy) emit(b, { t: 'move', id: e.id, x: e.x, y: e.y });
  emit(b, { t: 'aim', id: e.id, it: e.it });
  for (const t of intentTiles(b, e)) danger.add(t.y * W + t.x);
}
const count = b => b.es.filter(e => e.side === 'e').length;
function addEnemy(b, type, x, y) { const hp = ENEMIES[type].hp + (b.stage > 4 && type !== 'bomb' && !ENEMIES[type].boss ? 1 : 0), e = { id: b.nid++, side: 'e', type, x, y, hp, max: hp, it: null }; b.es.push(e); return e; }
function roll(b, budget) {
  const pool = b.pool, out = [];
  while (budget >= 1 && out.length < 8) {
    let c = pool.filter(t => ENEMIES[t].c <= budget);
    if (out.includes('drum') || b.es.some(e => e.type === 'drum')) c = c.filter(t => t !== 'drum');
    if (!c.length) break; const t = pick(b, c); out.push(t); budget -= ENEMIES[t].c;
  }
  return out;
}
function mark(b) {
  b.spawns = [];
  if (!b.boss && b.turn >= b.turns) return;
  if (b.boss && b.turn % 2 === 0 && b.turn < 8) return; // 질질 끌면 턴마다 온다
  const room = 10 - count(b); if (room <= 0) return;
  b.carry += b.wave; const list = roll(b, b.carry).slice(0, room);
  for (const t of list) b.carry -= ENEMIES[t].c;
  const free = [];
  for (let y = 0; y < 3; y++) for (let x = 0; x < W; x++) if (!'RW'.includes(tile(b, x, y)) && !at(b, x, y)) free.push({ x, y });
  const spots = shuffle(b, free);
  list.forEach((type, i) => { if (spots[i]) b.spawns.push({ ...spots[i], type }); });
}
function settle(b) {
  if (b.phase !== 'play') return true;
  if (b.fire <= 0 || !b.es.some(e => e.side === 'a')) b.phase = 'lost';
  else if (b.boss ? !b.es.some(e => e.side === 'e' && ENEMIES[e.type].boss) : b.turn >= b.turns && !count(b)) b.phase = 'won';
  return b.phase !== 'play';
}
function enemyPlans(b) {
  const danger = new Set();
  for (const e of b.es.filter(e => e.side === 'e')) plan(b, e, danger);
  for (const u of b.es) if (u.side === 'a') { u.moved = u.acted = 0; }
  b.acted = 0; mark(b); emit(b, { t: 'turn', n: b.turn });
}
function strikes(b) { // 적의 공격만. 예측에도 쓴다.
  for (const id of b.es.filter(e => e.side === 'e' && e.it).map(e => e.id)) {
    const e = byId(b, id); if (e && e.it) strike(b, e);
    if (settle(b)) return;
  }
  for (const e of b.es) e.sh = 0;
}
function emerge(b) {
  for (const s of b.spawns) {
    const o = at(b, s.x, s.y);
    if (!o) { if (tile(b, s.x, s.y) === 'R') { emit(b, { t: 'plug', x: s.x, y: s.y }); continue; } const e = addEnemy(b, s.type, s.x, s.y); emit(b, { t: 'spawn', id: e.id, type: s.type, x: s.x, y: s.y, hp: e.hp, max: e.max }); continue; }
    emit(b, { t: 'plug', x: s.x, y: s.y });
    if (!(o.side === 'a' && has(b, 'gate'))) hurt(b, o, 1, 'bump');
  }
  b.spawns = [];
}
function endTurn(b) {
  if (b.phase !== 'play') return;
  emit(b, { t: 'foe' });
  strikes(b); if (b.phase !== 'play') return;
  if (!b.boss && b.turn >= b.turns) { b.phase = 'won'; return; }
  emerge(b); if (settle(b)) return;
  b.turn++; enemyPlans(b);
}
function forecast(b) { const c = clone(b); strikes(c); if (c.phase === 'play' && (c.boss || c.turn < c.turns)) { emerge(c); settle(c); } return c; }

// ---------- 지도 ----------
// 판마다 처음 적과 턴마다 오는 적의 값 (ENEMIES의 c를 더한 값)
const INIT = [0, 3, 4.5, 6, 3, 7, 8, 9, 5], WAVE = [0, 1, 1.6, 2, 3, 2.3, 2.7, 3, 4];
const TUNE = (typeof process !== 'undefined' && +process.env.TUNE) || 1.2;
function genBattle(seed, stage, kind, hard) {
  const o = { seed }, K = KINDS[kind], boss = stage === 4 ? 'general' : stage === LAST ? 'serpent' : null;
  let tiles, houses;
  for (;;) {
    tiles = new Array(W * H).fill('.');
    const spots = shuffle(o, [...tiles.keys()]);
    const bx = 2 + ri(o, 3), by = 5 + ri(o, 2); houses = [{ x: bx, y: by, type: 'beacon' }];
    for (const k of spots) {
      if (houses.length > K.houses) break;
      const p = { x: k % W, y: Math.floor(k / W) };
      if (p.y >= 3 && houses.every(h => dist(h, p) >= 2)) houses.push({ ...p, type: 'house' });
    }
    const free = spots.filter(k => !houses.some(h => h.y * W + h.x === k)); let i = 0;
    for (const t of ['W', 'R', 'F', 'H']) for (let n = K[t]; n > 0 && i < free.length; i++) {
      if ((t === 'R' || t === 'W') && free[i] < W) { free.push(free[i]); continue; }
      tiles[free[i]] = t; n--;
    }
    // 물은 물끼리 모이게
    if (kind === 'river') {
      const ry = 2 + ri(o, 3); for (let k = 0; k < tiles.length; k++) if (tiles[k] === 'W') tiles[k] = '.';
      const gap = ri(o, W), gap2 = (gap + 3) % W; let y = ry;
      for (let x = 0; x < W; x++) { if (x && rnd(o) < .4) y = Math.max(2, Math.min(4, y + (rnd(o) < .5 ? -1 : 1))); if (x !== gap && x !== gap2 && !houses.some(h => h.x === x && h.y === y)) tiles[y * W + x] = 'W'; }
      tiles[7 * W] = tiles[7 * W] === '.' && !houses.some(h => h.y === 7 && h.x === 0) ? 'W' : tiles[7 * W];
    }
    const open = tiles.map((t, k) => !'RW'.includes(t) && !houses.some(h => h.y * W + h.x === k));
    const first = open.indexOf(true), seen = new Set([first]), q = [first];
    while (q.length) { const k = q.pop(), x = k % W, y = Math.floor(k / W); for (const [dx, dy] of DIRS) { const n = (y + dy) * W + x + dx; if (inb(x + dx, y + dy) && open[n] && !seen.has(n)) { seen.add(n); q.push(n); } } }
    if (seen.size === open.filter(Boolean).length && open.filter((v, k) => v && k >= 3 * W && k < 7 * W).length >= 9) break;
  }
  const pool = ['imp', 'imp', 'fox', 'ogre', 'bomb', 'statue', 'drum'].slice(0, [0, 3, 4, 5, 5, 6, 7, 7, 7][stage]);
  const b = { seed: o.seed, stage, kind, hard: !!hard, tiles, es: [], spawns: [], ev: [], nid: 1, turn: 1, turns: stage === 1 ? 4 : 5, boss: !!boss, pool, carry: 0,
    wave: WAVE[stage] * TUNE + (hard ? .8 : 0), phase: 'deploy', augs: [], fire: 0, kills: 0, lost: 0, took: 0, acted: 0, actor: 0 };
  for (const h of houses) b.es.push({ id: b.nid++, side: 'b', type: h.type, x: h.x, y: h.y, hp: h.type === 'beacon' ? 2 : 1, max: h.type === 'beacon' ? 2 : 1 });
  const list = roll(b, INIT[stage] * TUNE + (hard ? 1.5 : 0)); if (boss) list.unshift(boss);
  const top = [];
  for (let y = 0; y < 2; y++) for (let x = 0; x < W; x++) if (!'RW'.includes(tiles[y * W + x])) top.push({ x, y });
  const sp = shuffle(b, top); list.forEach((t, i) => sp[i] && addEnemy(b, t, sp[i].x, sp[i].y));
  const key = pick(b, Object.keys(BONUS)); b.bonus = { key, n: 3 + Math.ceil(stage * .8) + (hard ? 1 : 0) };
  return b;
}
const deployable = (b, x, y) => inb(x, y) && y >= 3 && y <= 6 && !'RW'.includes(tile(b, x, y)) && !b.es.some(e => e.side === 'b' && e.x === x && e.y === y);
function enter(run, opt) {
  const b = clone(opt); b.augs = run.augs.slice(); b.fire = run.fire;
  const spots = [];
  for (const y of [4, 3, 5, 6]) for (const x of [3, 2, 4, 1, 5, 0, 6]) if (deployable(b, x, y)) spots.push({ x, y });
  run.team.forEach((m, i) => {
    const hp = Math.min(m.max, m.hp + (has(b, 'mend') ? 1 : 0));
    b.es.push({ id: b.nid++, side: 'a', type: m.type, slot: i, ...spots[i], hp, max: m.max, mv: m.mv, dmg: m.dmg, sk: m.sk + (has(b, 'again') ? 1 : 0), moved: 0, acted: 0 });
  });
  run.battle = b; run.screen = 'battle'; return b;
}
function begin(b) { b.phase = 'play'; enemyPlans(b); }
const bonusDone = b => b.bonus.key === 'house' ? b.lost === 0 : b.bonus.key === 'kill' ? b.kills >= b.bonus.n : b.took <= 2;
const bonusText = b => b.bonus.key === 'kill' ? `적을 ${b.bonus.n}명 이상 잡기` : BONUS[b.bonus.key];

// ---------- 원정 ----------
const FIRE0 = 5, FIREMAX = 7;
const recruit = type => ({ type, hp: UNITS[type].hp, max: UNITS[type].hp, mv: UNITS[type].mv, dmg: 0, sk: 1 });
function newRun(seed, types) {
  const run = { v: 1, seed, stage: 1, fire: FIRE0, team: types.map(recruit), augs: [], battle: null, screen: 'route', kills: 0, fallen: [] };
  makeRoutes(run); return run;
}
function makeRoutes(run) {
  const ks = shuffle(run, Object.keys(KINDS)), one = run.stage === 4 || run.stage === LAST;
  run.routes = (one ? [0] : [0, 1]).map(i => genBattle(Math.floor(rnd(run) * 2 ** 31), run.stage, run.stage === 1 && !i ? 'hill' : run.stage === 1 ? 'river' : ks[i], i === 1 && run.stage > 1));
  run.screen = 'route';
}
function finish(run) { // 싸움이 끝난 뒤 한 번 부른다
  const b = run.battle; run.fire = b.fire; run.kills += b.kills;
  const alive = [];
  run.team.forEach((m, i) => { const e = b.es.find(o => o.side === 'a' && o.slot === i); if (e) alive.push({ ...m, hp: e.hp }); else run.fallen.push(m.type); });
  run.team = alive;
  if (b.phase === 'lost') { run.screen = 'over'; return; }
  const done = bonusDone(b); if (done) run.fire = Math.min(FIREMAX, run.fire + 1);
  run.last = { kills: b.kills, lost: b.lost, took: b.took, bonus: done, text: bonusText(b), hard: b.hard };
  if (run.stage === LAST) { run.screen = 'clear'; return; }
  run.picks = b.hard || b.boss ? 2 : 1;
  run.recruits = shuffle(run, Object.keys(UNITS).filter(t => !run.team.some(m => m.type === t))).slice(0, 2);
  if (run.stage % 2 === 1) { run.offer = shuffle(run, Object.keys(AUGS).filter(k => !run.augs.includes(k))).slice(0, 3); run.screen = 'aug'; }
  else run.screen = 'camp';
  run.battle = null;
}
function takeAug(run, k) { if (!run.offer || !run.offer.includes(k)) return; run.augs.push(k); run.offer = null; run.screen = 'camp'; }
const TRAIN = { dmg: ['힘', '피해 +1'], mv: ['발', '이동 +1'], max: ['몸', '최대 체력 +1, 체력 1 회복'], sk: ['기술', '기술 횟수 +1'] };
function camp(run, what, i, k) {
  if (run.screen !== 'camp' || run.picks < 1) return false;
  if (what === 'rest') run.team.forEach(m => m.hp = Math.min(m.max, m.hp + 2));
  else if (what === 'fire') run.fire = Math.min(FIREMAX, run.fire + 2);
  else if (what === 'train') { const m = run.team[i]; if (k === 'dmg' && m.dmg) return false; m[k]++; if (k === 'max') m.hp++; }
  else if (what === 'recruit') { if (run.team.length >= 3) return false; run.team.push(recruit(i)); run.recruits = run.recruits.filter(t => t !== i); }
  if (--run.picks < 1) { run.stage++; makeRoutes(run); }
  return true;
}
if (typeof module !== 'undefined') module.exports = { W, H, UNITS, ENEMIES, AUGS, KINDS, LAST, clone, byId, reach, moveOf, targets, perform, doMove, endTurn, strikes, forecast, enter, begin, newRun, takeAug, camp, finish, deployable, rnd, at, tile, push, hurt, genBattle, intentTiles };
