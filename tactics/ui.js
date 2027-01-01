'use strict';
const $ = id => document.getElementById(id), KEY = 'beacon-run', cv = $('board'), cx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let run = null, B = null, view = [], vt = [], sel = 0, mode = -1, aim = null, look = 0, busy = false, fast = false, sure = false, cell = 40, hover = false, floats = [], marks = [], squad = [], sound = true, plan0 = null;

// ---------- 저장: 지거나 끝나면 지운다 ----------
function save() { try { if (run) { if (B) B.ev = []; localStorage.setItem(KEY, JSON.stringify(run)); } } catch (e) { } }
function wipe() { try { localStorage.removeItem(KEY); } catch (e) { } }
function load() { try { const r = JSON.parse(localStorage.getItem(KEY)); return r && r.v === 1 ? r : null; } catch (e) { return null; } }

// ---------- 소리 ----------
let ac = null;
function beep(f, len, type, to) {
  if (!sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
  } catch (e) { }
}

// ---------- 그리기 ----------
const PAD = .42;
function size() {
  const r = $('stage').getBoundingClientRect(); if (!r.width) return;
  cell = Math.max(24, Math.floor(Math.min((r.width - 8) / W, (r.height - 4) / (H + PAD + .05), 92)));
  const d = Math.min(3, devicePixelRatio || 1);
  cv.style.width = cell * W + 'px'; cv.style.height = Math.ceil(cell * (H + PAD)) + 'px'; cv.width = cell * W * d; cv.height = Math.ceil(cell * (H + PAD)) * d; draw();
}
function text(s, x, y, px, col) { cx.font = `700 ${px}px "IBM Plex Sans KR",system-ui,sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.lineWidth = px / 4.2; cx.strokeStyle = INK; cx.strokeText(s, x, y); cx.fillStyle = col; cx.fillText(s, x, y); }
const fillT = (x, y, col, line) => { cx.fillStyle = col; cx.fillRect(x + .03, y + .03, .94, .94); if (line) { cx.strokeStyle = line; cx.lineWidth = .05; cx.strokeRect(x + .05, y + .05, .9, .9); } };
function arrow(x1, y1, x2, y2, col, w) {
  const a = Math.atan2(y2 - y1, x2 - x1), q = .17; cx.lineCap = 'round';
  for (const [k, lw] of [[INK, w + .05], [col, w]]) { cx.strokeStyle = cx.fillStyle = k; cx.lineWidth = lw; cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2 - Math.cos(a) * q, y2 - Math.sin(a) * q); cx.stroke(); cx.beginPath(); cx.moveTo(x2, y2); cx.lineTo(x2 - Math.cos(a - .6) * q * 1.5, y2 - Math.sin(a - .6) * q * 1.5); cx.lineTo(x2 - Math.cos(a + .6) * q * 1.5, y2 - Math.sin(a + .6) * q * 1.5); cx.closePath(); cx.stroke(); cx.fill(); }
}
// 지금 보여 줄 상태: 미리보기 중이면 그 결과
const shown = () => aim && aim.c ? aim.c : B;
function draw() {
  if (!B || !cell || $('app').inert) return;
  const d = cv.width / (cell * W), t = calm ? 0 : performance.now(), u = B.es.find(e => e.id === sel);
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
  cx.setTransform(cell * d, 0, 0, cell * d, 0, cell * PAD * d);
  for (const v of view) v.sq = calm || v.side === 'b' ? 0 : Math.sin(t / 330 + v.id * 1.7) * .018;
  const S = shown(), idle = !busy && B.phase === 'play', threats = idle ? S.es.filter(e => e.side === 'e' && e.it) : [];
  paintBoard(cx, vt, view, t, () => {
    if (B.phase === 'deploy') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (deployable(B, x, y)) fillT(x, y, '#8fd0e64d', '#dff5ff99');
    if (busy || B.phase !== 'deploy') for (const s of (busy ? marks : B.spawns)) { fillT(s.x, s.y, '#3a204fb3'); cx.strokeStyle = '#d9a8ff'; cx.lineWidth = .045; for (const r of [.14, .27]) { cx.beginPath(); cx.arc(s.x + .5, s.y + .5, r + Math.sin(t / 300) * .025, t / 500, t / 500 + 4.8); cx.stroke(); } }
    for (const e of threats) for (const p of intentTiles(S, e)) fillT(p.x, p.y, look === e.id ? '#e0281de6' : '#e5352aa8', look === e.id ? '#fff' : '#a3140c');
    if (idle && u && u.side === 'a') {
      if (mode < 0 && !u.acted && !u.moved) for (const p of reach(B, u, moveOf(B, u))) fillT(p.x, p.y, '#8fd0e666', '#e4f7ff');
      if (mode >= 0) for (const p of plan0 || []) fillT(p.x, p.y, '#ffcf5c8c', '#fff4cf');
    }
    if (u) { cx.strokeStyle = '#fff'; cx.lineWidth = .06; cx.beginPath(); cx.ellipse(u.x + .5, u.y + .86, .38, .14, 0, 0, 7); cx.stroke(); }
    if (aim) fillT(aim.x, aim.y, '#ffffff55', '#fff');
  });
  // 적의 공격 화살표
  const order = {}; threats.forEach((e, i) => order[e.id] = i + 1);
  if (!aim) for (const e of threats) {
    const k = ENEMIES[e.type].k; if (k === 'boom') continue;
    const ts = intentTiles(S, e); if (!ts.length) continue; const l = k === 'cleave' ? ts[0] : ts[ts.length - 1];
    arrow(e.x + .5 + e.it.dx * .38, e.y + .5 + e.it.dy * .38, k === 'cleave' || k === 'melee' ? e.x + .5 + e.it.dx * .92 : l.x + .5 - e.it.dx * .1, k === 'cleave' || k === 'melee' ? e.y + .5 + e.it.dy * .92 : l.y + .5 - e.it.dy * .1, '#ff5a45', .07);
  }
  if (aim && aim.c) for (const e of B.es) { const n = aim.c.es.find(o => o.id === e.id); if (n && (n.x !== e.x || n.y !== e.y)) arrow(e.x + .5, e.y + .55, n.x + .5, n.y + .55, '#fff', .07); }
  // 체력과 차례
  for (const v of view) {
    if (v.a < .5) continue; const x = v.x + .5 + (v.ox || 0), y = v.y + .955 + (v.oy || 0), w = Math.min(.13, .84 / v.max), x0 = x - w * v.max / 2;
    if (v.side !== 'b' || v.max > 1) { cx.fillStyle = INK; cx.fillRect(x0 - .025, y - .065, w * v.max + .05, .13); for (let i = 0; i < v.max; i++) { cx.fillStyle = i < v.hp ? (v.side === 'e' ? '#ff6a52' : '#8be28b') : '#55615f'; cx.fillRect(x0 + i * w + .012, y - .04, w - .024, .08); } }
    if (order[v.id] && threats.length > 1) { cx.fillStyle = INK; cx.beginPath(); cx.arc(v.x + .15, v.y + .17, .135, 0, 7); cx.fill(); }
  }
  cx.setTransform(d, 0, 0, d, 0, cell * PAD * d);
  for (const e of threats) if (order[e.id] && threats.length > 1) { const v = view.find(o => o.id === e.id); if (v) { cx.font = `700 ${Math.max(10, cell * .2)}px "IBM Plex Sans KR",sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#fff'; cx.fillText(order[e.id], (v.x + .15) * cell, (v.y + .18) * cell); } }
  if (aim && aim.c) for (const e of B.es) { const n = aim.c.es.find(o => o.id === e.id), l = e.hp - (n ? n.hp : 0); if (!n) text('처치', (e.x + .5) * cell, (e.y + .2) * cell, Math.max(13, cell * .28), '#ffcf5c'); else if (l) text('−' + l, (e.x + .5) * cell, (e.y + .2) * cell, Math.max(15, cell * .34), '#fff'); else if (e.it && !n.it) text('멈춤', (e.x + .5) * cell, (e.y + .2) * cell, Math.max(13, cell * .28), '#ffcf5c'); }
  const now = performance.now(); floats = floats.filter(f => now - f.t < 800);
  for (const f of floats) { cx.globalAlpha = Math.min(1, (800 - (now - f.t)) / 250); text(f.s, Math.max(cell * .45, Math.min((W - .45) * cell, (f.x + .5) * cell)), (f.y + .15 - (now - f.t) / 2400) * cell, Math.max(14, cell * .34), f.c); } cx.globalAlpha = 1;
}
let lastT = 0;
function loop(t) { if (t - lastT > (busy ? 14 : 45) && !document.hidden) { lastT = t; if (B && !calm || busy || floats.length) draw(); } requestAnimationFrame(loop); }

// ---------- 일어난 일 보여 주기 ----------
const ms = n => calm ? Math.min(n, 30) : fast ? n / 5 : n;
const wait = n => new Promise(r => setTimeout(r, ms(n)));
function tween(n, f) { return new Promise(r => { const T = performance.now(), D = ms(n); (function go() { const k = Math.min(1, (performance.now() - T) / D); f(k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2); k < 1 ? requestAnimationFrame(go) : r(); })(); setTimeout(() => { f(1); r(); }, D + 120); }); }
const V = id => view.find(v => v.id === id);
function slide(v, x, y, n) { const a = v.x, b = v.y; return tween(n, k => { v.x = a + (x - a) * k; v.y = b + (y - b) * k; }); }
const float = (v, s, c) => v && floats.push({ s, x: v.x, y: v.y, c: c || '#fff', t: performance.now() });
function banner(s) { $('banner').textContent = s; $('banner').classList.add('show'); setTimeout(() => $('banner').classList.remove('show'), ms(750)); }
function snap() { vt = B.tiles.slice(); view = B.es.map(e => ({ id: e.id, side: e.side, type: e.type, x: e.x, y: e.y, hp: e.hp, max: e.max, sh: e.sh, a: 1, grey: e.side === 'a' && B.phase === 'play' && e.acted })); marks = B.spawns.slice(); }
async function show(events) {
  for (const e of events) {
    const v = V(e.id);
    switch (e.t) {
      case 'foe': banner('적의 차례'); for (const q of view) q.grey = false; await wait(650); break;
      case 'turn': marks = B.spawns.slice(); if (B.phase === 'play') { banner(B.boss ? `${e.n}번째 턴` : e.n === B.turns ? '마지막 턴' : `${e.n}번째 턴`); await wait(450); } break;
      case 'move': if (v) await slide(v, e.x, e.y, 170); break;
      case 'push': beep(180, .1); await slide(v, e.x, e.y, 110); break;
      case 'swap': { beep(520, .2, 'sine', 900); const q = V(e.id2); await Promise.all([slide(v, e.x, e.y, 200), slide(q, e.x2, e.y2, 200)]); break; }
      case 'act': case 'strike': {
        const dx = e.t === 'act' ? Math.sign(e.x - v.x) : e.dx, dy = e.t === 'act' ? Math.sign(e.y - v.y) : e.dy;
        beep(e.t === 'act' ? 330 : 150, .12, 'sawtooth', 90);
        if (e.t === 'strike') e.tiles.forEach(p => floats.push({ s: '!', x: p.x, y: p.y, c: '#ff6a52', t: performance.now() }));
        await tween(170, k => { const q = Math.sin(k * Math.PI) * .26; v.ox = dx * q; v.oy = dy * q; }); break;
      }
      case 'bump': beep(90, .14, 'square', 50); await tween(110, k => { const q = Math.sin(k * Math.PI) * .2; v.ox = e.dx * q; v.oy = e.dy * q; }); break;
      case 'hit': if (v) { v.hp = e.hp; v.sh = 0; float(v, '−' + e.d, v.side === 'e' ? '#ffcf5c' : '#ff8a75'); if (v.side === 'b') { fireBar(e.fire); } beep(v.side === 'b' ? 110 : 220, .16, 'square', 60); await tween(150, k => v.ox = Math.sin(k * 15) * .07 * (1 - k)); } break;
      case 'block': if (v) { v.sh = 0; float(v, '막음', '#8fd0e6'); await wait(140); } break;
      case 'ward': v.sh = 1; await wait(60); break;
      case 'calm': float(v, '멈춤', '#ffcf5c'); beep(700, .2, 'sine', 300); await wait(200); break;
      case 'charge': float(v, '기술 +1', '#8be28b'); break;
      case 'die': if (v) { if (e.how === 'water') float(v, '풍덩', '#8fd0e6'); else if (v.side === 'a') float(v, '쓰러짐', '#ff8a75'); await tween(200, k => v.a = 1 - k); view = view.filter(o => o !== v); } break;
      case 'boom': beep(70, .3, 'sawtooth', 30); DIRS.forEach(([x, y]) => floats.push({ s: '펑', x: e.x + x, y: e.y + y, c: '#ffcf5c', t: performance.now() })); await wait(160); break;
      case 'tile': vt[e.y * W + e.x] = e.v; if (e.v === '.') floats.push({ s: '숲이 막음', x: e.x, y: e.y, c: '#c5f0a8', t: performance.now() }); await wait(80); break;
      case 'plug': floats.push({ s: '길 막음', x: e.x, y: e.y, c: '#d9a8ff', t: performance.now() }); marks = marks.filter(s => s.x !== e.x || s.y !== e.y); await wait(160); break;
      case 'spawn': { marks = marks.filter(s => s.x !== e.x || s.y !== e.y); const q = { id: e.id, side: 'e', type: e.type, x: e.x, y: e.y, hp: e.hp, max: e.max, a: 0 }; view.push(q); await tween(160, k => q.a = k); break; }
    }
  }
}
async function flush() {
  busy = true; aim = null; mode = -1; plan0 = null; save(); panel();
  const ev = B.ev; B.ev = [];
  await show(ev); snap(); busy = false; fast = false; sure = false;
  if (B.phase === 'won' || B.phase === 'lost') { busy = true; banner(B.phase === 'won' ? '지켜 냈다' : '봉화가 꺼졌다'); beep(B.phase === 'won' ? 520 : 200, .5, 'triangle', B.phase === 'won' ? 1040 : 60); await wait(1100); busy = false; finish(run); B = null; if (run.screen === 'over' || run.screen === 'clear') wipe(); else save(); return screen(); }
  const u = B.es.find(e => e.id === sel); if (!u || u.acted) sel = 0;
  panel(); draw();
}

// ---------- 아래 판 ----------
const josa = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 44032) % 28 ? a : b);
function fireBar(n) { $('fire').innerHTML = Array.from({ length: FIREMAX }, (_, i) => `<i><svg viewBox="0 0 13 19"><path d="M6.5 18C2 18 .8 14.6 1.2 11.6 1.5 9 3.6 8 3.9 4.6 5.3 5.4 5.9 6.6 6 7.9 7.3 6.2 7.5 3.4 6.9 1c3.6 2.3 5.4 6.500 5 10.700C11.600 15.500 9.800 18 6.500 18Z" fill="${i < n ? '#ff8a3c' : '#ffffff26'}"/></svg></i>`).join(''); $('fire').setAttribute('aria-label', `불씨 ${n}`); }
function outcome(c) { // 턴을 끝냈을 때 잃는 것
  const o = forecast(c), a = []; if (c.fire - o.fire) a.push(`불씨 −${c.fire - o.fire}`);
  for (const e of c.es) if (e.side === 'a') { const n = o.es.find(q => q.id === e.id); if (!n) a.push(`${UNITS[e.type].n} 쓰러짐`); else if (n.hp < e.hp) a.push(`${UNITS[e.type].n} −${e.hp - n.hp}`); }
  return o.phase === 'lost' ? '이대로면 진다' : a.join(', ');
}
function panel() {
  if (!B) return; const u = B.es.find(e => e.id === sel), dep = B.phase === 'deploy';
  $('where').innerHTML = `${run.stage}/${LAST}판 ${KINDS[B.kind].n}<small>${dep ? '병사 배치' : B.boss ? `${B.turn}번째 턴` : `${B.turns}턴 중 ${B.turn}번째`}</small>`;
  if (!busy) fireBar(B.fire);
  const g = bonusDone(B);
  $('goal').innerHTML = `<b>${B.boss ? '두목 잡기' : `${B.turns}턴 버티기`}</b> · 덤: ${bonusText(B)}${B.bonus.key === 'kill' ? ` (${B.kills})` : g ? '' : ' (놓침)'} → 불씨 +1`;
  $('squad').innerHTML = B.es.filter(e => e.side === 'a').sort((a, b) => a.slot - b.slot).map(e => `<button type="button" data-u="${e.id}" class="${e.id === sel ? 'on' : ''} ${!dep && e.acted ? 'done' : ''}" ${busy ? 'disabled' : ''}><img src="${pic(e.type)}" alt=""><span>${UNITS[e.type].n}<span class="hp">${Array.from({ length: e.max }, (_, i) => `<i class="${i < e.hp ? 'f' : ''}"></i>`).join('')}</span></span></button>`).join('');
  let line = '', acts = '';
  const foe = B.es.find(e => e.id === look);
  if (busy) line = '';
  else if (dep) line = u ? `<span><b>${UNITS[u.type].n}</b>을 세울 푸른 칸을 누르세요.</span>`.replace('</b>을', '</b>' + josa(UNITS[u.type].n, '을', '를').slice(-1)) : '<span>병사를 누르고 푸른 칸을 눌러 자리를 정하세요.</span>';
  else if (aim && aim.c) { const o = aim.c.phase === 'won' ? '이긴다' : outcome(aim.c); line = `<span>미리보기: 이 뒤에 턴을 끝내면 <b>${o || '잃는 것 없음'}</b>. 한 번 더 누르면 실행</span>`; }
  else if (mode >= 0 && u) line = `<span><b>${UNITS[u.type].a[mode].n}</b> ${UNITS[u.type].a[mode].t}${plan0.length ? '' : '. <b>닿는 상대가 없다</b>'}</span>`;
  else if (foe) { const d = foe.side === 'e' ? eDmg(B, foe) : 0; line = foe.side === 'b' ? `<span><b>${info(foe).n}</b> 맞으면 그만큼 불씨가 준다</span>` : `<span><b>${info(foe).n}</b> ${d ? `피해 ${d}. ` : ''}${ENEMIES[foe.type].t}</span>`; }
  else if (u) line = `<span><b>${UNITS[u.type].n}</b> ${u.acted ? '이번 턴 행동을 마쳤다' : u.moved ? '움직였다. 이제 행동을 고르세요' : `푸른 칸으로 이동 (${moveOf(B, u)}칸), 그다음 행동 한 번`}</span>`;
  else if (look && look.v) line = { F: '<span><b>숲</b> 피해를 한 번 1 줄여 주고 쓰러진다</span>', R: '<span><b>바위</b> 못 지나간다. 밀려서 부딪히면 피해 1</span>', W: '<span><b>물</b> 걸어서는 못 가고, 밀려 빠지면 바로 죽는다. 아군도 같다</span>', H: '<span><b>언덕</b> 여기서 공격하면 피해 +1. 적도 같다</span>', S: '<span><b>적이 나올 자리</b> 밟고 있으면 1 다치는 대신 못 나온다</span>', '.': '' }[look.v];
  else line = B.turn === 1 && run.stage === 1 ? '<span>붉은 칸이 적이 때릴 자리, 번호는 때리는 순서입니다. 병사를 눌러 시작하세요.</span>' : '<span>병사나 적, 땅을 누르면 설명이 나옵니다.</span>';
  if (!busy && !dep && u && u.side === 'a') acts = UNITS[u.type].a.map((a, k) => `<button type="button" data-k="${k}" class="${mode === k ? 'on' : ''}" ${canAct(B, u, k) ? '' : 'disabled'}>${a.n}<small>${k ? `기술, ${u.sk}번 남음` : `피해 ${a.d ? power(B, u, a.d) : 0}`}</small></button>`).join('') + (u.moved ? `<button type="button" data-k="undo" ${canUndo(B, u) ? '' : 'disabled'}>물리기<small>이동 취소</small></button>` : '');
  else if (!busy && !dep) acts = '<button type="button" disabled>병사를 고르세요</button>';
  $('line').innerHTML = line; $('acts').innerHTML = acts;
  const left = B.es.filter(e => e.side === 'a' && !e.acted).length, out = busy || dep ? '' : outcome(B);
  $('foot').innerHTML = dep ? '<button type="button" class="go" data-f="go">싸움 시작</button>' : `<button type="button" class="go" data-f="end">${busy ? '빨리 보기' : sure ? `${left}명이 행동 안 함. 그래도 끝내기` : '턴 끝내기'}<small>${busy ? '&nbsp;' : out ? '지금 끝내면 ' + out : '지금 끝내도 잃는 것 없음'}</small></button>`;
}

// ---------- 조작 ----------
function pickUnit(id) { if (busy) return; sel = sel === id && mode < 0 && B.phase !== 'deploy' ? 0 : id; mode = -1; aim = null; look = 0; sure = false; plan0 = null; panel(); draw(); }
function pickAct(k) {
  const u = B.es.find(e => e.id === sel); if (!u || busy) return;
  if (k === 'undo') { if (undoMove(B, u)) { mode = -1; aim = null; flush(); } return; }
  if (!canAct(B, u, k)) return;
  if (mode === k) { mode = -1; aim = null; plan0 = null; } else { mode = k; aim = null; look = 0; plan0 = targets(B, u, k); if (UNITS[u.type].a[k].shape === 'self' && plan0.length) preview(u.x, u.y); }
  sure = false; panel(); draw();
}
function preview(x, y) { const u = B.es.find(e => e.id === sel), c = clone(B); perform(c, c.es.find(e => e.id === sel), mode, x, y); aim = { x, y, c }; if (!u) aim = null; }
function commit() { const a = aim, k = mode, u = B.es.find(e => e.id === sel); aim = null; perform(B, u, k, a.x, a.y); flush(); }
function tap(x, y) {
  if (!B) return; if (busy) { fast = true; return; }
  const o = at(B, x, y), u = B.es.find(e => e.id === sel); sure = false;
  if (B.phase === 'deploy') {
    if (u && deployable(B, x, y) && o !== u) { if (o) { o.x = u.x; o.y = u.y; } u.x = x; u.y = y; sel = 0; snap(); save(); beep(400, .06); } else sel = o && o.side === 'a' && o !== u ? o.id : 0;
    panel(); return draw();
  }
  if (mode >= 0 && u) {
    if (plan0.some(p => p.x === x && p.y === y)) { if (aim && aim.x === x && aim.y === y) return commit(); preview(x, y); panel(); return draw(); }
    mode = -1; aim = null; plan0 = null;
  }
  if (o && o.side === 'a') { look = 0; return pickUnit(o.id); }
  if (!o && u && u.side === 'a' && doMove(B, u, x, y)) { look = 0; return flush(); }
  sel = 0; look = o ? o.id : B.spawns.some(s => s.x === x && s.y === y) ? { v: 'S' } : { v: tile(B, x, y) }; panel(); draw();
}
function end() {
  if (busy) { fast = true; return; } if (!B || B.phase !== 'play') return;
  const idle = B.es.some(e => e.side === 'a' && !e.acted && [0, 1].some(k => targets(B, e, k).length || !e.moved && k === 0));
  if (idle && !sure) { sure = true; panel(); return; }
  sel = look = 0; endTurn(B); flush();
}
const cellAt = e => { const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / cell), y = Math.floor((e.clientY - r.top) / cell - PAD); return inb(x, y) ? [x, y] : null; };
cv.addEventListener('click', e => { const p = cellAt(e); if (p) tap(...p); else if (busy) fast = true; });
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || busy || mode < 0 || !plan0) return; const p = cellAt(e); if (p && plan0.some(q => q.x === p[0] && q.y === p[1])) { if (!aim || aim.x !== p[0] || aim.y !== p[1]) { preview(...p); panel(); draw(); } } });
$('squad').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pickUnit(+b.dataset.u); });
$('acts').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.k) pickAct(b.dataset.k === 'undo' ? 'undo' : +b.dataset.k); });
$('foot').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.f === 'go') { sel = 0; begin(B); flush(); } else end(); });
$('menuB').addEventListener('click', menu);
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('pop').hidden) return closePop();
  if (!B || !$('pop').hidden || !$('ov').hidden || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code;
  const list = B.es.filter(q => q.side === 'a').sort((a, b) => a.slot - b.slot);
  if (/^Digit[1-3]$/.test(c) && list[+c[5] - 1]) pickUnit(list[+c[5] - 1].id);
  else if (c === 'KeyQ') pickAct(0); else if (c === 'KeyW') pickAct(1); else if (c === 'KeyZ') pickAct('undo'); else if (c === 'KeyE' && B.phase === 'play') end();
  else if (c === 'Escape') { if (!busy) { mode = -1; aim = null; plan0 = null; sel = 0; panel(); draw(); } }
});

// ---------- 큰 화면들 ----------
function sheet(html, cls) { $('ov').hidden = false; $('app').inert = true; const s = $('sheet'); s.className = cls || ''; s.innerHTML = html; $('ov').scrollTop = 0; }
function on(sel2, f) { $('sheet').querySelectorAll(sel2).forEach(b => b.addEventListener('click', () => f(b))); }
function pop(html) { $('popIn').innerHTML = html; $('pop').hidden = false; const b = $('popIn').querySelector('button'); if (b) b.focus({ preventScroll: true }); $('popIn').scrollTop = 0; }
function closePop() { $('pop').hidden = true; }
$('pop').addEventListener('click', e => { if (e.target === $('pop') || e.target.closest('[data-x]')) closePop(); });
const steps = () => `<div class="steps" role="img" aria-label="${LAST}판 중 ${run.stage}번째">${Array.from({ length: LAST }, (_, i) => `<i class="${i + 1 < run.stage ? 'd' : i + 1 === run.stage ? 'n' : ''} ${i === 3 || i === LAST - 1 ? 'b' : ''}"></i>`).join('')}</div>`;
const augList = () => run.augs.length ? `<p class="augs">가진 증강: ${run.augs.map(k => `<b>${AUGS[k][0]}</b> ${AUGS[k][1]}`).join(' / ')}</p>` : '';
const hpBar = m => `<span class="hp" style="display:inline-flex;gap:2px">${Array.from({ length: m.max }, (_, i) => `<i class="${i < m.hp ? 'f' : ''}"></i>`).join('')}</span>`;
function screen() {
  closePop();
  if (!run) return title();
  if (run.screen === 'battle') { B = run.battle; $('ov').hidden = true; $('app').inert = false; sel = look = 0; mode = -1; aim = null; snap(); size(); panel(); if (B.phase === 'won' || B.phase === 'lost') flush(); return; }
  B = null; ({ route, aug, camp: campS, over: () => ending(false), clear: () => ending(true) })[run.screen]();
}
function title() {
  const old = load();
  sheet(`<canvas id="scene"></canvas><div class="hero"><h1>마지막 봉화</h1><p>적이 어디를 때릴지 다 보인다. 병사 셋으로 여덟 판을 버텨라. 지면 처음부터다.</p><div class="row">${old ? `<button type="button" class="go" data-a="old">이어서 하기<small>${old.stage}/${LAST}판</small></button><button type="button" data-a="new">새로 시작</button>` : '<button type="button" class="go" data-a="new">시작</button>'}<button type="button" data-a="help">하는 법</button></div></div>`, 'title');
  paintScene($('scene'));
  on('[data-a]', b => { const a = b.dataset.a; if (a === 'help') return help(); if (a === 'old') { run = old; return screen(); } if (old) return pop('<h2>새로 시작할까요?</h2><p>지금 하던 원정은 사라집니다.</p><div class="bar"><button type="button" class="go" id="yes">버리고 새로 시작</button><button type="button" data-x>돌아가기</button></div>'), $('yes').onclick = () => { wipe(); closePop(); choose(); }; choose(); });
}
function unitCard(t) { const q = UNITS[t]; return `<div class="unit"><img src="${pic(t)}" alt=""><div><h3>${q.n}</h3><p>체력 ${q.hp}, 이동 ${q.mv}</p></div></div><p style="margin-top:6px"><b>${q.a[0].n}</b> ${q.a[0].t}</p><p><b>${q.a[1].n}</b> (싸움마다 1번) ${q.a[1].t}</p>`; }
function choose() {
  squad = []; const paint = () => {
    const top = $('ov').scrollTop;
    sheet(`<h2>셋을 고르세요</h2><p class="lead">죽은 병사는 돌아오지 않습니다. 피해를 주는 병사와 적을 옮기는 병사를 섞어 보세요.</p><div class="cards">${Object.keys(UNITS).map(t => `<button type="button" class="card ${squad.includes(t) ? 'on' : ''}" aria-pressed="${squad.includes(t)}" data-t="${t}">${unitCard(t)}</button>`).join('')}</div><div class="bar" style="position:sticky;bottom:0;background:var(--bg);padding:10px 0"><button type="button" data-a="back">뒤로</button><button type="button" class="go" data-a="go" ${squad.length === 3 ? '' : 'disabled'}>${squad.length === 3 ? '떠나기' : `${3 - squad.length}명 더 고르기`}</button></div>`);
    $('ov').scrollTop = top;
    on('[data-t]', b => { const t = b.dataset.t; if (squad.includes(t)) squad = squad.filter(q => q !== t); else if (squad.length < 3) squad.push(t); paint(); });
    on('[data-a]', b => { if (b.dataset.a === 'back') return title(); run = newRun(Math.floor(Math.random() * 2 ** 31), squad); save(); screen(); });
  }; paint();
}
function route() {
  fireText();
  const foes = b => { const m = {}; for (const e of b.es) if (e.side === 'e') m[e.type] = (m[e.type] || 0) + 1; return Object.keys(m).map(t => `<span><img src="${pic(t)}" alt="">${ENEMIES[t].n}${m[t] > 1 ? ' ' + m[t] : ''}</span>`).join(''); };
  sheet(`${steps()}<h2>${run.stage === LAST ? '마지막 고개' : run.stage === 4 ? '길을 막은 장군귀' : '어느 길로 갈까'}</h2><p class="lead">불씨 ${run.fire}. ${run.stage === LAST ? '이무기를 잡으면 봉화가 이어진다.' : run.routes.length > 1 ? '땅의 모양과 우리 병사를 견주어 보세요. 그림이 실제 싸움터입니다.' : '이번에는 길이 하나뿐이다.'}</p>
  <p class="augs">${run.team.map(m => `<b>${UNITS[m.type].n}</b> ${hpBar(m)}`).join(' &nbsp; ')}</p>
  <div class="cards">${run.routes.map((b, i) => `<button type="button" class="card route" data-i="${i}"><canvas width="264" height="316" style="width:132px;height:158px"></canvas><div><h3>${KINDS[b.kind].n} ${b.hard ? '<span class="tag">험한 길</span>' : ''}${b.boss ? '<span class="tag">두목</span>' : ''}</h3><p>${KINDS[b.kind].t}</p><div class="foes">${foes(b)}</div><p>${b.boss ? '두목을 잡으면 승리' : `${b.turns}턴 버티기`}${b.hard ? ', 적이 더 많이 온다' : ''}</p><p>덤: ${bonusText(b)}</p><p>${run.stage === LAST ? '' : `이기면 야영 ${b.hard || b.boss ? 2 : 1}번`}</p></div></button>`).join('')}</div>${augList()}<div class="bar"><button type="button" data-m>메뉴</button></div>`);
  $('sheet').querySelectorAll('canvas').forEach((k, i) => { const c = k.getContext('2d'), b = run.routes[i], s = 264 / W; c.scale(s, s); c.translate(0, .38); paintBoard(c, b.tiles, b.es, 0); });
  on('[data-i]', b => { const o = run.routes[+b.dataset.i]; enter(run, o); run.routes = null; save(); screen(); }); on('[data-m]', menu);
}
function fireText() { fireBar(run.fire); }
const result = () => { const l = run.last; return `<p class="lead">적 ${l.kills}명 처치, 집 피해 ${l.lost}. 덤 목표(${l.text}) ${l.bonus ? '이룸, 불씨 +1' : '놓침'}. 불씨 ${run.fire}.</p>`; };
function aug() {
  sheet(`${steps()}<h2>증강을 하나 고르세요</h2>${result()}<div class="cards">${run.offer.map(k => `<button type="button" class="card" data-g="${k}"><h3>${AUGS[k][0]}</h3><p>${AUGS[k][1]}</p></button>`).join('')}</div><p class="augs">${run.team.map(m => `<b>${UNITS[m.type].n}</b> ${hpBar(m)}`).join(' &nbsp; ')}</p>${augList()}`);
  on('[data-g]', b => { takeAug(run, b.dataset.g); save(); beep(600, .25, 'sine', 900); screen(); });
}
function campS() {
  const full = run.team.every(m => m.hp >= m.max);
  sheet(`${steps()}<h2>야영</h2>${run.stage % 2 ? '' : result()}<p class="lead"><b style="color:var(--ink)">${run.picks}번</b> 고를 수 있습니다. 체력은 저절로 낫지 않습니다.</p>
  <div class="cards"><button type="button" class="card" data-c="rest" ${full ? 'disabled' : ''}><h3>쉬기</h3><p>모든 병사의 체력 +2</p></button><button type="button" class="card" data-c="fire" ${run.fire >= FIREMAX ? 'disabled' : ''}><h3>불 지피기</h3><p>불씨 +2 (지금 ${run.fire}, 많아야 ${FIREMAX})</p></button>${run.team.length < 3 ? run.recruits.map(t => `<button type="button" class="card" data-c="recruit" data-t="${t}"><h3>모병</h3>${unitCard(t)}</button>`).join('') : ''}</div>
  <div class="card"><h3>훈련</h3><p>한 명을 골라 하나를 올린다</p>${run.team.map((m, i) => `<div class="mem"><img src="${pic(m.type)}" alt=""><div><p><b>${UNITS[m.type].n}</b> ${hpBar(m)} 이동 ${m.mv}, 기술 ${m.sk}번${m.dmg ? ', 피해 +1' : ''}</p><div class="bar">${Object.keys(TRAIN).map(k => `<button type="button" data-c="train" data-i="${i}" data-k="${k}" ${k === 'dmg' && m.dmg ? 'disabled' : ''}>${TRAIN[k][0]}<small>${k === 'max' ? '체력 +1' : TRAIN[k][1].replace('횟수 ', '')}</small></button>`).join('')}</div></div></div>`).join('')}</div>${augList()}`);
  on('[data-c]', b => { const d = b.dataset; if (camp(run, d.c, d.c === 'recruit' ? d.t : +d.i, d.k)) { save(); beep(440, .15, 'sine', 660); screen(); } });
}
function ending(win) {
  const r = run; run = null; wipe();
  sheet(`<canvas id="scene"></canvas><div class="hero"><h1>${win ? '봉화가 이어졌다' : '봉화가 꺼졌다'}</h1><p>${win ? `이무기를 꺾고 여덟 판을 모두 지켜 냈다. 남은 불씨 ${r.fire}.` : `${r.stage}번째 판 ${KINDS[r.battle.kind].n}에서 ${r.fire <= 0 ? '불씨가 다 꺼졌다' : '병사가 모두 쓰러졌다'}. 남는 것은 없다.`}</p><p>적 ${r.kills}명 처치${r.fallen.length ? `, 잃은 병사 ${r.fallen.map(t => UNITS[t].n).join(', ')}` : ''}${r.augs.length ? `<br>증강 ${r.augs.map(k => AUGS[k][0]).join(', ')}` : ''}</p><div class="row"><button type="button" class="go" data-a>처음부터 다시</button></div></div>`, 'title');
  $('sheet').querySelector('h1').style.fontSize = 'clamp(36px,9vw,68px)';
  paintScene($('scene'), r.team.map(m => m.type)); on('[data-a]', choose);
}
function help() {
  const row = (src, t) => `<div><img src="${src}" alt=""><span>${t}</span></div>`;
  pop(`<h2>하는 법</h2><ul><li><b>붉은 칸</b>은 적이 이번 턴 끝에 때릴 자리입니다. 번호 순서대로 때립니다.</li><li>적은 <b>방향</b>을 정해 두고 때립니다. 밀거나 끌어 옮기면 빗나가거나 저희끼리 때립니다.</li><li>병사마다 한 턴에 <b>이동 한 번, 행동 한 번</b>. 행동한 뒤에는 움직일 수 없습니다.</li><li>행동은 한 번 누르면 <b>미리보기</b>, 한 번 더 누르면 실행입니다. 전투에 운은 없습니다.</li><li>집이나 봉화대가 맞으면 <b>불씨</b>가 줄고, 불씨가 다하거나 병사가 모두 쓰러지면 끝입니다.</li><li>벽이나 서로에게 부딪히면 둘 다 피해 1.</li></ul>
  <h3>땅</h3><div class="leg">${row(tilePic('F'), '<b>숲</b> 피해를 한 번 1 줄이고 쓰러진다')}${row(tilePic('H'), '<b>언덕</b> 여기서 때리면 피해 +1')}${row(tilePic('W'), '<b>물</b> 밀려 빠지면 누구든 바로 죽는다')}${row(tilePic('R'), '<b>바위</b> 길과 화살, 불길을 막는다')}</div>
  <h3>적</h3><div class="leg">${Object.keys(ENEMIES).map(t => row(pic(t), `<b>${ENEMIES[t].n}</b> ${ENEMIES[t].t}`)).join('')}</div>
  <p class="augs">PC 단축키: 1·2·3 병사, Q 기본, W 기술, Z 물리기, E 턴 끝</p><button type="button" class="go" data-x>닫기</button>`);
}
function menu() {
  if (!run) return help();
  pop(`<h2>메뉴</h2>${augList() || '<p class="augs">아직 증강이 없습니다.</p>'}<button type="button" id="mHelp">하는 법</button><button type="button" id="mSound">소리 ${sound ? '끄기' : '켜기'}</button><button type="button" id="mQuit">원정 포기</button><button type="button" class="go" data-x>계속하기</button>`);
  $('mHelp').onclick = help; $('mSound').onclick = () => { sound = !sound; menu(); };
  let twice = false; $('mQuit').onclick = e => { if (!twice) { twice = true; e.target.textContent = '정말 포기할까요? 처음부터 다시입니다'; return; } wipe(); run = B = null; busy = false; screen(); };
}
new ResizeObserver(() => size()).observe($('stage'));
addEventListener('resize', () => { const s = $('scene'); if (s) paintScene(s); });
title(); requestAnimationFrame(loop);
if (document.fonts) document.fonts.ready.then(() => { if (B) draw(); });
