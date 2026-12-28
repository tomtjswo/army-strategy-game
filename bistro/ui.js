/* 화면과 조작 */
{
const S = SIM, $ = id => document.getElementById(id), KEY = 'bistro-save-1';
const won = n => (n < 0 ? '-' : '') + Math.abs(Math.round(n)).toLocaleString('ko-KR') + '원', short = n => n >= 1e6 ? (Math.round(n / 1e4)).toLocaleString('ko-KR') + '만원' : won(n);
const jo = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 44032) % 28 ? a : b), svg = id => `<svg viewBox="0 0 24 24"><use href="#${id}"/></svg>`, stars = n => `<span>${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`;
let s, day = null, tab = 'shop', speed = 1, paused = false, view, moneyNow = 0, seen = {};

/* ───── 저장: 하루 단위. 장사 중에 끄면 그날 아침부터 다시 ───── */
const ok = o => o && o.v === 1 && o.staff && o.st && o.menu;
function load() { try { const o = JSON.parse(localStorage.getItem(KEY)); if (ok(o)) { const f = S.fresh(); return S.migrate({ ...f, ...o, up: { ...f.up, ...o.up }, st: { ...f.st, ...o.st } }) } } catch (e) {} const h = window.claude?.hot?.data?.s; return ok(h) ? S.migrate(h) : null }
function save() { if (!day) try { localStorage.setItem(KEY, JSON.stringify(s)) } catch (e) {} }
let dawn = null; try { window.claude?.hot?.snapshot(() => ({ s: day ? dawn : s })) } catch (e) {}

let tt; function toast(m, ms = 2200) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms) }

/* ───── 위쪽 표시 ───── */
let lh = ''; function hud() {
  moneyNow += (s.money - moneyNow) * .2; if (Math.abs(s.money - moneyNow) < 5) moneyNow = s.money;
  const m = day ? Math.min(S.DAY_T, day.t) / S.DAY_T * 600 + 660 : 0, ck = !day ? '장사 준비' : day.closed ? '마감, 남은 손님 받는 중' : `${m / 60 | 0}:${String((m % 60 / 10 | 0) * 10).padStart(2, '0')}`;
  const h = [s.day + '일차', ck, s.rating.toFixed(1), short(moneyNow), day ? '오늘 ' + won(day.led.sales + day.led.tips) : S.SIZE_N[s.lv - 1]].join('|'); $('bar').style.width = day ? Math.min(100, day.t / S.DAY_T * 100) + '%' : 0;
  if (h === lh) return; lh = h; [$('dn').textContent, $('ck').textContent, $('rt').textContent, $('mn').textContent, $('td').textContent] = h.split('|');
}

/* ───── 준비 화면 ───── */
const buyBtn = (act, cost, label = '사기', dis) => `<button class="buy" data-a="${act}" ${dis || s.money < cost ? 'disabled' : ''}>${dis || label}${dis ? '' : `<small>${short(cost)}</small>`}</button>`;
const row = (ic, n, lv, d, btn) => `<div class="row"><img src="${view.icons[ic]}" alt=""><div><b>${n}${lv ? `<i>${lv}</i>` : ''}</b><p>${d}</p></div>${btn}</div>`;
const upRow = (k, ic) => { const u = S.UP[k], l = s.up[k]; return row(ic, u.n, l ? l + '단계' : '', u.d, buyBtn('up:' + k, S.upCost(k, l), l ? '강화' : '사기', s.lv < u.lv ? `가게 ${u.lv}단계부터` : l >= u.max ? '최고예요' : '')) };
const statBtns = (p, id) => { const pm = id === 'boss' || !!p.mgr, mx = S.statMax(pm); return `<div class="st">${Object.keys(S.STAT).map(k => { const l = p[k], c = S.trainCost(l, pm); return `<button data-a="train:${id}:${k}" ${l >= mx || s.money < c ? 'disabled' : ''} title="${S.STAT_D[k]}">${S.STAT[k]} ${l}<small>${l >= mx ? '최고예요' : '↑ ' + short(c)}</small></button>` }).join('')}</div>` };
const face = p => view.face(p.look, p.mgr ? 'mgr' : 'staff');
const trait = p => p.trait ? `<span class="tr ${S.TRAIT[p.trait].bad ? 'bad' : ''}">${S.TRAIT[p.trait].n}</span> <small>${S.TRAIT[p.trait].d}</small>` : '';
const offer = p => p.mgr || !p.offer || p.days > 3 ? '' : p.offer.no ? '<div class="off">다른 일정이 있어서 재계약은 어렵대요</div>' : `<div class="off"><span>${p.offer.days}일 더 일하고 싶대요.<br>새 일당 ${won(p.offer.pay)}</span><button class="buy" data-a="renew:${p.id}">재계약</button></div>`;
const PAGE = {
  shop() { const L = s.lv, nx = S.SIZE[L], mx = S.tableMax(s);
    return (nx ? `<div class="row big"><div><b>${jo(S.SIZE_N[L], S.SIZE_N[L].endsWith('실') ? '로' : '으로', '로')} 넓히기</b><p>테이블 ${nx[0] / 4 * nx[1]}개까지, 알바 ${nx[2]}명까지. 월세는 하루 ${short(nx[3])}</p></div>${buyBtn('expand', nx[4], '넓히기')}</div>` : `<div class="row big"><div><b>전설의 대식당</b><p>더 넓힐 곳이 없어요. 동네에서 제일 큰 가게예요</p></div></div>`)
      + row('k_table', '테이블', `${s.tables}/${mx}개`, '두 명씩 앉을 수 있어요. 자리가 늘면 손님도 늘어요', buyBtn('table', S.tableCost(s.tables), '놓기', s.tables >= mx ? '자리가 없어요' : '')) + upRow('deco', 'k_plant') + upRow('ad', 'k_sign') + `<h3>가게 스타일 <small>인테리어를 강화하면 더 열려요</small></h3><div class="sty">${VIEW.STYLE.map((y, i) => `<button data-a="style:${i}" class="${VIEW.styleOf(s) === i ? 'on' : ''}" ${s.up.deco < y.req ? 'disabled' : ''}><img src="${view.icons['style' + i]}" alt="">${y.n}<small>${s.up.deco < y.req ? `인테리어 ${y.req}단계` : VIEW.styleOf(s) === i ? '사용 중' : '바꾸기'}</small></button>`).join('')}</div>` },
  cook() { const u = S.slotUsed(s), mx = S.slotMax(s);
    return `<h3>조리대 <small>놓을 자리 ${u}/${mx}</small></h3>` + Object.entries(S.ST).map(([k, d]) => row('k_' + k, d.n, s.st[k] + '개', `${d.verb}용. ` + Object.entries(S.DISH).filter(([, x]) => x.st === k).map(([, x]) => x.n).join(', '), buyBtn('st:' + k, S.stCost(k, s.st[k]), '놓기', s.lv < d.lv ? `가게 ${d.lv}단계부터` : u >= mx ? '자리가 없어요' : ''))).join('')
      + `<h3>주방 장비 <small>그릇 ${S.plates(s)}장</small></h3>` + upRow('fire', 'k_fire') + upRow('timer', 'k_timer') + upRow('fridge', 'k_fridge') + upRow('plate', 'dirty') + upRow('sink', 'k_sink') + upRow('washer', 'k_washer') },
  menu() { const ing = d => `<div class="ing">${d.ing.map(g => `<span><img src="${view.icons['i_' + g]}" alt="">${S.ING[g]}</span>`).join('')}</div>`, on = S.menuOn(s).length;
    return `<p class="note" style="margin-top:10px">메뉴판에 ${on}가지가 있어요. 종류가 많을수록 손님이 조금씩 늘어요.</p>` + [['pot', '끓이는 요리'], ['grill', '굽는 요리'], ['fry', '튀김 요리'], ['oven', '화덕 요리'], [null, '불 없이 만드는 요리']].map(([st, title]) => `<h3>${title}</h3>` + Object.entries(S.DISH).filter(([, d]) => d.st === st).sort((a, b) => a[1].price - b[1].price).map(([id, d]) => { const l = s.menu[id], need = d.st && !s.st[d.st];
      if (!l) return '<div class="pr">' + row(id, d.n, '', `${won(d.price)}에 팔아요. 재료비 ${won(d.cost)}${d.st ? ', ' + S.ST[d.st].n + ' 필요' : ', 불이 필요 없어요'}`, buyBtn('learn:' + id, d.buy, '배우기', s.lv < d.lv ? `가게 ${d.lv}단계부터` : '')) + ing(d) + '</div>';
      const on = !s.off[id] && !need; return `<div class="pr">${row(id, d.n, l + '단계', `${won(S.price(s, id))}에 팔아요. 재료비 ${won(d.cost)}${need ? `. ${S.ST[d.st].n}부터 놓아 주세요` : ''}`, buyBtn('recipe:' + id, S.recipeCost(id, l), '연구', l >= 6 ? '최고예요' : ''))}${ing(d)}<button class="buy ${on ? 'on' : 'alt'}" style="width:100%;margin-top:6px" data-a="off:${id}" ${need ? 'disabled' : ''}>${on ? '메뉴판에 있어요' : '메뉴판에서 뺐어요'}</button></div>` }).join('')).join('') },
  crew() { const full = s.staff.length >= S.staffMax(s), left = p => p.days <= 1 ? '<span class="dn">오늘이 마지막 날</span>' : `${p.days}일 남음`, sum = s.staff.reduce((a, p) => a + S.wage(p), 0);
    return `<h3>우리 식구 <small>${s.staff.length}/${S.staffMax(s)}명, 오늘 나갈 일당 ${won(sum)}</small></h3><p class="note">메인 자리를 정하면 그 일부터 해요. 한가해지면 바쁜 자리를 알아서 도와요.</p>` + s.staff.map(p => `<div class="pr"><div class="row"><img src="${face(p)}" alt=""><div><b>${p.name}${p.mgr ? '<i>매니저</i>' : ''}</b><p>${p.mgr ? '늘 함께하는 든든한 매니저. 일당이 없어요' : `일당 ${won(p.pay)}, ${left(p)}`}</p></div>${p.mgr ? '' : `<button class="buy alt" data-a="fire:${p.id}">${seen.fire === p.id ? '정말요?' : '해고'}</button>`}</div>${p.trait ? `<p style="margin:4px 0">${trait(p)}</p>` : ''}${offer(p)}${statBtns(p, p.id)}<p class="rl0">메인 자리</p><div class="rl">${Object.entries(S.ROLE).map(([k, n]) => `<button class="${p.role === k ? 'on' : ''}" data-a="role:${p.id}:${k}">${n}</button>`).join('')}</div></div>`).join('')
      + `<h3>들어온 이력서 <small>${s.cands.length}장</small></h3><p class="note">${full ? '정원이 꽉 찼어요. 가게를 넓히거나 자리를 비워야 뽑을 수 있어요.' : s.rating < 2.5 ? '평점이 낮아서 지원하는 사람이 적어요.' : s.rating >= 4 ? '평점이 좋아서 일하고 싶어 하는 사람이 많아요.' : '평점이 오르면 이력서가 더 많이 들어와요.'}</p>`
      + (s.cands.length ? s.cands.map(p => `<article class="cv"><header>이력서<small>${p.keep <= 1 ? '오늘까지만 기다려요' : `${p.keep}일 동안 기다려요`}</small></header><div class="id"><img src="${face(p)}" alt=""><div><b>${p.name}</b><p>“${p.intro}”</p></div></div>${p.trait ? `<p style="margin:0 0 8px">${trait(p)}</p>` : ''}<div class="gs">${Object.keys(S.STAT).map(k => `<span>${S.STAT[k]}</span><i><u style="width:${p[k] * 10}%"></u></i><b>${p[k]}</b>`).join('')}</div><footer><div>일당 <b>${won(p.pay)}</b><br>일할 날 <b>${p.days}일</b></div><button class="buy" data-a="hire:${p.id}" ${full ? 'disabled' : ''}>${full ? '자리 없음' : '뽑기'}</button></footer></article>`).join('') : '<p class="note">오늘은 들어온 이력서가 없어요. 내일 다시 확인해 보세요.</p>') },
  me() { const m = s.staff.find(p => p.mgr), perks = w => Object.entries(S.PERK).filter(([, p]) => p.who === w).map(([k, p]) => { const l = s.perk[k]; return `<div class="row"><div><b>${p.n}${l ? `<i>${l}단계</i>` : ''}</b><p>${p.d}</p></div>${buyBtn('perk:' + k, S.perkCost(s, k), l ? '강화' : '배우기', l >= p.max ? '최고예요' : '')}</div>` }).join('');
      return `<p class="note" style="margin-top:12px">사장님과 매니저는 떠나지 않아요. 비싼 대신 한 번 강화하면 영원히 남고, 능력치도 15까지 올라가요.</p><h3>사장님</h3><div class="pr"><div class="row"><img src="${view.face(s.boss.look, 'boss')}" alt=""><div><b>사장님</b><p>말풍선을 누르면 직접 가서 일해요</p></div></div>${statBtns(s.boss, 'boss')}</div>${perks('boss')}`
      + `<h3>매니저</h3><div class="pr"><div class="row"><img src="${face(m)}" alt=""><div><b>${m.name}</b><p>알바들을 이끄는 든든한 매니저예요</p></div></div>${statBtns(m, m.id)}</div>${perks('mgr')}`
      + '<h3>능력치 설명</h3>' + Object.keys(S.STAT).map(k => `<p style="margin:6px 0;font-size:15px">${S.STAT[k]}: ${S.STAT_D[k]}</p>`).join('') + `<h3>지금까지</h3><p style="margin:4px 0 10px">번 돈 ${short(s.total)}, 하루 최고 순이익 ${short(s.best)}</p>
      <div class="rl" style="grid-template-columns:repeat(3,minmax(0,1fr))"><button data-a="help">하는 법</button><button data-a="mute">소리 ${SFX.on ? '끄기' : '켜기'}</button><button data-a="reset">${seen.reset ? '다 지울까요?' : '처음부터'}</button></div>` },
};
function page(keep) { const p = $('page'), y = p.scrollTop; p.innerHTML = (tab === 'shop' ? `<div id="gl2"><span>오늘의 목표: ${S.goalText(s.goal)}</span><span>+${short(s.goal.rw)}</span></div>` : '') + PAGE[tab](); p.scrollTop = keep ? y : 0; for (const b of $('tabs').children) b.classList.toggle('on', b.dataset.t === tab);
  const e = S.EVENT[s.ev], n = Math.round(S.expect(s) * 1.65); for (const b of $('tabs').children) if (b.dataset.t === 'crew') b.innerHTML = '알바' + (s.staff.some(p => p.offer && p.days <= 3) ? '<em>!</em>' : s.cands.length ? `<em>${s.cands.length}</em>` : ''); $('fore').innerHTML = `<b>${S.SEASON[S.season(s)]}, ${e.n}</b><span>${e.d}</span><span>예상 손님 ${n}명쯤</span>`; $('open').textContent = `${s.day}일차 장사 시작` }
const ACT = {
  style(i) { s.style = +i; SFX.play('buy'); view.buildShop(s); done() },
  expand() { pay(S.SIZE[s.lv][4], () => { s.lv++; toast(`${jo(S.SIZE_N[s.lv - 1], '이', '가')} 됐어요!`) }, 1) }, table() { pay(S.tableCost(s.tables), () => s.tables++, 1) },
  up(k) { pay(S.upCost(k, s.up[k]), () => s.up[k]++, k === 'deco' || k === 'washer') }, st(k) { pay(S.stCost(k, s.st[k]), () => s.st[k]++, 1) },
  learn(k) { pay(S.DISH[k].buy, () => { s.menu[k] = 1; toast(`${S.DISH[k].n}, 이제 팔 수 있어요!`) }) }, recipe(k) { pay(S.recipeCost(k, s.menu[k]), () => s.menu[k]++) },
  off(k) { if (s.off[k]) delete s.off[k]; else if (S.menuOn(s).length > 1) s.off[k] = 1; else return toast('메뉴가 하나는 있어야 해요'); done() },
  train(id, k) { const p = id === 'boss' ? s.boss : s.staff.find(p => p.id === id); pay(S.trainCost(p[k], id === 'boss' || p.mgr), () => p[k]++) }, perk(k) { pay(S.perkCost(s, k), () => s.perk[k]++) }, role(id, k) { s.staff.find(p => p.id === id).role = k; done() },
  hire(id) { const p = s.cands.find(p => p.id === id); if (!p || s.staff.length >= S.staffMax(s)) return; s.cands = s.cands.filter(c => c !== p); s.staff.push(p); SFX.play('buy'); toast(`${p.name} 알바가 오늘부터 ${p.days}일 동안 일해요!`); done() },
  renew(id) { const p = s.staff.find(p => p.id === id); if (p && S.renew(p)) { SFX.play('buy'); toast(`${p.name} 알바와 재계약했어요. 이제 ${p.days}일 남았어요!`); done() } },
  fire(id) { if (seen.fire !== id) { seen.fire = id; page(1); return } seen.fire = 0; s.staff = s.staff.filter(p => p.id !== id); done() },
  help() { intro() }, mute() { SFX.toggle(); page(1) }, reset() { if (!seen.reset) { seen.reset = 1; page(1); return } seen = {}; s = S.fresh(); moneyNow = s.money; tab = 'shop'; view.buildShop(s); save(); prep(); intro() },
};
function pay(c, f, rebuild) { if (s.money < c) return SFX.play('no'); s.money -= c; f(); SFX.play('buy'); if (rebuild) view.buildShop(s); done() }
function done() { save(); page(1) }
function prep() { day = null; document.body.classList.add('p'); $('prep').hidden = false; $('work').hidden = $('goal').hidden = $('cheer').hidden = true; $('ord').innerHTML = ''; clearBub(); page(); size() }

/* ───── 장사 ───── */
function start() {
  if (!S.menuOn(s).length) return toast('메뉴판에 올린 음식이 없어요'); dawn = JSON.parse(JSON.stringify(s)); view.clearDyn(); day = new S.Day(s); paused = false; ctl(); document.body.classList.remove('p'); $('prep').hidden = true; $('work').hidden = $('goal').hidden = $('cheer').hidden = false; $('cheer').className = ''; extraK = ''; crew(1); size(); SFX.play('open');
  if (s.day === 1) hints = [[1, '손님이 와요. 매니저가 알아서 일하지만 혼자라 바빠요'], [14, '말풍선을 누르면 사장님이 대신 가서 해요. 한번 눌러 보세요!'], [45, '불 위 음식은 빨리 꺼내야 해요. 늦으면 타서 재료비를 날려요'], [75, '기다리다 지친 손님을 누르면 사장님이 달래 줘요']]; else hints = [];
}
let hints = [], ch = '', extraK = '';
function extra() { const g = s.goal, l = day.led, n = S.goalNow(g, l), ok = g.n && n >= g.n, no = !g.n && n > 0, c = day.cheerT > 0 ? Math.ceil(day.cheerT) : day.cheered ? -1 : 0, k = [n, c].join(); if (k === extraK) return; extraK = k;
  $('goal').className = ok ? 'ok' : no ? 'no' : ''; $('goal').innerHTML = `<b>오늘의 목표${ok ? ' 달성!' : no ? ' 실패' : ''}</b>${S.goalText(g)}${g.n && !ok ? ` (${n.toLocaleString('ko-KR')})` : ''}`; $('cheer').className = c > 0 ? 'on' : c < 0 ? 'used' : ''; $('cheer').textContent = c > 0 ? `힘내요! ${c}` : c < 0 ? '내일 또!' : '힘내자!' }
$('cheer').onclick = () => { if (!day) return; if (day.cheer()) { SFX.play('open'); toast(`모두 힘내서 ${Math.round(day.cheerT)}초 동안 훨씬 빨리 일해요!`) } else toast('응원은 하루에 한 번만 할 수 있어요') };
function crew(force) { const h = day.actors.map(a => (a.job ? (day.helping(a) ? '돕기: ' : '') + S.TASK_N[a.job.type] : a.boss ? '눌러서 시켜 주세요' : '할 일 찾는 중') + (a.boss && a.q.length ? ` +${a.q.length}` : '')); const k = h.join(); if (!force && k === ch) return; ch = k;
  if (force) $('crew').innerHTML = day.actors.map(a => `<div class="cr ${a.boss ? 'boss' : ''}"><img src="${a.boss ? view.face(a.p.look, 'boss') : face(a.p)}" alt=""><span>${a.boss ? '사장님' : a.p.name + (a.p.role !== 'all' ? ` (${S.ROLE[a.p.role]})` : '')}<small></small></span></div>`).join(''); [...$('crew').querySelectorAll('small')].forEach((e, i) => { e.textContent = h[i]; e.closest('.cr').classList.toggle('help', day.helping(day.actors[i])) }) }
const ctl = () => { $('pause').textContent = paused ? '계속' : '멈춤'; $('pause').classList.toggle('on', paused); $('spd').textContent = speed + '배속' };
const SAY = { stove: '비어 있는 조리대가 없어요', plate: '깨끗한 그릇이 없어요. 설거지부터!', taken: '알바가 벌써 하고 있어요', full: '할 일이 너무 많이 밀렸어요', mine: '지금 하고 있어요' };
function order(k) { if (!day || !k) return; const r = day.command(k); if (r === 'ok') { SFX.play('tap'); seen.cmd = 1 } else if (r !== 'cancel') { SFX.play('no'); toast(SAY[r]) } }

/* 말풍선: 화면 좌표로 옮긴 단추 */
const els = new Map(); function clearBub() { els.clear(); $('bub').innerHTML = '' }
function put(key, cls, html, x, y, bar, task) { let e = els.get(key); if (!e) { const n = document.createElement(task ? 'button' : 'div'); $('bub').append(n); e = { n, cls: '', html: '' }; els.set(key, e); if (task) n.addEventListener('click', () => order(e.task)) } e.seen = true; e.task = task;
  if (e.cls !== cls) e.n.className = e.cls = cls; if (e.html !== html) { e.n.innerHTML = e.html = html; e.bar = e.n.querySelector('u i'); if (task) e.n.setAttribute('aria-label', S.TASK_N[task.type]) } if (e.bar) { e.bar.style.width = Math.max(0, bar * 100) + '%'; e.bar.style.background = bar > .55 ? '#4cc07f' : bar > .28 ? '#ffb21f' : '#ff4b33' } e.n.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)` + (e.k ? ` scale(${e.k})` : ''); return e }
function bubbles() {
  for (const e of els.values()) e.seen = false; const P = (x, y, z) => view.toScreen(x, y, z), b = day.boss, cell = view.cell(), kf = Math.max(.72, Math.min(1.1, cell / 40));
  const stat = k => { const q = b.q.findIndex(q => q.key === k.key); if (q >= 0) return [' me', `<em>${q + 1}</em>`]; const o = day.owner(k.key); return o ? [o.boss ? ' me' : ' ow', ''] : [k.no ? ' off' : '', ''] };
  const T = new Map(day.tasks.map(k => [k.key, k])), B = (key, k, ic, x, y, z, o = {}) => { const [c, em] = stat(k), [X, Y] = P(x, y, z); const e = put(key, 'b' + c + (o.ur && !c ? ' ur' : ''), (o.img ? `<img src="${view.icons[ic]}" alt="">` : svg(ic)) + (em || (o.n > 1 ? `<em>${o.n}</em>` : '')) + (o.tag ? `<s class="${o.tag}">${S.KIND[o.tag].n}</s>` : '') + (o.bar != null ? '<u><i></i></u>' : ''), X, Y, o.bar, k); e.k = kf };
  for (const p of day.parties) { const g = p.guests[0], calm = { key: 'calm:' + p.id, type: 'calm', ref: p }, tx = p.table && p.table.x, tz = p.table && p.table.z;
    if (p.state === 'queue') { if (g.x > -2 && g.x < day.L.W + 1) B('p' + p.id, calm, p.calm ? 'wait' : p.pat < .5 ? 'calm' : 'wait', g.x, 1.25, g.z, { bar: p.pat, tag: p.kind }) }
    else if (p.state === 'order') B('p' + p.id, T.get('order:' + p.id) || { key: 'order:' + p.id, type: 'order', ref: p }, 'order', tx, 1, tz, { tag: p.kind, bar: p.pat, ur: p.pat < .35 });
    else if (p.state === 'rude') { const k = T.get('persuade:' + p.id); if (k) B('p' + p.id, k, 'persuade', tx, 1, tz, { tag: 'rude', bar: p.rt / S.RUDE_T, ur: 1 }) }
    else if (p.state === 'wait') { const w = p.guests.find(g => !g.served) || g, sv = T.get('serve:' + p.id); B('p' + p.id, sv || calm, w.dish, tx, 1, tz, { tag: p.kind, bar: p.pat, img: 1, n: p.n - p.got, ur: p.pat < .3 }) } }
  const cooks = day.tasks.filter(k => k.type === 'cook'); if (cooks.length) { const q = cooks.find(k => !k.no && !b.q.some(q => q.key === k.key)) || cooks[0]; B('cook', q, 'cook', day.L.boards[0], 1.1, 0, { n: cooks.length }) }
  for (const v of day.stoves) if (v.item) { const it = v.item, k = T.get((it.state === 'burnt' ? 'burnt:' : 'take:') + v.i); if (it.state === 'cook') { const [X, Y] = P(v.x, 1.2, 0); const e = put('c' + v.i, 'b sm', `<img src="${view.icons[it.dish]}" alt=""><u><i></i></u>`, X, Y, it.prog); e.k = kf; if (e.bar) e.bar.style.background = '#ff9a2e' } else if (k) B('s' + v.i, k, it.state === 'burnt' ? 'burnt' : 'take', v.x, 1.2, 0, { ur: it.state === 'ready', bar: it.state === 'ready' ? 1 - it.danger : null }) }
  for (const k of day.tasks) { if (k.type === 'clear') B(k.key, k, 'clear', k.x, .95, k.z); if (k.type === 'sweep') B(k.key, k, 'sweep', k.x, .9, k.z, { ur: 1 }); if (k.type === 'serve') B('cs' + k.ref.id, k, 'serve', k.x, 1.05, 3); if (k.type === 'wash') B(k.key, k, 'wash', k.x, 1.2, 0, { n: day.dirty, ur: day.clean < 1 }) }
  for (const a of day.actors) if (a.job && (a.boss || cell > 38)) { const [X, Y] = P(a.x, 1.55, a.z); put('say' + a.id, 'say' + (a.boss ? ' boss' : ''), S.TASK_N[a.job.type], X, Y) }
  for (const [k, e] of els) if (!e.seen) { e.n.remove(); els.delete(k) }
  tickets(T);
}
const ord = new Map(); let ordK = ''; function tickets() { // 주문서: 누르면 사장이 그 요리를 맡는다
  const l = day.tickets.filter(k => k.party && k.state !== 'done').slice(0, 24), k = l.map(t => t.id + t.state + (t.claimed ? 1 : 0)).join(); const o = $('ord');
  if (k !== ordK) { ordK = k; o.innerHTML = l.map(t => `<button class="${t.state === 'wait' ? '' : t.state === 'counter' || t.state === 'carry' ? 'done' : t.state === 'burnt' ? 'hot' : 'go'}" data-id="${t.id}" aria-label="${S.DISH[t.dish].n}"><img src="${view.icons[t.dish]}" alt="">${{ wait: '대기', prep: '손질', cook: '조리', ready: '꺼내요', burnt: '탔어요', counter: '완성', carry: '나가요' }[t.state]}<u><i></i></u></button>`).join('') }
  [...o.children].forEach((e, i) => { const p = l[i].party.pat, b = e.lastChild.firstChild; b.style.width = Math.max(0, p * 100) + '%'; b.style.background = p > .55 ? '#4cc07f' : p > .28 ? '#ffb21f' : '#ff4b33' });
}
$('ord').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !day) return; const t = day.tickets.find(t => t.id === +b.dataset.id); if (!t) return; const k = day.tasks.find(k => k.ref === t || (k.ref.item === t) || (k.type === 'serve' && t.state === 'counter' && k.ref === t.party)); k ? order(k) : toast(t.state === 'cook' ? '아직 익는 중이에요' : SAY.taken) });
function pop(txt, cls, x, z) { const e = document.createElement('div'), [X, Y] = view.toScreen(x, 1.3, z); e.className = 'pop ' + cls; e.textContent = txt; e.style.transform = `translate3d(${X}px,${Y}px,0)`; $('bub').append(e); setTimeout(() => e.remove(), 1500) }
function events() { for (const e of day.ev.splice(0)) { const t = e.t;
  if (t === 'pay') { pop('+' + won(e.sum), 'gold', e.x, e.z); SFX.play('pay') } else if (t === 'review') { pop('★ ' + e.stars, e.stars < 3 ? 'bad' : 'gold', e.x, e.z + .8); if (e.stars < 3) SFX.play('mad'); if (e.vip) toast(`블로거가 별 ${e.stars}개를 줬어요!`) } else if (t === 'burn') { pop(`탔어요! -${won(e.cost)}`, 'bad', e.x, .5); SFX.play('burn') } else if (t === 'rude') { toast('진상 손님이에요! 설득해서 내보내야 다른 손님이 편해요', 3500); SFX.play('mad') } else if (t === 'persuaded') { pop('알겠어요, 갈게요', '', e.x, e.z); SFX.play('ding') } else if (t === 'spill') { toast(e.by ? '진상 손님이 쓰레기통을 차고 나갔어요!' : '쓰레기통이 넘어졌어요! 얼른 치워 주세요', 3000); SFX.play('burn') } else if (t === 'crash') { pop('접시를 깼어요!', 'bad', e.x, e.z); SFX.play('burn') } else if (t === 'trash') pop('버렸어요', 'bad', e.x, e.z); else if (t === 'calm') pop('조금 더 기다릴게요', '', e.x, e.z); else if (t === 'close') toast('마감! 남은 손님만 받고 문을 닫아요'); else if (t === 'over') settle(); else SFX.play(t) } }

/* ───── 정산 ───── */
function settle() {
  const l = day.led; clearBub(); $('ord').innerHTML = ''; $('work').hidden = $('goal').hidden = $('cheer').hidden = true; const d = l.r1 - l.r0, rv = l.rev.slice().sort((a, b) => b[2] - a[2] || Math.random() - .5).slice(0, 3), lose = l.lost, left = l.guests - l.served - l.lost - l.rude; day = null; save(); SFX.play(l.net >= 0 ? 'open' : 'mad');
  $('modal').innerHTML = `<div role="dialog" aria-modal="true" aria-label="하루 정산"><h2>${l.day}일차 정산</h2><p>손님 ${l.guests}명 가운데 ${l.served}명이 먹고 갔어요.${lose ? ` ${lose}명은 기다리다 떠났어요.` : ''}${l.rude ? ` 진상 손님도 ${l.rude}명 있었어요.` : ''}${left > 0 ? ` ${left}명은 마감 때문에 못 들어왔어요.` : ''}</p>
  <div class="stars">${svg('star')}<b>${l.r1.toFixed(2)}</b><span class="${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(2)}</span></div><div class="rv">${rv.map(r => `<div>${r[2] ? '블로거: ' : ''}${r[1]}${stars(r[0])}</div>`).join('')}</div>
  <div class="bill"><div>음식 판 돈<b>${won(l.sales)}</b></div><div>팁<b>${won(l.tips)}</b></div>${l.goalOk ? `<div class="up">목표 달성 보상<b>${won(l.reward)}</b></div>` : ''}<div class="m"><span>재료비${l.waste ? ` <small>태우거나 버린 것 ${won(l.waste)}</small>` : ''}</span><b>${won(-l.ing)}</b></div>${l.broke ? `<div class="m">깨진 접시<b>${won(-l.broke)}</b></div>` : ''}<div class="m">알바비<b>${won(-l.wage)}</b></div><div class="m">가게 월세<b>${won(-l.rent)}</b></div><div class="sum ${l.net < 0 ? 'm' : ''}">오늘 남은 돈<b>${won(l.net)}</b></div></div>
  ${l.bye.length ? `<p>${l.bye.join(', ')} 알바가 약속한 날을 다 채우고 떠났어요.</p>` : ''}${!l.goalOk ? `<p>오늘의 목표는 아쉽게 놓쳤어요: ${S.goalText(l.goal)}</p>` : ''}${s.staff.filter(p => p.offer && !p.offer.no && p.days <= 3).map(p => `<p class="up">${p.name} 알바가 재계약하고 싶대요. ${p.days}일 남았어요.</p>`).join('')}${s.fresh ? `<p>새 이력서가 ${s.fresh}장 들어왔어요.</p>` : '<p>오늘은 새 이력서가 없어요.</p>'}${s.money < 0 ? `<p class="dn">빚이 ${won(-s.money)} 있어요. 갚을 때까지는 새로 살 수 없어요. 알바비를 줄이고 직접 뛰어 보세요.</p>` : ''}<button class="cta" id="next">${s.day}일차 준비하기</button></div>`; $('modal').hidden = false; $('next').onclick = () => { SFX.play('tap'); $('modal').hidden = true; view.sn === S.season(s) ? view.clearDyn() : view.buildShop(s); prep() }; $('next').focus({ preventScroll: true });
}
function intro() {
  $('modal').innerHTML = `<div role="dialog" aria-modal="true" aria-label="하는 법"><h2>사장님, 어서 오세요!</h2><p>작은 분식집과 솜씨 좋은 매니저 한 명으로 시작해요. 매니저와 알바는 스스로 일하고, 바쁠 때는 사장님이 도와주면 돼요.</p><div class="how"><div>${svg('order')}<span>말풍선을 누르면 사장님이 가서 그 일을 해요. 여러 개를 미리 눌러 둘 수도 있어요</span></div><div>${svg('take')}<span>다 익은 음식은 얼른 꺼내요. 타면 재료비가 날아가요</span></div><div>${svg('wash')}<span>깨끗한 그릇이 없으면 요리를 못 해요</span></div><div style="color:#ffb21f">${svg('star')}<span style="color:var(--ink)">맛있고 빠르면 평점이 올라 손님이 늘어요. 손님이 늘면 그만큼 바빠져요</span></div></div><button class="cta" id="next">시작할게요</button></div>`; $('modal').hidden = false; $('next').onclick = () => { SFX.wake(); SFX.play('tap'); $('modal').hidden = true };
}

/* ───── 조작 ───── */
$('tabs').onclick = e => { const t = e.target.closest('button')?.dataset.t; if (t) { tab = t; seen = {}; page(); SFX.play('tap') } };
$('page').onclick = e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [a, ...r] = b.dataset.a.split(':'); ACT[a](...r) };
$('open').onclick = start; $('pause').onclick = () => { paused = !paused; ctl() }; $('spd').onclick = () => { speed = speed % 3 + 1; ctl() };
addEventListener('pointerdown', () => SFX.wake(), true);
addEventListener('keydown', e => { if (!day) return; if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); $('pause').click() } if (e.key >= 1 && e.key <= 3) { speed = +e.key; ctl() } });
{ const cv = $('gl'), pt = new Map(); let mv = 0, pd = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 1) mv = 0; else { mv = 99; const [a, b] = [...pt.values()]; pd = Math.hypot(a[0] - b[0], a[1] - b[1]) } });
  cv.addEventListener('pointermove', e => { const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; mv += Math.abs(dx) + Math.abs(dy); p[0] = e.clientX; p[1] = e.clientY;
    if (pt.size > 1) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) view.zoom = S.clamp(view.zoom * d / pd, 1, 3); pd = d; view.place() } else if (mv > 8 && view.zoom > 1) { const c = view.cell(); view.pan[0] -= dx / c; view.pan[1] -= dy / c; view.place() } });
  const up = e => { if (pt.delete(e.pointerId) && mv < 9 && e.type === 'pointerup' && day) tapFloor(e.clientX, e.clientY) }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); view.zoom = S.clamp(view.zoom * Math.exp(-e.deltaY * .0015), 1, 3); view.place() }, { passive: false }); }
function tapFloor(px, py) { // 물건을 눌러도 되고, 빈 바닥을 누르면 사장이 걸어간다
  const [x, z] = view.toFloor(px, py, .5); let b = null, bd = .95; for (const k of day.tasks) { const w = k.type === 'order' || k.type === 'clear' ? .5 : 1, d = Math.hypot((x - k.x) * w, z - k.z) + (k.no ? .5 : 0); if (d < bd && !day.boss.q.some(q => q.key === k.key)) { bd = d; b = k } }
  if (b) return order(b); const f = view.toFloor(px, py); if (day.moveBoss(f[0], f[1])) SFX.play('tap') }

function size() { const w = innerWidth, h = innerHeight, side = w >= 760 && w > h, p = !$('prep').hidden, t = $('hud').offsetHeight; view.resize(w, h, [t + (p ? 6 : 74), p && side ? 404 : 4, p ? (side ? 10 : $('prep').offsetHeight + 4) : $('work').offsetHeight + 6, 4]) }
addEventListener('resize', size);

let last = 0; function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
  if (day) { const n = paused || !$('modal').hidden ? 0 : speed; for (let i = 0; i < n * 2; i++) day.step(dt / 2); events(); if (day) { if (hints[0] && day.t > hints[0][0]) { const h = hints.shift(); if (!(h[0] === 14 && seen.cmd)) toast(h[1], 5000) } view.sync(day, n ? dt * Math.min(n, 2) : 0, now); bubbles(); crew(); extra() } }
  else if ($('modal').hidden || !$('prep').hidden) view.idle(s, dt);
  hud(); view.render();
}
const old = load(); s = old || S.fresh(); moneyNow = s.money;
try { view = new VIEW.View($('gl')); view.buildShop(s); prep(); if (!old) intro(); $('load').remove(); requestAnimationFrame(frame); document.fonts?.ready.then(size) }
catch (e) { $('load').textContent = '이 기기에서는 3D 화면을 열 수 없어요'; console.error(e) }
window.BISTRO = { get s() { return s }, get day() { return day }, set speed(v) { speed = v }, view, order, start, rebuild() { view.buildShop(s); prep() } }; // 시험용
}
