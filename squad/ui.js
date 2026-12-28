/* 블록 스쿼드: 화면 조작, 저장, 게임 반복 */
(function () {
'use strict';
const C = Core, $ = i => document.getElementById(i), KEY = 'block-squad-1';
let S, B, V, tab = 'hero', who = 'tank', filt = 'all', mine = false, cur = 0, fsel = 0, mode = 'rein', dirty = true, busy = false, saveOK = true, frozen = false, held = false, halt = false, swap = '', nv = '', nn = [], gv = '', gn = [], info = '', mapS = 0, mapA = 0, news = false, swr = '', hs = 'tank', tow = '', tcl = 0, B0 = null, skp = false;

/* 저장 */
const save = () => { if (frozen || halt) return; S.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); saveOK = true } catch (e) { saveOK = false } };
const read = () => { let raw = null; try { raw = localStorage.getItem(KEY) } catch (e) { saveOK = false } if (!raw) return C.fresh(); try { return C.load(raw) } catch (e) { try { localStorage.setItem(KEY + '-broken', raw) } catch (_) { } return C.fresh() } };

/* 소리는 audio.js. 단추마다 알맞은 소리를 낸다 */
const SD = window.Snd, snd = (n, x) => SD.play(n, x), BTN = { map: 'map', node: 'tap', area: 'map', close: 'close', mno: 'close', item: 'open', info: 'open', news: 'open', slot: 'open', lock: 'lock', auto: '', wear: '', rein: '', rein5: '', ench: '', take: 'skill', keep: 'close', sk: 'skill', sq: 'squad', sqslot: 'squad', tower: 'open', speed: 'open', spset: 'ok', hour: 'open', hsel: 'tap', tgo: '', climb: 'open', tquit: 'close' };
addEventListener('pointerdown', () => { held = true }, true);
['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => setTimeout(() => held = false, 60), true));

/* 장비 그림: 실제 3D 장비를 찍은 사진 (3D 가 안 되면 빈칸) */
const pic = it => V ? V.icon(it) : 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const shd = (h, k) => '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(h.substr(i, 2), 16) * k + (k > 1 ? 40 : 0))).toString(16).padStart(2, '0')).join('');
const art = it => `<img src="${pic(it)}" alt="" draggable="false">`;
const isUp = it => C.canWear(S, it, it.r) && C.better(it, S.eq[it.r][it.s]);
/* 장비 칸 네 귀퉁이에 작게: 왼쪽 위 누가 꼈는지(안 꼈으면 더 좋음·새것 표시), 오른쪽 위 장비 레벨, 왼쪽 아래 잠금·능력, 오른쪽 아래 강화 */
const CODE = { tank: ['T', '#6aaeff'], bow: ['A', '#7ddc5a'], heal: ['H', '#ffe45a'], mage: ['M', '#c79bff'], rogue: ['S', '#ff7070'], drag: ['D', '#4fdccb'], gun: ['G', '#ff9d3c'], chro: ['C', '#ff8fd0'] };
const inside = (it, w, mark = '') => `${art(it)}${w ? `<i class="eb" style="background:${CODE[w][1]}">${CODE[w][0]}</i>` : mark}<i class="il${C.tierLv(it.t) > C.lvOf(S, it.r) ? ' hi' : ''}">${C.tierLv(it.t)}</i>${it.k || C.paid(it) ? `<i class="bl">${it.k ? '<svg viewBox="0 0 10 12"><path d="M2 5V2h1V1h4v1h1v3h2v7H0V5zm2 0h2V3H4z" fill="#fff6dc"/></svg>' : ''}${C.paid(it) ? '<q></q>' : ''}</i>` : ''}${it.p ? `<em>+${it.p}</em>` : ''}`;
const cell = (it, act, o = '') => { const w = C.owner(S, it.id); return `<button class="it" style="--c:${C.RAR[it.q].c}" data-a="${act}" data-id="${it.id}" ${o} aria-label="${C.RAR[it.q].n} ${C.itemName(it)}, 레벨 ${C.tierLv(it.t)}${w ? `, ${C.ROLE[w].name} 착용 중` : ''}${it.k ? ', 잠금' : ''}">${inside(it, w, act === 'item' ? isUp(it) ? '<s class="up"></s>' : it.n ? '<s></s>' : '' : '')}</button>` };
const deco = it => `<span class="it" style="--c:${C.RAR[it.q].c}">${inside(it, C.owner(S, it.id))}</span>`;
const LK = '<svg class="lk" viewBox="0 0 10 12" role="img" aria-label="잠금"><path d="M2 5V2h1V1h4v1h1v3h2v7H0V5zm2 0h2V3H4z"/></svg>', UL = '<svg class="lk un" viewBox="0 0 10 12" aria-hidden="true"><path d="M2 5V2h1V1h4v1h1v2H6V3H4v2h6v7H0V5z"/></svg>';
/* 강화 탭의 능력 줄: 누르면 잠기고, 잠근 줄은 다시 뽑아도 그대로 남는다 */
const lockRow = (l, i) => `<button class="g${l.g}" data-a="olock" data-i="${i}" aria-pressed="${!!l.x}">${l.x ? LK : UL}<span>${C.OPT[l.k][0]} <small>${C.GRADE[l.g][0]}</small></span><b>+${l.v}%</b></button>`;
const optRow = l => `<div class="g${l.g}"><span>${l.x ? LK : ''}${C.OPT[l.k][0]} <small>${C.GRADE[l.g][0]}</small></span><b>+${l.v}%</b></div>`;
const wallet = (k, n) => `<div class="wallet"><span><svg class="ic"><use href="#i-${k === 'stones' ? 'stone' : 'dust'}"/></svg> 보유 ${k === 'stones' ? '강화석' : '마력 가루'} <b data-have="${k}"></b></span><span data-lack="${k}:${n}"></span></div>`;
const inn = it => { const n = C.innate(it); return n ? `<div class="opt"><div style="color:color-mix(in srgb,${C.RAR[it.q].c} 55%,#fff)"><span>고유 ${C.OPT[n.k][0]}</span><b>+${n.v}%</b></div></div>` : '' };
const cost = (k, n) => `<svg class="ic"><use href="#i-${k}"/></svg> ${C.fmt(n)}`;
const josa = t => (t.charCodeAt(t.length - 1) - 0xac00) % 28 ? '과' : '와';
const SN = { atk: '공격력', hp: '체력', def: '방어력' };

/* 스킬 그림: 16칸 도트 */
const SIC = {}; const sic = k => { if (SIC[k.id]) return SIC[k.id]; const c = document.createElement('canvas'); c.width = c.height = 18; const x = c.getContext('2d'), col = [k.c, shd(k.c, 1.25), shd(k.c, .5), '#ffffff'], bg = shd(k.c, .26); x.fillStyle = bg; x.fillRect(0, 0, 18, 18); const R = C.SICON[k.id].split(',').map(t => t.split(' ').map(Number)); x.fillStyle = '#120c1e'; R.forEach(([a, b, w, h]) => x.fillRect(a, b, w + 2, h + 2)); R.forEach(([a, b, w, h, q]) => { x.fillStyle = col[q]; x.fillRect(a + 1, b + 1, w, h) }); return SIC[k.id] = c.toDataURL() };
const rn = r => C.isOpen(S, r) ? C.ROLE[r].name : '???'; // 아직 합류하지 않은 동료는 이름을 숨긴다
/* 낀 스킬을 낮은 단계부터: [스킬, 원래 칸 번호] */
const skSort = r => S.sk[r].map((id, i) => [C.SKILL[id], i]).sort((a, b) => a[0].jt - b[0].jt || a[0].lv - b[0].lv);
/* 전직 단계마다 다른 테두리(장비 등급과 같은 색) */
const jc = k => `style="--j:${C.RAR[k.jt].c}"`;
/* 전투에 나간 동료 표시 */
const SWORD = '<svg class="out" viewBox="0 0 9 9" role="img" aria-label="전투 중"><path d="M7 0h2v2H8v1H7v1H6v1H5v1H4v1h1v1H4V7H3v1H2v1H0V7h1V6h1V5H1V4h1v1h1V4h1V3h1V2h1V1h1z"/></svg>';
const whoBar = () => `<div class="who">${C.ROLES.map(r => { const o = C.isOpen(S, r); return `<button data-a="who" data-r="${r}" aria-pressed="${who === r}" class="${o ? S.sq.includes(r) ? 'live' : 'rest' : 'shut'}${tab === 'skill' && C.unseen(S, r).length || tab === 'gear' && C.newWorn(S, r).length ? ' new' : ''}" ${o ? '' : `disabled aria-label="아직 만나지 못한 동료"`}><img src="${V ? V.face(r) : ''}" alt=""><span>${rn(r)}</span><small>${o ? (S.sq.includes(r) ? SWORD : '') + 'Lv ' + C.lvOf(S, r) : '비밀'}</small></button>` }).join('')}</div>`;

/* 경험치: 막대 너비와 글 */
const xpc = r => Math.min(100, S.hs[r].exp / C.needExp(C.lvOf(S, r)) * 100), xpt = r => `${xpc(r).toFixed(1)}%${S.sq.includes(r) ? '' : ' (쉬는 중)'}${C.catchUp(S, r) >= .03 ? ` · 경험치 +${Math.round(C.catchUp(S, r) * 100)}%` : ''}`;

/* 무한의 탑 단추 */
const climbBtn = () => { const ok = C.towerOpen(S), on = B.trial; return !ok ? '' : `<button class="climb" data-a="climb" ${ok && !on ? '' : 'disabled'}><b>무한의 탑</b><span>${on ? '끝나면 하던 사냥으로 돌아가요' : ok ? S.tower ? `${S.tower}층까지 깸, 모두 +${C.towerUp(S)}%` : '올라갈수록 모두 강해져요' : ''}</span><i>${on ? '탑에 있어요' : ok ? `${S.tower + 1}층 도전` : '잠김'}</i></button>` };
/* 시간의 탑 단추 */
const X = i => C.SPDS[i] + '배';
const hourBtn = () => { const ok = C.hourOpen(S), on = B.trial, end = S.tt >= C.hourMax; return !ok ? '<div class="climb shut"><b>???</b><span>모험을 계속하면 새로운 탑이 열려요</span><i>비밀</i></div>' : `<button class="climb" data-a="hour" ${ok && !on && !end ? '' : 'disabled'}><b>시간의 탑</b><span>${on ? '끝나면 하던 사냥으로 돌아가요' : end ? '가장 빠른 8배까지 열었어요' : `이기면 게임이 최대 ${X(S.tt + 1)}까지 빨라져요`}</span><i>${on ? '탑에 있어요' : end ? '모두 깸' : `${S.tt + 1}층 도전`}</i></button>` };
/* 배속 창: 고르면 바로 바뀌고 닫힌다 */
let spOpen = false; function speedBox(on) {
  spOpen = on; const e = $('spbox'); $('sp').setAttribute('aria-expanded', on); e.hidden = !on; if (!on) return; const end = S.tt >= C.hourMax;
  e.innerHTML = `<h3>게임 배속</h3><div class="spg">${C.SPDS.map((v, i) => `<button data-a="spset" data-i="${i}" aria-pressed="${i === S.sp}" ${i > S.tt ? 'disabled' : ''}>${i ? X(i) : '끄기'}</button>`).join('')}</div><p>${end ? '가장 빠른 8배까지 모두 열었어요' : `시간의 탑 ${S.tt + 1}층을 이기면 ${X(S.tt + 1)}가 열려요`}</p>${end || B.trial ? '' : `<button class="pick" data-a="hour">시간의 탑 도전하기</button>`}`;
}
const speedBtn = () => { const e = $('sp'); e.hidden = !C.hourOpen(S); const t = S.sp ? X(S.sp) : '끔'; if (e.lastChild.textContent !== t) e.lastChild.textContent = t; e.classList.toggle('on', !!S.sp); e.classList.toggle('new', !S.tt) };
/* 피해 순위: 줄은 그대로 두고 숫자와 순서만 바꾼다 */
const dmSum = r => Object.values(B.dm.h[r] || {}).reduce((a, v) => a + v, 0), dmPct = (v, t) => t ? Math.round(v / t * 100) : 0;
const dmBox = () => `<div class="loadout"><h3>피해 순위 <button class="mini" data-a="dmz">다시 재기</button></h3><div class="dm">${B.heroes.map(({ r }) => `<button data-a="dmi" data-r="${r}" aria-label="${C.ROLE[r].name} 스킬별 피해"><img src="${V ? V.face(r) : ''}" alt=""><em>${C.ROLE[r].name}</em><span class="xx"><span class="xb"><i></i></span>${r === 'heal' ? '<span class="xb hl"><i></i></span>' : ''}</span><b></b><small><span></span>${r === 'heal' ? '<span class="hl"></span>' : ''}</small></button>`).join('')}</div><p class="hint">누르면 스킬별 비율이 나와요. <span class="hl">초록은 힐러의 초당 회복</span></p></div>`;
function dmLive() {
  if (info.startsWith('dmg:')) { const e = $('dml'); if (e) e.innerHTML = dmRows(info.slice(4)) } const L = document.querySelectorAll('#page .dm button'); if (!L.length) return;
  const v = [...L].map(e => dmSum(e.dataset.r)), t = v.reduce((a, x) => a + x, 0), hl = B.dm.heal.heal || 0, top = Math.max(1, ...v, hl), sec = Math.max(1, B.dm.t), o = v.map((x, i) => i).sort((a, b) => v[b] - v[a] || a - b);
  L.forEach((e, i) => { e.style.order = o.indexOf(i); e.querySelector('i').style.width = v[i] / top * 100 + '%'; e.querySelector('b').textContent = dmPct(v[i], t) + '%'; e.querySelector('small span').textContent = '초당 ' + C.fmt(v[i] / sec); if (e.dataset.r === 'heal') { e.querySelector('.xb.hl i').style.width = hl / top * 100 + '%'; e.querySelector('small .hl').textContent = '회복 ' + C.fmt(hl / sec) } });
}
const dmRows = r => { const D = B.recent(r), h = D.h, t = Object.values(h).reduce((a, v) => a + v, 0), L = Object.entries(h).sort((a, b) => b[1] - a[1]), heal = D.heal, brn = C.SLIST[r].find(k => k.ps && k.ps.brn), w = S.eq[r].weapon;
  return (L.length ? L.map(([k, v]) => { const s = C.SKILL[k] || k === 'burn' && brn; const nm = s ? s.n : k === 'burn' ? '기본 공격 지속 피해' : '기본 공격'; return `<div><span class="sk">${s ? `<img src="${sic(s)}" alt="">` : w && V ? `<img src="${pic(w)}" alt="">` : ''}</span><em>${nm}</em><b>${v / t < .01 ? '1% 미만' : dmPct(v, t) + '%'}</b><span class="xb"><i style="width:${v / L[0][1] * 100}%"></i></span><small>${C.fmt(v)}</small></div>` }).join('') : '<p class="note">아직 준 피해가 없어요</p>') + (heal >= 1 ? `<p class="note hl">아군 회복 ${C.fmt(heal)}, 초당 ${C.fmt(heal / Math.max(1, D.t))}</p>` : '') };
function dmSheet(h) {
  const r = info.slice(4); h.hidden = false; h.scrollTop = 0;
  h.innerHTML = `<div class="head" style="--c:#ffe28a"><img class="dmf" src="${V ? V.face(r) : ''}" alt=""><div><h2>${C.ROLE[r].name} 스킬별 피해</h2><small>최근 3 스테이지 동안 잰 값이에요</small></div><button class="x" data-a="close" aria-label="닫기">×</button></div><div class="dml" id="dml">${dmRows(r)}</div>`;
}
/* 고른 동료의 전직 도전과 자유 전직(클래스 바꾸기) 단추 */
const jobBtns = r => {
  const j = S.hs[r].job, t = C.nextJob(S, r), ok = C.canTry(S, r), my = C.clsOf(S, r), fr = S.hs[r].fr;
  return `<div class="jb2"><button class="${ok ? 'pick' : ''}" data-a="tower" data-r="${r}"><b>${t ? t + '차 전직' : '전직 완료'}</b><small>${ok ? '지금 도전 가능!' : t ? `레벨 ${C.JOB.CUT[t]}부터` : '모습과 스킬 보기'}</small></button><button class="${fr ? 'pick' : ''}" data-a="tower" data-r="${r}" data-c="${(my + 1) % 3}" ${j ? '' : 'disabled'}><b>자유 전직</b><small>${!j ? '1차 전직 뒤에 가능' : fr ? '한 번 무료!' : '다른 클래스로 바꾸기'}</small></button></div>`;
};
/* 탭 화면 */
const PAGE = {
  gear() {
    if (gv !== who) { gv = who; gn = [] } C.newWorn(S, who).forEach(i => { gn.push(i.id); delete i.w }); tabs(); // 보고 있는 동료의 새 장비는 본 것으로 치고, 떠날 때까지 칸에만 표시한다
    const bag = S.bag.filter(i => (filt === 'all' || i.s === filt) && (!mine || i.r === who));
    return `${whoBar()}
<div class="worn">${C.SLOTS.map(s => { const it = S.eq[who][s]; return `<button data-a="${it ? 'item' : 'filt'}" data-id="${it ? it.id : ''}" data-f="${s}" class="${it && gn.includes(it.id) ? 'new' : ''}">${it ? deco(it) : '<span class="it empty"></span>'}${C.SLOT[s]}</button>` }).join('')}</div>
<button class="gearb${S.set.gear ? ' on' : ''}" data-a="gear" role="switch" aria-checked="${!!S.set.gear}"><b>알아서 챙기기</b><span>${S.set.gear ? '좋은 장비는 끼우고 남는 건 분해해요' : '켜면 장비를 직접 안 챙겨도 돼요'}</span><i>${S.set.gear ? '켜짐' : '꺼짐'}</i></button>
${(L => L.length ? `<button class="gearb up5" data-a="upall" data-need="stones:${Math.min(...L.map(C.reinCost))}"><b>낀 장비 모두 강화</b><span>터지지 않는 +${C.SAFEP}까지 한 번에 올려요</span><i>${L.length}개</i></button>` : '')(C.upList(S))}
${S.set.gear ? '' : '<div class="row"><button class="go" data-a="auto">좋은 장비 자동 장착</button><button class="fix" data-a="junk">일괄 분해</button></div>'}
<div class="chips">${[['all', '전체'], ...C.SLOTS.map(s => [s, C.SLOT[s]])].map(([k, n]) => `<button data-a="filt" data-f="${k}" aria-pressed="${filt === k}">${n}</button>`).join('')}</div>
<div class="row bagbar"><span>가방 ${S.bag.length} / ${C.BAG}</span><button class="fix" data-a="mine" aria-pressed="${mine}">${C.ROLE[who].name} 것만</button><button class="fix" data-a="sort">좋은 순 정렬</button></div>
${bag.length ? `<div class="bag">${bag.map(i => cell(i, 'item')).join('')}</div>` : `<p class="note">${S.bag.length ? '여기에 맞는 장비가 없어요.' : '아직 비어 있어요. 장비는 괴물이 떨어뜨립니다.'}</p>`}`;
  },
  forge() {
    const all = C.equipped(S).concat(S.bag); let it = C.find(S, fsel); if (!it && all.length && !busy) { it = all[0]; fsel = it.id }
    if (!it) return '<p class="note">강화할 장비가 없어요. 사냥하다 보면 장비가 떨어집니다.</p>';
    const own = C.owner(S, it.id), top = `<div class="strip" id="strip">${all.map(i => cell(i, 'fsel', `aria-pressed="${i.id === fsel}"`)).join('')}</div><div class="mode"><button data-a="mode" data-m="rein" aria-pressed="${mode === 'rein'}">자체 강화</button><button data-a="mode" data-m="ench" aria-pressed="${mode === 'ench'}">능력 부여</button></div>${mode === 'ench' && it.c ? '<p id="res" class="up1" role="status">어느 쪽을 쓸지 골라 주세요</p>' : anvil(it, own ? C.ROLE[own].name + ' 착용 중' : '가방에 있는 장비')}`;
    if (mode === 'rein') {
      if (it.p >= C.MAXP) return top + '<p class="note">최고 단계까지 강화했어요!</p>'; const ok = C.OK[it.p], sf = C.BOOM[it.p] > 0, bm = S.set.safe ? 0 : C.BOOM[it.p], uc = C.upCost(S, it), a = C.itemStats(it), b = C.itemStats(it, it.p + 1);
      return top + `<div class="gains">${Object.keys(a).map(k => `<div><span>${SN[k]}</span><b>${C.fmt(a[k])} → <span class="up1">${C.fmt(b[k])}</span></b></div>`).join('')}</div>
<div class="dock"><div class="prob"><i style="width:${ok}%;background:#5fe07a"></i><i style="width:${100 - ok - bm}%;background:#66748f"></i><i style="width:${bm}%;background:#ff5a4e"></i></div><div class="leg"><span class="up1">성공 ${ok}%</span><span>유지 ${100 - ok - bm}%</span><span class="${bm ? 'dn1' : ''}">파괴 ${bm}%</span></div>${wallet('stones', uc)}<div class="row"><button class="pick" id="do" data-a="rein" data-need="stones:${uc}">강화하기 ${cost('stone', uc)}</button>${it.p < 5 ? `<button class="fix" data-a="rein5" data-need="stones:${uc}">+5까지 한 번에</button>` : sf ? `<button class="fix safe${S.set.safe ? ' on' : ''}" data-a="safe" role="switch" aria-checked="${!!S.set.safe}"><b>안전 강화 ${S.set.safe ? '켜짐' : '꺼짐'}</b><small>안 터짐, 비용 ${C.SAFE}배</small></button>` : ''}</div></div>`;
    }
    const c = C.enchCost(it), nl = C.RAR[it.q].lines, hi = C.optMax('atk', it), lo = Math.round(hi * 8) / 10; if (!nl) return top + '<p class="note">일반 장비에는 능력을 붙일 수 없어요. 고급 1칸, 희귀 2칸, 영웅 3칸, 전설 4칸이에요.</p>';
    return top + (it.c ? `<div class="two"><div><h3>지금 능력</h3><div class="opt">${it.o.map(optRow).join('')}</div></div><div><h3>새 능력</h3><div class="opt">${it.c.map(optRow).join('')}</div></div></div>`
      : `<div class="opt now">${it.o.length ? it.o.map(C.lockMax(it) ? lockRow : optRow).join('') : `<p class="note" style="padding:8px">아직 능력이 없어요. ${C.RAR[it.q].n} 장비에는 ${nl}칸이 붙어요.</p>`}</div>`) + (it.c ? '' : `<p class="rng${C.lockMax(it) ? ' lkd' : ''}"><span>${C.RAR[it.q].n} ${nl}칸, 최상 공격력 ${lo}~${hi}%</span>${C.lockMax(it) ? `<br>${C.locks(it) ? `<span class="up1">${C.locks(it)}줄 잠금, 비용 ${2 ** C.locks(it)}배</span>` : '줄을 누르면 잠겨요. 하나마다 비용 2배'}` : ''}</p>`) + `<div class="dock">${it.c ? '<div class="row"><button data-a="keep">지금 것 유지</button><button class="pick" data-a="take">새 능력으로</button></div>' : ''}${wallet('dust', c)}<div class="row"><button class="${it.c ? '' : 'pick'}" id="do" data-a="ench" data-need="dust:${c}">${it.o.length ? '다시 뽑기' : '능력 부여'} ${cost('dust', c)}</button></div></div>`;
  },
  skill() {
    if (nv !== who + skp) { nv = who + skp; nn = [] } { const f = C.unseen(S, who, skp); if (f.length) { nn.push(...f); S.ns = S.ns.filter(id => !f.includes(id)); tabs() } } // 지금 보는 목록의 새 스킬은 본 것으로 치고, 떠날 때까지 '새로' 표시만 남긴다
    const a = S.sk[who], so = skSort(who), hs = C.heroStats(S, who), J = S.hs[who].job, nP = C.learned(S, who).filter(k => k.ps).length, ls = C.skList(S, who).filter(k => !!k.ps === skp && (J || k.cl === undefined)).sort((x, y) => x.jt - y.jt || x.lv - y.lv);
    return `${whoBar()}<div class="loadout"><h3>쓰는 스킬 <b>${a.length} / ${C.SMAX}</b></h3><div class="slots">${Array.from({ length: C.SMAX }, (_, n) => { const [k, i] = so[n] || []; return k ? `<button data-a="slot" data-i="${i}" class="${swap ? 'swap' : ''}" aria-label="${k.n} ${swap ? '바꾸기' : '자세히'}"><span class="sk" ${jc(k)}><img src="${sic(k)}" alt=""><i data-cd="${k.id}"></i>${k.main ? '<b class="mn">주력</b>' : ''}<u data-dp="${k.id}"></u><u class="hl" data-hp="${k.id}"></u></span><em>${k.n}</em></button>` : '<div class="none"><span class="sk"></span><em>빈 칸</em></div>' }).join('')}</div>
<p class="${swap ? 'up1' : 'hint'}">${swap ? `${C.SKILL[swap].n}${josa(C.SKILL[swap].n)} 바꿀 칸을 눌러 주세요 <button class="mini" data-a="noswap">취소</button>` : `최근 3 스테이지 피해 비율, <span class="hl">초록은 회복</span>`}</p></div>
<div class="chips"><button data-a="skp" data-p="" aria-pressed="${!skp}" class="${C.unseen(S, who, 0).length ? 'new' : ''}">스킬 고르기</button><button data-a="skp" data-p="1" aria-pressed="${skp}" class="${C.unseen(S, who, 1).length ? 'new' : ''}">패시브 ${nP}개 적용 중</button></div>
<div class="sklist">${ls.map((k, i) => { const on = a.includes(k.id), lock = !C.canUse(S, k), hd = i && ls[i - 1].jt === k.jt ? '' : `<h3 class="jt${k.jt > S.hs[who].job ? ' no' : ''}" ${jc(k)}>${k.jt ? k.jt + '차 전직' : '기본'} <b>${k.jt && !J ? '클래스 셋 중 하나' : C.JOB.nm(who, k.jt, S.hs[who].cl)}</b></h3>`; return `${hd}<article class="${lock ? 'lock' : on ? 'on' : ''}"><div class="inf" role="button" tabindex="0" data-a="info" data-id="${k.id}" aria-label="${k.n} 자세히"><span class="sk" ${jc(k)}><img src="${sic(k)}" alt=""></span><div><h3>${k.n}${nn.includes(k.id) ? '<em class="kd nw">새로</em>' : ''}${k.kind ? `<em class="kd${k.main ? ' m' : ''}">${k.kind}</em>` : ''}${k.ps ? '' : `<small>${sec(k.cd * hs.cdr)}마다</small>`}</h3><p>${k.d}</p></div></div>${lock ? `<span class="lv">${k.lv <= C.lvOf(S, who) ? k.jt + '차<br>전직' : 'Lv ' + k.lv}</span>` : k.ps ? '<span class="lv up1">적용</span>' : `<button data-a="sk" data-id="${k.id}" class="${on ? '' : 'pick'}">${on ? '빼기' : k.main && C.mainAt(S, who) >= 0 ? '교체' : '쓰기'}</button>`}</article>` }).join('')}</div>`;
  },
  hero() {
    const l = C.formation(S.sq, S).map(f => f.r), open = C.opened(S), rest = open.filter(r => !l.includes(r)), shut = C.ROLES.filter(r => !open.includes(r)); if (!open.includes(hs)) hs = l[0];
    const tile = (r, on) => `<button data-a="${swr && on ? 'sqslot' : 'hsel'}" data-r="${r}" class="${swr ? on ? 'swap' : r === swr ? 'sel' : '' : r === hs ? 'sel' : ''}" ${swr ? '' : `aria-pressed="${r === hs}"`}><img src="${V ? V.face(r) : ''}" alt=""><em>${C.jobName(S, r)}</em><small>Lv <b data-lv="${r}">${C.lvOf(S, r)}</b></small><span class="xb"><i data-xp="${r}" style="width:${xpc(r)}%"></i></span></button>`;
    const r = hs, s = C.heroStats(S, r), R = C.ROLE[r], lv = C.lvOf(S, r), nx = C.skList(S, r).filter(k => k.lv > lv && k.jt <= S.hs[r].job).sort((a, b) => a.lv - b.lv)[0], on = l.includes(r);
    return `<div class="loadout sqd"><h3>싸우는 동료 <b>${l.length} / ${C.SQUAD}</b></h3><div class="sqg">${l.map(r => tile(r, 1)).join('')}${'<div class="none"><em>빈자리</em></div>'.repeat(C.SQUAD - l.length)}</div>
${swr ? `<p class="up1">${C.ROLE[swr].name}${josa(C.ROLE[swr].name)} 바꿀 동료를 위에서 눌러 주세요 <button class="mini" data-a="sqno">취소</button></p>` : `<h3 class="mid">쉬는 동료 <button data-a="sq" data-r="${r}" class="${on ? '' : 'pick'}">${R.name} ${on ? '쉬게 하기' : '넣기'}</button></h3>`}<div class="sqg out">${rest.map(r => tile(r, 0)).join('')}${shut.map(r => `<div class="shut" data-r="${r}"><img src="${V ? V.face(r) : ''}" alt=""><em>???</em><small>비밀</small></div>`).join('')}</div></div>
<article class="card${on ? ' on' : ''}" data-r="${r}"><img src="${V ? V.face(r) : ''}" alt=""><div class="top"><h2>${R.name} <small>Lv <b data-lv="${r}">${lv}</b></small></h2><b class="adv">${R.adv}</b></div><div class="xp"><i data-xp="${r}" style="width:${xpc(r)}%"></i><span data-xt="${r}">${xpt(r)}</span></div><p class="pas">${R.pas}</p><p class="pow">전투력 <b>${C.fmt(s.power)}</b>${nx ? `다음 스킬 ${nx.n}, 레벨 ${nx.lv}` : C.nextJob(S, r) ? '전직하면 새 스킬이 열려요' : '모든 스킬을 배웠어요'}</p><div class="mysk">${skSort(r).map(([{ id }]) => `<button data-a="info" data-id="${id}" aria-label="${C.SKILL[id].n} 자세히"><img src="${sic(C.SKILL[id])}" alt=""></button>`).join('')}</div><div class="stats">${[['공격력', C.fmt(s.atk)], ['체력', C.fmt(s.hp)], ['방어력', C.fmt(s.def)], ['치명타', Math.round(s.cri) + '%'], ['치명 피해', Math.round(s.crd) + '%'], ['공격 속도', Math.round(s.spd * 100) + '%']].map(([a, b]) => `<span>${a}<b>${b}</b></span>`).join('')}</div></article>${dmBox()}<p class="note">바꾸면 지금 스테이지를 처음부터 싸워요. 쉬는 동료도 경험치를 4분의 1 받고, 장비는 절반 확률로 나와요. 지금까지 ${C.fmt(S.kills)}마리를 잡고 장비 ${C.fmt(S.broken)}개를 터뜨렸어요.</p>`;
  },
  /* 도전: 전직, 자유 전직, 두 탑 */
  try() {
    const open = C.opened(S), shut = C.ROLES.length - open.length; if (!open.includes(hs)) hs = open[0];
    return `<div class="loadout sqd tryb"><h3>전직 <b>${C.jobName(S, hs)} Lv ${C.lvOf(S, hs)}</b></h3><div class="sqg">${open.map(r => `<button data-a="hsel" data-r="${r}" class="${r === hs ? 'sel' : ''}${C.canTry(S, r) ? ' can' : ''}" aria-pressed="${r === hs}"><img src="${V ? V.face(r) : ''}" alt=""><em>${C.jobName(S, r)}</em></button>`).join('')}${'<div class="shut"><em>???</em></div>'.repeat(shut)}</div>${jobBtns(hs)}</div>${climbBtn()}${hourBtn()}`;
  },
  set() {
    return `<div class="set"><div class="line"><span>${saveOK ? '5초마다 자동으로 저장됩니다' : '<span class="dn1">이 브라우저는 저장을 막고 있어요. 저장 코드를 보관하세요</span>'}</span><button data-a="save">지금 저장</button></div>
${sndBox()}
<label>주울 때 자동 분해<select id="auto">${[[-1, '안 함'], [0, '일반'], [1, '고급 이하'], [2, '희귀 이하']].map(([v, n]) => `<option value="${v}" ${S.set.auto === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label><p style="color:var(--mute);font-size:13.5px">지금 낀 것보다 좋은 장비는 자동 분해하지 않아요.</p>
<h2>버전</h2><div class="ver"><div><b>${PV}</b><span id="vmsg" role="status">${verMsg()}</span></div><div class="row">${APP ? `<button data-a="${verNew ? 'getnew' : 'vcheck'}" class="${verNew ? 'go' : ''}" ${verBusy ? 'disabled' : ''}>${verNew ? '새 버전 받기' : '최신인지 확인'}</button>` : ''}<button data-a="news" class="${seen !== PV ? 'pick' : ''}">${seen !== PV ? '새 패치 정보' : '패치 정보'}</button></div></div>${cloudBox()}${appBox()}<h2>저장 코드</h2><p style="color:var(--mute);font-size:14px">다른 기기로 옮기거나 백업할 때 쓰세요.</p><textarea id="code" aria-label="저장 코드" spellcheck="false" placeholder="여기에 코드를 붙여 넣고 불러오기"></textarea><div class="row"><button data-a="export">코드 만들기</button><button data-a="import">불러오기</button></div><p id="msg" role="status" style="min-height:22px"></p>
<button data-a="reset" style="color:var(--bad)">처음부터 다시 하기</button></div>`;
  }
};
/* 모루: 시안 D1 을 도트로 */
const box = (...a) => a.map(([x, y, w, h, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`).join('');
const K = '#20182c', ANVIL = box([84, 106, 132, 32, K], [72, 110, 12, 16, K], [216, 106, 8, 12, K], [120, 138, 60, 14, K], [100, 152, 100, 22, K], [88, 110, 124, 8, '#b9c2d8'], [88, 118, 124, 16, '#7d86a6'], [76, 114, 12, 8, '#7d86a6'], [212, 110, 8, 4, '#b9c2d8'], [124, 134, 52, 18, '#59607f'], [104, 156, 92, 6, '#7d86a6'], [104, 162, 92, 8, '#454a68']);
const anvil = (it, note) => `<div class="anvil" id="anvil"><svg viewBox="0 0 300 178" preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges" aria-hidden="true">${box([40, 158, 220, 12, mode === 'rein' ? '#e8815c55' : '#a06be055'], [64, 170, 172, 6, mode === 'rein' ? '#e8815c55' : '#a06be055'], [64, 152, 172, 6, mode === 'rein' ? '#e8815c55' : '#a06be055'])}${ANVIL}<g id="onit"><image href="${pic(it)}" x="112" y="38" width="76" height="76" style="image-rendering:pixelated"/></g><g id="ham" style="transform-origin:262px 104px;transform:rotate(34deg)">${box([180, 98, 82, 14, K], [184, 102, 74, 6, '#a9743f'], [184, 102, 74, 2, '#cf9a5c'], [152, 74, 40, 62, K], [156, 78, 32, 54, '#7d86a6'], [156, 78, 32, 10, '#dfe6f5'], [156, 122, 32, 10, '#454a68'])}</g><g id="spk"></g></svg><h2 style="color:color-mix(in srgb,${C.RAR[it.q].c} 50%,#fff)">${C.itemName(it)}</h2><p id="res" role="status">${note}</p></div>`;

const tabs = () => { const b = document.querySelector('#tabs [data-t=skill]'), n = C.unseen(S).length; b.classList.toggle('new', !!n); if (n) b.setAttribute('aria-label', '스킬, 새 스킬 있음'); else b.removeAttribute('aria-label'); document.querySelector('#tabs [data-t=gear]').classList.toggle('new', !!C.newWorn(S).length) };
const cds = () => { const h = B.heroes.find(h => h.r === who); if (h) document.querySelectorAll('[data-cd]').forEach(e => { const k = C.SKILL[e.dataset.cd]; e.style.height = Math.max(0, Math.min(1, (h.cds[k.id] || 0) / (k.cd * h.st.cdr))) * 100 + '%' });
  const put = (q, o) => { const t = Object.values(o || {}).reduce((x, v) => x + v, 0); document.querySelectorAll(`[data-${q}]`).forEach(e => { const v = t ? (o[e.dataset[q]] || 0) / t : 0, s = !v ? '' : v < .01 ? '<1%' : Math.round(v * 100) + '%'; if (e.textContent !== s) e.textContent = s }) }; const D = h && B.recent(who); put('dp', h && D.h);
  const hh = h && D.hs, all = h ? D.heal : 0; put('hp', hh && { ...hh, _: Math.max(0, all - Object.values(hh).reduce((x, v) => x + v, 0)) }) };
function draw() {
  dirty = false; $('app').dataset.tab = tab; if (tab !== 'skill') nv = ''; if (tab !== 'gear') gv = ''; const p = $('page'), st = p.scrollTop, a = $('strip'), sl = a ? a.scrollLeft : 0; p.innerHTML = PAGE[tab](); if (tab === 'hero') dmLive(); p.scrollTop = st; if ($('strip')) $('strip').scrollLeft = sl;
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.t === tab)); needs(); if (tab === 'skill') cds();
}
const needs = () => (document.querySelectorAll('[data-need]').forEach(b => { const [k, n] = b.dataset.need.split(':'); b.disabled = S[k] < +n }), document.querySelectorAll('[data-have]').forEach(b => b.textContent = S[b.dataset.have] < 1e7 ? S[b.dataset.have].toLocaleString('en-US') : C.fmt(S[b.dataset.have])), document.querySelectorAll('[data-lack]').forEach(b => { const [k, n] = b.dataset.lack.split(':'), d = n - S[k]; b.textContent = d > 0 ? C.fmt(d) + '개 부족' : '필요 ' + C.fmt(+n); b.className = d > 0 ? 'dn1' : '' }));
const sec = v => v.toFixed(1).replace('.0', '') + '초', pct = v => Math.round(v * 100) + '%';
/* 스킬 상세: 전투 규칙(core.js)과 같은 표에서 뽑고, 숫자는 지금 능력치로 계산한다 */
function skRows(k, st) {
  if (k.ps) return [['종류', '패시브'], ['적용', '배우면 칸에 넣지 않아도 늘 적용'], ...(k.ps.au ? [['대상', '스쿼드 모두 (이 캐릭터가 살아 있을 때)']] : []), ...(k.ps.brn ? [['지속 피해', `0.5초마다 ${C.fmt(Math.round(st.atk * k.ps.brn))}`]] : [])];
  const R = [], n = v => C.fmt(Math.round(v)), hit = st.atk * (k.x || 0) * (1 + (st.ps.skd || 0) / 100), many = k.ct > 1 && k.t !== 'multi', b = k.bf || {}, who = { me: '자신', low: '가장 많이 다친 아군', all: '살아 있는 아군 모두', dead: '쓰러진 아군 한 명' }[k.who];
  R.push(['대상', who || { self: '자기 둘레의 적', near: '가장 가까운 적', strong: '체력이 가장 많은 적', line: '앞에 한 줄로 선 적', zone: '적 하나와 그 둘레', all: '모든 적', multi: `앞쪽 적 ${k.ct}마리까지`, chain: '가까운 적부터 차례로', rand: '무작위 적' }[k.t]]);
  R.push(['다시 쓰기까지', sec(k.cd * st.cdr) + (st.cdr < .995 ? ` (원래 ${sec(k.cd)})` : '')]);
  if (k.x) R.push([many ? '한 번 피해' : '피해', `${n(hit)} (공격력의 ${pct(k.x * (1 + (st.ps.skd || 0) / 100))})`]);
  if (many) R.push(['공격 횟수', `${k.ct}번`], ['모두 맞으면', n(hit * k.ct)]);
  if (k.burn) R.push(['지속 피해', `${sec(k.bs)} 동안 0.5초마다 ${n(st.atk * k.burn)}`]);
  if (k.stun) R.push(['기절', `${sec(k.stun)}, 보스는 ${sec(k.stun * .4)}`]);
  if (k.slow) R.push(['느려짐', `${sec(k.slow)} 동안 속도 절반`]);
  if (k.vul) R.push(['약화', `${sec(k.vul)} 동안 받는 피해 20% 증가`]);
  if (k.push) R.push(['밀치기', '맞은 적을 뒤로 밀어냄']); if (k.pull) R.push(['끌어당김', '맞은 적을 가운데로 모음']);
  if (k.tr) R.push(['도발', `${sec(k.tr)} 동안 모든 적이 자신을 노림`]);
  if (k.dr) R.push(['흡수', `준 피해의 ${pct(k.dr)}만큼 회복`]);
  if (k.heal || k.hp) R.push(['회복', [k.heal && n(st.atk * k.heal), k.hp && `최대 체력의 ${pct(k.hp)}`].filter(Boolean).join(' + ')]);
  if (b.hot) R.push(['매초 회복', `${n(st.atk * .55 * b.hot)} + 최대 체력의 1.2%`]);
  if (k.sh) R.push(['보호막', `최대 체력의 ${pct(k.sh)}, 8초 동안`]);
  if (k.guard) R.push(['방어', `${sec(k.guard)} 동안 받는 피해 절반`]);
  [['atk', '공격력'], ['spd', '공격 속도'], ['def', '방어력'], ['cri', '치명타 확률']].forEach(([a, t]) => b[a] && R.push([t, `${sec(k.bt)} 동안 ${b[a]}% 증가`]));
  if (k.rev) R.push(['부활', `체력 ${pct(k.rev)}로 일어남`]);
  R.push(['쓰는 때', k.main ? '다른 스킬이 준비 안 됐을 때 자주' + (k.need ? '. 아군 체력이 모두 55% 위일 때만' : '') : { hurt: k.who === 'me' ? '자기 체력이 80% 아래일 때' : '체력이 80% 아래인 아군이 있을 때', low: '자기 체력이 절반 아래일 때', dead: '쓰러진 아군이 있을 때', calm: '모든 아군의 체력이 55% 위일 때' }[k.need] || '준비되면 바로']);
  return R;
}
function skSheet(h) {
  const k = C.SKILL[info], st = C.heroStats(S, k.job), a = S.sk[k.job], i = a.indexOf(k.id), lock = !C.canUse(S, k), low = k.lv > C.lvOf(S, k.job); h.hidden = false; h.scrollTop = 0;
  h.innerHTML = `<div class="head" style="--c:${k.c}"><span class="sk big"><img src="${sic(k)}" alt=""></span><div><h2>${k.n}</h2><small>${k.kind ? C.JOB.nm(k.job, k.jt, k.cl) + ' ' + k.kind : C.ROLE[k.job].name + (k.ps ? ' 패시브' : ' 스킬')}, 레벨 ${k.lv}에 배움<br><span class="${lock ? 'dn1' : i < 0 && !k.ps ? '' : 'up1'}">${lock ? low ? `레벨 ${k.lv - C.lvOf(S, k.job)} 더 올려야 배워요` : `${k.jt}차 전직을 해야 배워요` : k.ps ? '적용 중' : i < 0 ? '지금은 안 쓰는 중' : '쓰는 중'}</span></small></div><button class="x" data-a="close" aria-label="닫기">×</button></div>
<p>${k.d}</p><dl class="skd">${skRows(k, st).map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>${k.x ? '<p class="note">지금 능력치 기준이에요. 적 방어력만큼 줄고, 치명타면 늘어요.</p>' : ''}
<div class="acts">${lock || k.ps || !C.isOpen(S, k.job) ? '' : `<button data-a="sk" data-id="${k.id}" class="${i < 0 ? 'pick' : ''}">${i >= 0 ? '빼기' : k.main && C.mainAt(S, k.job) >= 0 ? '주력기 교체' : '쓰기'}</button>`}<button data-a="close">닫기</button></div>`;
}
/* 시련의 탑: 한 캐릭터의 전직 */
const jbs = k => `<li><img src="${sic(k)}" alt=""><div><b>${k.n}${k.kind ? `<em class="kd${k.main ? ' m' : ''}">${k.kind}</em>` : ''}${k.lv > C.lvOf(S, k.job) ? `<small>Lv ${k.lv}</small>` : ''}</b><p>${k.d}</p></div></li>`;
const ga = n => (n.charCodeAt(n.length - 1) - 0xac00) % 28 ? '이' : '가', ro = n => { const e = (n.charCodeAt(n.length - 1) - 0xac00) % 28; return e && e !== 8 ? '으로' : '로' };
const PSW = { atk: '공격력', hp: '체력', def: '방어력', bos: '보스 피해' }, psTxt = p => p ? Object.entries(p).map(([k, v]) => `${PSW[k]} ${v > 0 ? '+' : ''}${v}%`).join(', ') : '';
function towSheet(h) {
  const r = tow, j = S.hs[r].job, t = C.nextJob(S, r), ok = C.canTry(S, r), lv = C.lvOf(S, r), busyT = !!B.trial, my = C.clsOf(S, r), oth = j && tcl !== my, q = oth ? j : t || 4, nm = i => C.JOB.nm(r, i, tcl), K = C.JOB.CLS[r][tcl], cost = j ? C.swapCost(S, r) : 0, can = cost && S.stones >= cost.stones && S.dust >= cost.dust; h.hidden = false;
  h.innerHTML = `<div class="head" style="--c:#ffe28a"><div><h2>${oth ? '자유 전직' : '시련의 탑'}</h2><small>${C.ROLE[r].name} ${oth ? '클래스 바꾸기' : '전직'}</small></div><button class="x" data-a="close" aria-label="닫기">×</button></div>
<h3>${j ? '클래스' : '클래스를 골라 주세요'}</h3><div class="cls">${C.JOB.CLS[r].map((c, i) => `<button data-a="cls" data-c="${i}" aria-pressed="${i === tcl}" style="--c:${c.c}"><img src="${V ? V.body(r, Math.max(1, j) + i * 10) : ''}" alt=""><b>${C.JOB.nm(r, Math.max(1, j), i)}</b><small>${j ? i === my ? '지금' : S.hs[r].fr ? '무료 변경' : '변경 가능' : '1차'}</small></button>`).join('')}</div>
<div class="clsd" style="--c:${K.c}"><b>${K.d}</b><p>기본 공격: ${K.b}</p>${K.ps ? `<p>고유 능력: ${psTxt(K.ps)}</p>` : ''}</div>
<ol class="jline">${[0, 1, 2, 3, 4].map(i => `<li class="${oth ? '' : i === j ? 'now' : i < j ? 'ok' : ''}"><img src="${V ? V.body(r, i && i + tcl * 10) : ''}" alt=""><b>${nm(i)}</b><small>${i ? 'Lv ' + C.JOB.CUT[i] : '처음'}</small></li>`).join('')}</ol>
${oth ? `<p class="note">레벨과 전직 단계는 그대로예요. 쓰던 전직 스킬은 ${nm(j)}의 스킬로 바뀌고, 돌아올 때도 비용이 들어요.</p>` : t ? `<div class="tw"><canvas id="towc"></canvas><p><b>${C.JOB.TRIAL[t].n}</b> ${C.JOB.TRIAL[t].boss[0]}</p></div><p class="${ok ? 'up1' : 'note'}">${ok ? `${nm(t)}에 도전할 수 있어요. 혼자 ${3}라운드를 이기면 전직해요.` : !C.isOpen(S, r) ? '합류한 뒤에 도전할 수 있어요' : `레벨 ${C.JOB.CUT[t]}부터 도전할 수 있어요. 지금 레벨 ${lv}`}</p>` : '<p class="up1">마지막 전직까지 마쳤어요!</p>'}
<h3>${oth || !t ? nm(q) + ' 스킬' : nm(q) + ga(nm(q)) + ' 되면'}</h3>${oth ? '' : `<p class="jb">공격력과 체력 ${C.JOB.BONUS[q]}% 증가${t > 1 ? ` (지금 ${C.JOB.BONUS[j]}%)` : ''}, 모습도 바뀌어요</p>`}<ul class="jsk">${(oth ? [j, j - 1, j - 2, j - 3].filter(i => i > 0) : [q]).map(i => C.jobSk(r, i, tcl).map(jbs).join('')).join('')}</ul>
${oth && !S.hs[r].fr ? `<p class="cost${can ? '' : ' no'}">강화석 ${C.fmt(cost.stones)}, 마력 가루 ${C.fmt(cost.dust)}<br><small>지금 강화석 ${C.fmt(S.stones)}, 마력 가루 ${C.fmt(S.dust)}</small></p>` : !j ? '<p class="note">나중에 재화를 많이 내면 다른 클래스로 바꿀 수 있어요</p>' : ''}
<div class="acts stick">${oth ? `<button class="pick" data-a="cswap" ${can && !busyT ? '' : 'disabled'}>${busyT ? '시련 중이에요' : S.hs[r].fr ? '무료로 바꾸기' : can ? '이 클래스로 바꾸기' : '재화가 모자라요'}</button>` : t ? `<button class="pick" data-a="tgo" data-r="${r}" ${ok && !busyT ? '' : 'disabled'}>${busyT ? '시련 중이에요' : ok ? j ? '혼자 도전하기' : nm(1) + ' 도전하기' : 'Lv ' + C.JOB.CUT[t] + '부터'}</button>` : ''}<button data-a="close">닫기</button></div>`;
  const c = $('towc'); if (c && window.LandArt) { const L = new LandArt.Land(); L.build(LandArt.scene(1e6 + t), 300, 84, 66, 7); L.draw(30, 1); c.width = 300; c.height = 84; c.getContext('2d').drawImage(L.c, 0, 0) }
}
/* 전직 시련 동안에는 메뉴와 화면 아래쪽을 잠근다. 그만하기·지도·배속만 누를 수 있다 */
const inJob = () => !!B.trial && !B.trial.climb && !B.trial.hour;
function jobLock() { const on = inJob(); if ($('tabs').inert === on) return; ['team', 'cool', 'tabs', 'page'].forEach(i => $(i).inert = on); $('app').classList.toggle('jl', on) }
/* 시련을 시작하고, 끝나면 하던 사냥으로 돌아간다 */
function tryJob(r) {
  if (B.trial || !C.canTry(S, r)) return; ACTS.close(); B0 = B; B = new C.Trial(S, r); B.trial.cl = S.hs[r].job ? C.clsOf(S, r) : tcl; acc = 0; $('quit').hidden = false; SD.music(S.stage, true); log(`${C.jobName(S, r)}의 시련! 혼자 이겨야 해요`, 5000); speedBox(false); draw(); hud();
}
/* 무한의 탑: 지거나 그만할 때까지 오른다 */
function goClimb() { if (B.trial || !C.towerOpen(S)) return; ACTS.close(); B0 = B; B = new C.Climb(S); acc = 0; $('quit').hidden = false; SD.music(S.stage, true); log('무한의 탑! 질 때까지 올라가요', 5000); draw(); hud() }
let climbEnd = '';
function endClimb(stop) {
  const b = B, up = S.tower - b.from, pw = C.towerUp(S) - Math.floor(b.from / 10); B = B0; B0 = null; $('quit').hidden = true; save(); if (up) CL && CL.soon(1); B.start(); SD.music(S.stage, false); draw(); hud();
  const got = up ? `강화석 +${C.fmt(b.got.stones)}, 마력 가루 +${C.fmt(b.got.dust)}` : '잃은 건 없어요';
  climbEnd = `<small>무한의 탑</small><b>${stop ? '탑에서 나옴' : `${b.floor}층 실패`}</b><span>${up ? `${up}층 올랐어요${pw ? `, 모두 +${pw}%` : ''}<br>` : ''}${got}</span>`; log(`무한의 탑 ${stop ? '나옴' : b.floor + '층 실패'}. ${got}`, 7000); // 묻지 않고 바로 사냥으로 돌아가며 알려 준다
}
function onClimb(e) {
  const n = B.floor, boss = n % 10 === 0;
  if (e.e === 'start') { $('stage').textContent = '탑'; $('land').textContent = '무한의 탑'; banOff(); const c = $('card'); c.innerHTML = `<small>무한의 탑</small><b>${n}층</b><span>질 때까지 올라가요</span>`; c.className = 'on'; clearTimeout(cardT); cardT = setTimeout(() => c.classList.remove('on'), 1000) }
  if (e.e === 'wave' && boss) { banner(`${n}층 보스!`, '#ffb1a0', 1000); snd('last') }
  if (e.e === 'floor') { banner(e.up ? `${e.n}층! 모두 +1%` : e.jump > 1 ? `${e.jump}층 점프! ${e.n}층` : `${e.n}층 통과`, e.up ? '#8dffb0' : '#ffe36e', 900); snd(e.up ? 'level' : 'wave') }
  if (e.e === 'fail') banner(e.late ? '시간 초과' : '쓰러졌어요', '#ff9a8a');
  if (e.e === 'start' || e.e === 'floor') { $('round').textContent = `${n}층`; $('waves').innerHTML = `<small>${boss ? '보스 층' : `보스 ${n - n % 10 + 10}층`}</small>` }
  SD.ev(e, C.MELEE);
}
/* 시간의 탑 */
function goHour() { if (B.trial || !C.hourOpen(S) || S.tt >= C.hourMax) return; speedBox(false); $('modal').hidden = true; ACTS.close(); B0 = B; B = new C.Hour(S); acc = 0; $('quit').hidden = false; SD.music(S.stage, true); log('모래가 떨어지기 전에 파수꾼을 잡아요', 5000); draw(); hud() }
function endHour(stop) {
  const b = B, f = b.floor, won = b.won; if (won) b.after(); B = B0; B0 = null; $('quit').hidden = true; save(); if (won) CL && CL.soon(1); B.start(); SD.music(S.stage, false); draw(); hud();
  climbEnd = `<small>시간의 탑</small><b>${won ? `${f}층 성공!` : stop ? '탑에서 나옴' : `${f}층 실패`}</b><span>${won ? `이제 최대 ${X(S.tt)}까지 빨라져요` : '잃은 건 없어요'}</span>`; log(won ? `<span class="up1">배속 상한이 ${X(S.tt)}로 올랐어요</span>` : `시간의 탑 ${f}층 ${stop ? '나옴' : '실패'}. 잃은 건 없어요`, 7000); if (won) snd('promote');
}
const sandHud = () => { const t = Math.ceil(B.sand), e = $('waves').querySelector('.sand i'); $('round').textContent = B.phase === 'end' ? B.won ? '성공!' : '실패' : `${t}초`; $('round').classList.toggle('dn1', t <= 10); if (e) { e.style.width = B.sand / C.SAND[1] * 100 + '%'; $('waves').lastChild.textContent = B.guard ? '파수꾼' : `${Math.min(B.killed, B.need)}/${B.need}` } };
function onHour(e) {
  if (e.e === 'start') { $('stage').textContent = '탑'; $('land').textContent = `시간의 탑 ${B.floor}층`; $('waves').innerHTML = '<span class="sand"><i></i></span><small></small>'; banOff(); const c = $('card'); c.innerHTML = `<small>시간의 탑</small><b>${B.floor}층</b><span>잡으면 모래가 차고, 쓰러지면 줄어요</span>`; c.className = 'on'; clearTimeout(cardT); cardT = setTimeout(() => c.classList.remove('on'), 1800) }
  if (e.e === 'guard') { banner('시간의 파수꾼!', '#7ae8e0', 1400); snd('last') }
  if (e.e === 'sand') banner(`모래 -${e.d}초`, '#ffb1a0', 900);
  if (e.e === 'clear') banner(`${B.floor}층 성공!`, '#8dffb0', 2000);
  if (e.e === 'fail') banner(e.late ? '모래가 다 떨어졌어요' : '모두 쓰러졌어요', '#ff9a8a');
  sandHud(); SD.ev(e, C.MELEE);
}
function callHour() { if (S.htn || !C.hourOpen(S)) return; S.htn = 1; save(); snd('join'); ask('시간의 탑이 열렸어요!', '<p>모래시계가 다 떨어지기 전에 몰려오는 괴물과 <b>시간의 파수꾼</b>을 잡아요. 괴물을 잡으면 모래가 차고, 동료가 쓰러지면 줄어요.</p><p>한 층을 이길 때마다 <b>게임을 더 빠르게</b> 돌릴 수 있어요. 배속은 재화 왼쪽의 단추로 켜고 꺼요.</p>', '도전하기', goHour, '나중에') }
/* 탑이 열리면 한 번 알린다 */
function callTower() { if (S.twn || !C.towerOpen(S)) return; S.twn = 1; save(); snd('join'); ask('무한의 탑이 열렸어요!', '<p>지금 스쿼드로 한 층씩 올라가요. 질 때까지 저절로 싸우고, 져도 잃는 건 없어요.</p><p>한 층마다 강화석과 마력 가루를 받고, <b>10층마다 모두의 공격력과 체력이 1%씩</b> 올라요.</p>', '도전하기', goClimb, '나중에') }
function endTrial(stop) {
  if (B.trial.climb) return endClimb(stop); if (B.trial.hour) return endHour(stop);
  const { r, cl } = B.trial, won = B.won && !stop, was = V ? V.body(r) : '', old = C.jobName(S, r); B = B0; B0 = null; $('quit').hidden = true; let p = null; if (won) { p = C.promote(S, r, cl); save(); CL && CL.soon(1) }
  B.start(); SD.music(S.stage, false); draw(); hud(); if (stop) return;
  if (!p) { ask('시련을 넘지 못했어요', '<p>잃은 건 없어요. 장비를 강화하거나 레벨을 올리고 다시 도전해 보세요.</p>', '다시 도전', () => { tcl = cl; tryJob(r) }, '돌아가기'); return }
  B.ev.push({ e: 'promote', r }); snd('promote'); const n = C.jobName(S, r), m = p.main, o = p.out;
  ask(`${p.t}차 전직!`, `<div class="jup"><img src="${was}" alt=""><i>▶</i><img class="n" src="${V ? V.body(r) : ''}" alt=""></div><p class="jn">${old} → <b>${n}</b></p><p>공격력과 체력이 ${C.JOB.BONUS[p.t]}% 올랐어요.</p><ul class="jsk">${C.jobSk(r, p.t, C.clsOf(S, r)).map(jbs).join('')}</ul>${o ? `<p class="note">${o.main ? '주력기는 하나만 낄 수 있어요.' : '스킬 칸이 꽉 찼어요.'} ${o.n} 자리에 ${m.n}${(m.n.charCodeAt(m.n.length - 1) - 0xac00) % 28 ? '을' : '를'} 넣을까요?</p>` : ''}`, o ? '주력기 넣기' : '좋아요', () => { if (o) { C.setSkill(S, m.id, S.sk[r].indexOf(o.id)); B.refresh(); save(); draw() } }, o ? '나중에' : ''); $('modal').querySelector('.box').scrollTop = 0;
}
/* 전직할 수 있게 되면 한 번 알린다 */
function callJob() {
  const l = C.opened(S).filter(r => C.canTry(S, r) && (S.hs[r].call || 0) < C.nextJob(S, r)); if (!l.length) return; l.forEach(r => { S.hs[r].call = C.nextJob(S, r) }); save(); snd('join');
  const r = l[0], t = C.nextJob(S, r), cl = C.clsOf(S, r), img = (r, t, c, q = C.clsOf(S, r)) => `<img${c} src="${V ? V.body(r, t && t + q * 10) : ''}" alt="">`;
  if (l.length > 1) return ask('전직할 수 있어요!', `<div class="jup many">${l.map(r => img(r, C.nextJob(S, r), '')).join('')}</div><p>${l.map(r => C.ROLE[r].name).join(', ')}의 레벨이 전직할 만큼 올랐어요. 시련의 탑에서 혼자 이기면 전직해요.</p>`, '탑으로 가기', () => ACTS.tower({ r }), '나중에');
  if (t === 1) return ask('전직할 수 있어요!', `<div class="jup many">${[0, 1, 2].map(q => img(r, 1, '', q)).join('')}</div><p>${C.ROLE[r].name}의 레벨이 ${C.JOB.CUT[1]}에 닿았어요. <b>${[0, 1, 2].map(q => C.JOB.nm(r, 1, q)).join(', ')}</b> 중 하나를 골라 전직해요.</p>`, '고르러 가기', () => ACTS.tower({ r }), '나중에');
  ask('전직할 수 있어요!', `<div class="jup">${img(r, t - 1, '')}<i>▶</i>${img(r, t, ' class="n"')}</div><p>${C.jobName(S, r)}의 레벨이 ${C.JOB.CUT[t]}에 닿았어요. 시련의 탑에서 혼자 이기면 <b>${C.JOB.nm(r, t, cl)}</b> 전직!</p>`, '탑으로 가기', () => ACTS.tower({ r }), '나중에');
}
/* 월드맵: 테마 하나(10곳)를 풍경 한 장으로 보여 준다. 그림은 world.js */
const nowTxt = () => B.trial && B.trial.climb ? `무한의 탑 ${B.floor}층` : B.trial && B.trial.hour ? `시간의 탑 ${B.floor}층, ${Math.ceil(B.sand)}초` : B.trial ? B.phase === 'end' ? B.won ? '시련 통과!' : '시련 실패' : `시련 ${Math.max(1, B.wave)}/${B.waves}` : B.phase === 'end' ? B.won ? '클리어! 다음으로 이동 중' : '다시 도전 준비 중' : B.wave ? `라운드 ${B.wave}/${C.WAVES}` + (B.tries ? `, ${B.tries + 1}번째 도전` : '') : '이동 중';
const MKEY = KEY + '-map'; try { if (!localStorage.getItem(MKEY)) document.querySelector('.stg').classList.add('hint') } catch (e) { }
let mapLand = null, mapT = 0; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
function drawMap() { const c = $('mapc'); if (c && window.World) World.draw(c.getContext('2d'), mapA, S.stage, calm ? 1 : performance.now() / 1000) }
function drawSpot() { const t = $('mapt'); if (!t || !window.LandArt) return; mapLand = mapLand || new LandArt.Land(); mapLand.key = ''; mapLand.build(LandArt.scene(mapS), 160, 84, 62, 8); mapLand.draw(20, 1); t.width = 160; t.height = 84; t.getContext('2d').drawImage(mapLand.c, 0, 0) }
setInterval(() => { if (mapS && !document.hidden && !calm) drawMap() }, 110);
/* 패치 정보: 안 본 새 버전이 있으면 설정 탭에 점이 뜬다 */
const PV = window.PATCH ? PATCH[0].v : '', PKEY = KEY + '-patch'; let seen = PV; try { seen = localStorage.getItem(PKEY) || '' } catch (e) { }
/* 버전 확인: 서버의 patch.js 맨 위 버전과 견준다 */
let verNew = '', verBusy = false, verSay = ''; const verMsg = () => verSay || `지금 버전, ${PATCH[0].d}`;
async function verCheck() {
  verBusy = true; verSay = '확인하는 중'; draw(); try { const r = await fetch('patch.js?t=' + Date.now(), { cache: 'no-store' }), m = r.ok && (await r.text()).match(/v: '([\d.]+)'/); if (!m) throw 0; verNew = m[1] !== PV ? m[1] : ''; verSay = verNew ? `새 버전이 나왔어요: ${verNew}` : '최신 버전이에요' } catch (e) { verSay = '인터넷에 연결되면 다시 확인해 주세요' }
  verBusy = false; if (tab === 'set') draw();
}
const sndMsg = () => ({ none: '이 브라우저는 소리를 지원하지 않아요', running: SD.canQ && !SD.set.q ? '안 들리면 아이폰 무음 모드가 꺼져 있는지 봐 주세요' : '소리가 켜져 있어요' }[SD.state] ?? '화면을 한 번 누르면 켜져요');
const sndBox = () => { const s = SD.set, bar = (k, n) => `<label class="vol"><span>${n}</span><input type="range" min="0" max="10" step="1" id="v${k}" value="${s[k]}" ${s.on ? '' : 'disabled'}><b id="n${k}">${s[k]}</b></label>`; return `<label>소리<input type="checkbox" id="snd" ${s.on ? 'checked' : ''}></label>${bar('s', '효과음')}${bar('m', '음악')}${SD.canQ ? `<label>무음 모드에서도 소리 내기<input type="checkbox" id="sq" ${s.q ? 'checked' : ''}></label>` : ''}<div class="row stest"><button data-a="stest" data-w="0" aria-pressed="${!s.w}" ${s.on ? '' : 'disabled'}>방식 1 들어 보기</button><button data-a="stest" data-w="1" aria-pressed="${!!s.w}" ${s.on ? '' : 'disabled'}>방식 2 들어 보기</button></div><p class="note">소리가 안 나면 둘 다 눌러 보고, 들리는 쪽을 마지막에 눌러 두세요</p><p class="note" id="smsg" role="status">${s.on ? sndMsg() : ''}</p>` };
const newsDot = () => document.querySelector('#tabs [data-t=set]').classList.toggle('new', seen !== PV);
function newsSheet(h) {
  h.hidden = false; h.scrollTop = 0; h.innerHTML = `<div class="head"><div><h2>패치 정보</h2><small>지금 버전 ${PV}, ${PATCH[0].d}</small></div><button class="x" data-a="close" aria-label="닫기">×</button></div>${PATCH.map((p, i) => `<article class="news${i ? '' : ' top'}"><h3>${p.v} ${p.t}<small>${p.d}</small></h3><ul>${p.l.map(l => `<li>${l}</li>`).join('')}</ul></article>`).join('')}`;
}
function mapSheet(h) {
  const s0 = mapA * C.AREA + 1, th = C.theme(s0), open = mapA < C.tierOf(S.stage), P = window.World ? World.MAPS[mapA % World.MAPS.length].P : [], s = mapS, was = h.dataset.on, L = window.LandArt ? LandArt.scene(s) : th, boss = s % C.AREA === 0, now = s === S.stage, st = (x, y, z) => C.Battle.stat(x, y, z, S), a = st(s, 0), lead = boss ? th.boss : th.mon[s % 3], b = st(s, boss ? 2 : 1, lead[3]), t = C.tierOf(s), n = v => C.fmt(Math.round(v)), keep = was ? h.scrollTop : 0, mob = (d, k) => `<figure>${V ? `<img src="${V.mob(d, k)}" alt="">` : ''}<figcaption>${d[0]}<small>${k === 2 ? '보스' : k ? '대장' : d[3] ? '멀리서 공격' : '가까이서 공격'}</small></figcaption></figure>`;
  h.dataset.on = 1; h.innerHTML = `<div class="mapnav"><button data-a="area" data-n="-1" aria-label="이전 지역" ${mapA ? '' : 'disabled'}>◀</button><div><h2>${th.n}</h2><small>${mapA + 1}지역, ${Math.max(0, Math.min(C.AREA, S.stage - s0))}/${C.AREA} 클리어</small></div><button data-a="area" data-n="1" aria-label="다음 지역" ${open ? '' : 'disabled'}>${open ? '▶' : '<svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true"><path d="M4 7V4h2V2h4v2h2v3h1v7H3V7zm2 0h4V4H6z" fill="#d3c9e4"/></svg>'}</button><button class="x" data-a="close" aria-label="닫기">×</button></div>
<div class="map"><canvas id="mapc" width="320" height="240"></canvas>${P.map(([x, y], i) => { const q = s0 + i, on = q === s; return `<button class="nd ${q < S.stage ? 'ok' : q === S.stage ? 'now' : ''}${i === 9 ? ' boss' : ''}" style="left:${x / 3.2}%;top:${y / 2.4}%" data-a="node" data-s="${q}" aria-pressed="${on}" aria-label="${C.stageName(q)} ${window.LandArt ? LandArt.scene(q).n : ''}">${q === S.stage && V ? `<img src="${V.face(C.formation(S.sq, S)[0].r)}" alt="">` : ''}<i></i></button>` }).join('')}${P[s - s0] ? `<span class="tag${P[s - s0][1] > 196 ? now ? ' up hi' : ' up' : ''}" style="top:${P[s - s0][1] / 2.4}%;${P[s - s0][0] < 90 ? 'left:6px' : P[s - s0][0] > 230 ? 'right:6px' : `left:${P[s - s0][0] / 3.2}%;transform:translateX(-50%)`}">${L.n}</span>` : ''}</div>${open ? '' : `<p class="lockmsg">${mapA + 1}지역 10곳을 모두 깨면 다음 월드맵이 열려요</p>`}
<div class="inf"><div class="place"><canvas id="mapt"></canvas><div><h2>${C.stageName(s)}</h2><h3>${L.n}</h3><p class="${now ? 'pk' : s < S.stage ? 'up1' : ''}" ${now ? 'id="mapnow"' : ''}>${now ? nowTxt() : s < S.stage ? '클리어한 곳' : `앞으로 ${s - S.stage}곳 더`}</p></div></div>
<div class="mobs">${th.mon.map(d => mob(d, 0)).join('')}${mob(lead, boss ? 2 : 1)}</div>
<dl class="skd">${[['라운드', `모두 ${C.WAVES}번, 마지막에 ${boss ? '보스' : '대장'}`], ['일반 괴물', `체력 ${n(a.hp)}, 공격력 ${n(a.atk)}`], [boss ? '보스' : '대장', `체력 ${n(b.hp)}, 공격력 ${n(b.atk)}`], ...C.ROLES.filter(r => C.isOpen(S, r) && C.OPEN[r] === s && s > 1 && !(S.all4 && C.ROLE4.includes(r))).map(r => ['새 동료', `${C.ROLE[r].name} 합류`]), ['나오는 장비', `최고 ${C.tierName(t)} (레벨 ${C.tierLv(t)}부터)`], ...(boss ? [['보스 보상', '장비 2개 확정']] : []), ['제한 시간', `${C.LIMIT}초`]].map(([p, q]) => `<div><dt>${p}</dt><dd>${q}</dd></div>`).join('')}</dl>${boss ? `<h3 class="bh">보스 스킬</h3><ul class="bsk">${C.BOSS[lead[0]].sk.map((k, i) => `<li><b style="color:${k.c}">${k.n}</b>${i === 2 ? '<em>체력 절반 아래에서</em>' : ''}<p>${k.d}</p></li>`).join('')}</ul>` : ''}</div>`;
  h.scrollTop = keep; drawMap(); drawSpot();
}
function mapWin() { const w = $('mapw'), h = $('win'), on = !!mapS; if (w.hidden === on) { w.hidden = !on; $('app').inert = on; if (!on) { h.innerHTML = ''; delete h.dataset.on; document.querySelector('.stg').focus({ preventScroll: true }) } } if (on) mapSheet(h) }
function sheet() {
  mapWin(); if (mapS) return; if (news) return newsSheet($('sheet')); if (info) return info.startsWith('dmg:') ? dmSheet($('sheet')) : skSheet($('sheet')); if (tow) return towSheet($('sheet')); const h = $('sheet'), it = C.find(S, cur); if (!it) { h.hidden = true; cur = 0; return } h.hidden = false; const own = C.owner(S, it.id), r = it.r, on = S.eq[r][it.s], a = C.itemStats(it), b = on && on !== it ? C.itemStats(on) : null, lv = C.tierLv(it.t), my = C.lvOf(S, r), sc = C.salvage(it);
  h.innerHTML = `<div class="head" style="--c:${C.RAR[it.q].c}">${deco(it)}<div><h2>${C.itemName(it)}</h2><small>${C.ROLE[it.r].name} 전용 ${C.RAR[it.q].n} ${C.SLOT[it.s]}<br><span class="${lv > my ? 'dn1' : ''}">레벨 ${lv}부터 착용</span></small></div><button class="x" data-a="close" aria-label="닫기">×</button></div>
<div class="cmp">${Object.keys(a).map(k => { const d = b ? a[k] - b[k] : 0; return `<div><span>${SN[k]}</span><b>${C.fmt(a[k])}${b && Math.floor(Math.abs(d)) ? ` <span class="${d > 0 ? 'up1' : 'dn1'}">${d > 0 ? '▲' : '▼'} ${C.fmt(Math.abs(d))}</span>` : ''}</b></div>` }).join('')}</div>${inn(it)}${it.o.length ? `<div class="opt">${it.o.map(optRow).join('')}</div>` : ''}
<p style="color:var(--mute);font-size:14px">${own ? C.ROLE[own].name + '가 착용 중이에요.' : on ? `비교 대상: ${C.ROLE[r].name}가 낀 ${C.itemName(on)}` : `${C.ROLE[r].name}의 ${C.SLOT[it.s]} 칸이 비어 있어요.`}</p>
<div class="acts">${own ? '' : `<button class="go" data-a="wear" data-r="${r}" ${lv > my ? 'disabled' : ''}>${C.ROLE[r].name}에게 장착</button>`}<button class="pick" data-a="toforge">강화하러 가기</button><button data-a="lock">${it.k ? '잠금 풀기' : '잠그기'}</button>${own ? '' : `<button data-a="scrap" ${it.k ? 'disabled' : ''}>분해 ${cost('stone', sc.stones)}</button>`}</div>`;
}
/* 확인 창 */
let mcb = null; const ask = (t, body, yes, cb, no = '취소') => { mcb = cb; $('modal').hidden = false; $('modal').innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-label="${t}"><h2>${t}</h2><div>${body}</div><div class="row">${no ? `<button data-a="mno">${no}</button>` : ''}<button class="pick" data-a="myes">${yes}</button></div></div>`; $('modal').querySelector('.pick').focus() };
let logT = 0; const log = (h, hold = 0) => { if (Date.now() < logT && !hold) return; $('log').innerHTML = h; logT = Date.now() + hold };
const msg = t => { const m = $('msg'); if (m) m.textContent = t };

/* 강화 연출 */
const wait = ms => new Promise(r => setTimeout(r, ms));
function sparks(n, cols, far) { const g = $('spk'); if (!g) return; for (let i = 0; i < n; i++) { const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect'), s = 4 + 2 * (Math.random() * 3 | 0), a = Math.random() * 6.28, d = far * (.3 + Math.random() * .7); r.setAttribute('x', 150 - s / 2); r.setAttribute('y', 92 - s / 2); r.setAttribute('width', s); r.setAttribute('height', s); r.setAttribute('fill', cols[i % cols.length]); g.append(r); r.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d * .7 - 20}px)`, opacity: 1, offset: .5, easing: 'ease-in' }, { transform: `translate(${Math.cos(a) * d * 1.3}px,${Math.sin(a) * d * .7 + 50}px)`, opacity: 0 }], { duration: 650 + Math.random() * 300, fill: 'forwards' }).onfinish = () => r.remove() } }
const HIT = [{ transform: 'rotate(34deg)' }, { transform: 'rotate(62deg)', offset: .5, easing: 'cubic-bezier(.7,0,1,.6)' }, { transform: 'rotate(-6deg)', offset: .78 }, { transform: 'rotate(4deg)', offset: .86 }, { transform: 'rotate(34deg)' }];
async function swing(times) { for (let i = 0; i < times; i++) { const h = $('ham'); if (!h) return; h.animate(HIT, { duration: 430, easing: 'steps(14)' }); await wait(335); snd('hammer', i); sparks(9, ['#ffd21f', '#fff', '#ff9a4a'], 70); const o = $('onit'); o && o.animate([{ transform: 'translateY(3px)' }, { transform: 'none' }], 120); await wait(110) } }
async function forge(all) {
  if (busy) return; const it = C.find(S, fsel); if (!it || S.stones < C.reinCost(it)) return; busy = true; document.querySelectorAll('#page .dock button').forEach(b => b.disabled = true); await swing(2); let r, n = 0;
  do { r = C.reinforce(S, it.id); n++ } while (all && it.p < 5 && r !== 'boom' && S.stones >= C.upCost(S, it)); save(); CL && CL.soon(1); B.refresh();
  if (r === 'boom') { snd('burst'); const o = $('onit'); if (o) o.style.opacity = 0; sparks(46, [C.TCOL[it.t % 12], shd(C.TCOL[it.t % 12], .6), '#ff5a4e', '#ffd21f'], 150); $('anvil') && $('anvil').animate([0, 1, 2, 3, 4, 5].map(i => ({ transform: `translate(${(i % 2 ? 7 : -7) * (1 - i / 5)}px,${i % 2 ? 3 : -3}px)` })), 380); const m = $('res'); if (m) { m.textContent = '장비가 터졌어요. 재료만 조금 남았습니다'; m.className = 'dn1' } await wait(1500); busy = false; fsel = 0; draw(); return }
  busy = false; if (tab === 'forge') { draw(); const m = $('res'); if (m) { if (r === 'ok' || all) { m.textContent = `성공! 이제 +${it.p}`; m.className = 'up1'; sparks(24, ['#7dea98', '#fff', '#ffd21f'], 110); $('onit') && $('onit').animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-12px)' }, { transform: 'none' }], 320);snd(it.p >= 7 ? 'great' : 'ok') } else { m.textContent = '실패. 단계는 그대로예요'; snd('miss') } } }
}
async function ench() { if (busy) return; const it = C.find(S, fsel); if (!it || S.dust < C.enchCost(it)) return; busy = true; document.querySelectorAll('#page .dock button').forEach(b => b.disabled = true); snd('magic'); sparks(26, ['#c98cff', '#fff', '#8fe3ff'], 100); const o = $('onit'); o && o.animate([{ transform: 'none' }, { transform: 'translateY(-16px)' }, { transform: 'none' }], 480); await wait(420); const r = C.enchant(S, it.id); save(); CL && CL.soon(1); B.refresh(); busy = false; snd('magicok'); if (tab === 'forge') { draw(); const m = $('res'); if (m) { m.textContent = r === 'choose' ? '어느 쪽을 쓸지 골라 주세요' : '능력이 붙었어요!'; m.className = 'up1' } } }

/* 앱 설치: 매니페스트가 있는 주소에서만 켜진다. 새 버전은 앱을 켤 때 저절로 받고, 켜 둔 채면 버튼으로 바꾼다 */
const APP = !!document.querySelector('link[rel=manifest]') && 'serviceWorker' in navigator, solo = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1;
let lookT = 0, inst = null, newVer = false, oldLock = false, newAt = 0, touchT = 0, swReg = null;
/* 새 버전은 저절로: 켜 둔 채로도 3분마다, 스테이지가 바뀔 때(1분에 한 번까지), 다시 볼 때마다 확인한다. 받아지면 다음 스테이지로 넘어간 직후(길어지면 45초쯤 뒤) 저장하고 바꾼다.
   강화 중이거나 창을 보는 중이면 기다리고, 다른 기기가 접속해 멈춘 상태에서는 바꾸지 않는다(다시 접속해 버리므로) */
const UKEY = KEY + '-upd', verLook = () => { lookT = Date.now(); if (swReg && !newVer && navigator.onLine !== false) swReg.update().then(() => fetch('patch.js?t=' + Date.now(), { cache: 'no-store' })).then(r => r.ok ? r.text() : '').then(t => { const m = t.match(/v: '([\d.]+)'/), tried = localStorage.getItem(UKEY); // 받아 둔 것을 놓쳤을 때: 서버 버전과 다르면 한 번만 다시 연다
  if (m && m[1] !== PV && tried !== m[1]) setTimeout(() => { if (!newVer) { newVer = true; newAt = Date.now(); localStorage.setItem(UKEY, m[1]) } }, 20000) }).catch(() => { }) };
function swap2() {
  if (!newVer || document.hidden || Mini.win || booting && !oldLock) return; // 안 보이는 창이 바뀌면 다른 기기의 접속을 뺏는다
  if (!oldLock && (halt || CL && CL.paused || busy || held || !$('modal').hidden || !$('inst').hidden || cur || info || mapS || news || tow || B.trial || $('code') && $('code').value || Date.now() - touchT < 3000)) return;
  if (!oldLock && (B.phase === 'end' && B.won || (B.phase !== 'march' || B.wave) && Date.now() - newAt < 45000)) return; // 깬 직후에는 아직 다음 스테이지로 안 넘어가 있어 기다린다
  try { const n = Date.now(); if (n - (+sessionStorage.getItem(UKEY) || 0) < 120000) return; sessionStorage.setItem(UKEY, n) } catch (e) { return } newVer = false; save(); location.reload();
}
/* 처음 온 브라우저에 띄우는 설치 안내. 휴대폰은 바로, PC는 설치할 수 있다는 신호가 왔을 때. 한 번 닫으면 다시 안 뜨고 설정 탭에서 볼 수 있다 */
const UA = navigator.userAgent, AND = /Android/.test(UA), MOB = AND || IOS, KAKAO = /KAKAOTALK/i.test(UA), INAPP = KAKAO || /Instagram|FBAN|FBAV|FB_IAB|Line\/|NAVER\(inapp|DaumApps/i.test(UA), GKEY = KEY + '-inst';
const guided = () => { try { return !!localStorage.getItem(GKEY) } catch (e) { return true } };
const ipic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IPIC = { share: ipic('<path d="M8 9H5v12h14V9h-3M12 15V2M8 6l4-4 4 4"/>'), add: ipic('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>'), ok: ipic('<path d="M4 12l6 6L20 6"/>'), more: ipic('<path d="M12 5v.01M12 12v.01M12 19v.01"/>') };
const steps = l => `<ol>${l.map(([p, t, n]) => `<li>${IPIC[p]}<div><b>${t}</b>${n ? `<small>${n}</small>` : ''}</div></li>`).join('')}</ol>`;
function guide(done) {
  const m = $('inst'); let body, btn = '';
  if (done) body = '<p>설치했어요! 이제 새로 생긴 <b>블록 스쿼드</b> 아이콘으로 열어 주세요.</p>';
  else if (INAPP) { const u = location.href.split('#')[0]; body = `<p>지금은 ${KAKAO ? '카카오톡' : '다른 앱'} 안에서 열려 있어서 설치할 수 없어요. ${IOS ? '사파리' : '크롬'}로 열어 주세요.</p>`; btn = `${KAKAO ? `<a class="pick" href="kakaotalk://web/openExternal?url=${encodeURIComponent(u)}">브라우저로 열기</a>` : ''}<button data-a="icopy">주소 복사하기</button>` }
  else if (inst) { body = '<p>한 번 누르면 설치돼요. 전체 화면으로 열리고 인터넷 없이도 할 수 있어요.</p>'; btn = '<button class="pick" data-a="install">앱 설치</button>' }
  else if (IOS) body = '<p>세 번만 누르면 앱처럼 쓸 수 있어요.</p>' + steps([['share', '공유 버튼을 눌러요', /CriOS|FxiOS|EdgiOS/.test(UA) || !/iPhone/.test(UA) ? '화면 위쪽 주소창 옆에 있어요' : '화면 아래쪽에 있어요. 안 보이면 점 세 개 버튼을 먼저 눌러요'], ['add', '홈 화면에 추가를 골라요', '목록을 위로 밀면 나와요'], ['ok', '오른쪽 위 추가를 눌러요', '홈 화면에 생긴 아이콘으로 열면 끝나요']]);
  else if (AND) body = '<p>두 번만 누르면 앱처럼 쓸 수 있어요.</p>' + steps([['more', '브라우저 메뉴를 눌러요', '오른쪽 위나 아래쪽에 있어요'], ['add', '앱 설치나 홈 화면에 추가를 골라요', '']]);
  else body = '<p>크롬이나 엣지에서 열면 주소창 오른쪽의 설치 버튼으로 설치할 수 있어요. 이미 설치했다면 앱 아이콘으로 열어 주세요.</p>';
  m.innerHTML = `<div class="box" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="ih"><header><img src="icon-192.png" alt=""><h2 id="ih">${done ? '설치 완료' : '블록 스쿼드 앱 설치'}</h2></header>${body}${btn}<button data-a="ilater">${done ? '여기서 계속하기' : '나중에 하기'}</button><p id="imsg" class="note" role="status">${done || INAPP ? '' : IOS ? '여기서 구글로 로그인해 두면 앱에서도 이어서 할 수 있어요' : '나중에 설정 탭에서도 설치할 수 있어요'}</p></div>`;
  m.hidden = false; $('lock').inert = $('app').inert = true; (m.querySelector('.pick') || m.firstElementChild).focus({ preventScroll: true });
}
/* 이어하기(cloud.js)와 게임을 잇는 부분 */
const BKEY = KEY + '-backup', CL = window.Cloud && Cloud.on && APP ? Cloud : null, hasBk = () => { try { return !!localStorage.getItem(BKEY) } catch (e) { return false } };
const backup = raw => { try { localStorage.setItem(BKEY, raw) } catch (e) { } };
const sumUp = s => `최고 레벨 ${s.lv}, 스테이지 ${C.stageName(s.stage)}`, when = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : Math.floor(m / 1440) + '일 전' };
let pick = null, booting = false, bring = null; const NKEY = KEY + '-nologin'; const lockUI = (t, body, btns) => { halt = true; booting = false; const m = $('lock'); m.hidden = false; m.innerHTML = `<div class="box" role="alertdialog" aria-modal="true" aria-label="${t}"><h2>${t}</h2><div>${body}</div>${btns}</div>`; const b = m.querySelector('button'); b && b.focus() };
const cloudH = {
  v: PV, data: () => { S.t = Date.now(); return JSON.stringify(S) }, parse: raw => C.load(raw), redraw: () => { const l = $('lsay'), e = $('csay'); if (l) l.textContent = CL.say; if (tab === 'set' && !($('code') && $('code').value)) draw(); else if (e) e.textContent = CL.say },
  isNew: () => S.lv === 1 && S.stage === 1 && !S.bag.length && !C.equipped(S).length, backup,
  adopt: (o, asked) => { if (asked) backup(JSON.stringify(S)); $('modal').hidden = true; mcb = null; const t = o.t; begin(o); S.t = t; away(); save() },
  choose: (o, at) => new Promise(y => { pick = y; lockUI('어느 저장으로 이어할까요?', '이 기기와 다른 기기에서 따로 진행했어요. 고르지 않은 저장은 이 기기에 하나 남겨 둬요.', `<button class="pick big" data-a="cpick" data-w="here">이 기기<small>${sumUp(S)}</small></button><button class="go big" data-a="cpick" data-w="server">서버에 있는 저장<small>${sumUp(o)}, ${when(at)}</small></button>`) }),
  lockOther: () => lockUI('다른 기기에서 접속했어요', '그래서 이 기기는 연결이 끊겼어요. 여기서 접속하면 하던 데부터 이어지고, 다른 기기가 끊깁니다.', '<button class="pick" data-a="cresume">여기서 접속하기</button>'),
  lockRetry: () => lockUI('서버에 닿지 않아요', '인터넷을 확인하고 다시 눌러 주세요.', '<button class="pick" data-a="cresume">다시 하기</button>'),
  lockOld: () => { oldLock = true; verLook(); lockUI('새 버전이 필요해요', '다른 기기가 새 버전으로 저장했어요. 새 버전을 받는 중이에요. 저절로 안 바뀌면 아래를 눌러 주세요.', '<button class="pick" data-a="getnew">새 버전으로 바꾸기</button>') },
  unlock: () => { halt = false; booting = false; pick = null; $('lock').hidden = true; if (bring) { const f = bring; bring = null; f() } },
  askLogin: () => { let no; try { no = localStorage.getItem(NKEY) } catch (e) { } if (!no) lockUI('블록 스쿼드', '구글로 로그인하면 내 저장을 불러와 어느 기기에서든 이어서 할 수 있어요.<p id="lsay" role="status" class="dn1"></p>', '<button class="pick" data-a="clogin">구글로 로그인</button><button data-a="cskip">로그인 없이 하기</button>') }
};
function cloudBox() {
  if (!CL) return ''; const u = CL.user;
  return `<h2>기기끼리 이어하기</h2><div class="appbox"><p id="csay" role="status">${CL.say || (u ? '' : '구글로 로그인하면 휴대폰과 PC에서 같은 저장으로 이어져요.')}</p>${u ? '<div class="row"><button data-a="csync">지금 맞추기</button><button data-a="clogout">로그아웃</button></div>' : `<button class="go" data-a="clogin" ${CL.ready ? '' : 'disabled'}>구글로 로그인</button>`}${hasBk() ? '<button data-a="cback">바뀌기 전 저장 되살리기</button>' : ''}</div>`;
}
function appBox() {
  if (!APP || solo() && !newVer) return '';
  const body = newVer ? '<p>새 버전을 받았어요. 다음 스테이지로 넘어가면 저절로 바뀌어요.</p><button class="go" data-a="update">지금 바꾸기</button>' : inst ? '<p>홈 화면에 두고 인터넷 없이도 할 수 있어요.</p><button class="go" data-a="install">앱 설치</button>' : '<p>홈 화면에 두면 앱처럼 열려요.</p><button data-a="howto">설치 방법 보기</button>';
  return `<h2>앱</h2><div class="appbox">${body}</div>`;
}
if (APP) {
  const redraw = () => { if (tab === 'set' && !($('code') && $('code').value)) draw() };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); inst = e; redraw(); if (!$('inst').hidden) guide(); else if (!busy && !MOB && !guided()) guide() }); addEventListener('appinstalled', () => { inst = null; redraw(); if (!$('inst').hidden) guide('done') });
  const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { newVer = true; newAt = Date.now(); log('새 버전을 받았어요. 곧 저절로 바뀌어요', 5000); redraw() } });
  addEventListener('pointerdown', () => { touchT = Date.now() }, true); setInterval(swap2, 1000); setInterval(verLook, 180000); addEventListener('online', verLook);
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(g => { swReg = g; if (oldLock) verLook(); document.addEventListener('visibilitychange', () => { if (!document.hidden) verLook() }) }).catch(e => console.warn('오프라인 저장을 켤 수 없어요', e));
}
const ACTS = {
  install: async () => { if (!inst) return; const p = inst; inst = null; try { await p.prompt(); await p.userChoice } catch (e) { } draw(); if (!$('inst').hidden && !/설치했어요/.test($('inst').textContent)) guide() }, howto: () => guide(),
  ilater: () => { try { localStorage.setItem(GKEY, '1') } catch (e) { } const m = $('inst'); m.hidden = true; m.innerHTML = ''; $('lock').inert = false; $('app').inert = !!mapS; const b = $('lock').hidden ? null : $('lock').querySelector('button'); if (b) b.focus() },
  icopy: async () => { let ok = true; try { await navigator.clipboard.writeText(location.href.split('#')[0]) } catch (e) { ok = false } const m = $('imsg'); if (m) m.textContent = ok ? '주소를 복사했어요' : '아래 주소를 길게 눌러 복사하세요: ' + location.href.split('#')[0] }, update: () => { save(); location.reload() },
  vcheck: verCheck, getnew: async () => { save(); try { const g = await navigator.serviceWorker.getRegistration(); if (g) await g.update() } catch (e) { } location.reload() },
  stest: d => { SD.change('w', +d.w); SD.play('ok'); document.querySelectorAll('.stest button').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === d.w)); [150, 600, 1050].forEach((t, i) => setTimeout(() => { snd(['ok', 'levelup', 'clear'].find((n, k) => k === i && SD.names().FX.includes(n)) || 'ok'); const m = $('smsg'); if (m) m.textContent = SD.state === 'running' ? `방식 ${SD.set.w + 1}로 시험 소리를 내고 있어요` : `소리가 막혀 있어요 (${SD.state})` }, t)) },
  mini: () => Mini.open(), spd: () => setSpd(spd > 1 ? 1 : 2),
  news: () => { cur = 0; info = ''; tow = ''; mapS = 0; news = true; seen = PV; try { localStorage.setItem(PKEY, PV) } catch (e) { } newsDot(); sheet(); draw() },
  map: () => { if (mapS) return ACTS.close(); cur = 0; info = ''; news = false; tow = ''; mapS = S.stage; mapA = C.tierOf(mapS); $('sheet').hidden = true; try { localStorage.setItem(MKEY, '1') } catch (e) { } document.querySelector('.stg').classList.remove('hint'); sheet(); $('win').querySelector('.x').focus({ preventScroll: true }) },
  node: d => { mapS = +d.s; sheet(); $('win').querySelector('[aria-pressed=true]').focus({ preventScroll: true }) }, area: d => { mapA += +d.n; const s = mapA * C.AREA + 1; mapS = S.stage >= s && S.stage < s + C.AREA ? S.stage : s; sheet() },
  info: d => { info = d.id; sheet(); $('sheet').querySelector('.x').focus({ preventScroll: true }) },
  dmz: () => { B.zero(); dmLive() }, dmi: d => ACTS.info({ id: 'dmg:' + d.r }),
  skp: d => { skp = !!d.p; draw() },
  sk: d => { const k = C.SKILL[d.id]; if (info) { info = ''; sheet(); if (tab !== 'skill') { tab = 'skill'; tabs() } who = k.job } const om = k.main && C.mainAt(S, k.job) >= 0 && C.SKILL[S.sk[k.job][C.mainAt(S, k.job)]]; if (C.setSkill(S, d.id)) { swap = ''; B.refresh(); save(); if (om && om !== k) log(`<span class="up1">주력기를 ${k.n}${ro(k.n)} 바꿨어요</span>`, 3000) } else { swap = k.id; $('page').scrollTop = 0 } draw() }, noswap: () => { swap = ''; draw() },
  slot: d => { const i = +d.i; if (!swap) return ACTS.info({ id: S.sk[who][i] }); C.setSkill(S, swap, i); swap = ''; B.refresh(); save(); draw() },
  squad: () => { cur = 0; info = ''; mapS = 0; news = false; tow = ''; swap = ''; tab = 'hero'; sheet(); draw() }, sqno: () => { swr = ''; draw() },
  sq: d => { if (B.trial) return log('탑에서 나온 뒤에 바꿀 수 있어요', 2500); if (C.setSquad(S, d.r)) return regroup(); if (S.sq.length >= C.SQUAD) { swr = d.r; draw() } else log('스쿼드에는 적어도 한 명이 있어야 해요', 2500) },
  sqslot: d => { if (swr && B.trial) return log('탑에서 나온 뒤에 바꿀 수 있어요', 2500); if (swr) { hs = swr; C.setSquad(S, swr, d.r); regroup() } else ACTS.hsel(d) },
  tower: d => { if (tab !== 'try') { tab = 'try'; swap = swr = ''; $('page').scrollTop = 0 } hs = d.r; draw(); cur = 0; info = ''; mapS = 0; news = false; tow = d.r; tcl = d.c ? +d.c : C.clsOf(S, d.r); sheet(); $('sheet').scrollTop = 0; $('sheet').querySelector('.x').focus({ preventScroll: true }) }, tgo: d => tryJob(d.r), cls: d => { tcl = +d.c; sheet(); const e = $('sheet').querySelector('.cls [aria-pressed=true]'); e && e.focus({ preventScroll: true }) },
  cswap: () => { const r = tow, q = tcl, n = C.JOB.nm(r, S.hs[r].job, q), c = C.swapCost(S, r), fr = S.hs[r].fr; ask(`${n}${ro(n)} 바꿀까요?`, fr ? '이번 한 번은 무료예요. 다음부터는 재화가 많이 들어요.' : `강화석 <b>${C.fmt(c.stones)}</b>, 마력 가루 <b>${C.fmt(c.dust)}</b>를 써요. 되돌릴 때도 비용이 들어요.`, '바꾸기', () => { if (!C.swapClass(S, r, q)) return; B.refresh(); save(); CL && CL.soon(1); snd('promote'); B.ev.push({ e: 'promote', r }); ACTS.close(); draw(); hud(); log(`${n}${ro(n)} 바꿨어요!`, 4000) }) }, climb: goClimb, hour: goHour, speed: () => speedBox(!spOpen), spset: d => { C.setSpeed(S, +d.i); save(); speedBox(false); speedBtn() }, hsel: d => { hs = d.r; swr = ''; draw() }, tquit: () => B.trial && (B.trial.climb || B.trial.hour) ? endTrial(true) : ask('시련을 그만할까요?', '하던 사냥으로 돌아가요. 잃는 건 없어요.', '그만하기', () => { if (B.trial) endTrial(true) }, '계속하기'),
  who: d => { who = d.r; swap = ''; draw() }, filt: d => { filt = d.f; draw() }, item: d => { cur = +d.id; const it = C.find(S, cur); if (it) it.n = 0; sheet(); draw() }, close: () => { cur = 0; info = ''; mapS = 0; news = false; tow = ''; sheet() },
  safe: () => { S.set.safe = S.set.safe ? 0 : 1; save(); draw(); snd('ok') },
  gear: () => {
    if (S.set.gear) { S.set.gear = 0; save(); draw(); return snd('ok') }
    const on = () => { S.set.gear = 1; const m = C.tidy(S); B.refresh(); save(); draw(); log(`<span class="up1">장비 ${m.n}개를 끼우고 ${m.k}개를 분해했어요</span>`, 3500); snd('equip') };
    S.bag.length ? ask('알아서 챙길까요?', '<p>앞으로 더 좋은 장비는 바로 끼우고, 남는 장비는 분해해서 재료로 바꿔요. <b>지금 가방에 있는 것도 정리해요.</b></p><p>영웅과 전설 장비, 잠근 장비, 레벨이 오르면 낄 수 있는 더 좋은 장비는 남겨 둬요.</p>', '켜기', on, '취소') : on();
  },
  auto: () => { const n = C.autoEquip(S); B.refresh(); save(); draw(); log(n ? `<span class="up1">더 좋은 장비 ${n}개를 장착했어요</span>` : '이미 가장 좋은 장비예요', 2500); snd(n ? 'equip' : 'no') },
  mine: () => { mine = !mine; draw() }, sort: () => { S.bag.sort((a, b) => C.score(b) - C.score(a)); draw() },
  junk: () => { const ids = S.bag.filter(i => !i.k && !i.p && !C.paid(i) && i.q < 3 && !(C.tierLv(i.t) > C.lvOf(S, i.r)) && !C.better(i, S.eq[i.r][i.s])).map(i => i.id); if (!ids.length) { ask('일괄 분해', '분해할 장비가 없어요.', '확인', () => { }, ''); return } ask('일괄 분해', `지금 낀 것보다 약한 장비 ${ids.length}개를 재료로 바꿉니다. 영웅 등급 이상, 잠근 장비, 강화하거나 능력을 붙인 장비는 남겨요.`, '분해하기', () => { const m = C.dismantle(S, ids); save(); draw(); log(`획득: 강화석 ${C.fmt(m.stones)}, 마력 가루 ${C.fmt(m.dust)}`, 3000) }) },
  wear: d => { C.equip(S, cur, d.r); B.refresh(); save(); cur = 0; sheet(); draw(); snd('equip') }, lock: () => { const it = C.find(S, cur); it.k = it.k ? 0 : 1; save(); sheet(); draw() },
  scrap: () => { const it = C.find(S, cur), rf = C.refund(it), m = C.salvage(it), sv = () => `<br><br>받는 재료: 강화석 <b>${C.fmt(m.stones)}</b>, 마력 가루 <b>${C.fmt(m.dust)}</b>${rf ? `<br><span class="up1">강화에 쓴 강화석의 절반 ${C.fmt(rf)} 포함</span>` : ''}`, f = () => { const g = C.dismantle(S, [it.id]); snd('scrap'); save(); cur = 0; sheet(); draw(); log(`획득: 강화석 ${C.fmt(g.stones)}, 마력 가루 ${C.fmt(g.dust)}`, 3000) }; if (it.q >= 3 || it.p || it.o.length) ask('정말 분해할까요?', `${C.RAR[it.q].n} ${C.itemName(it)}. 분해하면 되돌릴 수 없어요.${sv()}`, '분해하기', f); else f() },
  toforge: () => { fsel = cur; cur = 0; tab = 'forge'; sheet(); draw(); $('page').scrollTop = 0; const e = document.querySelector('#strip [aria-pressed=true]'); if (e) $('strip').scrollLeft = e.offsetLeft - 120 },
  fsel: d => { if (!busy) { fsel = +d.id; draw() } }, mode: d => { if (!busy) { mode = d.m; draw() } }, rein: () => forge(false), rein5: () => forge(true), ench, keep: () => { C.choose(S, fsel, false); save(); CL && CL.soon(1); draw() }, take: () => { C.choose(S, fsel, true); B.refresh(); save(); CL && CL.soon(1); draw() },
  upall: () => { if (busy) return; const m = C.upAll(S); B.refresh(); save(); CL && CL.soon(1); draw(); hud(); snd(m.up ? 'equip' : 'no'); log(m.n ? `<span class="up1">${m.up}단계 올랐어요, 강화석 ${C.fmt(m.stones)} 사용</span>` : '강화석이 모자라요', 4000) },
  olock: d => { if (busy) return; if (C.lockLine(S, fsel, +d.i)) { save(); draw() } else { snd('no'); log('한 줄은 잠그지 않고 남겨야 해요', 2500) } },
  save: () => { save(); draw(); msg(saveOK ? '저장했어요' : '저장하지 못했어요. 코드를 보관해 주세요') },
  export: () => { S.t = Date.now(); const c = $('code'); c.value = C.encode(S); c.select(); const p = navigator.clipboard && navigator.clipboard.writeText(c.value); p ? p.then(() => msg('코드를 복사했어요'), () => msg('위 코드를 직접 복사해 주세요')) : msg('위 코드를 직접 복사해 주세요') },
  import: () => { let n; try { n = C.decode($('code').value) } catch (e) { msg('코드를 읽지 못했어요. 빠진 글자가 없는지 확인해 주세요'); return } ask('이 저장으로 바꿀까요?', `최고 레벨 ${n.lv}, 스테이지 ${C.stageName(n.stage)}. 지금 진행은 사라집니다.`, '불러오기', () => { n.t = Date.now(); begin(n); save() }) },
  reset: () => ask('처음부터 다시 할까요?', `레벨, 장비, 재료가 모두 사라지고 되돌릴 수 없어요.${CL && CL.user ? ' 이어하기로 연결된 다른 기기에서도 사라집니다.' : ''}`, '모두 지우기', () => { begin(C.fresh()); save() }),
  clogin: () => CL.login(), cskip: () => { try { localStorage.setItem(NKEY, '1') } catch (e) { } cloudH.unlock() }, clogout: () => ask('로그아웃할까요?', '이 기기의 저장은 그대로 남고, 다른 기기와는 더 이어지지 않아요.', '로그아웃', () => CL.logout()), csync: () => CL.now(), cresume: () => { $('lock').querySelector('button').disabled = true; CL.resume() },
  cpick: d => { const f = pick; pick = null; $('lock').querySelectorAll('button').forEach(b => b.disabled = true); f && f(d.w) },
  cback: () => { let raw, n; try { raw = localStorage.getItem(BKEY); n = C.load(raw) } catch (e) { return ask('되살리기', '남겨 둔 저장을 읽지 못했어요.', '확인', () => { }, '') } ask('이 저장으로 바꿀까요?', `${sumUp(n)}. 지금 저장(${sumUp(S)})은 대신 남겨 둬요.`, '되살리기', () => { backup(JSON.stringify(S)); n.t = Date.now(); begin(n); save(); if (CL) CL.now() }) },
  mno: () => { $('modal').hidden = true }, myes: () => { $('modal').hidden = true; const f = mcb; mcb = null; f && f() }
};
document.addEventListener('click', e => { if (inJob() && e.target.id === 'side') return log('시련이 끝나면 누를 수 있어요', 2500); if (spOpen && !e.target.closest('#spbox,#sp')) speedBox(false); const t = e.target.closest('[data-t]'), a = e.target.closest('[data-a]'), nm = a && !a.disabled && a.dataset.a; if (t) snd('tab'); else if (e.target.id === 'mapw') { snd('close'); ACTS.close() } else if (nm && BTN[nm] !== '') snd(BTN[nm] || 'tap'); if (t) { tab = t.dataset.t; swap = swr = ''; info = ''; mapS = 0; news = false; tow = ''; cur = 0; sheet(); draw(); $('page').scrollTop = 0 } else if (a && !a.disabled) ACTS[a.dataset.a](a.dataset) });
document.addEventListener('input', e => { const i = e.target.id; if (i === 'vs' || i === 'vm') { SD.change(i[1], +e.target.value); $('n' + i[1]).textContent = e.target.value } });
document.addEventListener('change', e => { const i = e.target.id; if (i === 'snd' || i === 'sq') { SD.change(i === 'snd' ? 'on' : 'q', e.target.checked ? 1 : 0); setTimeout(() => { const m = $('smsg'); if (m) m.textContent = SD.set.on ? sndMsg() : ''; ['vs', 'vm'].forEach(k => { if ($(k)) $(k).disabled = !SD.set.on }); document.querySelectorAll('.stest button').forEach(b => b.disabled = !SD.set.on); snd('ok') }, 120); return } else if (i === 'vs') return snd('ok'); else if (i === 'shadow') S.set[i] = e.target.checked ? 1 : 0; else if (i === 'auto') S.set.auto = +e.target.value; else return; save() });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('modal').hidden) ACTS.mno(); else if (cur) ACTS.close() } });

/* 전투 소식 */
let wonAt = 0, cardT; const rounds = done => { const W = B.waves, n = done ? W + 1 : B.wave, boss = B.trial || S.stage % C.AREA === 0; $('round').textContent = done ? '클리어!' : n ? `라운드 ${n}/${W}` : '이동 중'; $('waves').innerHTML = Array.from({ length: W }, (_, i) => `<i class="${i + 1 < n ? 'ok' : i + 1 === n ? 'now' : ''}${i === W - 1 ? boss ? ' end boss' : ' end' : ''}"></i>`).join('') };
let banT; const cardOff = () => { const k = $('card'); clearTimeout(cardT); k.classList.add('cut'); k.classList.remove('on'); void k.offsetWidth; k.classList.remove('cut') }, banOff = () => { const b = $('banner'); clearTimeout(banT); b.classList.add('cut'); b.classList.remove('on'); void b.offsetWidth; b.classList.remove('cut') }; const banner = (t, c, ms = 1400) => { const b = $('banner'), k = $('card');
  if (k.classList.contains('on')) { if (k.classList.contains('tw')) return; cardOff() } // 제목과 알림이 겹치지 않게: 탑 결과는 끝까지 보여 주고, 다른 제목은 바로 치운다
  b.textContent = t; b.style.color = c; b.classList.add('on'); clearTimeout(banT); banT = setTimeout(() => b.classList.remove('on'), ms) };
function onTrial(e) {
  if (B.trial.climb) return onClimb(e); if (B.trial.hour) return onHour(e);
  const { r, t } = B.trial, nm = C.JOB.nm(r, t, B.trial.cl);
  if (e.e === 'start') { $('stage').textContent = '탑'; $('land').textContent = `${nm} 시련`; banOff(); const c = $('card'); c.innerHTML = `<small>전직 시련</small><b>${C.JOB.TRIAL[t].n}</b><span>${nm}에 도전</span>`; c.className = 'on boss'; clearTimeout(cardT); cardT = setTimeout(() => c.classList.remove('on'), 1450) }
  if (e.e === 'wave') banner(B.wave === B.waves ? C.JOB.TRIAL[t].boss[0] + ' 등장!' : `라운드 ${B.wave}`, B.wave === B.waves ? '#ffb1a0' : '#fff6e6', 1100); if (e.e === 'clear') banner('시련 통과!', '#ffe36e', 1900); if (e.e === 'fail') banner(e.late ? '시간 초과' : '쓰러졌어요', '#ff9a8a'); if (e.e === 'roar' && e.rage) banner(e.txt, '#ff8a7a', 1500);
  if (e.e === 'wave' || e.e === 'start' || e.e === 'clear') rounds(e.e === 'clear'); if (e.e === 'wave') snd(B.wave === B.waves ? 'last' : 'wave'); SD.ev(e, C.MELEE);
}
function on(e) {
  if (B.trial) return onTrial(e);
  if (e.e === 'drop') { const r = C.RAR[e.it.q]; if (e.w === 'wear') B.refresh(); log(e.w === 'scrap' ? `재료로 분해: ${C.itemName(e.it)}` : `${e.w === 'wear' ? '바로 장착' : '획득'}: <span style="color:color-mix(in srgb,${r.c} 60%,#fff)">${C.ROLE[e.it.r].name} ${C.itemName(e.it)}</span>`, e.it.q > 1 ? 4000 : 0); dirty = true; }
  if (e.e === 'level') { { const n = e.sk || []; log(n.length ? `<span class="up1">${C.ROLE[e.r].name} Lv ${e.lv}! 새 스킬: ${n.map(k => k.n).join(', ')}</span>` : `<span class="up1">${C.ROLE[e.r].name} 레벨 업! 이제 Lv ${e.lv}</span>`, n.length ? 7000 : 4000); } B.refresh(); dirty = true }
  if (e.e === 'clear') { banner(`${C.stageName(e.stage)} 클리어!`, '#ffe36e', 1700); save(); wonAt = e.stage }
  if (e.e === 'fail') { banner(e.late ? '시간 초과, 다시 도전!' : '전멸, 다시 도전!', '#ff9a8a') }
  if (e.e === 'start') { if (wonAt && e.stage === wonAt + 1) { save(); CL && CL.soon() } wonAt = 0; const s = e.stage, boss = s % C.AREA === 0, nm = window.LandArt ? LandArt.scene(s).n : C.theme(s).n; $('stage').textContent = C.stageName(s); $('land').textContent = nm; banOff(); const c = $('card'); c.innerHTML = `<small>${C.lost(S) ? `다시 도전 ${C.lost(S) + 1}번째` : boss ? '보스 스테이지' : '스테이지'}</small><b>${C.stageName(s)}</b><span>${nm}</span>`; c.className = boss ? 'on boss' : 'on'; const ce = climbEnd; climbEnd = ''; if (ce) { c.innerHTML = ce; c.className = 'on tw' } clearTimeout(cardT); cardT = setTimeout(() => c.classList.remove('on'), ce ? 2600 : 1450) }
  if (e.e === 'wave') { const last = B.wave === C.WAVES, boss = S.stage % C.AREA === 0; banner(last ? boss ? '보스 등장!' : '마지막 라운드' : `라운드 ${B.wave}`, last ? '#ffb1a0' : '#fff6e6', 1000); if (B.mon.some(m => m.gold)) { banner('황금 젤리 등장!', '#ffe36e', 1500); snd('level') } }
  if (e.e === 'gold') { log(`<span class="up1">황금 젤리! 강화석 ${C.fmt(e.stones)}, 가루 ${C.fmt(e.dust)}, 장비</span>`, 4500); snd('reward') }
  if (mapS && e.e === 'start') { if (mapS === e.stage - 1) { mapS = e.stage; mapA = C.tierOf(mapS) } sheet() }
  if (e.e === 'wave' || e.e === 'start' || e.e === 'clear') rounds(e.e === 'clear');
  if (e.e === 'roar' && e.rage) banner(e.txt, '#ff8a7a', 1500);
  if (e.e === 'start' && Date.now() - lookT > 60000) verLook();
  if (e.e === 'start') SD.music(e.stage, false); else if (e.e === 'roar') SD.music(S.stage, true); else if (e.e === 'wave') snd(B.wave === C.WAVES ? 'last' : 'wave'); else if ((e.e === 'clear' || e.e === 'fail') && SD.boss) SD.music(e.stage || S.stage, false);
  SD.ev(e, C.MELEE);
}
let hudT = 0; const hud = () => { jobLock(); $('stones').textContent = C.fmt(S.stones); $('dust').textContent = C.fmt(S.dust); team(); cool(); speedBtn(); tabs(); if (B.trial && B.trial.hour) sandHud(); needs(); dmLive(); if (tab === 'skill') cds(); if (mapS && $('mapnow')) $('mapnow').textContent = nowTxt(); document.querySelector('#tabs [data-t=try]').classList.toggle('new', C.opened(S).some(r => C.canTry(S, r))); if (!halt && !busy && B.phase !== 'end') joinNow(); if (!halt && !busy && !mapS && !B.trial && !tow && !cur && !info && $('modal').hidden) { meet(); if ($('modal').hidden && B.phase !== 'end') callJob(); if ($('modal').hidden && B.phase !== 'end') callTower(); if ($('modal').hidden && B.phase !== 'end') callHour() } };
/* 위쪽 줄: 싸우는 동료마다 얼굴, 레벨, 경험치 */
/* 전투 화면 아래: 동료마다 낀 스킬 아이콘. 쓰면 어두워졌다가 대기 시간이 지난 만큼 아래부터 다시 차오른다 */
let coolK = ''; function cool() {
  const l = C.formation(S.sq, S).map(f => f.r), k = l.map(r => r + S.sk[r].join('.')).join(), box = $('cool');
  if (k !== coolK) { coolK = k; box.innerHTML = l.map(r => `<span>${skSort(r).map(([{ id }]) => `<i role="button" tabindex="0" data-a="info" data-id="${id}" aria-label="${C.SKILL[id].n} 자세히"><img src="${sic(C.SKILL[id])}" alt=""><u></u></i>`).join('')}</span>`).join('') }
  l.forEach((r, n) => { const h = B.heroes.find(a => a.r === r), sp = box.children[n]; sp.classList.toggle('off', !h || !!h.dead); skSort(r).forEach(([{ id }], i) => { const left = h && h.cds[id] > 0 ? Math.min(1, h.cds[id] / (C.SKILL[id].cd * h.st.cdr)) : 0, e = sp.children[i], v = Math.round(left * 100) + '%'; if (e.lastChild.style.height !== v) e.lastChild.style.height = v; e.classList.toggle('rdy', !left) }) });
}
let teamK = ''; function team() {
  const l = C.formation(S.sq, S).map(f => f.r), k = l.map(r => r + C.lvOf(S, r) + '.' + C.lookOf(S, r)).join(); if (k !== teamK || !$('team').firstChild) { teamK = k; $('team').innerHTML = l.map(r => `<span><img src="${V ? V.face(r) : ''}" alt="${C.ROLE[r].name}"><b><em>Lv </em>${C.lvOf(S, r)}</b><u><i></i></u></span>`).join('') }
  if (tab === 'hero') document.querySelectorAll('#page [data-xp],#page [data-lv],#page [data-xt]').forEach(e => { const d = e.dataset; if (d.xp) e.style.width = xpc(d.xp) + '%'; else { const t = d.lv ? '' + C.lvOf(S, d.lv) : xpt(d.xt); if (e.textContent !== t) e.textContent = t } });
  $('team').querySelectorAll('i').forEach((e, i) => e.style.width = Math.min(100, S.hs[l[i]].exp / C.needExp(C.lvOf(S, l[i])) * 100) + '%');
}
const regroup = () => { swr = ''; B.squad(); save(); CL && CL.soon(1); draw(); hud() };
/* 새 동료가 합류하면 알린다. 자리가 비어 있으면 바로 함께 싸운다 */
/* 새 동료는 알림 창이 떠 있어도 빈자리가 있으면 바로 들어온다. 알림은 창이 닫힌 뒤 meet 가 한다 */
const joined = new Set();
function joinNow() { if (B.trial || S.sq.length >= C.SQUAD) return; const n = C.opened(S).filter(r => !S.met.includes(r) && !joined.has(r) && !S.sq.includes(r) && S.sq.length < C.SQUAD && C.setSquad(S, r)); if (n.length) { n.forEach(r => joined.add(r)); regroup() } }
function meet() {
  const n = C.opened(S).filter(r => !S.met.includes(r)); if (!n.length) return; S.met.push(...n); const inn = n.filter(r => S.sq.includes(r) || joined.has(r)); save(); draw();
  snd('join'); const full = inn.length < n.length;
  ask('새 동료 합류!', `<div class="meet">${n.map(r => `<figure><img src="${V ? V.face(r) : ''}" alt=""><figcaption><b>${C.ROLE[r].name}</b><p>${C.ROLE[r].pas}</p></figcaption></figure>`).join('')}</div><p>${full ? '스쿼드가 꽉 차 있어요. 스쿼드 탭에서 누구와 바꿀지 고를 수 있어요.' : '빈자리가 있어서 바로 스쿼드에 들어왔어요.'} 이제부터 전용 장비도 떨어져요.</p>`, full ? '스쿼드 짜기' : '좋아요', () => { if (full) ACTS.squad() }, full ? '나중에' : '');
}

/* 돌아왔을 때: 3분이 안 되면 한 줄로, 넘으면 얻은 것을 창으로 보여 준다 */
function away() {
  const r = C.offline(S, (Date.now() - S.t) / 1000, spd > 1 ? spd : undefined); S.t = Date.now(); if (!r) return; B.refresh(); dirty = true; save();
  const h = Math.floor(r.sec / 3600), m = Math.floor(r.sec / 60) % 60, tm = h ? `${h}시간${m ? ` ${m}분` : ''}` : m ? m + '분' : Math.floor(r.sec) + '초';
  if (r.sec < 180) { log(`<span class="up1">${tm} 동안 강화석 ${C.fmt(r.stones)}, 가루 ${C.fmt(r.dust)}${r.items ? `, 장비 ${r.items}개` : ''}</span>`, 5000); return }
  snd('reward'); const L = r.ups.filter(u => S.sq.includes(u.r)), K = r.kept.slice(0, 6), out = r.items - r.kept.length;
  ask(`${tm} 동안 사냥했어요`, `<ul class="gain"><li><small>잡은 괴물</small><b>${C.fmt(r.n)}</b></li><li><small>강화석</small><b>+${C.fmt(r.stones)}</b></li><li><small>마력 가루</small><b>+${C.fmt(r.dust)}</b></li></ul>
<ul class="gain two">${L.map(u => `<li><small>${C.ROLE[u.r].name}</small><b class="${u.to > u.from ? 'up1' : ''}">${u.to > u.from ? `Lv ${u.from} → ${u.to}` : u.pc < 1 ? '경험치 조금' : `경험치 +${u.pc}%`}</b></li>`).join('')}</ul>
<p class="gt">장비 ${r.items}개를 주웠어요${out > 0 ? `<br> ${out}개는 재료로 바꿨어요` : ''}</p>${K.length ? `<div class="got">${K.map(deco).join('')}${r.kept.length > 6 ? `<span>+${r.kept.length - 6}</span>` : ''}</div>` : ''}${r.sp > 1 || r.sec > 3600 ? `<p class="tip">${r.sp > 1 ? `${r.sec > 3600 ? '첫 1시간은 ' : ''}${r.sp}배속으로 모았어요` : ''}${r.sp > 1 && r.sec > 3600 ? '<br>' : ''}${r.sec > 3600 ? '1시간 뒤로는 1배의 절반이에요' : ''}</p>` : ''}`, '받기', () => { }, '');
}
function begin(s) { S = s; joined.clear(); B0 = null; $('quit').hidden = true; B = new C.Battle(S); if (V) V.S = S; cur = 0; fsel = 0; logT = 0; swap = ''; info = ''; mapS = 0; news = false; tow = ''; nv = ''; gv = ''; swr = ''; if (!C.isOpen(S, who)) who = 'tank'; tabs(); log(S.set.gear ? '사냥 시작! 좋은 장비는 알아서 껴요' : '사냥 시작! 장비가 나오면 자동 장착을 눌러요', 5000); sheet(); draw(); hud() }

const fit = () => { if (Mini.win) return; const r = $('battle').getBoundingClientRect(); if (V && r.width > 10 && r.height > 10) { V.size(r.width, r.height); V.top = $('hud').getBoundingClientRect().bottom - r.top + 3 } };
let last = 0, acc = 0, err = 0;
let turn = 0; const next = () => { const n = ++turn; (Mini.win || window).requestAnimationFrame(() => { if (n === turn) frame() }) }; // 작은 창이 떠 있으면 그 창의 박자로 돈다(원래 창은 가려지면 멈추므로)
let spd = 1, tapN = 0, tapT = 0; const setSpd = d => { spd = d === 2 ? 8 : 1; $('spd').hidden = !d; $('spd').setAttribute('aria-pressed', d === 2); try { d ? localStorage.setItem(KEY + '-spd', d) : localStorage.removeItem(KEY + '-spd') } catch (e) { } };
try { setSpd(+localStorage.getItem(KEY + '-spd') || 0) } catch (e) { }
document.querySelector('#hud .res').addEventListener('click', () => { const t = performance.now(); tapN = t - tapT < 600 ? tapN + 1 : 1; tapT = t; if (tapN > 3) { tapN = 0; setSpd($('spd').hidden ? 2 : 0) } });
function frame() {
  next(); const t = performance.now(); let dt = Math.min(.1, (t - last) / 1000 || 0); last = t; if (V && V.stop > 0) { V.stop -= dt; dt *= .08 } dt *= spd > 1 ? spd : C.speedOf(S);
  if (halt) dt = 0; acc += dt; while (acc >= 1 / 60) { B.update(1 / 60); acc -= 1 / 60; if (B.done) { endTrial(); break } } const ev = B.ev.splice(0); if (V) V.top0 = V.top0 || V.top;
  try { ev.forEach(e => { on(e); if (V) { if (!V.units.size) V.sync(B); V.event(e, B) } }); if (V) { const k = V.top; if (!Mini.win && $('banner').classList.contains('on')) V.top = k + ( $('banner').offsetHeight + 12); V.render(B, dt); V.top = k; Mini.draw($('gl'), $('ov'), V.cw, V.ch) } } catch (x) { if (err++ < 3) console.error(x) }
  if (t - hudT > 200) { hudT = t; hud(); if (Mini.win) { SD.feed(); Mini.hud($('stage').textContent, nowTxt(), $('team').innerHTML, halt ? $('lock').querySelector('h2')?.textContent || '잠시 멈췄어요' : !$('modal').hidden ? '원래 창에서 확인할 것이 있어요' : '') } if (dirty && !held && !busy && !cur && (tab === 'gear' || tab === 'forge' || tab === 'skill' && !swap) && $('modal').hidden) draw() }
}
S = read(); if (!SD.had && !S.set.snd) SD.change('on', 0); B = new C.Battle(S); SD.music(S.stage, false);
try { V = new View($('gl'), $('ov'), S); new ResizeObserver(fit).observe($('battle')); fit() } catch (e) { V = null; console.error(e); $('banner').textContent = '3D 화면을 켤 수 없어요. 사냥은 계속됩니다'; $('banner').classList.add('on') }
/* PC 작은 창 */
{ const m = on => { $('battle').classList.toggle('away', on); $('mini').textContent = on ? '작은 창 닫기' : '작은 창'; dirty = true };
  Mini.init({ size: (w, h) => { if (V) { V.size(w, h); V.top = 36 } }, open: () => { m(true); next() }, close: () => { m(false); fit(); last = performance.now(); next() }, fail: () => ask('작은 창을 열지 못했어요', '브라우저가 작은 창을 막았어요. 버튼을 다시 한 번 눌러 주세요.', '확인', () => { }, '') }); $('mini').hidden = !Mini.can || !V }
const bootT = S.t; { const t = S.t; begin(S); S.t = t; away() } setInterval(save, 5000); next(); newsDot(); try { const k = KEY + '-ver', o = localStorage.getItem(k); if (o !== PV) { localStorage.setItem(k, PV); if (o) log(`<span class="up1">${PV} 버전으로 업데이트했어요. 바뀐 점은 설정 탭에 있어요</span>`, 9000) } } catch (e) { }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('modal').hidden && (info || cur || mapS || news)) ACTS.close(); else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button]')) { e.preventDefault(); e.target.click() } });
let hid = 0; document.addEventListener('visibilitychange', () => { if (asleep()) { save(); hid = Date.now(); if (CL) CL.hide() } else if (hid) { const t = hid; hid = 0; last = performance.now(); if (!halt) away(); if (CL) CL.show(t) } }); addEventListener('pagehide', save);
/* 클로드의 게임에서 '앱으로 가져가기'를 누르면 주소 끝에 저장 코드가 붙어 온다 */
{ const m = /^#save=(.+)$/.exec(location.hash); if (m) bring = () => { history.replaceState(null, '', location.pathname); let n = null; try { n = C.decode(decodeURIComponent(m[1])) } catch (e) { } if (n) ask('하던 저장을 가져올까요?', `가져올 저장: ${sumUp(n)}<br>지금 여기 저장: ${sumUp(S)}<br><br>지금 여기 저장은 하나 남겨 둬요.`, '가져오기', () => { backup(JSON.stringify(S)); n.t = Date.now(); begin(n); save(); if (CL) CL.now() }); else ask('가져오지 못했어요', '저장 코드에 빠진 글자가 있어요. 설정 탭에서 코드를 직접 붙여 넣어 주세요.', '확인', () => { }, '') } }
/* 로그인해 둔 기기는 내 저장을 불러온 뒤 시작한다. 6초 안에 안 되면 이 기기의 저장으로 시작 */
if (CL) { if (CL.known()) { lockUI('저장을 불러오는 중', '잠시만 기다려 주세요.', ''); booting = true; setTimeout(() => { if (booting) cloudH.unlock() }, 6000) } CL.init(cloudH, bootT) } else if (bring) cloudH.unlock();
window.__game = { get S() { return S }, get B() { return B }, get V() { return V }, begin, draw };
if (APP && MOB && !solo() && !guided()) guide();
})();
