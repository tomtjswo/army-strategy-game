// 여러 크기에서 화면을 찍고 잘림, 넘침, 오류를 찾는다: node tactics/check-ui.js 그림폴더
'use strict';
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const out = process.argv[2] || '/tmp/tactics-ui', file = 'file://' + path.resolve(__dirname, 'index.html'); fs.mkdirSync(out, { recursive: true });
const SIZES = { small: [320, 568], phone: [390, 844], land: [844, 390], pane: [700, 800], pc: [1366, 768] };
(async () => {
  const br = await chromium.launch(); let bad = 0;
  await Promise.all(Object.entries(SIZES).map(async ([name, [width, height]]) => {
    const p = await br.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }); await p.route(/^https/, r => r.abort());
    const fail = s => { bad++; console.log(name, s); }; p.on('pageerror', e => fail('오류 ' + e.stack));
    const shot = async tag => {
      const r = await p.evaluate(() => {
        const o = []; if (document.documentElement.scrollWidth > innerWidth) o.push('가로 넘침');
        const root = !document.getElementById('pop').hidden ? '#pop' : !document.getElementById('ov').hidden ? '#ov' : '#app';
        for (const e of document.querySelectorAll(`${root} button,${root} p,${root} h1,${root} h2,${root} h3,#line,#goal,#where`)) { const b = e.getBoundingClientRect(); if (!b.width || !e.closest(root)) continue; if (b.right > innerWidth + 1 || b.left < -1) o.push('옆으로 나감: ' + e.textContent.slice(0, 20)); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) o.push('글씨 넘침: ' + e.textContent.slice(0, 20)); if (e.scrollHeight > e.clientHeight + 2 && e.clientHeight) o.push('글씨 잘림: ' + e.textContent.slice(0, 30)); if (root === '#app' && b.bottom > innerHeight + 1) o.push('아래로 나감: ' + e.textContent.slice(0, 20)); }
        return [...new Set(o)];
      }); r.forEach(x => fail(tag + ' ' + x)); await p.screenshot({ path: `${out}/${name}-${tag}.png` });
    };
    const ready = () => p.waitForFunction(() => !busy, null, { timeout: 30000 });
    const tap = (x, y) => p.evaluate(([x, y]) => { const r = cv.getBoundingClientRect(); return [r.left + (x + .5) * cell, r.top + (y + .5 + PAD) * cell]; }, [x, y]).then(q => p.mouse.click(...q));
    await p.goto(file); await shot('01title');
    await p.click('[data-a=help]'); await shot('02help'); await p.keyboard.press('Escape');
    await p.click('[data-a=new]'); for (const t of ['shield', 'cannon', 'archer']) await p.click(`[data-t=${t}]`); await shot('03squad');
    await p.evaluate(() => { Math.random = () => .4321; }); await p.click('[data-a=go]'); await shot('04route');
    await p.click('[data-i="0"]'); await shot('05deploy'); await p.click('[data-f=go]'); await ready(); await shot('06battle');
    // 진짜로 눌러서 이동, 행동, 물리기, 턴 끝내기, 이어 하기를 확인
    for (let y = 0; y < 8; y++) for (let x = 0; x < 7; x++) { const me = await p.evaluate(([x, y]) => { const o = at(B, x, y); return o && o.side === 'a'; }, [x, y]); if (!me) await tap(x, y); } // 모든 칸의 설명
    await p.click('#squad button'); await shot('07select');
    const to = await p.evaluate(() => { const u = B.es.find(e => e.id === sel); return reach(B, u, moveOf(B, u)).find(q => q.x !== u.x || q.y !== u.y); });
    await tap(to.x, to.y); await ready(); if (!await p.evaluate(() => B.es.find(e => e.id === sel).moved)) fail('이동이 안 됨');
    await p.click('[data-k=undo]'); await ready(); if (await p.evaluate(() => B.es.find(e => e.id === sel).moved)) fail('물리기가 안 됨');
    await p.click('[data-k="1"]'); await shot('08aim');
    const me = await p.evaluate(() => aim); if (!me) fail('미리보기가 없음'); else { await tap(me.x, me.y); await ready(); if (await p.evaluate(() => B.es.find(e => e.type === 'shield').sk) !== 0) fail('기술이 안 나감'); }
    await p.click('[data-f=end]'); await p.click('[data-f=end]'); await ready(); await shot('09turn2');
    const before = await p.evaluate(() => JSON.stringify(run.battle.es)); await p.reload(); await p.click('[data-a=old]'); if (await p.evaluate(() => JSON.stringify(run.battle.es)) !== before) fail('이어 하기가 다름');
    await p.click('#menuB'); await shot('10menu'); await p.keyboard.press('Escape');
    // 뒤 판과 나머지 화면은 상태를 만들어 본다
    await p.evaluate(() => { B.es.filter(e => e.side === 'e').forEach(e => die(B, e)); B.turn = B.turns; B.spawns = []; settle(B); flush(); }); await p.waitForFunction(() => run.screen === 'aug'); await shot('11aug');
    await p.click('[data-g]'); await shot('12camp');
    await p.evaluate(() => { run.team.pop(); run.picks = 2; screen(); }); await shot('13recruit');
    await p.click('[data-k=max]'); await p.click('[data-t]'); await shot('14route2');
    for (const st of [7, 8]) { await p.evaluate(st => { run.stage = st; run.augs = Object.keys(AUGS).slice(0, 4); makeRoutes(run); screen(); }, st); await shot(st + 'route'); await p.click('[data-i="0"]'); await p.click('[data-f=go]'); await ready(); await shot(st + 'battle'); await p.evaluate(() => { const e = B.es.filter(e => e.side === 'e').pop(); tap(e.x, e.y); }); await shot(st + 'foe'); if (st === 7) { await p.evaluate(() => { run.battle = null; B = null; run.screen = 'route'; }); } }
    await p.evaluate(() => { B.fire = 0; settle(B); flush(); }); await p.waitForSelector('#scene'); await shot('20over'); if (await p.evaluate(() => localStorage.getItem('beacon-run'))) fail('졌는데 저장이 남음');
    await p.evaluate(() => { run = newRun(1, ['spear', 'hook', 'mage']); run.stage = 8; run.screen = 'clear'; run.augs = ['crush', 'first', 'wind', 'guts']; screen(); }); await shot('21clear'); await p.close();
  }));
  await br.close(); console.log(bad ? bad + '개 문제' : '문제 없음'); process.exit(bad ? 1 : 0);
})();
