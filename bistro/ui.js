/* 화면과 조작 */
{
const S = SIM, $ = id => document.getElementById(id);
const won = n => (n < 0 ? '-' : '') + Math.abs(Math.round(n)).toLocaleString('ko-KR') + '원', short = n => n >= 1e6 ? (Math.round(n / 1e4)).toLocaleString('ko-KR') + '만원' : won(n);
const jo = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 44032) % 28 ? a : b), svg = id => `<svg viewBox="0 0 24 24"><use href="#${id}"/></svg>`, stars = n => `<span>${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`;
let mode = 'title', demo = null, s, day = null, tab = 'shop', speed = 1, paused = false, view, moneyNow = 0, seen = {};

/* ───── 저장: 하루 단위, 세 칸. 장사 중에 끄면 그날 아침부터 다시 ───── */
const mem = {}, store = { get(k) { try { const v = localStorage.getItem(k); return v === null ? mem[k] ?? null : v } catch (e) { return mem[k] ?? null } }, set(k, v) { mem[k] = v; try { localStorage.setItem(k, v); return true } catch (e) { return false } }, del(k) { delete mem[k]; try { localStorage.removeItem(k) } catch (e) {} } };
const SLOTS = [1, 2, 3], SK = n => 'bistro-slot-' + n; let slot = 0, dawn = null;
const readSlot = n => { try { const o = JSON.parse(store.get(SK(n))), g = o && S.sanitize(o); if (g) g.at = +o.at || 0; return g } catch (e) { return null } };
function save() { if (day || !slot) return; const good = store.set(SK(slot), JSON.stringify({ ...s, at: Date.now() })); store.set('bistro-last', String(slot)); if (!good && !seen.nosave) { seen.nosave = 1; toast('이 브라우저는 저장을 막아 두었어요. 메뉴에서 저장 코드를 복사해 두세요', 5000) } }
{ const old = store.get('bistro-save-1'); if (old) { if (!SLOTS.some(n => store.get(SK(n)))) { store.set(SK(1), old); store.set('bistro-last', '1') } store.del('bistro-save-1') } } // 저장 칸이 하나뿐이던 때의 저장
const toCode = o => 'KS1.' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))), fromCode = t => { try { t = t.trim(); if (!t.startsWith('KS1.')) return null; return S.sanitize(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.slice(4).replace(/\s/g, '')), c => c.charCodeAt(0))))) } catch (e) { return null } };
/* ───── 설정 ───── */
let set = { sfx: .7, bgm: .4, q: 'auto', shadow: true, names: false, big: false, speed: 1 }; try { const o = JSON.parse(store.get('bistro-set')) || {}; for (const k in set) if (typeof o[k] === typeof set[k]) set[k] = o[k]; if (store.get('bistro-mute') === '1') { set.sfx = 0; store.del('bistro-mute') } } catch (e) {} set.sfx = S.clamp(set.sfx, 0, 1); set.bgm = S.clamp(set.bgm, 0, 1); set.speed = [1, 2, 3].includes(set.speed) ? set.speed : 1;
let autoQ = 2; const QN = { auto: '자동', high: '선명하게', mid: '보통', low: '가볍게' }, QV = { high: 2, mid: 1.5, low: 1 };
function applySet() { SFX.volume(set); if (view) view.quality(set.q === 'auto' ? [1, 1.5, 2][autoQ] : QV[set.q], set.shadow && !(set.q === 'auto' && !autoQ)); store.set('bistro-set', JSON.stringify(set)) }
try { window.claude?.hot?.snapshot(() => ({ s: mode === 'title' ? null : day ? dawn : s, slot, set })) } catch (e) {}

let tt; function toast(m, ms = 2200) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms) }

/* ───── 위쪽 표시 ───── */
let lh = ''; function hud() {
  moneyNow += (s.money - moneyNow) * .2; if (Math.abs(s.money - moneyNow) < 5) moneyNow = s.money;
  const m = day ? Math.min(S.DAY_T, day.t) / S.DAY_T * 600 + 660 : 0, ck = !day ? (innerWidth < 380 ? '준비' : '장사 준비') : day.closed ? (innerWidth < 430 ? '마감' : '마감, 빨리 감는 중') : `${m / 60 | 0}:${String((m % 60 / 10 | 0) * 10).padStart(2, '0')}`;
  const h = [s.day + '일차', ck, s.rating.toFixed(1), short(moneyNow), day ? '오늘 ' + won(day.led.sales + day.led.tips) : s.name].join('|'); $('bar').style.width = day ? Math.min(100, day.t / S.DAY_T * 100) + '%' : 0;
  if (h === lh) return; lh = h; [$('dn').textContent, $('ck').textContent, $('rt').textContent, $('mn').textContent, $('td').textContent] = h.split('|');
}

/* ───── 준비 화면 ───── */
const buyBtn = (act, cost, label = '사기', dis) => `<button class="buy" data-a="${act}" ${dis || s.money < cost ? 'disabled' : ''}>${dis || label}${dis ? '' : `<small>${short(cost)}</small>`}</button>`;
const row = (ic, n, lv, d, btn) => `<div class="row"><img src="${view.icons[ic]}" alt=""><div><b>${n}${lv ? `<i>${lv}</i>` : ''}</b><p>${d}</p></div>${btn}</div>`;
const later = (l, h = '') => l.length ? `<p class="note">${h || '가게를 넓히면 더 살 수 있어요'}: ${l.join(', ')}</p>` : ''; // 아직 못 사는 것은 줄 하나로 줄인다
const upRow = (k, ic) => { const u = S.UP[k], l = s.up[k]; if (s.lv < u.lv || u.open && !s.open[u.open]) return ''; return row(ic, u.n, l ? l + '단계' : '', `<em class="fx">${S.fxText(k, l, u.max)}</em>`, buyBtn('up:' + k, S.upCost(k, l), l ? '강화' : '사기', s.lv < u.lv ? `가게 ${u.lv}단계부터` : l >= u.max ? '최고예요' : '')) };
const statBtns = (p, id) => { const pm = id === 'boss' || !!p.mgr, mx = S.statMax(pm); return `<div class="st">${(id === 'boss' ? S.SKILL : S.keysOf(p)).map(k => { const l = p[k], c = S.trainCost(l, pm); return `<button data-a="train:${id}:${k}" ${l >= mx || s.money < c ? 'disabled' : ''} title="${S.STAT_D[k]}">${S.STAT[k]} ${k === 'iq' ? S.iqN(l) : l}<small>${l >= mx ? '최고예요' : '↑ ' + short(c)}</small></button>` }).join('')}</div>` };
const face = p => view.face(p.look, p.mgr ? 'mgr' : 'staff');
const trait = p => p.trait ? `<span class="tr ${S.TRAIT[p.trait].bad ? 'bad' : ''}">${S.TRAIT[p.trait].n}</span> <small>${S.TRAIT[p.trait].d}</small>` : '';
const offer = p => p.mgr || !p.offer || p.days > 3 ? '' : p.offer.no ? '<div class="off">다른 일정이 있어서 재계약은 어렵대요</div>' : `<div class="off"><span>${p.offer.days}일 더 일하고 싶대요.<br>새 일당 ${won(p.offer.pay)}</span><button class="buy" data-a="renew:${p.id}">재계약</button></div>`;
const LOCK = '<svg viewBox="0 0 24 24" aria-label="잠김"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
const lock = (k, d) => { const [x, y] = S.OPEN[k].f(s); return `<div class="lk"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14.500v2.500"/></svg><div><b>${S.OPEN[k].n}</b><p>${d}</p><i><u style="width:${x / y * 100}%"></u></i><small>지금까지 대접한 손님 ${x}/${y}명</small></div></div>` };
/* 큰 탭 넷, 그 안에 작은 칸 */
const GRP = { shop: { shop: '가게', cook: '주방', style: '꾸미기' }, menu: { menu: '메뉴' }, crew: { crew: '알바', me: '강화' }, log: { log: '장부', met: '손님', ach: '업적' } }, grpOf = t => Object.keys(GRP).find(g => GRP[g][t]);
const NEW = { learn: ['menu', '단골이 생겼어요. 이제 새 요리를 배울 수 있어요!'], crew: ['crew', '가게가 바빠졌어요. 이제 알바를 뽑을 수 있어요!'], me: ['me', '솜씨가 늘었어요. 이제 사장님과 매니저를 강화할 수 있어요!'], special: ['menu', '가게가 유명해졌어요. 이제 오늘의 특선을 걸 수 있어요!'], togo: ['shop', '포장 문의가 들어와요. 이제 포장 창구를 열 수 있어요!'] };
const nextUp = () => { const k = Object.keys(S.OPEN).find(k => !s.open[k]); if (!k) return ''; const [x, y] = S.OPEN[k].f(s); return `<div class="nx">${LOCK}<div><span>다음에 열려요: ${S.OPEN[k].n}</span><i><u style="width:${x / y * 100}%"></u></i></div><small>손님 ${x}/${y}명</small></div>` };
const more = (id, inner) => `<button class="nm" data-a="more:${id}" aria-expanded="${seen.more === id}">${inner}<svg class="ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>`;
const PAGE = {
  shop() { const L = s.lv, nx = S.SIZE[L], mx = S.tableMax(s);
    return nextUp() + (nx ? `<div class="row big"><div><b>${jo(S.SIZE_N[L], S.SIZE_N[L].endsWith('실') ? '로' : '으로', '로')} 넓히기</b><p>테이블 ${nx[0] / 4 * nx[1]}개, 알바 ${nx[2]}명까지. 월세 ${short(nx[3])}</p></div>${buyBtn('expand', nx[4], '넓히기')}</div>` : `<div class="row big"><div><b>전설의 대식당</b><p>동네에서 제일 큰 가게예요</p></div></div>`)
      + row('k_table', '테이블', `${s.tables}/${mx}개`, '많을수록 손님을 더 받아요', buyBtn('table', S.tableCost(s.tables), '놓기', s.tables >= mx ? '자리 없음' : '')) + (s.lv >= 6 ? row('k_oven', '지점 내기', `${s.branch}/${S.BRANCH.max}곳`, `지점마다 하루 ${short(S.BRANCH.pay)}`, buyBtn('branch', S.branchCost(s), '열기', s.branch >= S.BRANCH.max ? '전국 맛집!' : '')) : '') + upRow('togo', 'k_bike') + upRow('ad', 'k_sign') + upRow('fast', 'k_timer') + later(['fast'].filter(k => s.lv < S.UP[k].lv).map(k => `${S.UP[k].n}(${S.UP[k].lv}단계)`)) },
  cook() { const u = S.slotUsed(s), mx = S.slotMax(s), st = Object.entries(S.ST), no = [...st.filter(([, d]) => s.lv < d.lv).map(([, d]) => `${d.n}(${d.lv}단계)`), ...(s.lv < S.UP.washer.lv ? [`${S.UP.washer.n}(${S.UP.washer.lv}단계)`] : [])];
    return `<h3>조리대 <small>놓을 자리 ${u}/${mx}</small></h3>` + st.filter(([, d]) => s.lv >= d.lv).map(([k, d]) => row('k_' + k, d.n, s.st[k] + '개', `${d.verb}용`, buyBtn('st:' + k, S.stCost(k, s.st[k]), '놓기', u >= mx ? '자리 없음' : ''))).join('')
      + `<h3>주방 장비</h3>` + upRow('fire', 'k_fire') + upRow('timer', 'k_timer') + upRow('fridge', 'k_fridge') + upRow('plate', 'dirty') + upRow('sink', 'k_sink') + upRow('washer', 'k_washer') + later(no) },
  style() { return upRow('deco', 'k_plant') + `<h3>가게 스타일 <small>인테리어를 올리면 더 열려요</small></h3><div class="sty">${VIEW.STYLE.map((y, i) => `<button data-a="style:${i}" class="${VIEW.styleOf(s) === i ? 'on' : ''}" ${s.up.deco < y.req ? 'disabled' : ''}><img src="${view.icons['style' + i]}" alt="">${y.n}<small>${s.up.deco < y.req ? `인테리어 ${y.req}단계` : VIEW.styleOf(s) === i ? '사용 중' : '바꾸기'}</small></button>`).join('')}</div>` },
  menu() { const all = Object.entries(S.DISH).sort((a, b) => a[1].price - b[1].price), mine = all.filter(([id]) => s.menu[id]), can = s.open.learn ? all.filter(([id, d]) => !s.menu[id] && s.lv >= d.lv) : [], no = all.filter(([id, d]) => !s.menu[id] && s.lv < d.lv).length;
    const info = (id, d) => seen.more !== id ? '' : `<div class="dt"><p>재료비 ${won(d.cost)}${d.st ? `, ${S.ST[d.st].n} 사용` : ', 불이 필요 없어요'}</p><div class="ing">${d.ing.map(g => `<span><img src="${view.icons['i_' + g]}" alt="">${S.ING[g]}</span>`).join('')}</div><p>${[...d.steps.map(p => S.stepText(p)), '그릇에 담기'].map((t, i) => `${i + 1}. ${t}`).join('<br>')}</p>${s.menu[id] ? `<button class="buy ${s.off[id] ? 'alt' : 'on'}" data-a="off:${id}">${s.off[id] ? '메뉴판에 다시 올리기' : '메뉴판에 있어요. 누르면 빼요'}</button>` : ''}</div>`;
    const it = (id, d, lv, txt, btn) => `<div class="pr"><div class="row">${more(id, `<img src="${view.icons[id]}" alt=""><span><b>${d.n}${lv}</b><p>${txt}</p></span>`)}${btn}</div>${info(id, d)}</div>`, on = S.menuOn(s), rt = id => Math.round(S.spRate({ ...s, sp: id }, id) * 100);
    return (s.open.special ? `<h3>오늘의 특선 <small>${s.sp ? `${S.DISH[s.sp].n}, 값 +${rt(s.sp)}%` : '하나를 골라 보세요'}</small></h3><p class="note">손님이 몰리고 값도 더 받아요. 같은 요리를 계속 걸면 효과가 줄어요.</p><div class="sp">${on.map(id => `<button data-a="special:${id}" class="${s.sp === id ? 'on' : ''}"><img src="${view.icons[id]}" alt="${S.DISH[id].n}">+${rt(id)}%</button>`).join('')}</div>` : '')
      + `<h3>우리 메뉴 <small>${on.length}가지 파는 중</small></h3>` + mine.map(([id, d]) => { const l = s.menu[id], need = d.st && !s.st[d.st]; return it(id, d, `<i>${s.off[id] ? '쉬는 중' : l + '단계'}</i>`, need ? `<span class="dn">${S.ST[d.st].n}부터 놓아 주세요</span>` : l < 6 ? `<em class="fx">${won(S.price(s, id))} → ${won(S.price({ menu: { [id]: l + 1 } }, id))}<br>맛 +3.5점</em>` : `${won(S.price(s, id))}에 팔아요`, buyBtn('recipe:' + id, S.recipeCost(id, l), '연구', l >= 6 ? '최고예요' : '')) }).join('')
      + (s.open.learn ? `<h3>배울 수 있는 요리</h3>` + (can.length ? can.map(([id, d]) => it(id, d, '', `${won(d.price)}에 팔아요${d.st && !s.st[d.st] ? `<br><span class="dn">${S.ST[d.st].n} 필요</span>` : ''}`, buyBtn('learn:' + id, d.buy, '배우기'))).join('') : '<p class="note">지금 배울 수 있는 요리를 다 배웠어요!</p>') + (no ? `<p class="note">가게를 넓히면 ${no}가지를 더 배울 수 있어요.</p>` : '') : lock('learn', '지금 메뉴에 익숙해지면 새 요리를 배울 수 있어요.')) },
  crew() { const full = s.staff.length >= S.staffMax(s), left = p => p.days <= 1 ? '<span class="dn">오늘이 마지막 날</span>' : `${p.days}일 남음`, sum = s.staff.reduce((a, p) => a + S.wage(p), 0);
    if (!s.open.crew) return lock('crew', '아직은 매니저와 둘이서 충분해요. 하루에 손님을 2명 이상 놓쳐도 열려요.');
    const chip = p => `<div class="gs">${Object.keys(S.STAT).map(k => `<span>${S.STAT[k]}<b>${k === 'iq' ? S.iqN(p[k]) : p[k]}</b><i><u class="${p[k] < 4 ? 'lo' : ''}" style="width:${p[k] * 10}%"></u></i></span>`).join('')}</div>`;
    return `<h3>우리 식구 <small>${s.staff.length}/${S.staffMax(s)}명, 일당 ${won(sum)}</small></h3>` + s.staff.map(p => { const o = seen.more === p.id; return `<div class="pr"><div class="row">${more(p.id, `<img src="${face(p)}" alt=""><span><b>${p.name}${p.mgr ? '<i>매니저</i>' : ''}</b><p>${p.mgr ? '일당 없음' : `${won(p.pay)}, ${left(p)}`}</p></span>`)}<span class="rb">${S.ROLE[p.role]}</span></div>${offer(p)}${o ? `<div class="dt">${p.trait ? `<p>${trait(p)}</p>` : ''}<p>먼저 할 일</p><div class="rl">${Object.entries(S.ROLE).map(([k, n]) => `<button class="${p.role === k ? 'on' : ''}" data-a="role:${p.id}:${k}">${n}</button>`).join('')}</div>${p.mgr ? '<p>능력치는 강화 칸에서 올려요</p>' : `<p>돈으로 능력치 올리기</p>${statBtns(p, p.id)}<button class="buy alt" data-a="fire:${p.id}">${seen.fire === p.id ? '정말 해고할까요?' : '해고하기'}</button>`}</div>` : ''}</div>` }).join('')
      + `<h3>들어온 이력서 <small>${s.cands.length}장</small></h3><p class="note">${full ? '자리가 꽉 찼어요. 가게를 넓히면 더 뽑을 수 있어요.' : s.cands.length ? '성실이 낮으면 몰래 쉬고, IQ가 낮으면 실수가 잦아요.' : '오늘은 없어요. 평점이 오르면 더 많이 들어와요.'}</p>`
      + s.cands.map(p => `<article class="cv"><div class="id"><img src="${face(p)}" alt=""><div><b>${p.name}</b><p>“${p.intro}”</p>${p.trait ? `<p>${trait(p)}</p>` : ''}</div></div>${chip(p)}<footer><div>일당 <b>${won(p.pay)}</b>, <b>${p.days}일</b> 근무${p.keep <= 1 ? '<br><span class="dn">오늘까지만 기다려요</span>' : ''}</div><button class="buy" data-a="hire:${p.id}" ${full ? 'disabled' : ''}>${full ? '자리 없음' : '뽑기'}</button></footer></article>`).join('') },
  me() { if (!s.open.me) return lock('me', '사장님과 매니저를 더 빠르고 솜씨 좋게 키우는 곳이에요.'); const m = s.staff.find(p => p.mgr), perks = w => Object.entries(S.PERK).filter(([, p]) => p.who === w).map(([k, p]) => { const l = s.perk[k]; return `<div class="row"><div><b>${p.n}${l ? `<i>${l}단계</i>` : ''}</b><p><em class="fx">${S.fxText(k, l, p.max)}</em></p></div>${buyBtn('perk:' + k, S.perkCost(s, k), l ? '강화' : '배우기', l >= p.max ? '최고예요' : '')}</div>` }).join(''), who = (img, n, st) => `<div class="pr"><div class="row"><img src="${img}" alt=""><div><b>${n}</b></div></div>${st}</div>`;
    return `<p class="note" style="margin-top:10px">비싸지만 한 번 올리면 영원히 남아요. 요리는 맛, 발은 걸음, 손은 일 빠르기예요.</p>` + who(view.face(s.boss.look, 'boss'), '사장님', statBtns(s.boss, 'boss')) + perks('boss') + who(face(m), m.name + '<i>매니저</i>', statBtns(m, m.id)) + perks('mgr') },
  log() { return LOG() }, met() { return MET() }, ach() { return ACHV() },
};
function page(keep) { const p = $('page'), y = p.scrollTop; p.innerHTML = (newV ? `<div class="row"><div><b>새 버전이 나왔어요</b><p>저장하고 다시 열어요</p></div><button class="buy" data-a="reload">업데이트</button></div>` : '') + (tab === 'shop' ? `<div id="gl2"><span>오늘의 목표: ${S.goalText(s.goal)}</span><span>+${short(s.goal.rw)}</span></div>` : '') + PAGE[tab](); p.scrollTop = keep ? y : 0;
  const e = S.EVENT[s.ev], n = Math.round(S.expect(s) * 1.65), g = grpOf(tab), hot = s.open.crew ? s.staff.some(p => p.offer && p.days <= 3) ? '<em>!</em>' : s.cands.length ? `<em>${s.cands.length}</em>` : '' : '';
  for (const b of $('tabs').children) { const k = b.dataset.g, no = k === 'crew' && !s.open.crew && !s.open.me; b.classList.toggle('on', k === g); b.classList.toggle('no', no); if (k === 'crew') b.innerHTML = '사람' + (no ? LOCK : hot) }
  const sub = Object.entries(GRP[g]); $('sub').hidden = sub.length < 2; $('sub').innerHTML = sub.map(([k, t]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${t}${(k === 'crew' || k === 'me') && !s.open[k] ? LOCK : k === 'crew' ? hot : ''}</button>`).join('');
  $('fore').innerHTML = `<b>${e.n === '평범한 날' ? S.SEASON[S.season(s)] + '날' : e.n}</b>${s.ev === 'normal' ? '' : `<span>${e.d}</span>`}<span>예상 손님 ${n}명쯤</span>`; $('open').textContent = `${s.day}일차 장사 시작` }
const ACT = {
  reload() { update() },
  more(id) { seen.more = seen.more === id ? 0 : id; seen.fire = 0; page(1); SFX.play('tab') }, special(id) { if (!s.open.special || !s.menu[id]) return; s.sp = s.sp === id ? 0 : id; SFX.play('buy'); done() },
  bar(i) { const x = s.hist.slice(-14)[i]; $('tp').textContent = `${x[0]}일차: ${x[1] < 0 ? '손해' : '남은 돈'} ${won(Math.abs(x[1]))}, 평점 ${x[2].toFixed(2)}`; for (const b of $('g1').querySelectorAll('button')) b.classList.toggle('on', b.dataset.a === 'bar:' + i) },
  branch() { if (s.branch < S.BRANCH.max) pay(S.branchCost(s), () => { s.branch++; toast(`${s.branch + 1}호점을 열었어요!`) }) },
  style(i) { s.style = +i; SFX.play('buy'); view.buildShop(s); done() },
  expand() { pay(S.SIZE[s.lv][4], () => { s.lv++; toast(`${jo(S.SIZE_N[s.lv - 1], '이', '가')} 됐어요!`) }, 1) }, table() { pay(S.tableCost(s.tables), () => s.tables++, 1) },
  up(k) { if (!S.UP[k].open || s.open[S.UP[k].open]) pay(S.upCost(k, s.up[k]), () => s.up[k]++, k === 'deco' || k === 'washer') }, st(k) { pay(S.stCost(k, s.st[k]), () => s.st[k]++, 1) },
  learn(k) { if (s.open.learn) pay(S.DISH[k].buy, () => { s.menu[k] = 1; toast(`${S.DISH[k].n}, 이제 팔 수 있어요!`) }) }, recipe(k) { pay(S.recipeCost(k, s.menu[k]), () => s.menu[k]++) },
  off(k) { if (s.off[k]) delete s.off[k]; else if (S.menuOn(s).length > 1) s.off[k] = 1; else return toast('메뉴가 하나는 있어야 해요'); done() },
  train(id, k) { if (!s.open[id === 'boss' || s.staff.some(p => p.id === id && p.mgr) ? 'me' : 'crew']) return; const p = id === 'boss' ? s.boss : s.staff.find(p => p.id === id); pay(S.trainCost(p[k], id === 'boss' || p.mgr), () => p[k]++) }, perk(k) { if (s.open.me) pay(S.perkCost(s, k), () => s.perk[k]++) }, role(id, k) { s.staff.find(p => p.id === id).role = k; done() },
  hire(id) { const p = s.cands.find(p => p.id === id); if (!p || !s.open.crew || s.staff.length >= S.staffMax(s)) return; s.cands = s.cands.filter(c => c !== p); s.staff.push(p); SFX.play('hire'); toast(`${p.name} 알바가 오늘부터 ${p.days}일 동안 일해요!`); done() },
  renew(id) { const p = s.staff.find(p => p.id === id); if (p && S.renew(p)) { SFX.play('buy'); toast(`${p.name} 알바와 재계약했어요. 이제 ${p.days}일 남았어요!`); done() } },
  fire(id) { if (seen.fire !== id) { seen.fire = id; page(1); return } seen.fire = 0; s.staff = s.staff.filter(p => p.id !== id); done() },
};
function pay(c, f, rebuild) { if (s.money < c) return SFX.play('no'); s.money -= c; f(); SFX.play('buy'); if (rebuild) view.buildShop(s); done() }
function done() { cheerAch(); save(); page(1) }
function cheerAch() { const g = S.claim(s); if (g.length) { SFX.play('win'); toast(`업적 달성: ${g.map(a => a.n).join(', ')}! 보상 ${short(g.reduce((a, b) => a + b.rw, 0))}`, 4200) } return g }
function prep() { $('toast').classList.remove('on'); day = null; mode = 'play'; $('title').hidden = true; $('hud').hidden = false; SFX.music('calm'); document.body.classList.add('p'); $('prep').hidden = false; $('work').hidden = $('goal').hidden = $('cheer').hidden = true; $('ord').innerHTML = ''; clearBub(); page(); size(); if ($('modal').hidden) guide() }

/* ───── 장사 ───── */
function start() {
  if (!S.menuOn(s).length) return toast('메뉴판에 올린 음식이 없어요'); unguide(); dawn = JSON.parse(JSON.stringify(s)); day = new S.Day(s); paused = false; SFX.music('day'); ctl(); document.body.classList.remove('p'); $('prep').hidden = true; $('work').hidden = $('goal').hidden = $('cheer').hidden = false; $('cheer').className = ''; extraK = ''; crew(1); size(); SFX.play('open');
  if (s.day === 1) hints = [[1, s.staff.length > 1 ? '손님이 와요. 매니저와 알바가 알아서 일해요' : '손님이 와요. 매니저가 알아서 일하지만 혼자라 바빠요'], [9, '문 앞 손님은 자리 안내를 해야 들어와요. 매니저가 바쁘면 직접 눌러 주세요'], [20, '말풍선에 적힌 일을 누르면 사장님이 대신 해요. 한번 눌러 보세요!'], [48, '‘대파 넣기’처럼 말풍선이 뜨면 다음 재료를 넣을 때예요'], [90, '불 위 음식은 빨리 꺼내야 해요. 늦으면 타서 재료비를 날려요'], [130, '기다리다 지친 손님을 누르면 사장님이 달래 줘요']]; else hints = s.day === 2 ? [[6, '화면을 끌면 가게를 돌려 볼 수 있어요. 두 손가락이나 휠로는 가까이 볼 수 있고요']] : [];
}
const HV = { pot: '끓이기', grill: '굽기', fry: '튀기기', oven: '굽기' }; let hints = [], ch = '', extraK = '';
function extra() { const g = s.goal, l = day.led, n = S.goalNow(g, l), ok = g.n && n >= g.n, no = !g.n && n > 0, c = day.cheerT > 0 ? Math.ceil(day.cheerT) : day.cheered ? -1 : 0, k = [n, c].join(); if (k === extraK) return; extraK = k;
  $('goal').className = ok ? 'ok' : no ? 'no' : ''; $('goal').innerHTML = `<b>오늘의 목표${ok ? ' 달성!' : no ? ' 실패' : ''}</b>${S.goalText(g)}${g.n && !ok ? ` (${n.toLocaleString('ko-KR')})` : ''}`; $('cheer').className = c > 0 ? 'on' : c < 0 ? 'used' : ''; $('cheer').textContent = c > 0 ? `힘내요! ${c}` : c < 0 ? '내일 또!' : '힘내자!' }
$('cheer').onclick = () => { if (!day) return; if (day.cheer()) { SFX.play('cheer'); toast(`모두 힘내서 ${Math.round(day.cheerT)}초 동안 훨씬 빨리 일해요!`) } else toast('응원은 하루에 한 번만 할 수 있어요') };
function crew(force) { const h = day.actors.map(a => (a.job ? (day.helping(a) ? '돕기: ' : '') + day.doing(a) : a.boss ? '눌러서 시켜요' : '할 일 찾는 중').replace(/^.*$/, t => day.mind(a) || t) + (a.boss && a.q.length ? ` +${a.q.length}` : '')); const k = h.join(); if (!force && k === ch) return; ch = k;
  if (force) $('crew').classList.toggle('two', day.actors.length < 3), $('crew').innerHTML = day.actors.map(a => `<div class="cr ${a.boss ? 'boss' : ''}"><img src="${a.boss ? view.face(a.p.look, 'boss') : face(a.p)}" alt=""><span>${a.boss ? '사장님' : a.p.name + (a.p.role !== 'all' ? ` (${S.ROLE[a.p.role]})` : '')}<small></small></span></div>`).join(''); [...$('crew').querySelectorAll('small')].forEach((e, i) => { e.textContent = h[i]; e.closest('.cr').classList.toggle('help', day.helping(day.actors[i])) }) }
const ctl = () => { $('pause').textContent = paused ? '계속' : '멈춤'; $('pause').classList.toggle('on', paused); $('spd').hidden = !s.up.fast; $('spd').textContent = speed + '배속' };
const fastest = () => 1 + (s.up.fast || 0); // 배속은 후반에 사야 쓸 수 있다
const SAY = { stove: '비어 있는 조리대가 없어요', plate: '깨끗한 그릇이 없어요. 설거지부터!', taken: '알바가 벌써 하고 있어요', full: '할 일이 너무 많이 밀렸어요', mine: '지금 하고 있어요' };
function order(k) { if (!day || !k) return; const r = day.command(k); if (r === 'ok') { SFX.play('tap'); seen.cmd = 1 } else if (r !== 'cancel') { SFX.play('no'); toast(SAY[r]) } }

/* 말풍선: 화면 좌표로 옮긴 단추 */
const els = new Map(); function clearBub() { els.clear(); $('bub').innerHTML = '' }
let edge = [1e4, 0, 0, 0], pops = []; // 힘내자 버튼과 목표 칸 자리. 말풍선이 그 뒤로 숨지 않게 한다
function fit(x, y, w = 26) { const [t, r, b, l] = view.pad; x = S.clamp(x, l + w + 4, innerWidth - r - w - 4); y = S.clamp(y, t + 58, innerHeight - b - 12); if (x > innerWidth - 66 - w && y < t + 122) x = innerWidth - 66 - w; if (x > edge[0] && y > edge[1]) y = edge[1]; if (x < edge[2] && y > edge[3]) y = edge[3]; return [x, y] } // 화면 밖의 할 일은 가장자리에 붙여 보여 준다
function put(key, cls, html, x, y, bar, task, w) { if (task && !w) [x, y] = fit(x, y);
  let e = els.get(key); if (!e) { const n = document.createElement(task ? 'button' : 'div'); $('bub').append(n); e = { n, cls: '', html: '' }; els.set(key, e); if (task) n.addEventListener('click', () => order(e.task)) } e.seen = true; e.task = task;
  if (e.cls !== cls) e.n.className = e.cls = cls; if (e.html !== html) { e.n.innerHTML = e.html = html; e.bar = e.n.querySelector('u i'); if (task) e.n.setAttribute('aria-label', S.TASK_N[task.type]) } if (e.bar) { e.bar.style.width = Math.max(0, bar * 100) + '%'; e.bar.style.background = bar > .55 ? '#4cc07f' : bar > .28 ? '#ffb21f' : '#ff4b33' } e.n.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)` + (e.k ? ` scale(${e.k})` : ''); return e }
let told = new Set(); let boxes = []; const SPOTS = [0, -1, 1, -2, 2, 3, 4, 5, 6].flatMap(b => [0, .5, -.5, 1, -1, 1.5, -1.5, 2, -2].map(a => [a, b])).sort((p, q) => Math.hypot(p[0] * 2.4, p[1]) - Math.hypot(q[0] * 2.4, q[1]));
function bubbles() {
  boxes = []; let hot = 0;
  { const c = $('cheer'), g = $('goal'); edge = [c.offsetLeft - 44, c.offsetTop - 6, g.offsetLeft + g.offsetWidth + 44, g.offsetTop - 6] }
  for (const e of els.values()) e.seen = false; const P = (x, y, z) => view.toScreen(x, y, z), b = day.boss, cell = view.cell();
  const stat = k => { const q = b.q.findIndex(q => q.key === k.key); if (q >= 0) return [' me', `<em>${q + 1}</em>`]; const o = day.owner(k.key); return o ? [o.boss ? ' me' : ' ow', ''] : [k.no ? ' off' : '', ''] };
  // 화면을 가리지 않게: 지금 가장 급한 몇 개만 글씨로, 나머지 할 일은 작은 그림으로 보여 준다. 알바가 맡은 일은 안 띄운다
  const T = new Map(day.tasks.map(k => [k.key, k])), L = [], B = (key, k, ic, x, y, z, o) => { const [c, em] = stat(k); if (c === ' ow') return; if (c === ' off') { if (k.no !== 'plate') return; o = { lb: '그릇 없음', pr: 20, only: 1 }; ic = 'wash' } L.push({ key, k, ic, x, y, z, o, c, em, pr: (o.pr || 0) + (told.has(key) ? 8 : 0) }) };
  const bar = (key, x, y, z, v, col) => { const [X, Y] = P(x, y, z); if (Y > view.pad[0] && Y < innerHeight - view.pad[2]) { const e = put(key, 'pb', '<u><i></i></u>', X, Y, v); if (col && e.bar) e.bar.style.background = col } };
  for (const p of day.parties) { const g = p.guests[0], calm = { key: 'calm:' + p.id, type: 'calm', ref: p }, tx = p.table && p.table.x, tz = p.table && p.table.z;
    const sad = p.pat < .4 && !p.calm, sv = T.get('serve:' + p.id), qx = p.table && !p.togo ? tx : g.x, qz = p.table && !p.togo ? tz : g.z, late = 1 - p.pat;
    if (p.state === 'queue' && T.has('seat:' + p.id)) B('p' + p.id, T.get('seat:' + p.id), 'seat', day.L.door + (p.slot || 0) * 1.15, 1.1, day.L.D + .6, { lb: '자리 안내', tag: p.kind === 'rude' ? null : p.kind, pr: 58 + late * 40, ur: p.pat < .35 });
    else if (p.state === 'order') B('p' + p.id, T.get('order:' + p.id) || { key: 'order:' + p.id, type: 'order', ref: p }, 'order', tx, 1, tz, { lb: '주문받기', tag: p.kind, pr: 50 + late * 40, ur: p.pat < .35 });
    else if (p.state === 'rude') { const k = T.get('persuade:' + p.id); if (k) B('p' + p.id, k, 'persuade', tx, 1, tz, { lb: '설득하기', pr: 85, ur: 1 }) }
    else if (p.state === 'wait' || p.state === 'queue' && g.x > -2 && g.x < day.L.W + 1) { if (sad && !sv) B('p' + p.id, calm, 'calm', qx, 1.1, qz, { lb: '달래기', pr: 40 + late * 40, ur: p.pat < .2 }); else if (p.pat < .6) bar('w' + p.id, qx, 1.1, qz, p.pat) } }
  const cooks = day.tasks.filter(k => k.type === 'cook'); if (cooks.length) { const q = cooks.find(k => !k.no && !b.q.some(q => q.key === k.key)) || cooks[0]; B('cook', q, 'cook', day.L.boards[0], 1.1, 0, { pr: 40, n: cooks.length, lb: '요리하기' }) }
  for (const v of day.stoves) if (v.item) { if (v.item.danger > .5 && v.item.state !== 'burnt') hot = 1; const it = v.item, nx = S.DISH[it.dish].steps[it.ph + 1], ad = it.state !== 'burnt' && nx && nx.to ? T.get('add:' + it.id) : null, k = ad || T.get((it.state === 'burnt' ? 'burnt:' : 'take:') + v.i); if (ad && (it.state === 'next' || day.owner(ad.key))) { const g = nx.items.find(x => x !== 'water'); B('s' + v.i, ad, g ? 'i_' + g : nx.flip ? 'cook' : 'wash', v.x, 1.2, 0, { img: !!g, pr: 60 + it.danger * 35, lb: nx.flip ? '뒤집기' : g ? S.ING[g] + ' 넣기' : '물 넣기', ur: it.danger > .4 }); continue } if (it.state === 'cook') bar('c' + v.i, v.x, 1.1, 0, it.prog, '#ff9a2e'); else if (k) B('s' + v.i, k, it.state === 'burnt' ? 'burnt' : 'take', v.x, 1.2, 0, { lb: it.state === 'burnt' ? '탄 것 닦기' : it.danger > .5 ? '타기 직전!' : '꺼내기', pr: it.state === 'burnt' ? 45 : 65 + it.danger * 35, ur: it.danger > .5 && it.state !== 'burnt' }) }
  for (const k of day.tasks) { if (k.type === 'clear') B(k.key, k, 'clear', k.x, .95, k.z, { lb: '치우기', pr: 35 }); if (k.type === 'scold') B(k.key, k, 'scold', k.ref.x, 1.35, k.ref.z, { lb: '혼내기', pr: 70 }); if (k.type === 'sweep') B(k.key, k, 'sweep', k.x, .9, k.z, { lb: '쓰레기 치우기', pr: 62 }); if (k.type === 'serve') B('cs' + k.ref.id, k, 'serve', k.x, 1.05, S.KZ, { lb: k.ref.togo ? '포장 건네기' : '서빙하기', pr: 64 }); if (k.type === 'wash') B(k.key, k, 'wash', k.x, 1.2, 0, { lb: '설거지', n: day.dirty, pr: day.clean < 1 ? 75 : 30, ur: day.clean < 1 }) }
  L.sort((a, b) => b.pr - a.pr); told = new Set(); const max = Math.min(innerWidth, innerHeight * 1.2) < 600 ? 3 : 5, z = set.big ? 1.25 : 1;
  for (const { key, k, ic, x, y, z: pz, o, c, em } of L) { let [X, Y] = P(x, y, pz), lb = '', w = 13 * z; const h = 29 * z;
    if (!c.includes('me') && told.size < max) { const W = (17 + o.lb.length * 5.8) * z, [X0, Y0] = fit(X, Y, W), free = (a, b) => b > view.pad[0] + 34 && b < innerHeight - view.pad[2] - 6 && !boxes.some(q => Math.abs(q[0] - a) < q[2] + W && Math.abs(q[1] - b) < h), go = SPOTS.map(([a, b]) => fit(X0 + a * W * 2, Y0 + b * h, W)).find(q => free(...q)); if (go) { [X, Y] = go; lb = o.lb; w = W; told.add(key) } } // 겹치면 가까운 빈자리로 비킨다
    if (!lb) { if (o.only || X < 14 || X > innerWidth - 14 || Y < view.pad[0] + 20 || Y > innerHeight - view.pad[2]) continue; const q = boxes.find(q => Math.abs(q[0] - X) < q[2] + w && Math.abs(q[1] - Y) < h); if (q) Y = q[1] - h }
    boxes.push([X, Y, w]); const e = put(key, 'b' + c + (lb ? ' act' : ' mini') + (o.ur && !c ? ' ur' : ''), (o.img ? `<img src="${view.icons[ic]}" alt="">` : svg(ic)) + (lb ? `<b>${lb}${o.n > 1 && !em ? ' ' + o.n : ''}</b>` : '') + em + (lb && o.tag ? `<s class="${o.tag}">${S.KIND[o.tag].n}</s>` : ''), X, Y, null, k, w); if (e.k !== z) { e.k = z; e.n.style.transform += ` scale(${z})` } }
  const used = boxes.map(b => [b[0], b[1] - 5, b[2]]); for (const a of day.actors) if (!a.brk && (day.mind(a) || set.names && a.job) && (day.mind(a) || a.boss || cell > 30)) { const t = day.mind(a) || day.doing(a), w = t.length * 7 + 12; let [X, Y] = P(a.x, 1.55, a.z); if (X > 0 && X < innerWidth) X = S.clamp(X, w + 4, innerWidth - w - 4); for (let i = 0; i < 4; i++) { const q = used.find(q => Math.abs(q[0] - X) < q[2] + w && Math.abs(q[1] - Y) < (q[3] ? 20 : 30)); if (!q) break; Y = q[1] - (q[3] ? 21 : 31) } used.push([X, Y, w, 1]); put('say' + a.id, 'say' + (a.boss ? ' boss' : ''), t, X, Y) } // 이름표끼리 겹치면 위로 비켜 쌓는다
  for (const [k, e] of els) if (!e.seen) { e.n.remove(); els.delete(k) }
  tickets(T); if (hot) SFX.play('tick'); if (day.stoves.some(v => v.item?.state === 'cook')) SFX.play(day.stoves.some(v => v.item?.state === 'cook' && v.kind === 'pot') && Math.random() < .5 ? 'boil' : 'grill');
  if (!seen.goal && s.goal.n && S.goalOk(s.goal, day.led)) { seen.goal = 1; SFX.play('goal') }
}
const ord = new Map(); let ordK = ''; function tickets() { // 주문서: 누르면 사장이 그 요리를 맡는다
  const l = day.tickets.filter(k => k.party && k.state !== 'done').slice(0, 24), k = l.map(t => t.id + t.state + t.ph + (t.claimed ? 1 : 0)).join(); const o = $('ord');
  if (k !== ordK) { ordK = k; o.innerHTML = l.map(t => `<button class="${t.state === 'wait' ? '' : t.state === 'counter' || t.state === 'carry' ? 'done' : t.state === 'burnt' || t.state === 'next' ? 'hot' : 'go'}" data-id="${t.id}" aria-label="${S.DISH[t.dish].n}"><img src="${view.icons[t.dish]}" alt="">${{ wait: '대기', prep: '손질', cook: HV[S.DISH[t.dish].steps[t.ph].to] || '조리', next: '재료!', plate: '담기', ready: '꺼내요', burnt: '탔어요', counter: '완성', carry: '나가요' }[t.state]}<u><i></i></u></button>`).join('') }
  [...o.children].forEach((e, i) => { const p = l[i].party.pat, b = e.lastChild.firstChild; b.style.width = Math.max(0, p * 100) + '%'; b.style.background = p > .55 ? '#4cc07f' : p > .28 ? '#ffb21f' : '#ff4b33' });
}
$('ord').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !day) return; const t = day.tickets.find(t => t.id === +b.dataset.id); if (!t) return; const k = day.tasks.find(k => k.ref === t || (k.ref.item === t) || k.ref === t || (k.type === 'serve' && t.state === 'counter' && k.ref === t.party)); k ? order(k) : toast(t.state === 'cook' ? '아직 익는 중이에요' : SAY.taken) });
function pop(txt, cls, x, z) { if (cls === '' && pops.some(p => p[4] === txt && performance.now() - p[3] < 1100)) return; const e = document.createElement('div'), [X, Y] = view.toScreen(x, 1.3, z); e.className = 'pop ' + cls; e.textContent = txt; $('bub').append(e); const w = e.offsetWidth / 2 + 6, x1 = S.clamp(X, w, Math.max(w, innerWidth - w)), t = performance.now(); let y1 = Y; pops = pops.filter(p => t - p[3] < 1100); for (let i = 0; i < 6; i++) { const p = pops.find(p => Math.abs(p[0] - x1) < p[2] + w && Math.abs(p[1] - y1) < 24); if (!p) break; y1 = p[1] + 25 } pops.push([x1, y1, w, t, txt]); e.style.transform = `translate3d(${x1}px,${y1}px,0)`; setTimeout(() => e.remove(), 1500) }
const once = (k, t, ms) => { if (!day.said) day.said = {}; if (!day.said[k]) { day.said[k] = 1; toast(t, ms) } };
function events() { for (const e of day.ev.splice(0)) { const t = e.t;
  if (t === 'pay') { pop('+' + won(e.sum), 'gold', e.x, e.z); SFX.play('pay') } else if (t === 'review') { if (e.stars < 3) pop('★ ' + e.stars, 'bad', e.x, e.z + .8); if (e.stars < 3) SFX.play('mad'); else if (e.stars === 5) SFX.play('five'); if (e.vip) toast(`블로거가 별 ${e.stars}개를 줬어요!`) } else if (t === 'burn') { pop(`탔어요! -${won(e.cost)}`, 'bad', e.x, .5); SFX.play('burn') } else if (t === 'rude') { once('rude', '진상 손님이에요! 설득해서 내보내야 다른 손님이 편해요', 3500); SFX.play('rude') } else if (t === 'persuaded') { pop('알겠어요, 갈게요', '', e.x, e.z); SFX.play('ding') } else if (t === 'spill') { once('spill', e.by ? '진상 손님이 쓰레기통을 차고 나갔어요!' : '쓰레기통이 넘어졌어요! 얼른 치워 주세요', 3000); SFX.play('spill') } else if (t === 'drop') { pop('음식을 떨어뜨렸어요!', 'bad', e.x, e.z); SFX.play('crash') } else if (t === 'break') { const a = day.actors.find(a => a.id === e.id); once('break', `${a.p.name} 알바가 쉬러 가요. 혼내면 돌아와요`, 3500); SFX.play('yawn') } else if (t === 'scold') { pop('죄송해요, 갈게요!', '', e.x, e.z); SFX.play('scold') } else if (t === 'crash') { pop('접시를 깼어요!', 'bad', e.x, e.z); SFX.play('crash') } else if (t === 'trash') pop('버렸어요', 'bad', e.x, e.z); else if (t === 'calm') { pop('조금 더 기다릴게요', '', e.x, e.z); SFX.play('calm') } else if (t === 'seat') { pop('이쪽으로 오세요!', '', e.x, e.z); SFX.play('bell') } else if (t === 'phone') SFX.play('phone'); else if (t === 'close') { toast('마감! 남은 손님만 받고 문을 닫아요'); SFX.play('close') } else if (t === 'over') settle(); else SFX.play(t) } }

/* ───── 정산 ───── */
function settle() {
  const l = day.led; clearBub(); $('ord').innerHTML = ''; $('work').hidden = $('goal').hidden = $('cheer').hidden = true; const d = l.r1 - l.r0, rv = l.rev.slice().sort((a, b) => b[2] - a[2] || Math.random() - .5).slice(0, 2), lose = l.lost, left = l.guests - l.served - l.lost - l.rude; day = null; const ach = S.claim(s); save(); SFX.music('calm'); SFX.play(l.open.length ? 'unlock' : ach.length ? 'win' : l.net >= 0 ? 'coins' : 'mad');
  $('modal').innerHTML = `<div role="dialog" aria-modal="true" aria-label="하루 정산"><h2>${l.day}일차 정산</h2><p>손님 ${l.guests}명 가운데 ${l.served}명이 먹고 갔어요.${lose ? ` ${lose}명은 기다리다 떠났어요.` : ''}${l.rude ? ` 진상 손님도 ${l.rude}명 있었어요.` : ''}${left > 0 ? ` ${left}명은 마감 때문에 못 들어왔어요.` : ''}</p>
  <div class="stars">${svg('star')}<b>${l.r1.toFixed(2)}</b><span class="${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(2)}</span></div><div class="rv">${rv.map(r => `<div>${r[2] ? '블로거: ' : ''}${r[1]}${stars(r[0])}</div>`).join('')}</div>
  <div class="bill"><div>음식 판 돈<b>${won(l.sales)}</b></div>${l.togo ? `<div><small>그중 포장 주문</small><small>${won(l.togo)}</small></div>` : ''}<div>팁<b>${won(l.tips)}</b></div>${l.goalOk ? `<div class="up">목표 달성 보상<b>${won(l.reward)}</b></div>` : ''}${l.branch ? `<div>지점에서 온 돈<b>${won(l.branch)}</b></div>` : ''}<div class="m"><span>재료비${l.waste ? ` <small>태우거나 버린 것 ${won(l.waste)}</small>` : ''}</span><b>${won(-l.ing)}</b></div>${l.broke ? `<div class="m">깨진 접시<b>${won(-l.broke)}</b></div>` : ''}<div class="m">알바비<b>${won(-l.wage)}</b></div><div class="m">가게 월세<b>${won(-l.rent)}</b></div><div class="sum ${l.net < 0 ? 'm' : ''}">오늘 남은 돈<b>${won(l.net)}</b></div></div>
  ${ach.map(a => `<p class="up">업적 달성! ${a.n}, 보상 ${short(a.rw)}</p>`).join('')}${l.open.map(k => `<p class="up new">${NEW[k][1]}</p>`).join('')}${l.bye.length ? `<p>${l.bye.join(', ')} 알바가 약속한 날을 다 채우고 떠났어요.</p>` : ''}${!l.goalOk ? `<p>오늘의 목표는 아쉽게 놓쳤어요: ${S.goalText(l.goal)}</p>` : ''}${s.staff.filter(p => p.offer && !p.offer.no && p.days <= 3).map(p => `<p class="up">${p.name} 알바가 재계약하고 싶대요. ${p.days}일 남았어요.</p>`).join('')}${s.fresh ? `<p>새 이력서가 ${s.fresh}장 들어왔어요.</p>` : ''}${s.money < 0 ? `<p class="dn">빚이 ${won(-s.money)} 있어요. 갚을 때까지는 새로 살 수 없어요. 알바비를 줄이고 직접 뛰어 보세요.</p>` : ''}<button class="cta" id="next">${l.day === 1 ? '번 돈으로 가게 키우기' : s.day + '일차 준비하기'}</button></div>`; $('modal').hidden = false; $('next').onclick = () => { SFX.play('tap'); $('modal').hidden = true; if (l.open.length) tab = NEW[l.open.includes('crew') ? 'crew' : l.open[0]][0]; view.sn === S.season(s) ? view.clearDyn() : view.buildShop(s); prep(); if (l.open.includes('crew') && !tut) $('page').querySelector('.cv')?.scrollIntoView() }; $('next').focus({ preventScroll: true });
}
function intro(back) { // back이 없으면 첫날: 짧게 보여 주고 바로 장사를 시작한다
  modal(`<div role="dialog" aria-modal="true" aria-label="하는 법"><h2>${back ? '하는 법' : '사장님, 어서 오세요!'}</h2><p>요리와 서빙은 매니저가 알아서 해요. 사장님은 바쁜 곳을 도와주세요.</p><div class="how"><div>${svg('order')}<span>말풍선을 누르면 사장님이 가서 해요</span></div><div>${svg('take')}<span>다 익은 음식은 타기 전에 꺼내요</span></div><div style="color:#ffb21f">${svg('star')}<span style="color:var(--ink)">맛있고 빠르면 손님이 늘어요</span></div></div>${back ? `<h3>말풍선 색</h3><div class="lg"><p><i></i>누가 해야 하는 일</p><p><i class="r"></i>급한 일</p><p><i class="y"></i>사장님이 맡은 일</p></div><p class="note">가장 급한 일만 글씨로 나와요. 작은 그림도 누르면 사장님이 가서 해요. 알바가 맡은 일은 안 보여요.</p>` : ''}<button class="cta" id="next">${back ? '돌아가기' : '첫 장사 시작!'}</button></div>`); $('next').onclick = () => { SFX.wake(); SFX.play('tap'); if (back) return back(); shut(); start() };
}

/* ───── 길잡이: 번 돈으로 할 수 있는 일을 준비 화면에서 하나씩 짚어 준다 ───── */
const TUT = {
  shop: () => [
    ['shop', '[data-a=table]', `첫 장사 수고했어요! 이제 <b>${short(s.money)}</b>이 있어요. 이 돈으로 가게를 키워요.<br>테이블을 놓으면 손님을 더 받을 수 있어요.`],
    ['cook', '[data-a="up:fire"]', '주방 장비를 사면 일이 빨라져요. 초록 글씨가 사고 나서 달라지는 점이에요.'],
    ['menu', '[data-a^=recipe]', '요리를 연구하면 더 비싸게 팔 수 있고 맛도 좋아져요. 요리 이름을 누르면 재료와 만드는 법이 나와요.'],
    ['shop', '#open', '마음에 드는 걸 사고, 준비되면 장사를 시작해요!']],
  learn: () => [['menu', '[data-a^=learn]', '이제 새 요리를 배울 수 있어요! 메뉴가 많을수록 손님도 늘어요.']],
  crew: () => [['crew', '.cv', '가게가 바빠져서 이력서가 들어왔어요! 마음에 드는 사람을 뽑아요.'], ['crew', '.cv .gs', '성실이 낮으면 몰래 쉬고, IQ가 낮으면 실수가 잦아요. 대신 일당이 싸요.'], ['crew', '.cv footer', '일당은 장사가 끝날 때마다 나가요. 일할 날이 끝나면 떠나요.']],
  me: () => [['me', '[data-a^="train:boss"]', '이제 사장님을 강화할 수 있어요! 요리, 발, 손을 올리면 직접 도울 때 더 빨라져요.'], ['me', '[data-a^=perk]', '사장님만 배우는 기술이에요. 응원이 길어지거나 진상 손님을 빨리 달래요.'], ['me', '[data-a^=train]:not([data-a*=boss])', '매니저도 똑같이 키울 수 있어요. 비싸지만 영원히 남으니 돈이 모이면 하나씩 해 봐요.']],
};
TUT.special = () => [['menu', '.sp', '새로운 기능, 오늘의 특선이에요! 하나를 골라 두면 손님이 많이 시키고 값도 더 받아요. 날마다 바꿔 주는 게 좋아요.']];
TUT.togo = () => [['shop', '[data-a="up:togo"]', '포장 창구를 열 수 있어요! 배달 기사가 문 앞으로 와요. 자리를 안 쓰니 가게가 좁아도 더 벌 수 있어요.']];
let tut = null; // { l: 남은 단계, i, el }
function guide() { if (tut || s.day < 2) return; const ks = Object.keys(TUT).filter(k => !s.tut[k] && (k === 'shop' || s.open[k])); if (!ks.length) return; const l = ks.flatMap(k => TUT[k]()); for (const k of ks) s.tut[k] = 1; save(); tut = { l, i: 0 }; step() }
function step() { const [t, , txt] = tut.l[tut.i], end = tut.i === tut.l.length - 1; if (tab !== t) { tab = t; seen = {}; page() } $('coach').hidden = $('spot').hidden = false;
  $('coach').innerHTML = `<p>${txt}</p><div>${end ? '' : '<button id="tx">그만 보기</button>'}<span>${tut.i + 1}/${tut.l.length}</span><button id="tn" class="buy">${end ? '알겠어요' : '다음'}</button></div>`; on('tn', () => { SFX.play('tap'); ++tut.i < tut.l.length ? step() : unguide() }); on('tx', () => { SFX.play('tap'); unguide() }); aim(1) }
function unguide() { tut = null; $('coach').hidden = $('spot').hidden = true }
function aim(first) { // 짚어 줄 칸을 따라다닌다. 물건을 사서 화면이 다시 그려져도 맞게 찾는다
  if (!tut) return; const q = tut.l[tut.i], e = document.querySelector(q[1]), b = e && (e.closest('.row') || e); if (!b || tab !== q[0]) { $('spot').hidden = true; if (!first) return } if (!b) return;
  if (first) { const p = $('page'); if (p.contains(b)) p.scrollTop += b.getBoundingClientRect().top - p.getBoundingClientRect().top - (q[1] === '.cv .gs' ? p.clientHeight - b.offsetHeight - 8 : Math.max(8, (p.clientHeight - b.offsetHeight) / 2)) }
  const o = b.getBoundingClientRect(), c = $('page').contains(b) ? $('page').getBoundingClientRect() : { top: 0, bottom: innerHeight }, t = Math.max(o.top - 4, c.top), m = Math.min(o.bottom + 4, c.bottom), h = $('coach').offsetHeight; $('spot').hidden = tab !== q[0] || m - t < 12;
  Object.assign($('spot').style, { left: o.left - 5 + 'px', top: t + 'px', width: o.width + 10 + 'px', height: Math.max(0, m - t) + 'px' }); const up = t - h - 14 > 66; Object.assign($('coach').style, { left: S.clamp(o.left + o.width / 2 - $('coach').offsetWidth / 2, 10, innerWidth - $('coach').offsetWidth - 10) + 'px', top: (up ? t - h - 14 : Math.min(m + 14, innerHeight - h - 10)) + 'px' }); $('coach').className = up ? 'ca' : 'cb'; $('coach').style.setProperty('--a', S.clamp(o.left + o.width / 2 - $('coach').offsetLeft, 24, $('coach').offsetWidth - 24) + 'px') }


/* ───── 홈 화면에 추가 ───── */
// 웹 주소로 열었을 때만 된다. 아티팩트 안에는 manifest가 없어서 버튼도 안 보인다
const APP = !!document.querySelector('link[rel=manifest]') && 'serviceWorker' in navigator, solo = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || /Macintosh/.test(UA) && navigator.maxTouchPoints > 1, INAPP = /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|Line\//i.test(UA), MOB = IOS || /Android/.test(UA);
/* ───── PC에서 화면 고르기: 모바일 버전은 아이폰 17, 17 프로와 같은 402x874 화면을 그대로 띄운다 ───── */
const PH = [402, 874], INNER = (() => { try { return window.frameElement?.id === 'phone' } catch (e) { return false } })(), PCV = !MOB, PHONE = PCV && !INNER && store.get('bistro-ver') === 'm';
const ver = v => { store.set('bistro-ver', v); if (mode === 'play') save(); (INNER ? window.parent : window).location.reload() }, verBtns = () => PCV ? `<div class="rl ver">${[['p', 'PC 버전'], ['m', '모바일 버전']].map(([k, n]) => `<button data-ver="${k}" class="${(k === 'm') === INNER ? 'on' : ''}">${n}</button>`).join('')}</div>` : '';
addEventListener('click', e => { const v = e.target.closest?.('[data-ver]'); if (v && !v.classList.contains('on')) ver(v.dataset.ver) });
function phone() { // 게임은 안쪽 창에서 돈다. 창이 낮으면 비율 그대로 줄여서 다 보이게 한다
  document.body.className = 'pf'; document.body.innerHTML = `<iframe id="phone" title="꼬마 식당 모바일 버전" src="${APP ? location.pathname + '?m=1' : 'phone.html'}" allow="autoplay; clipboard-write"></iframe><button class="buy" id="topc" data-ver="p">PC 버전으로 바꾸기</button>`;
  const f = $('phone'), fit = () => { f.style.transform = `translate(-50%,-50%) scale(${Math.min(1, (innerHeight - 28) / (PH[1] + 16), (innerWidth - 12) / (PH[0] + 16))})` }; f.style.width = PH[0] + 'px'; f.style.height = PH[1] + 'px'; fit(); addEventListener('resize', fit); f.onload = () => f.contentWindow.focus();
}
// 메인 화면에 늘 보이는 짧은 안내. 처음 온 사람은 버튼을 안 눌러도 순서를 알 수 있다
const PIC = { tap: '<path d="M9 21l-4-6 2-1.500 2 2V6.500a1.700 1.700 0 0 1 3.400 0V12l5 1.200a2.500 2.500 0 0 1 2 2.800l-.6 5z"/>', share: '<path d="M12 15V3M8 6.500L12 3l4 3.500M8 10H5v11h14V10h-3"/>', menu: '<path d="M12 5v.1M12 12v.1M12 19v.1" stroke-width="4"/>', plus: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>', web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/>', down: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M4 20h16"/>', ok: '<path d="M4 13l5.500 5.500L20 7"/>' };
const easy = () => { const l = INAPP ? [['menu', '메뉴 버튼'], ['web', '다른 브라우저로 열기'], ['plus', '홈 화면에 추가']] : inst ? [['tap', '위 버튼 누르기'], ['down', '설치 누르기'], ['ok', '아이콘으로 열기']] : IOS ? [['share', '공유 버튼'], ['plus', '홈 화면에 추가'], ['ok', '추가 누르기']] : MOB ? [['menu', '브라우저 메뉴'], ['plus', '홈 화면에 추가'], ['ok', '추가 누르기']] : [['web', '크롬에서 열기'], ['down', '주소창 설치 아이콘'], ['ok', '설치 누르기']];
  $('easy').hidden = $('tapp').hidden || !!store.get('bistro-easy'); $('easy').innerHTML = `<b>홈 화면에 추가하는 법</b><button id="ex" aria-label="안내 닫기"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><ol>${l.map(([p, t]) => `<li><svg viewBox="0 0 24 24" aria-hidden="true">${PIC[p]}</svg><span>${t}</span></li>`).join('')}</ol>`; on('ex', () => { store.set('bistro-easy', '1'); appBtn() }) };
// 웹 주소는 ?v=, 미리보기 링크는 data-v에 버전이 적혀 있다
const VER = (t => +(t?.src.match(/v=(\d+)/) || [])[1] || +t?.dataset.v || 0)(document.querySelector('script[src*="ui.js"]')); let newV = 0;
// 메인 화면이면 바로 새로 연다. 같은 버전으로 두 번은 안 해서 끝없이 다시 열리는 일이 없다
function autoUp() { let k; try { k = +sessionStorage.getItem('bistro-up') } catch (e) { k = newV } if (!newV || mode !== 'title' || !$('modal').hidden || k === newV) return false; try { sessionStorage.setItem('bistro-up', newV) } catch (e) { return false } location.reload(); return true }
const NOTES = [['지금 버전에서 바뀐 것', ['시작하고 몇 초 뒤에 매니저가 사라지던 문제를 고쳤어요', '카메라가 사장님을 따라다니지 않고 가게 전체를 보여 줘요', 'PC에서 PC 버전과 모바일 버전을 고를 수 있어요', 'claude.ai 링크에서도 버전 확인과 화면 고르기가 돼요', '새 패치를 확인하고 바로 받을 수 있어요']], ['지난번에 바뀐 것', ['문 앞 손님은 자리 안내를 해야 들어와요', '가게가 넓어졌어요', '말풍선이 작아지고 급한 일만 글씨로 나와요']]]; // 버전을 올릴 때 같이 고친다
const latest = () => fetch('sw.js?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => +(t.match(/const N = (\d+)/) || [])[1] || 0).catch(() => 0); // 인터넷이 없으면 0
async function update() { // 저장분을 비우고 새로 받는다. 가게 저장은 다른 곳에 있어서 그대로 남는다
  save(); try { for (const k of await caches.keys()) if (k.startsWith('bistro-') && k !== 'bistro-font') await caches.delete(k); await (await navigator.serviceWorker.getRegistration())?.update() } catch (e) {} (INNER ? window.parent : window).location.reload() }
function patch(back) {
  modal(box('패치', `<div class="pv${APP ? '' : ' one'}"><div>지금 버전<b>${VER}</b></div><div${APP ? '' : ' hidden'}>최신 버전<b id="pn">확인 중</b></div></div><p id="pm" role="status"></p><button class="cta" id="pu" hidden>지금 바로 패치하기</button>${NOTES.map(([t, l]) => `<h3>${t}</h3><ul class="pl">${l.map(x => `<li>${x}</li>`).join('')}</ul>`).join('')}<button class="cta alt" id="pc">${APP ? '다시 확인하기' : '새로 불러오기'}</button>${APP ? '' : '<p class="note">홈 화면에 앱으로 추가하려면 <a href="https://tomtjswo.github.io/army-strategy-game/bistro/" target="_blank" rel="noopener">웹 주소</a>에서 열어 주세요.</p>'}<button class="sub" id="next">돌아가기</button>`));
  const look = async () => { if (!APP) { $('pn').textContent = VER; $('pm').textContent = '이 링크는 새로 불러오면 최신 버전으로 열려요.'; return } $('pn').textContent = '확인 중'; $('pm').textContent = ''; $('pu').hidden = true; const n = await latest(); if (!$('pn')) return; $('pn').textContent = n || '모름'; $('pu').hidden = !(n > VER);
    $('pm').textContent = !n ? '인터넷에 연결되지 않아 확인하지 못했어요.' : n > VER ? `새 버전이 나왔어요! 가게 저장은 그대로예요.${day ? ' 오늘 장사는 아침부터 다시 해요.' : ''}` : '최신 버전이에요!' };
  on('next', back); on('pc', APP ? look : e => { e.textContent = '불러오는 중이에요'; e.disabled = true; update() }); on('pu', e => { e.textContent = '받는 중이에요'; e.disabled = true; update() }); look();
}
let inst = null; const appBtn = () => { $('tapp').hidden = !APP || INNER || solo(); $('tver').innerHTML = verBtns(); $('tpat').hidden = false; $('tpat').textContent = `버전 ${VER}, 패치 확인`; easy(); if (mode === 'title' && view) size() };
if (APP) {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); inst = e; appBtn() }); addEventListener('appinstalled', () => { inst = null; appBtn(); toast('홈 화면에 추가했어요! 이제 아이콘으로 열어 보세요', 4000) });
  // 켜 둔 채로 며칠을 써도 새 버전을 놓치지 않게 한다. 다시 돌아올 때와 10분마다 확인한다
  const look = () => latest().then(n => { if (!(n > VER)) return; const first = !newV; newV = n; if (!autoUp() && first && mode === 'play' && !day) page(1) });
  look(); setInterval(look, 6e5); document.addEventListener('visibilitychange', () => { if (!document.hidden) look() });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}); navigator.storage?.persist?.().catch(() => {});
}
async function install() {
  if (inst) { const e = inst; inst = null; e.prompt(); await e.userChoice.catch(() => 0); appBtn(); return }
  const step = INAPP ? ['지금은 다른 앱 안에서 열려 있어요', `오른쪽 아래나 위의 메뉴에서 <b>다른 브라우저로 열기</b>를 눌러요`, `${IOS ? 'Safari' : 'Chrome'}에서 열리면 이 버튼을 다시 눌러요`]
    : IOS ? ['아래쪽이나 위쪽의 <b>공유 버튼</b>(네모에서 화살표가 올라가는 모양)을 눌러요. 안 보이면 점 세 개 버튼 안에 있어요', '목록을 내려서 <b>홈 화면에 추가</b>를 눌러요', '오른쪽 위 <b>추가</b>를 누르면 끝이에요']
    : MOB ? ['브라우저의 <b>메뉴 버튼</b>(점 세 개나 줄 세 개)을 눌러요', '<b>홈 화면에 추가</b>나 <b>앱 설치</b>를 눌러요', '<b>추가</b>나 <b>설치</b>를 누르면 끝이에요']
    : ['Chrome이나 Edge에서 열어요', '주소창 오른쪽의 <b>설치 아이콘</b>을 눌러요', '<b>설치</b>를 누르면 끝이에요'];
  const has = IOS && SLOTS.some(n => readSlot(n));
  modal(box('홈 화면에 추가', `<p>앱처럼 아이콘을 눌러 바로 열고, 인터넷이 없어도 할 수 있어요.</p><ol class="how">${step.map(t => `<li>${t}</li>`).join('')}</ol>${has ? '<p class="note">아이폰은 홈 화면 앱과 브라우저의 저장이 따로예요. 하던 가게는 저장 코드를 복사해서, 앱의 저장 칸에서 불러와 주세요.</p><button class="cta alt" id="m4">저장 칸 열기</button>' : ''}<button class="cta" id="next">알겠어요</button>`)); on('next', shut); on('m4', () => slots());
}
/* ───── 창: 메뉴, 설정, 저장 칸 ───── */
const modal = h => { $('modal').innerHTML = h; $('modal').hidden = false; $('modal').scrollTop = 0 }, shut = () => { $('modal').hidden = true };
const box = (t, h) => `<div role="dialog" aria-modal="true" aria-label="${t}"><h2>${t}</h2>${h}</div>`, on = (id, f) => { const e = $(id); if (e) e.onclick = () => { SFX.wake(); SFX.play('tap'); f(e) } };
function menu() {
  const was = paused; paused = true; if (day) ctl();
  modal(box('잠깐 쉬어요', `<p>${s.name}, ${s.day}일차. ${slot}번 칸에 ${day ? '오늘 아침까지 저장돼 있어요.' : '저장했어요.'}</p><button class="cta" id="m1">계속하기</button><button class="cta alt" id="m2">설정</button><button class="cta alt" id="m3">하는 법</button><button class="cta alt" id="m4">저장 코드 복사</button><button class="cta alt" id="m5">메인 화면으로</button>${day ? '<p class="note">장사 중에 나가면 오늘은 아침부터 다시 해요.</p>' : ''}`)); save();
  on('m1', () => { shut(); paused = was; if (day) ctl() }); on('m2', () => settings(() => { paused = was; menu() })); on('m3', () => intro(() => { paused = was; menu() })); on('m4', () => codeOut(day ? dawn : s, () => { paused = was; menu() })); on('m5', title);
}
function settings(back) {
  const sl = (k, n) => `<label class="sl"><span>${n}</span><input type="range" id="v-${k}" min="0" max="100" step="5" value="${Math.round(set[k] * 100)}"><b id="n-${k}">${Math.round(set[k] * 100)}</b></label>`, sw = (k, n, d) => `<button class="sw ${set[k] ? 'on' : ''}" id="s-${k}" role="switch" aria-checked="${set[k]}"><span>${n}<small>${d}</small></span><i></i></button>`;
  modal(box('설정', `<h3>소리</h3>${sl('bgm', '배경음악')}${sl('sfx', '효과음')}<p class="note" id="snd"></p><details><summary>소리 하나씩 들어 보기</summary><div class="snds">${SFX.names.map(k => `<button data-snd="${k}">${SFX.NAME[k]}</button>`).join('')}</div><div class="snds">${[['calm', '준비 음악'], ['day', '장사 음악'], ['rush', '바쁠 때 음악']].map(([k, n]) => `<button data-tune="${k}">${n}</button>`).join('')}</div></details>
    <h3>화면</h3>${verBtns()}<div class="rl">${Object.entries(QN).map(([k, n]) => `<button data-q="${k}" class="${set.q === k ? 'on' : ''}">${n}</button>`).join('')}</div><p class="note">버벅이면 '가볍게'로 바꿔 보세요. '자동'은 기기에 맞춰 줄여 줘요.</p>${sw('shadow', '그림자', '끄면 더 가벼워요')}${sw('names', '하는 일 이름표', '머리 위에 하는 일을 보여 줘요')}${sw('big', '말풍선 크게', '누르기 쉬워져요')}<button class="cta alt" id="s-pat">패치 확인 (지금 버전 ${VER})</button><button class="cta" id="next">돌아가기</button>`));
  const tell = () => { $('snd').textContent = SFX.state !== 'running' ? '화면을 한 번 누르면 소리가 켜져요.' : !set.sfx && !set.bgm ? '소리가 모두 꺼져 있어요.' : '소리가 켜져 있어요. 안 들리면 기기 음량과 무음 스위치를 확인해 주세요.' }; tell(); setTimeout(() => $('snd') && tell(), 500);
  const song = SFX.song; for (const k of ['sfx', 'bgm']) { const e = $('v-' + k); e.oninput = () => { set[k] = e.value / 100; $('n-' + k).textContent = e.value; applySet(); tell() }; e.onchange = () => { if (k === 'sfx') SFX.play('pay') } }
  for (const b of $('modal').querySelectorAll('[data-snd]')) b.onclick = () => { SFX.play(b.dataset.snd) || toast('효과음 크기가 0이거나 소리가 아직 안 켜졌어요') }; for (const b of $('modal').querySelectorAll('[data-tune]')) b.onclick = () => SFX.music(b.dataset.tune);
  for (const b of $('modal').querySelectorAll('[data-q]')) b.onclick = () => { set.q = b.dataset.q; autoQ = 2; applySet(); SFX.play('tap'); for (const o of $('modal').querySelectorAll('[data-q]')) o.classList.toggle('on', o === b) };
  for (const k of ['shadow', 'names', 'big']) on('s-' + k, e => { set[k] = !set[k]; applySet(); e.classList.toggle('on', set[k]); e.setAttribute('aria-checked', set[k]) }); on('s-pat', () => patch(() => settings(back))); on('next', () => { SFX.music(song); back ? back() : shut() });
}
function codeOut(o, back) { const t = toCode({ ...o, at: 0 }); modal(box('저장 코드', `<p>이 글자를 복사해 두면 다른 기기에서도 이어서 할 수 있어요.</p><textarea id="code" readonly rows="5"></textarea><button class="cta" id="cp">복사하기</button><button class="sub" id="next">돌아가기</button>`)); $('code').value = t; on('next', back); on('cp', e => { const ok = () => { e.textContent = '복사했어요!' }, hand = () => { $('code').focus(); $('code').select(); e.textContent = '글자를 길게 눌러 복사해 주세요' }; try { navigator.clipboard.writeText(t).then(ok, hand) } catch (x) { hand() } }) }
function codeIn(n) { modal(box('저장 코드로 불러오기', `<p>${n}번 칸에 넣을 저장 코드를 붙여 넣어 주세요.</p><textarea id="code" rows="5" aria-label="저장 코드"></textarea><p class="note dn" id="err"></p><button class="cta" id="cp">불러오기</button><button class="sub" id="next">돌아가기</button>`)); on('next', slots); on('cp', () => { const o = fromCode($('code').value); if (!o) { $('err').textContent = '코드가 올바르지 않아요. 처음부터 끝까지 복사했는지 확인해 주세요.'; return SFX.play('no') } store.set(SK(n), JSON.stringify({ ...o, at: Date.now() })); slots() }) }
const ago = t => { if (!t) return ''; const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? '방금 저장' : m < 60 ? `${m}분 전 저장` : m < 1440 ? `${m / 60 | 0}시간 전 저장` : `${m / 1440 | 0}일 전 저장` };
function slots(sure) { // sure: 지우기를 한 번 누른 칸
  modal(box('저장 칸', SLOTS.map(n => { const o = readSlot(n); return o ? `<div class="slot"><button class="go" data-go="${n}"><b>${o.name}</b><span>${o.day}일차, 평점 ${o.rating.toFixed(1)}, ${short(o.money)}</span><small>${n}번 칸. ${S.SIZE_N[o.lv - 1]}. ${ago(o.at)}</small></button><div><button data-out="${n}">코드 복사</button><button data-del="${n}" class="${sure === n ? 'dng' : ''}">${sure === n ? '정말 지울까요?' : '지우기'}</button></div></div>` : `<div class="slot"><button class="go new" data-new="${n}"><b>새 가게 열기</b><small>${n}번 칸은 비어 있어요</small></button><div><button data-in="${n}">저장 코드로 불러오기</button></div></div>` }).join('') + '<button class="sub" id="next">돌아가기</button>'));
  const each = (k, f) => { for (const b of $('modal').querySelectorAll(`[data-${k}]`)) b.onclick = () => { SFX.wake(); SFX.play('tap'); f(+b.dataset[k]) } }; each('go', enter); each('new', naming); each('in', codeIn); each('out', n => codeOut(readSlot(n), slots)); each('del', n => { if (sure !== n) return slots(n); store.del(SK(n)); slots() }); on('next', title);
}
function naming(n) { modal(box('새 가게', `<p>가게 이름을 지어 주세요.</p><input id="nm" type="text" maxlength="10" value="꼬마 식당" aria-label="가게 이름" autocomplete="off"><button class="cta" id="cp">문 열기</button><button class="sub" id="next">돌아가기</button>`)); on('next', slots); on('cp', () => { const o = S.fresh(); o.name = $('nm').value.trim() || '꼬마 식당'; store.set(SK(n), JSON.stringify({ ...S.sanitize(o), at: Date.now() })); enter(n) }) }
function enter(n, given) { const o = given || readSlot(n); if (!o) return slots(); slot = n; s = o; seen = {}; demo = null; day = null; moneyNow = s.money; tab = 'shop'; speed = Math.min(set.speed, fastest()); shut(); view.buildShop(s); prep(); cheerAch(); save(); page(); SFX.play('open'); if (s.day === 1) intro() }

/* 메인 화면: 뒤에서는 시범 가게가 진짜로 장사한다 */
const DEMO = () => { const o = S.fresh(), st = [1, 2, 3, 6, 8][Math.random() * 5 | 0]; o.day = [3, 10, 17, 24][Math.random() * 4 | 0]; o.lv = 2; o.tables = 6; o.rating = 4.6; o.up.deco = 4; o.up.plate = 6; o.up.fire = 2; o.style = st; o.st = { pot: 2, grill: 2, fry: 1, oven: 0 }; for (const d of ['tteok', 'gimbap', 'rice', 'egg', 'jjigae', 'udon', 'curry', 'tonkatsu', 'pajeon']) o.menu[d] = 1; for (const [r, i] of [['kitchen', 1], ['hall', 2], ['all', 3]]) o.staff.push(S.mkStaff({ id: 'demo' + i, cook: 6, speed: 5, hand: 6, role: r, pay: 1, days: 9 })); return o };
function title() {
  unguide(); mode = 'title'; day = null; slot = 0; clearBub(); $('ord').innerHTML = ''; for (const id of ['prep', 'work', 'goal', 'cheer', 'hud']) $(id).hidden = true; document.body.classList.remove('p'); $('title').hidden = false; shut(); SFX.music('calm');
  const last = +store.get('bistro-last'), g = SLOTS.includes(last) && readSlot(last) ? last : SLOTS.find(n => readSlot(n)), o = g && readSlot(g); $('tgo').innerHTML = o ? `이어하기<small>${o.name}, ${o.day}일차</small>` : '새로 시작하기'; on('tgo', () => o ? enter(g) : naming(SLOTS.find(n => !readSlot(n)) || 1)); on('tslot', () => slots()); on('tset', () => settings(title)); on('tapp', install); on('tpat', () => patch(title)); appBtn(); if (autoUp()) return; s = DEMO(); view.buildShop(s); fresh1(); size();
}
function fresh1() { demo = new S.Day(s); for (let i = 0; i < 1300; i++) demo.step(1 / 20); demo.ev.length = 0 }

/* 기록: 장부, 만난 손님, 업적 */
const KIND_D = { hurry: '빨리 지치지만 팁이 후해요', slow: '느긋하게 기다려 줘요', student: '싼 메뉴를 좋아해요', gourmet: '맛에 까다롭고 별점의 힘이 커요', tourist: '만족하면 내일 손님을 데려와요', rich: '비싼 메뉴에 팁도 듬뿍 줘요', rude: '설득해서 내보내야 해요' };
function LOG() {
  const h = s.hist.slice(-14);
  return `<h3>장부 <small>번 돈 모두 ${short(s.total)}</small></h3>` + (h.length ? `<div class="gr" id="g1">${bars(h)}</div><p class="tip" id="tp">막대를 누르면 그날 기록을 볼 수 있어요</p><h3>평점 <small>지금 ${s.rating.toFixed(2)}</small></h3><div class="gr">${line(h)}</div>` : '<p class="note">하루 장사를 마치면 여기에 기록이 쌓여요.</p>');
}
const MET = () => `<h3>만난 손님 <small>${Object.keys(S.KIND).filter(k => s.met[k]).length}/${Object.keys(S.KIND).length}</small></h3><div class="met">${Object.entries(S.KIND).map(([k, d]) => s.met[k] ? `<div><img src="${view.face(4242, 'guest', k)}" alt=""><b>${d.n}</b><small>${KIND_D[k]}</small></div>` : '<div class="un"><b>?</b><small>아직 못 만났어요</small></div>').join('')}</div>`;
const ACHV = () => { const got = S.ACH.filter(a => s.ach[a.id]).length; return `<h3>업적 <small>${got}/${S.ACH.length}</small></h3>` + S.ACH.slice().sort((a, b) => !!s.ach[a.id] - !!s.ach[b.id]).map(a => { const [x, y] = a.f(s), k = !!s.ach[a.id]; return `<div class="ac ${k ? 'on' : ''}"><div><b>${a.n}</b><p>${a.d}</p>${k ? '' : `<i><u style="width:${Math.min(100, x / y * 100)}%"></u></i>`}</div><span>${k ? '달성!' : `${x}/${y}<small>${short(a.rw)}</small>`}</span></div>` }).join('');
}
function bars(h) { // 0을 가운데 둔 하루 순이익. 남으면 위로, 모자라면 아래로
  const up = Math.max(1, ...h.map(x => x[1])), dn = Math.max(0, ...h.map(x => -x[1])), H = 110, z = H * up / (up + dn), w = 100 / Math.max(7, h.length), best = h.reduce((a, b) => b[1] > a[1] ? b : a);
  return `<div class="bs" style="height:${H}px"><hr style="top:${z}px">${h.map((x, i) => { const y = Math.max(2, Math.abs(x[1]) / (up + dn) * H); return `<button data-a="bar:${i}" style="left:${i * w}%;width:${w}%" aria-label="${x[0]}일차 ${won(x[1])}"><u class="${x[1] < 0 ? 'm' : ''}" style="top:${x[1] < 0 ? z : z - y}px;height:${y}px"></u></button>` }).join('')}</div><div class="ax"><span>${h[0][0]}일차</span><span>제일 많이 남은 날 ${short(best[1])}</span><span>${h[h.length - 1][0]}일차</span></div>`;
}
function line(h) { const W = 320, H = 70, X = i => 8 + i * (W - 16) / Math.max(1, h.length - 1), Y = v => 62 - (v - 1) / 4 * 54, e = h.length - 1; return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="평점 변화">${[1, 3, 5].map(v => `<path d="M8 ${Y(v)}H${W - 8}" stroke="#eadfce"/>`).join('')}<path d="M${h.map((x, i) => X(i) + ' ' + Y(x[2])).join('L')}" fill="none" stroke="#2c7fc0" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(e)}" cy="${Y(h[e][2])}" r="4.500" fill="#2c7fc0" stroke="#fffaf1" stroke-width="2"/></svg><div class="ax"><span>맨 아래 1점</span><span>맨 위 5점</span></div>` }

/* ───── 조작 ───── */
$('gear').onclick = () => { SFX.play('tap'); if (mode === 'play' && $('modal').hidden) menu() };
$('tabs').onclick = $('sub').onclick = e => { const b = e.target.closest('button'); if (!b) return; const g = b.dataset.g, t = g ? g === 'crew' && !s.open.crew && s.open.me ? 'me' : Object.keys(GRP[g])[0] : b.dataset.t; unguide(); tab = t; seen = {}; page(); SFX.play('tab') };
$('page').onclick = e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [a, ...r] = b.dataset.a.split(':'); ACT[a](...r) };
$('open').onclick = start; $('pause').onclick = () => { paused = !paused; ctl() }; $('spd').onclick = () => { speed = speed % fastest() + 1; set.speed = speed; applySet(); ctl() };
addEventListener('pointerdown', () => SFX.wake(), true);
addEventListener('keydown', e => { if (!day) return; if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); $('pause').click() } if (e.code === 'Escape' && $('modal').hidden) { menu(); return } if (e.key >= 1 && e.key <= fastest()) { speed = +e.key; ctl() } });
{ const cv = $('gl'), pt = new Map(); let mv = 0, pd = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 1) mv = 0; else { mv = 99; const [a, b] = [...pt.values()]; pd = Math.hypot(a[0] - b[0], a[1] - b[1]) } });
  cv.addEventListener('pointermove', e => { const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; mv += Math.abs(dx) + Math.abs(dy); p[0] = e.clientX; p[1] = e.clientY;
    if (pt.size > 1) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); view.own = true; if (pd) view.zoom = S.clamp(view.zoom * d / pd, .6, 3.5); pd = d; view.slide(dx / 2, dy / 2) } else if (mv > 8) e.shiftKey || e.buttons === 2 ? view.slide(dx, dy) : view.turn(-dx * .006, dy * .004) }); cv.addEventListener('contextmenu', e => e.preventDefault()); $('eye').onclick = () => { view.home(); SFX.play('tap') };
  const up = e => { if (pt.delete(e.pointerId) && mv < 9 && e.type === 'pointerup' && day && mode === 'play') tapFloor(e.clientX, e.clientY) }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); view.own = true; view.zoom = S.clamp(view.zoom * Math.exp(-e.deltaY * .0015), .6, 3.5); view.place() }, { passive: false }); }
function tapFloor(px, py) { // 물건을 눌러도 되고, 빈 바닥을 누르면 사장이 걸어간다
  const [x, z] = view.toFloor(px, py, .5); let b = null, bd = .95; for (const k of day.tasks) { const w = k.type === 'order' || k.type === 'clear' ? .5 : 1, d = Math.hypot((x - k.x) * w, z - k.z) + (k.no ? .5 : 0); if (d < bd && !day.boss.q.some(q => q.key === k.key)) { bd = d; b = k } }
  if (b) return order(b); const f = view.toFloor(px, py); if (day.moveBoss(f[0], f[1])) SFX.play('tap') }

function size() { if (!view) return;
  const w = innerWidth, h = innerHeight, side = w >= 760 && w > h; if ((view.near = mode === 'title' ? 0 : $('prep').hidden ? 2 : 1, mode === 'title')) { const m = $('tm').offsetHeight, l = $('logo').offsetHeight; return view.resize(w, h, side ? [20, 20, 20, Math.min(460, w * .42)] : [l + 24, 6, m + 34, 6]) }
  const p = !$('prep').hidden, t = $('hud').offsetHeight; view.resize(w, h, [t + (p ? 6 : h < 480 ? 54 : 74), p && side ? 404 : 4, p ? (side ? 10 : $('prep').offsetHeight + 4) : $('work').offsetHeight + 6, 4]) }
addEventListener('resize', size); document.addEventListener('visibilitychange', () => { if (document.hidden && day && !paused && $('modal').hidden) { paused = true; ctl() } }); // 다른 데 보는 동안 장사가 흘러가지 않게

let last = 0, slowN = 0, frN = 0, rushT = 0; function frame(now) {
  requestAnimationFrame(frame); const raw = now - last, dt = Math.min(.1, raw / 1000 || 0); last = now;
  if (set.q === 'auto' && raw < 400) { frN++; if (raw > 30) slowN++; if (frN >= 150) { if (slowN > 95 && autoQ > 0) { autoQ--; applySet() } frN = slowN = 0 } } // 느린 기기면 한 단계씩 가볍게
  if (mode === 'title') { for (let i = 0; i < 3; i++) demo.step(dt / 3); demo.ev.length = 0; view.sync(demo, dt, now); if (demo.over || demo.t > S.DAY_T - 6) { s = DEMO(); view.buildShop(s); fresh1() } }
  else if (day) { const n = paused || !$('modal').hidden ? 0 : speed; for (let i = 0, k = day.closed ? 1 : .5; i < n * 2; i++) day.step(dt * k); events(); if (day) { if (hints[0] && day.t > hints[0][0]) { const h = hints.shift(); if (!(h[0] === 20 && seen.cmd)) toast(h[1], 5000) } view.sync(day, n ? dt * Math.min(n, 2) : 0, now); bubbles(); crew(); extra(); if ((rushT -= dt) < 0) { rushT = 4; if ($('modal').hidden) { const q = day.parties.filter(p => p.state === 'queue').length; SFX.music(q >= 3 || day.parties.some(p => p.state === 'rude') ? 'rush' : 'day') } } } } // 줄이 길면 음악도 바빠진다
  else { view.idle(s, dt); aim() }
  if (mode === 'play') hud(); view.render();
}
function boot(h) {
  try { if (h && h.set) for (const k in set) if (typeof h.set[k] === typeof set[k]) set[k] = h.set[k];
    s = DEMO(); view = new VIEW.View($('gl')); applySet(); const g = h && h.s && SLOTS.includes(h.slot) && S.sanitize(h.s); g ? enter(h.slot, g) : title(); $('load').remove(); requestAnimationFrame(frame); document.fonts?.ready.then(size) }
  catch (e) { $('load').textContent = '이 기기에서는 3D 화면을 열 수 없어요'; console.error(e) }
}
if (PHONE) phone(); else { const h = window.claude?.hot; h?.ready ? h.ready(boot) : boot(h?.data ?? {}) }
window.BISTRO = { get s() { return s }, get day() { return day }, get mode() { return mode }, set speed(v) { speed = v }, order, start, toCode, fromCode, enter, save, rebuild() { view.buildShop(s); prep() }, get view() { return view } }; // 시험용
}
