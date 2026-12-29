/* 소리. 파일 없이 그때그때 만든다. 효과음과 배경음악은 크기를 따로 조절한다 */
window.SFX = (() => {
  // 소리 하나하나의 악보. K는 소리 낼 곳({c: 오디오, o: 나가는 길, t: 시작 시각})
  const tone = (K, f, t, d, v = .3, type = 'sine', to) => { const o = K.c.createOscillator(), g = K.c.createGain(), s = K.t + t; o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v * (K.g || 1), s + .006); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(g).connect(K.o); o.start(s); o.stop(s + d + .02) };
  const hiss = (K, t, d, v, f, q = 1) => { const n = Math.ceil(K.c.sampleRate * d), b = K.c.createBuffer(1, n, K.c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.min(1, i / 200) * (1 - i / n) ** 1.5; const s = K.c.createBufferSource(), w = K.c.createBiquadFilter(), g = K.c.createGain(); s.buffer = b; w.type = 'bandpass'; w.frequency.value = f; w.Q.value = q; g.gain.value = v * (K.g || 1); s.connect(w).connect(g).connect(K.o); s.start(K.t + t) };
  const S = {
    tap: K => tone(K, 620, 0, .09, .26, 'triangle'), no: K => { tone(K, 220, 0, .1, .16, 'square'); tone(K, 185, .09, .14, .16, 'square') },
    bell: K => { tone(K, 1180, 0, .35, .2); tone(K, 1570, .1, .45, .2) }, order: K => { tone(K, 740, 0, .1, .22, 'triangle'); tone(K, 988, .08, .14, .22, 'triangle') },
    ding: K => { tone(K, 1760, 0, .6, .24); tone(K, 2640, 0, .35, .08) }, ready: K => { tone(K, 1320, 0, .2, .16); hiss(K, 0, .05, .3, 2500) }, serve: K => { tone(K, 660, 0, .1, .22, 'triangle'); tone(K, 880, .07, .16, .22, 'triangle') },
    sizzle: K => hiss(K, 0, .8, .7, 4200, .7), wipe: K => { hiss(K, 0, .16, .7, 1900); hiss(K, .18, .18, .7, 2500) }, burn: K => { tone(K, 300, 0, .45, .2, 'sawtooth', 110); hiss(K, 0, .5, .6, 900) },
    pay: K => { tone(K, 988, 0, .09, .13, 'square'); tone(K, 1319, .08, .32, .12, 'square') }, mad: K => tone(K, 260, 0, .38, .32, 'triangle', 150), rude: K => { tone(K, 196, 0, .16, .2, 'sawtooth', 150); tone(K, 233, .18, .3, .2, 'sawtooth', 140) },
    crash: K => { hiss(K, 0, .25, .9, 5200, .8); [2100, 2900, 3700].forEach((f, i) => tone(K, f, .02 + i * .05, .16, .1, 'triangle')) }, spill: K => { tone(K, 150, 0, .2, .34, 'triangle', 70); hiss(K, .05, .45, .8, 700) },
    buy: K => [523, 659, 784].forEach((f, i) => tone(K, f, i * .07, .22, .26, 'triangle')), open: K => [392, 523, 659, 784].forEach((f, i) => tone(K, f, i * .1, .32, .26, 'triangle')), cheer: K => { [523, 659, 784, 1047].forEach((f, i) => tone(K, f, i * .06, .25, .2, 'triangle')); hiss(K, .1, .5, .35, 3000, .5) }, win: K => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(K, f, i * .11, .3, .24, 'triangle')),
    car: K => { for (let i = 0; i < 5; i++) hiss(K, i * .42, .46, .35, 260 + i * 40, .7); tone(K, 520, .1, .12, .16, 'square', 520); tone(K, 520, .3, .16, .16, 'square', 520) }, tab: K => tone(K, 880, 0, .05, .2, 'triangle', 1040), chop: K => [0, .13, .26, .39].forEach(t => { hiss(K, t, .035, .8, 1700, 1.4); tone(K, 210, t, .05, .3, 'triangle', 130) }), water: K => { hiss(K, 0, .55, .5, 1500, .5); [900, 1180, 1020].forEach((f, i) => tone(K, f, .08 + i * .12, .07, .08, 'sine', f * 1.5)) },
    fetch: K => { tone(K, 165, 0, .07, .3, 'triangle', 110); hiss(K, .04, .09, .4, 3200) }, flip: K => { tone(K, 420, 0, .12, .2, 'triangle', 900); hiss(K, .12, .3, .5, 4600, .7) }, write: K => [0, .09, .19].forEach(t => hiss(K, t, .06, .5, 5200, 1.6)), scrub: K => [0, .16, .32].forEach(t => hiss(K, t, .11, .6, 2300, 1.1)),
    talk: K => [262, 330, 294, 349].forEach((f, i) => tone(K, f, i * .1, .09, .25, 'triangle', f * 1.12)), boil: K => [0, .09, .21, .3, .43].forEach((t, i) => tone(K, 260 + i * 37 % 120, t, .07, .2, 'sine', 520 + i * 60)), grill: K => hiss(K, 0, .9, .4, 5600, .6),
    tick: K => { tone(K, 1500, 0, .06, .2, 'square'); tone(K, 1500, .13, .06, .2, 'square') }, five: K => [1047, 1319, 1568, 2093].forEach((f, i) => tone(K, f, i * .06, .3, .16)), calm: K => { tone(K, 523, 0, .2, .22); tone(K, 659, .13, .3, .22) }, scold: K => { tone(K, 392, 0, .1, .22, 'square'); tone(K, 294, .12, .22, .22, 'square') },
    yawn: K => tone(K, 330, 0, .7, .25, 'triangle', 175), phone: K => [0, .28].forEach(t => [0, 1, 2, 3].forEach(i => tone(K, i % 2 ? 1175 : 1397, t + i * .05, .05, .2, 'triangle'))), close: K => [784, 659, 523].forEach((f, i) => tone(K, f, i * .22, .5, .2)), coins: K => [0, .07, .15, .22, .3].forEach((t, i) => tone(K, 1700 + i * 170, t, .12, .13, 'triangle')), hire: K => [523, 698, 880].forEach((f, i) => tone(K, f, i * .09, .2, .24, 'triangle')), unlock: K => [523, 784, 659, 1047, 1319].forEach((f, i) => tone(K, f, i * .1, .35, .22, 'triangle')), goal: K => [784, 988, 1175].forEach((f, i) => tone(K, f, i * .08, .28, .2)),
  };
  // 녹음해서 잰 크기로 맞춘 값. 작은 소리는 키우고 튀는 소리는 줄인다
  const G = { tap: 3.5, no: 2, bell: 1.7, order: 1.7, ding: 3, ready: 3.8, serve: 1.8, sizzle: .55, wipe: .6, burn: 1.7, pay: 2.8, mad: 3.2, rude: 1.9, crash: .85, spill: 1.6, buy: 1.6, open: 1.5, cheer: 1.2, win: 1.6, tab: 3, chop: .6, water: .7, fetch: 1.4, flip: .7, write: .6, scrub: .7, boil: .8, grill: .4, tick: 1.5, five: 1.6, calm: 1.4, scold: 1.5, yawn: 2.8, phone: 1.7, close: 1.6, coins: 2.4, hire: 1.4, unlock: 1.5, goal: 1.5 }, BG = 2.8;
  const NAME = { tap: '누르기', car: '자동차', bell: '손님 입장', order: '주문', sizzle: '지글지글', ding: '다 익음', ready: '완성', serve: '서빙', wipe: '청소', pay: '계산', burn: '탔어요', mad: '화난 손님', rude: '진상', crash: '접시 깨짐', spill: '쓰레기통', buy: '구매', open: '개점', cheer: '힘내자', win: '업적', no: '안 돼요', tab: '화면 넘기기', chop: '썰기', water: '물소리', fetch: '재료 꺼내기', flip: '뒤집기', write: '받아 적기', scrub: '문질러 닦기', talk: '설득', boil: '보글보글', grill: '굽는 소리', tick: '타기 직전', five: '별 다섯 개', calm: '달래기', scold: '혼내기', yawn: '쉬러 가요', phone: '포장 주문', close: '마감', coins: '정산', hire: '알바 뽑기', unlock: '새로 열림', goal: '목표 달성' };
  const GAP = { chop: 700, water: 900, fetch: 450, boil: 1500, grill: 1500, tick: 900, scrub: 600, write: 400, sizzle: 500 }; // 여럿이 한꺼번에 일해도 시끄럽지 않게 띄운다

  /* 배경음악: 화음 여덟 마디를 실로폰, 베이스, 가락으로 돌린다 */
  const hz = n => 440 * 2 ** ((n - 69) / 12), C = { C: [60, 64, 67], F: [60, 65, 69], G: [59, 62, 67], Am: [60, 64, 69], Dm: [62, 65, 69], Em: [59, 64, 67], Bb: [62, 65, 70] };
  const TUNE = {
    calm: { bpm: 84, ch: ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G'], lead: [76, 0, 0, 74, 72, 0, 0, 0, 72, 0, 74, 0, 76, 0, 0, 0, 77, 0, 0, 76, 74, 0, 72, 0, 74, 0, 0, 0, 0, 0, 0, 0, 79, 0, 0, 76, 72, 0, 0, 0, 71, 0, 74, 0, 76, 0, 0, 0, 77, 0, 76, 0, 74, 0, 72, 0, 74, 0, 71, 0, 67, 0, 0, 0], arp: [0, 1, 2, 1], hat: 0 },
    day: { bpm: 112, ch: ['C', 'F', 'G', 'C', 'Am', 'Dm', 'G', 'C'], lead: [79, 0, 76, 0, 72, 0, 76, 0, 77, 0, 77, 81, 0, 77, 0, 0, 79, 0, 74, 0, 71, 0, 74, 0, 76, 0, 0, 72, 0, 0, 0, 0, 76, 0, 76, 72, 0, 69, 0, 72, 74, 0, 77, 0, 74, 0, 69, 0, 71, 0, 74, 0, 79, 0, 77, 74, 72, 0, 0, 72, 72, 0, 0, 0], arp: [0, 2, 1, 2], hat: 1 },
    rush: { bpm: 136, ch: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'G'], lead: [81, 0, 81, 0, 79, 76, 0, 0, 77, 0, 77, 0, 76, 72, 0, 0, 79, 0, 76, 0, 72, 0, 76, 79, 79, 0, 77, 74, 0, 71, 74, 0, 81, 0, 84, 0, 81, 79, 76, 0, 77, 0, 81, 0, 77, 76, 72, 0, 74, 0, 77, 0, 81, 0, 77, 0, 79, 0, 77, 0, 74, 0, 71, 0], arp: [0, 1, 2, 1], hat: 2 },
  };
  function beat(K, u, i, e) { // 8분음표 한 칸
    const ch = C[u.ch[(i >> 3) % 8]], l = u.lead[i % 64]; tone(K, hz(ch[u.arp[i % 4]]), 0, e * 1.8, .1, 'triangle'); if (i % 4 === 0) tone(K, hz(ch[0] - 24 + (i % 8 ? 7 : 0)), 0, e * 3, .2, 'triangle'); if (l) { tone(K, hz(l), 0, e * 2.4, .15); tone(K, hz(l + 12), 0, e * .8, .035) } if (u.hat && (i % 2 || u.hat > 1)) hiss(K, 0, .04, .14, 7000);
  }
  // 아이폰은 옆의 무음 스위치가 켜져 있으면 게임 소리를 막는다. 음악 앱처럼 나오게 한다
  let born = 0, still = 0, clock = -1, late = null, hush = null;
  function loud() {
    if (navigator.audioSession) { try { navigator.audioSession.type = 'playback' } catch (e) {} return }
    if (hush || !(/iP(hone|ad|od)/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)) return;
    const n = 4000, d = new DataView(new ArrayBuffer(44 + n)), w = (o, t) => [...t].forEach((x, i) => d.setUint8(o + i, x.charCodeAt(0))); w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); for (let i = 0; i < n; i++) d.setUint8(44 + i, 128);
    hush = new Audio(URL.createObjectURL(new Blob([d.buffer], { type: 'audio/wav' }))); hush.loop = true; hush.setAttribute('playsinline', '');
  }
  // 게임을 안 볼 때는 소리 장치를 아예 재운다. 숨김 신호가 안 오는 기기도 있어서, 화면이 더 안 그려지면 안 보는 것으로 친다
  let away = document.hidden ? 'hide' : '', seen = performance.now(), miss = 0;
  function nap(why) { away = away || why; if (hush) hush.pause(); if (c && c.state === 'running') c.suspend()?.catch?.(() => {}) }
  function rise() { away = ''; miss = 0; seen = born = performance.now(); still = 0; if (hush && hush.paused) hush.play().catch(() => {}); if (c && c.state !== 'closed') c.resume()?.catch?.(() => {}) }
  (function look() { seen = performance.now(); miss = 0; if (away === 'still' && !document.hidden) rise(); requestAnimationFrame(look) })();
  let c, fx, bg, timer, song = null, pos = 0, next = 0, vol = { sfx: .7, bgm: .4 }; const last = {}, curve = v => v * v * 1.1, soft = v => v ** 1.4 * .5; // 음악은 끝까지 올려도 찢어지지 않게
  function wire(ctx) { const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .15; lim.connect(ctx.destination); const a = ctx.createGain(), b = ctx.createGain(); a.gain.value = curve(vol.sfx); b.gain.value = soft(vol.bgm); a.connect(lim); b.connect(lim); return [a, b] }
  function pump() { if (!away && performance.now() - seen > 3000 && ++miss > 2) nap('still'); if (away) { if (c && c.state === 'running') nap(away); return } if (c && c.state === 'running' && !document.hidden) { still = c.currentTime === clock ? still + 1 : 0; clock = c.currentTime } if (!c || c.state !== 'running' || !song || document.hidden || !vol.bgm) { if (c) next = c.currentTime + .1; return } const u = TUNE[song], e = 30 / u.bpm; if (next < c.currentTime) next = c.currentTime + .05; while (next < c.currentTime + .35) { beat({ c, o: bg, t: next, g: BG }, u, pos++, e); next += e } }
  return {
    NAME, names: Object.keys(S), tunes: Object.keys(TUNE),
    // 폰은 손가락을 떼거나 눌렀을 때만 소리를 켜게 해 준다. 막힌 채로 만들어진 것은 되살아나지 않을 수 있어서, 누를 때 안 켜져 있으면 바로 새로 만든다
    wake(e) { try {
      const real = !e || ['click', 'touchend', 'keydown'].includes(e.type) || e.pointerType === 'mouse'; if (!real || document.hidden) return; if (away) rise(); const now = performance.now();
      const dead = c && (c.state === 'closed' || c.state !== 'running' && now - born > 800 || still > 12);
      if (!c || dead && (!e || e.type !== 'touchend')) this.make();
      if (hush && hush.paused) hush.play().catch(() => {});
      if (c.state !== 'running') { const b = c.createBufferSource(); b.buffer = c.createBuffer(1, 1, 22050); b.connect(c.destination); b.start(0); c.resume()?.catch?.(() => {}) }
    } catch (x) {} },
    first() { try { if (away && !document.hidden) rise(); if (!c || c.state !== 'running') { this.make(); this.wake() } } catch (x) {} }, // 시작 화면을 눌렀을 때. 아직 안 켜졌으면 이 누름으로 새로 켠다
    make() {
      if (c) { c.onstatechange = null; try { c.close()?.catch?.(() => {}) } catch (x) {} } loud(); born = performance.now(); still = 0; clock = -1; const m = c = new (window.AudioContext || window.webkitAudioContext)(); [fx, bg] = wire(c); next = 0;
      c.onstatechange = () => { if (m === c && away && c.state === 'running') nap(away); else if (m === c && c.state === 'running') { if (late && performance.now() - late[1] < 700) this.play(late[0]); late = null } }; clearInterval(timer); timer = setInterval(pump, 100);
    },
    // 켜자마자 소리를 내도 되는 기기(설치한 앱 등)에서는 누르지 않아도 나온다
    auto() { try { if (!c && !away && !/iP(hone|ad|od)/.test(navigator.userAgent)) { this.make(); c.resume()?.catch?.(() => {}) } } catch (x) {} },
    rest(why) { nap(why) }, back() { document.hidden ? nap('hide') : rise() }, get away() { return away },
    play(k) { if (away) return false; if (S[k] && c && c.state !== 'running') late = [k, performance.now()]; if (!S[k] || !c || c.state !== 'running' || !vol.sfx || performance.now() - (last[k] || 0) < (GAP[k] || 90)) return false; last[k] = performance.now(); S[k]({ c, o: fx, t: c.currentTime, g: G[k] }); return true },
    music(k) { if (song !== k) { song = k; pos = 0 } }, get song() { return song }, get state() { return c ? c.state : 'none' },
    volume(v) { vol = { ...vol, ...v }; if (c) { fx.gain.setTargetAtTime(curve(vol.sfx), c.currentTime, .02); bg.gain.setTargetAtTime(soft(vol.bgm), c.currentTime, .02) } },
    // 시험용: 실제로 어떤 소리가 나는지 녹음해 크기를 잰다
    async measure(k) { const u = TUNE[k], e = u ? 30 / u.bpm : 0, sec = u ? e * 64 + 1 : 1.5, o = new OfflineAudioContext(1, Math.ceil(sec * 44100), 44100), [a, b] = wire(o); u ? [...Array(64).keys()].forEach(i => beat({ c: o, o: b, t: i * e, g: BG }, u, i, e)) : S[k]({ c: o, o: a, t: 0, g: G[k] }); const d = (await o.startRendering()).getChannelData(0); let p = 0, q = 0, n = 0, end = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); p = Math.max(p, v); if (v > .002) { q += v * v; n++; end = i } } return { peak: +p.toFixed(3), rms: +Math.sqrt(q / (n || 1)).toFixed(3), sec: +(end / 44100).toFixed(2) } },
  };
})();
