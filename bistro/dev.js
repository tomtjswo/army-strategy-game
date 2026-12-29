/* 개발자 화면: 개발자 계정으로 로그인했을 때만 불러온다. 볼 수 있는 사람은 서버 규칙이 정한다.
   남이 쓴 글자가 그대로 들어 있으니 화면에 넣을 때는 꼭 esc를 거친다 */
(function () {
'use strict';
const M = window.SIM, D = window.BCLOUD.dev, esc = t => String(t ?? '').replace(/[&<>"'`]/g, c => '&#' + c.charCodeAt(0) + ';');
const num = v => Math.round(+v || 0).toLocaleString('ko-KR'), won = v => (v = +v || 0, Math.abs(v) >= 1e8 ? (v / 1e8).toFixed(1).replace(/\.0$/, '') + '억원' : Math.abs(v) >= 1e6 ? num(v / 1e4) + '만원' : num(v) + '원');
const ago = t => { if (!t) return '기록 없음'; const m = Math.max(0, (Date.now() - t) / 6e4); return m < 1 ? '방금' : m < 60 ? `${m | 0}분 전` : m < 1440 ? `${m / 60 | 0}시간 전` : `${m / 1440 | 0}일 전` };
const F = [['기본', [['name', '가게 이름'], ['money', '돈', -1e10, 1e12], ['day', '일차', 1, 99999], ['rating', '평점', 1, 5, .01]]], ['가게', [['lv', '가게 단계', 1, 6], ['tables', '테이블', 1, 20], ['out', '야외 테이블', 0, 12], ['cnt.served', '대접한 손님', 0, 1e9], ['king.n', '이긴 라이벌', 0, 8]]], ['사장님', [['boss.cook', '요리', 1, 15], ['boss.speed', '발', 1, 15], ['boss.hand', '손', 1, 15]]], ['매니저', [['mgr.cook', '요리', 1, 15], ['mgr.speed', '발', 1, 15], ['mgr.hand', '손', 1, 15]]]];
const NAME = { menu: '요리', open: '기능' }; for (const [g, l] of F) for (const [k, n] of l) NAME[k] = g === '사장님' || g === '매니저' ? `${g} ${n}` : n;
const val = (o, k) => { const [a, b] = k.split('.'); if (a === 'mgr') return (o.staff.find(p => p.mgr) || {})[b]; return b ? (o[a] || {})[b] : o[a] };
const show = (k, v) => k === 'money' ? num(v) + '원' : k === 'rating' ? (+v).toFixed(2) : k === 'name' ? v : num(v);
const read = o => { try { return o && !o.gone ? M.sanitize(JSON.parse(JSON.stringify(o))) : null } catch (e) { return null } };
const box = { get(k) { try { return JSON.parse(localStorage.getItem(k)) || {} } catch (e) { return {} } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} } };
const css = document.createElement('style'); css.textContent = `
#dev{position:fixed;inset:0;z-index:40;background:#fffaf1;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;color:#43231a;font-size:16px;line-height:1.4;word-break:keep-all}
#dev[hidden],#dev [hidden]{display:none}#dev .in{max-width:620px;margin:0 auto;padding:0 14px calc(28px + env(safe-area-inset-bottom,0px))}
#dev header{position:sticky;top:0;z-index:2;background:#d8432f;color:#fff;padding:calc(8px + env(safe-area-inset-top,0px)) 14px 8px}#dev header>div{max-width:620px;margin:0 auto;display:flex;align-items:center;gap:8px}#dev h1{font-size:19px;line-height:1.2;margin:0;flex:1;overflow-wrap:anywhere}#dev header button{flex:none}
#dev button{min-height:44px;border:0;border-radius:12px;padding:6px 14px;font:inherit;background:#ffeccd;color:#43231a;cursor:pointer}#dev header button{background:#8e2418;color:#fff}#dev .on{background:#43231a;color:#fff}#dev .go{background:#d8432f;color:#fff;font-weight:700}#dev button:disabled{opacity:.5}
#dev input{width:100%;min-height:46px;font:inherit;font-size:17px;border:2px solid #dcc3a2;border-radius:12px;padding:6px 10px;background:#fff;color:#43231a;user-select:text;-webkit-user-select:text}#dev input.ch{border-color:#d8432f;background:#fff3ec}
#dev .bar{display:flex;gap:6px;margin:10px 0;flex-wrap:wrap}#dev .bar button{flex:1;padding:6px 4px;white-space:nowrap}#dev .sum{margin:12px 0 0;color:#6b4a30}
#dev .ac{display:block;width:100%;text-align:left;margin:8px 0;padding:10px 14px}#dev .ac .nm{display:flex;gap:8px;font-size:18px;font-weight:700}#dev .ac .nm span{flex:1;text-align:left;overflow-wrap:anywhere}#dev .ac .nm em{font-style:normal;font-weight:400;font-size:15px;color:#6b4a30;flex:none}#dev .ac small{display:block;font-size:15px;color:#6b4a30}
#dev h2{font-size:18px;margin:18px 0 6px;color:#b03423}#dev .gr{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px}#dev label{display:block;font-size:15px;color:#6b4a30}#dev .w{grid-column:1/-1}#dev .uid{display:flex;gap:8px;align-items:center;margin-top:12px}#dev .uid code{flex:1;font-size:14px;overflow-wrap:anywhere;user-select:text;-webkit-user-select:text}
#dev .kv{background:#fff3c9;border-radius:14px;padding:8px 14px;display:grid;grid-template-columns:auto 1fr;gap:2px 14px}#dev .kv span:nth-child(even){text-align:right}#dev .st{min-height:22px;margin:10px 0;color:#1a6b4f;font-weight:700}#dev .st.bad{color:#b03423}
#dev .ft{position:sticky;bottom:0;background:#fffaf1;padding:10px 0 calc(10px + env(safe-area-inset-bottom,0px));display:flex;gap:8px;border-top:2px solid #f0dcc3;margin-top:16px}#dev .ft button{flex:1}#dev .cf{background:#fff3c9;border-radius:14px;padding:10px 14px;margin-top:14px}#dev .cf p{margin:4px 0;overflow-wrap:anywhere}`;
document.head.append(css);
const el = document.createElement('div'); el.id = 'dev'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '개발자 화면'); document.body.append(el);
for (const t of ['keydown', 'keyup', 'pointerdown', 'touchstart', 'wheel']) el.addEventListener(t, e => { if (t === 'keydown' && e.key === 'Escape') back(); e.stopPropagation() });
let all = [], sort = 'at', find = '', cur = null, n = 1, ed = {}, ask = null, msg = ['', 0], busy = false, y = 0;
const sum = a => { const l = [1, 2, 3].map(i => a.slots && a.slots[i]).filter(o => o && !o.gone), o = l.sort((p, q) => (+q.at || 0) - (+p.at || 0))[0]; return { a, k: l.length, o, at: +(o || {}).at || 0, g: read(o) } };
const say = (t, bad) => { msg = [t, bad]; const e = el.querySelector('.st'); if (e) { e.textContent = t; e.className = 'st' + (bad ? ' bad' : '') } };
const why = e => / 403$/.test(e.message) ? '서버 규칙이 막았어요. 파이어베이스 규칙을 확인해 주세요' : e.message === 'VER' ? '이 계정은 더 새 버전으로 저장했어요. 게임을 껐다 켠 뒤 고쳐 주세요' : e.message === 'BAD' ? '이 값으로는 저장을 읽을 수 없어서 고치지 않았어요' : '서버에 닿지 못했어요. 잠시 뒤 다시 해 주세요';
async function load() { busy = true; say('불러오는 중이에요'); draw(); try { all = (await D.list()).map(sum); say('') } catch (e) { console.warn(e); say(why(e), 1) } busy = false; draw() }
function draw() { cur ? detail() : list() }
function list() {
  const memo = box.get('bistro-dev-memo'), q = find.trim().toLowerCase(), now = Date.now(), hit = r => !q || [memo[r.a.uid], r.a.uid, ...[1, 2, 3].map(i => ((r.a.slots || {})[i] || {}).name)].some(t => String(t || '').toLowerCase().includes(q));
  const by = { at: r => r.at, money: r => r.g ? r.g.money : -1e15, day: r => r.g ? r.g.day : 0 }[sort], l = all.filter(hit).sort((a, b) => by(b) - by(a)), cnt = d => all.filter(r => now - r.at < d * 864e5).length;
  el.innerHTML = `<header><div><h1>개발자 화면</h1><button data-a="load" ${busy ? 'disabled' : ''}>새로 고침</button><button data-a="close">닫기</button></div></header><div class="in"><p class="sum">저장한 계정 ${all.length}개. 하루 안에 ${cnt(1)}개, 7일 안에 ${cnt(7)}개가 저장했어요.</p><div class="bar">${[['at', '최근 저장'], ['money', '돈'], ['day', '일차']].map(([k, t]) => `<button data-a="sort:${k}" class="${k === sort ? 'on' : ''}">${t}</button>`).join('')}</div><input id="dq" type="search" placeholder="메모, 가게 이름, UID로 찾기" aria-label="계정 찾기" value="${esc(find)}"><p class="st ${msg[1] ? 'bad' : ''}" role="status">${esc(msg[0])}</p><div id="dl"></div></div>`;
  el.querySelector('#dl').innerHTML = l.map(r => { const g = r.g, m = memo[r.a.uid]; return `<button class="ac" data-u="${esc(r.a.uid)}"><span class="nm"><span>${esc(m || (g ? g.name : '읽을 수 있는 가게 없음'))}${r.a.uid === D.me ? ' (나)' : ''}</span><em>${ago(r.at)}</em></span><small>${g ? `${m ? esc(g.name) + ', ' : ''}${g.day}일차, ${won(g.money)}, 평점 ${g.rating.toFixed(1)}` : '비어 있거나 지운 저장이에요'}</small><small>저장 칸 ${r.k}개, UID ${esc(r.a.uid.slice(0, 8))}…</small></button>` }).join('') || (busy ? '' : '<p>보여 줄 계정이 없어요.</p>');
  el.querySelector('#dq').oninput = e => { find = e.target.value; const p = e.target.selectionStart; list(); const i = el.querySelector('#dq'); i.focus(); try { i.setSelectionRange(p, p) } catch (x) {} };
}
function detail() {
  const a = cur, o = (a.slots || {})[n], g = read(o), memo = box.get('bistro-dev-memo'), bak = box.get('bistro-dev-bak')[a.uid + '/' + n], last = g && g.hist[g.hist.length - 1];
  const tabs = [1, 2, 3].map(i => { const q = (a.slots || {})[i]; return `<button data-a="slot:${i}" class="${i === n ? 'on' : ''}">${i}번 ${!q ? '빈 칸' : q.gone ? '지움' : '칸'}</button>` }).join('');
  const inp = ([k, t, lo, hi, st]) => { const v = k in ed ? ed[k] : val(g, k); return `<label class="${k === 'name' || k === 'money' ? 'w' : ''}">${t}${k === 'name' || k === 'money' ? '' : hi > 1e8 ? '' : ` (${num(lo)}~${num(hi)})`}<input data-k="${k}" class="${k in ed ? 'ch' : ''}" ${k === 'name' ? 'type="text" maxlength="12"' : `type="text" inputmode="${st ? 'decimal' : lo < 0 ? 'text' : 'numeric'}"`} value="${esc(k === 'rating' && !(k in ed) ? (+v).toFixed(2) : k in ed || k === 'name' ? v : Math.round(v))}"></label>` };
  el.innerHTML = `<header><div><button data-a="back">뒤로</button><h1>${esc(memo[a.uid] || (g ? g.name : '계정'))}</h1><button data-a="again" ${busy ? 'disabled' : ''}>새로 고침</button></div></header><div class="in"><div class="uid"><code>${esc(a.uid)}</code><button data-a="copy">UID 복사</button></div><label style="margin-top:8px">메모 (이 기기에만 남아요)<input id="dm" type="text" maxlength="20" placeholder="누구인지 적어 두기" value="${esc(memo[a.uid] || '')}"></label><div class="bar">${tabs}</div>
  ${!g ? `<p>${o && !o.gone ? '이 칸의 저장은 읽을 수 없어서 고칠 수 없어요.' : '이 칸에는 가게가 없어요.'}</p><p class="st ${msg[1] ? 'bad' : ''}" role="status">${esc(msg[0])}</p>` : `<div class="kv"><span>마지막 저장</span><span>${ago(+o.at)}</span><span>직원</span><span>${g.staff.length}명</span><span>점포</span><span>${1 + g.more.length}곳</span><span>배운 요리</span><span>${Object.keys(g.menu).length}/${Object.keys(M.DISH).length}가지</span><span>열린 기능</span><span>${Object.keys(g.open).length}/${Object.keys(M.OPEN).length}개</span><span>업적</span><span>${Object.keys(g.ach).length}/${M.ACH.length}개</span><span>총매출</span><span>${won(g.total)}</span><span>어제 남은 돈</span><span>${last ? won(last[1]) : '없음'}</span></div>
  ${F.map(([t, l]) => `<h2>${t}</h2><div class="gr">${l.map(inp).join('')}</div>${t === '기본' ? `<div class="bar">${[1e5, 1e6, 1e7].map(v => `<button data-a="add:${v}">돈 +${num(v / 1e4)}만</button>`).join('')}</div>` : ''}`).join('')}<h2>한 번에</h2><div class="bar"><button data-a="all:menu" class="${ed.menu ? 'on' : ''}">요리 모두 배우기</button><button data-a="all:open" class="${ed.open ? 'on' : ''}">기능 모두 열기</button></div>
  ${ask ? `<div class="cf"><b>이렇게 고칠까요?</b>${ask.l.map(t => `<p>${esc(t)}</p>`).join('')}<p>새 값으로 업적을 이루면 게임이 보상도 줘요.</p></div>` : ''}<p class="st ${msg[1] ? 'bad' : ''}" role="status">${esc(msg[0])}</p>${bak && !ask ? `<div class="bar"><button data-a="undo">마지막으로 고친 것 되돌리기 (${ago(bak.at)})</button></div>` : ''}
  <div class="ft">${ask ? `<button data-a="no">아니요</button><button class="go" data-a="yes" ${busy ? 'disabled' : ''}>네, 고칠게요</button>` : `<button class="go" data-a="ask" ${busy || !Object.keys(ed).length ? 'disabled' : ''}>고친 값 저장하기</button>`}</div>`}</div>`;
  el.querySelector('#dm').oninput = e => { const m = box.get('bistro-dev-memo'), t = e.target.value.trim(); if (t) m[a.uid] = t; else delete m[a.uid]; box.set('bistro-dev-memo', m) };
  for (const i of el.querySelectorAll('[data-k]')) i.oninput = () => { const k = i.dataset.k, same = k === 'name' ? i.value === g.name : k === 'rating' ? +i.value === +g.rating.toFixed(2) : i.value !== '' && +i.value === Math.round(val(g, k)); if (same) delete ed[k]; else ed[k] = i.value; i.classList.toggle('ch', !same); if (ask) { ask = null; draw(); const j = el.querySelector(`[data-k="${k}"]`); j.focus(); return } el.querySelector('[data-a=ask]').disabled = !Object.keys(ed).length };
}
/* 적은 값을 살피고, 게임이 실제로 읽을 값을 보여 준 뒤 한 번 더 묻는다 */
function review() {
  const o = cur.slots[n], g = read(o), set = {}, l = [];
  for (const [, fs] of F) for (const [k, , lo, hi, st] of fs) { if (!(k in ed)) continue;
    if (k === 'name') { const t = ed[k].replace(/[<>&"'`\\]/g, '').trim(); if (!t) return say('가게 이름을 적어 주세요', 1); set[k] = t; continue }
    const v = Number(String(ed[k]).replace(/[,\s]/g, '')); if (ed[k] === '' || !Number.isFinite(v) || v < lo || v > hi) return say(`${NAME[k]}에는 ${num(lo)}부터 ${num(hi)}까지 적을 수 있어요`, 1); set[k] = st ? Math.round(v * 100) / 100 : Math.round(v) }
  for (const k of ['menu', 'open']) if (ed[k]) set[k] = 'all';
  const x = read(D.mend(o, set)); if (!x) return say('이 값으로는 저장을 읽을 수 없어요', 1);
  for (const k in set) l.push(k === 'menu' || k === 'open' ? `${NAME[k]}: ${Object.keys(g[k]).length}개 → ${Object.keys(x[k]).length}개` : `${NAME[k]}: ${show(k, val(g, k))} → ${show(k, val(x, k))}${k !== 'name' && Math.abs(val(x, k) - set[k]) > .005 ? ' (이 가게에서는 여기까지예요)' : ''}`);
  if (!('tables' in set) && x.tables !== g.tables) l.push(`테이블도 ${g.tables}개 → ${x.tables}개로 줄어요`);
  const mc = q => Object.values(q.st).reduce((a, b) => a + b, 0); for (const [t, p, q] of [['직원', g.staff.length, x.staff.length], ['주방 기구', mc(g), mc(x)], ['야외 테이블', 'out' in set ? 0 : g.out, 'out' in set ? 0 : x.out]]) if (q < p) l.push(`주의: ${t}도 ${p} → ${q}(으)로 줄고, 되돌려도 안 돌아올 수 있어요`);
  const old = {}; for (const k in set) { const v = k === 'menu' || k === 'open' ? { ...o[k] } : val(g, k); old[k] = v; if (typeof set[k] === 'number') set[k] = val(x, k) } if (!('tables' in set) && x.tables !== g.tables) old.tables = g.tables;
  ask = { set, l, old }; say(''); draw(); el.querySelector('.cf').scrollIntoView({ block: 'center' });
}
async function write(set, old) {
  busy = true; say('저장하는 중이에요'); draw(); const u = cur.uid, i = n;
  try { const r = await D.fix(u, i, +cur.slots[i].at, set), b = box.get('bistro-dev-bak'); busy = false; ask = null;
    if (!r) { cur = await D.get(u); say('그 사이 이 계정이 저장을 새로 했어요. 새 값을 불러왔으니 확인하고 다시 저장해 주세요', 1) }
    else { cur = r; ed = {}; if (old) b[u + '/' + i] = { set: old, at: Date.now() }; else delete b[u + '/' + i]; box.set('bistro-dev-bak', b); say(old ? '고쳤어요! 그 계정에는 게임을 다시 열거나 하루가 끝날 때 들어가요' : '되돌렸어요'); if (u === D.me) window.BCLOUD.sync() }
    all = all.map(q => q.a.uid === u ? sum(cur) : q);
  } catch (e) { console.warn(e); busy = false; say(why(e), 1) } draw();
}
function back() { if (cur) { if (ask) { ask = null; return draw() } cur = null; ed = {}; msg = ['', 0]; draw(); el.scrollTop = y } else close() }
function close() { el.hidden = true; el.innerHTML = '' }
const ACT = { load, close, back, sort(k) { sort = k; list() }, slot(i) { n = +i; ed = {}; ask = null; msg = ['', 0]; draw() }, ask: review, no() { ask = null; draw() }, yes() { write(ask.set, ask.old) },
  add(v) { const g = read(cur.slots[n]), x = 'money' in ed ? +String(ed.money).replace(/[,\s]/g, '') || 0 : g.money; ed.money = String(Math.min(1e12, Math.round(x + +v))); ask = null; draw() }, all(k) { if (ed[k]) delete ed[k]; else ed[k] = 'all'; ask = null; draw() },
  undo() { const b = box.get('bistro-dev-bak')[cur.uid + '/' + n]; if (!b) return; const g = read(cur.slots[n]), x = read(D.mend(cur.slots[n], b.set)); ask = { set: b.set, old: null, l: Object.keys(b.set).map(k => k === 'menu' || k === 'open' ? `${NAME[k]}: ${Object.keys(g[k]).length}개 → ${Object.keys(x[k]).length}개` : `${NAME[k]}: ${show(k, val(g, k))} → ${show(k, val(x, k))}`) }; ed = {}; say(''); draw(); el.querySelector('.cf').scrollIntoView({ block: 'center' }) },
  async again() { busy = true; ed = {}; ask = null; say('불러오는 중이에요'); draw(); try { cur = await D.get(cur.uid); all = all.map(q => q.a.uid === cur.uid ? sum(cur) : q); say('') } catch (e) { say(why(e), 1) } busy = false; draw() },
  copy() { const t = cur.uid, no = () => { getSelection().selectAllChildren(el.querySelector('code')); say('길게 눌러 복사해 주세요') }; try { navigator.clipboard.writeText(t).then(() => say('UID를 복사했어요'), no) } catch (e) { no() } } };
el.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.u) { y = el.scrollTop; cur = all.find(r => r.a.uid === b.dataset.u).a; const o = sum(cur).o; n = [1, 2, 3].find(i => o && cur.slots[i] === o) || 1; ed = {}; ask = null; msg = ['', 0]; draw(); el.scrollTop = 0; return } const [f, v] = (b.dataset.a || '').split(':'); if (ACT[f] && !(busy && f !== 'close' && f !== 'back')) ACT[f](v) };
window.DEVUI = { get on() { return !el.hidden }, open() { el.hidden = false; cur = null; ed = {}; ask = null; load() }, close };
})();
