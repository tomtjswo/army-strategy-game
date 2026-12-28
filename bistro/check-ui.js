/* 화면 점검. 쓰는 법: 저장소 맨 위에서 python3 -m http.server 8123 을 켜고 node bistro/check-ui.js [그림 저장 폴더]
   폰, 가로 폰, 태블릿, PC 크기로 주요 화면을 모두 열어 글씨 겹침, 잘림, 화면 밖, 흐린 글씨, 작은 글씨, 작은 버튼을 찾는다 */
const { chromium } = require('playwright'), out = process.argv[2], URL = process.env.URL || 'http://localhost:8123/bistro/';
const SIZES = [['작은폰', 320, 568, 1], ['폰', 390, 844, 1], ['아이폰17', 402, 874, 1], ['큰폰', 430, 932, 1], ['가로폰', 844, 390, 1], ['태블릿', 820, 1180, 1], ['노트북', 1280, 720, 0], ['PC', 1920, 1080, 0]];
const audit = () => {
  const bad = [], W = innerWidth, H = innerHeight, T = [], rgb = c => (c.match(/[\d.]+/g) || []).map(Number), nm = e => (e.id ? '#' + e.id : '') + '.' + e.className + ' "' + e.textContent.trim().slice(0, 18) + '"';
  const lum = c => { const f = c.slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2] };
  if (document.documentElement.scrollWidth > W + 1) bad.push('가로로 넘침');
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while (n = walk.nextNode()) {
    const e = n.parentElement; if (!n.data.trim() || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || ['SCRIPT', 'STYLE'].includes(e.tagName)) continue;
    const cs = getComputedStyle(e), g = document.createRange(); g.selectNodeContents(n);
    let c = { l: 0, t: 0, r: W, b: H }, scroll = false, fade = 1; for (let p = e; p && p !== document.body; p = p.parentElement) { const q = getComputedStyle(p), r = p.getBoundingClientRect(); fade *= +q.opacity; if (q.overflowX !== 'visible' || q.overflowY !== 'visible') { if (/auto|scroll/.test(q.overflowX + q.overflowY)) scroll = true; c = { l: Math.max(c.l, r.left), t: Math.max(c.t, r.top), r: Math.min(c.r, r.right), b: Math.min(c.b, r.bottom) } } }
    if (fade < .5) continue; const all = [...g.getClientRects()].filter(r => r.width > 1); let seen = 0;
    for (const r of all) {
      if (!scroll && !e.closest('#bub') && (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1)) bad.push('화면 밖 ' + nm(e));
      const v = { l: Math.max(r.left, c.l), t: Math.max(r.top, c.t), r: Math.min(r.right, c.r), b: Math.min(r.bottom, c.b), e }; if (v.r - v.l < 3 || v.b - v.t < 5) continue;
      const hit = k => document.elementFromPoint(v.l + (v.r - v.l) * k, (v.t + v.b) / 2), off = q => q && !q.contains(e) && !e.contains(q), top = [hit(.5), hit(.04), hit(.96)].find(off); if (top && !top.contains(e) && !e.contains(top) && getComputedStyle(e).pointerEvents !== 'none') { const m = e.closest('#bub') || top.closest('#modal,#coach'); if (!m && !scroll) bad.push('가려짐 ' + nm(e) + ' ← ' + nm(top)); continue }
      if (document.elementFromPoint(W / 2, H - 2)?.closest('#modal') && !e.closest('#modal')) continue; seen = 1; T.push(v);
    }
    if (!seen) continue; if (parseFloat(cs.fontSize) < 13) bad.push(`작은 글씨 ${cs.fontSize} ` + nm(e));
    for (let p = e; p && p !== document.body; p = p.parentElement) if (p.id !== 'bub' && getComputedStyle(p).overflowX === 'hidden' && p.scrollWidth > p.clientWidth + 1) { bad.push('글씨 잘림 ' + nm(p)); break }
    let bg = null; for (let p = e; p; p = p.parentElement) { const q = getComputedStyle(p), b = rgb(q.backgroundColor); if (q.backgroundImage !== 'none') break; if (b.length === 3 || b[3] > .8) { bg = b; break } }
    if (bg && !e.closest(':disabled') && !e.matches('.pop')) // 돈과 별점 글씨는 테두리가 있어서 뺀다
      { const a = lum(rgb(cs.color)), b = lum(bg), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); if (k < 3) bad.push(`흐린 글씨 ${k.toFixed(1)} ` + nm(e)) }
  }
  for (let i = 0; i < T.length; i++) for (let j = 0; j < i; j++) { const a = T[i], b = T[j]; if (a.e === b.e || !!a.e.closest('#coach') !== !!b.e.closest('#coach') || a.e.closest('#bub') || b.e.closest('#bub')) continue; const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (w > 2 && h > 5) bad.push('글씨 겹침 ' + nm(a.e) + ' / ' + nm(b.e)) }
  const P = ['hud', 'ord', 'goal', 'cheer', 'work', 'prep', 'view3', 'coach'].map(i => document.getElementById(i)).filter(e => e && e.checkVisibility() && e.offsetHeight).map(e => [e.id, e.getBoundingClientRect()]);
  for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) { const [x, a] = P[i], [y, b] = P[j]; if (x === 'coach') continue; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) bad.push(`칸 겹침 ${x} / ${y}`) }
  for (const e of document.querySelectorAll('button')) if (e.checkVisibility() && e.offsetWidth && !e.closest('#bub,#g1') && (e.offsetHeight < 34 || e.offsetWidth < 34)) bad.push(`작은 버튼 ${e.offsetWidth}x${e.offsetHeight} ` + nm(e));
  return [...new Set(bad)];
};
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), pick = process.env.ONLY; let total = 0;
  const one = async ([name, w, h, touch]) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch })).newPage(), wait = t => p.waitForTimeout(t); p.setDefaultTimeout(15000); p.on('pageerror', e => { total++; console.log(name, '오류', e.message) });
    const see = async t => { await wait(260); const r = await p.evaluate(audit); total += r.length; for (const x of r) console.log(`${name} ${t}: ${x}`); if (out) await p.evaluate(() => BISTRO.view.draw()), await p.screenshot({ path: `${out}/U-${name}-${t}.png` }) };
    const end = () => p.evaluate(() => { const d = BISTRO.day; let g = 0; while (!d.over && g++ < 16000) d.step(1 / 20); d.ev = [{ t: 'over' }] });
    const tabs = async t => { for (const [g, k] of [['shop', 'shop'], ['shop', 'cook'], ['shop', 'style'], ['menu', 'menu'], ['crew', 'crew'], ['crew', 'me'], ['log', 'log'], ['log', 'met'], ['log', 'ach']]) { await p.click(`[data-g=${g}]`); if (await p.isVisible(`[data-t=${k}]`)) await p.click(`[data-t=${k}]`); await see(`${t}-${k}`); if (await p.evaluate(() => { const e = document.querySelector('#page'); if (e.scrollHeight < e.clientHeight + 40) return 0; e.scrollTop = e.scrollHeight; return 1 })) await see(`${t}-${k}-아래`); if (await p.evaluate(() => { const b = [...document.querySelectorAll('#page .nm')].pop(); if (!b) return 0; b.click(); b.closest('.pr').scrollIntoView({ block: 'center' }); return 1 })) await see(`${t}-${k}-펼침`) } };
    const coach = async t => { for (let i = 0; i < 9 && await p.isVisible('#coach'); i++) { await see(`${t}${i + 1}`); await p.click('#tn'); await wait(120) } };
    await p.goto(URL); await wait(1200); await p.evaluate(() => { const v = BISTRO.view; v.draw = v.render; v.render = () => {} }); // 3D는 사진 찍을 때만 그려서 빨리 끝낸다
    await see('메인'); await p.click('#tgo'); await see('이름'); await p.click('#cp'); await see('첫안내'); await p.click('#next'); await see('장사시작');
    const on = await p.evaluate(() => { const v = BISTRO.view; return BISTRO.day.actors.map(a => v.toScreen(a.x, .6, a.z)).every(q => q[0] > 20 && q[0] < innerWidth - 20 && q[1] > 60 && q[1] < innerHeight - 60) }); if (!on) { total++; console.log(name, '시작할 때 사장이나 매니저가 화면 밖') }
    await p.evaluate(() => { for (let i = 0; i < 1100; i++) BISTRO.day.step(1 / 20) }); await see('장사중'); await end(); await see('정산'); await p.click('#next'); await wait(200); await coach('길잡이'); await tabs('잠김');
    await p.click('#open'); await p.evaluate(() => { BISTRO.s.cnt.served = 140 }); await end(); await see('정산열림'); await p.click('#next'); await wait(200); await coach('열림길잡이'); await tabs('열림');
    await p.evaluate(() => { const s = BISTRO.s; s.lv = 4; s.tables = 10; s.day = 23; s.money = 12345678; s.up.fast = 2; s.up.togo = 3; s.sp = 'ramen'; for (const k in s.st) s.st[k] = 2; for (const k in SIM.DISH) s.menu[k] = 3; while (s.staff.length < 6) s.staff.push(SIM.mkCand(s)); BISTRO.rebuild() }); await tabs('큰가게'); await p.click('#open'); await p.evaluate(() => { for (let i = 0; i < 2200; i++) BISTRO.day.step(1 / 20) }); await see('큰가게-장사중');
    await p.evaluate(() => { const d = BISTRO.day; for (const a of d.actors) if (!a.boss) { a.think = 1e9; } for (let i = 0; i < 900; i++) { for (const a of d.actors) if (!a.boss && !a.job) a.daze = 9; d.step(1 / 20) } d.mess = true; d.ev.length = 0; for (let i = 0; i < 4; i++) d.step(1 / 20); d.ev.length = 0 }); await see('할일많음'); await p.evaluate(() => { const o = [...document.querySelectorAll('#bub .act:not(.off)')].map(e => e.getBoundingClientRect()); let n = 0; for (let i = 0; i < o.length; i++) for (let j = 0; j < i; j++) if (Math.min(o[i].right, o[j].right) - Math.max(o[i].left, o[j].left) > 12 && Math.min(o[i].bottom, o[j].bottom) - Math.max(o[i].top, o[j].top) > 12) n++; return n }).then(n => { if (n) { total++; console.log(name, '할 일 말풍선끼리 겹침', n) } });
    await p.click('#gear'); await see('메뉴창'); await p.click('#m3'); await see('하는법'); await p.click('#next'); await p.click('#m2'); await see('설정'); if (await p.isVisible('#s-pat')) { await p.click('#s-pat'); await p.waitForTimeout(300); await see('패치') } await p.close();
  };
  const L = SIZES.filter(x => !pick || pick.split(',').includes(x[0])); await Promise.all(L.map(x => one(x).catch(e => { total++; console.log(x[0], '실패', e.message.slice(0, 300)) }))); await b.close(); console.log(total ? `문제 ${total}개` : '문제 없음', L.map(x => x[0]).join()); process.exit(total ? 1 : 0);
})();
