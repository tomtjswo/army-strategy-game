import { clean, valid, pretty, make, room } from './common.js';
const $ = (id) => document.getElementById(id);
const cv = $('screen'), g = cv.getContext('2d');

let code = localStorage.code || '';
if (!valid(code)) localStorage.code = code = make();
let ws = null, gen = 0, retry = 0, online = false, device = false, frames = 0, st = null, lastPong = 0, err = '';

const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
$('homeTip').hidden = standalone;
$('addr').textContent = location.host + '/ld';
$('code').textContent = pretty(code);
const page = (n) => { for (const p of ['setup', 'live']) $(p).hidden = p !== n; };
page(localStorage.paired ? 'live' : 'setup');

// ---- 연결 ----
async function connect() {
  const me = ++gen;
  try { ws?.close(); } catch { /* 이미 닫힘 */ }
  online = device = false; draw();
  const id = await room(code);
  if (me !== gen) return;
  const s = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?role=viewer&room=${id}`);
  s.binaryType = 'arraybuffer'; ws = s;
  s.onopen = () => { if (me !== gen) return; online = true; retry = 0; lastPong = Date.now(); watch(); draw(); };
  s.onmessage = (e) => {
    if (me !== gen) return;
    lastPong = Date.now();
    if (typeof e.data !== 'string') return show(e.data);
    if (e.data === 'pong') return;
    const m = JSON.parse(e.data);
    if (m.t === 'peer') {
      const had = device; device = m.device;
      if (device && !had) watch();
      if (!device) { st = null; frames = 0; }
    } else if (m.t === 'state') {
      st = m;
      if (!localStorage.paired) { localStorage.paired = '1'; page('live'); }
    }
    draw();
  };
  s.onclose = () => { if (me !== gen) return; online = device = false; st = null; draw(); setTimeout(() => me === gen && !document.hidden && connect(), Math.min(15000, 800 * 2 ** retry++)); };
}
// 끊긴 동안의 누름은 쌓아 두지 않고 버린다. 늦게 눌리면 위험하다.
const send = (o) => { if (online && device && ws.readyState === 1) { ws.send(JSON.stringify(o)); return true; } return false; };
const watch = () => send({ t: 'watch', on: !document.hidden });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { send({ t: 'watch', on: false }); return; }
  if (!online || ws.readyState !== 1 || Date.now() - lastPong > 20000) { retry = 0; connect(); } else watch();
});
setInterval(() => {
  if (document.hidden || !online) return;
  if (Date.now() - lastPong > 25000) return connect();
  if (ws.readyState === 1) ws.send('ping');
}, 8000);

// ---- 화면 ----
let busy = false, next = null;
async function show(buf) {
  if (busy) { next = buf; return; }
  busy = true;
  try {
    const url = URL.createObjectURL(new Blob([buf], { type: 'image/jpeg' }));
    const im = new Image(); im.src = url;
    try {
      await im.decode();
      if (cv.width !== im.width || cv.height !== im.height) { cv.width = im.width; cv.height = im.height; }
      g.drawImage(im, 0, 0);
      if (!frames++) draw();
    } finally { URL.revokeObjectURL(url); }
  } catch { /* 깨진 그림은 건너뜀 */ }
  busy = false; send({ t: 'ack' });
  if (next) { const b = next; next = null; show(b); }
}

function draw() {
  $('dot').className = online && device ? 'on' : '';
  const run = st?.running;
  $('msg').textContent = !online ? '서버에 연결 중' : !device ? '도우미가 꺼져 있음'
    : st?.recording ? `녹화 중 · ${st.steps}번 누름` : run ? `${run.name} · ${run.loop}${run.times ? '/' + run.times : ''}회째${st.msg ? ' · ' + st.msg : ''}` : st?.msg || '연결됨';
  const w = !online ? '서버에 연결하고 있어요' : !device ? 'LDCloud의 도우미 앱이 연결되지 않았어요.\nLDCloud가 켜져 있는지, 도우미의 접근성이 켜져 있는지 확인해 주세요' : err || st?.shotError || (frames ? '' : '화면을 기다리는 중');
  $('wait').textContent = w; $('wait').hidden = !w;
  cv.style.opacity = w ? .15 : 1;
  $('live').classList.toggle('rec', !!st?.recording);
  const ok = online && device && !!st;
  for (const b of ['back', 'home', 'rec', 'macros']) $(b).disabled = !ok;
  $('rec').textContent = st?.recording ? '■ 녹화 끝' : '● 녹화'; $('rec').className = st?.recording ? 'stop' : '';
  $('macros').textContent = run ? '■ 정지' : '매크로'; $('macros').className = run ? 'stop' : 'main';
  $('macros').disabled = !ok || !!st?.recording;
  $('setupMsg').textContent = !online ? '서버에 연결 중' : device ? '도우미가 연결됐어요' : '도우미를 기다리는 중';
  $('info').textContent = st ? `화면 ${st.w}×${st.h} · 안드로이드 ${st.android} · 화면 방식: ${st.smooth ? '부드러움' : '기본'} · 도우미 ${st.ver}` : '도우미가 연결되지 않았어요';
  if ($('list').open) items();
}

// ---- 누르기 ----
let path = null, t0 = 0;
const at = (e) => { const r = cv.getBoundingClientRect(); return [+Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)).toFixed(4), +Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)).toFixed(4)]; };
cv.addEventListener('pointerdown', (e) => {
  if (path || !device || !frames || !e.isPrimary) return;
  cv.setPointerCapture(e.pointerId); t0 = performance.now(); path = [[...at(e), 0]]; dot(e);
});
cv.addEventListener('pointermove', (e) => { if (path && e.isPrimary) { const t = Math.round(performance.now() - t0); if (t - path.at(-1)[2] > 15) path.push([...at(e), t]); } });
cv.addEventListener('pointerup', (e) => {
  if (!path || !e.isPrimary) return;
  path.push([...at(e), Math.round(performance.now() - t0)]);
  let p = path; path = null;
  const r = cv.getBoundingClientRect();
  // 손가락이 살짝 흔들린 것은 한 점을 누른 것으로 본다.
  if (p.every((q) => Math.hypot((q[0] - p[0][0]) * r.width, (q[1] - p[0][1]) * r.height) < 8)) p = [p[0], [p[0][0], p[0][1], p.at(-1)[2]]];
  while (p.length > 60) p = p.filter((_, i) => i % 2 === 0 || i === p.length - 1);
  send({ t: 'touch', path: p, at: Math.round(t0) });
});
cv.addEventListener('pointercancel', () => { path = null; });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
function dot(e) {
  const d = document.createElement('i');
  d.style.cssText = `position:fixed;left:${e.clientX - 16}px;top:${e.clientY - 16}px;width:32px;height:32px;border-radius:50%;background:#fff6;border:2px solid #fff;pointer-events:none`;
  document.body.append(d); d.animate({ opacity: [1, 0], transform: ['scale(.7)', 'scale(1.3)'] }, 350).onfinish = () => d.remove();
}
const key = (k) => send({ t: 'key', k, at: Math.round(performance.now()) });
$('back').onclick = () => key('back'); $('home').onclick = () => key('home');

// ---- 매크로 ----
$('rec').onclick = () => {
  if (!st.recording) return send({ t: 'rec', on: true, at: Math.round(performance.now()) });
  const n = st.steps;
  send({ t: 'rec', on: false, at: Math.round(performance.now()) });
  if (n) { $('saveInfo').textContent = `${n}번 누른 것을 저장합니다.`; $('name').value = ''; $('save').showModal(); }
};
$('keep').onclick = () => { if (send({ t: 'save', name: $('name').value.trim() || '매크로 ' + (st.macros.length + 1) })) $('save').close(); };
$('drop').onclick = () => { send({ t: 'drop' }); $('save').close(); };
$('save').addEventListener('cancel', (e) => e.preventDefault());
$('macros').onclick = () => { if (st.running) return send({ t: 'stop' }); sure = 0; last = ''; items(); $('list').showModal(); };
$('listClose').onclick = () => $('list').close();
let sure = 0, last = '';
const time = (ms) => ms < 60000 ? `${Math.max(1, Math.round(ms / 1000))}초` : `${Math.floor(ms / 60000)}분 ${Math.round(ms % 60000 / 1000)}초`;
function items() {
  const now = JSON.stringify([st?.macros, sure]);
  if (now === last) return; // 적는 중인 숫자가 지워지지 않게 바뀐 때만 다시 그린다.
  last = now;
  const box = $('items'); box.replaceChildren();
  if (!st?.macros.length) { const p = document.createElement('p'); p.textContent = '아직 없어요. 녹화를 누르고 평소처럼 조작한 뒤, 녹화 끝을 누르면 여기에 저장돼요.'; box.append(p); return; }
  for (const m of st.macros) {
    const d = document.createElement('div'); d.className = 'macro';
    d.innerHTML = '<b></b><small></small><div class="row"><label>횟수 (0은 계속)<input inputmode="numeric" class="n"></label><label>한 바퀴 뒤 쉬기(초)<input inputmode="numeric" class="gap"></label></div><div class="row"><button class="del"></button><button class="main go">시작</button></div>';
    d.querySelector('b').textContent = m.name;
    d.querySelector('small').textContent = `${m.steps}번 누름 · 한 바퀴 ${time(m.ms)}`;
    const n = d.querySelector('.n'), gap = d.querySelector('.gap');
    n.value = m.times; gap.value = m.gap;
    const num = (i, max) => Math.min(max, Math.max(0, parseInt(i.value, 10) || 0));
    d.querySelector('.go').onclick = () => { if (send({ t: 'play', id: m.id, times: num(n, 99999), gap: num(gap, 86400) })) $('list').close(); };
    const del = d.querySelector('.del'); del.textContent = sure === m.id ? '정말 삭제' : '삭제';
    del.onclick = () => { if (sure === m.id) { sure = 0; send({ t: 'del', id: m.id }); } else { sure = m.id; items(); } };
    box.append(d);
  }
}

// ---- 설정 ----
$('more').onclick = () => $('opt').showModal();
$('optClose').onclick = () => $('opt').close();
$('reset').onclick = () => { $('opt').close(); page('setup'); };
$('toLive').onclick = () => page('live');
$('hasCode').onclick = () => {
  const c = prompt('연결 코드 12자'); if (c === null) return;
  if (!valid(clean(c))) return alert('코드를 다시 확인해 주세요');
  localStorage.code = code = clean(c); $('code').textContent = pretty(code); connect();
};
draw(); connect();
