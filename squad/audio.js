/* 블록 스쿼드: 소리. 녹음 파일 없이 그 자리에서 만든다. 효과음(FX), 싸움 소식 -> 효과음(Snd.ev), 배경 음악(지역 8곡, 보스 2곡), 지역 바람·물소리
   음량은 기기마다 따로 둔다(이어하기 저장에 안 들어감): on 켬, s 효과음 0~10, m 음악 0~10, q 1이면 아이폰 무음 스위치에도 소리, w 소리 내는 방식(0 바로, 1 재생기를 거쳐) */
(function (g) {
'use strict';
const KEY = 'block-squad-1-sound', set = { on: 1, s: 7, m: 5, q: 1, w: 0 }; let had = false;
try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) { had = true; for (const k in set) if (Number.isFinite(d[k])) set[k] = Math.max(0, Math.min(k === 's' || k === 'm' ? 10 : 1, Math.round(d[k]))); if (!('w' in d)) set.q = 1 } } catch (e) { }
let A = null, main, sfx, mus, echo, nbuf, el = null, live = 0;
/* 여러 직업이 함께 쓰는 효과는 직업마다 높이를 바꾼다 */
let P = 1; const SAME = ' cry wall rise focus drain wind ', JOB = { heal: 1.26, bow: 1.12, rogue: .84, drag: .75 }, skill = (k, i) => { P = SAME.includes(` ${k.fx} `) && JOB[k.job] || 1; try { SK[k.fx](k.fl || 0, i) } finally { P = 1 } };
const hz = m => 440 * Math.pow(2, (m - 69) / 12), R = (a, b) => a + Math.random() * (b - a);

function wire(ctx) {
  A = ctx; main = A.createDynamicsCompressor(); main.threshold.value = -16; main.knee.value = 12; main.ratio.value = 6; main.attack.value = .003; main.release.value = .16; const up = A.createGain(), sh = A.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) cv[i] = Math.tanh((i / 512 - 1) * 1.6) / Math.tanh(1.6) * .96; sh.curve = cv; up.gain.value = 1.15; main.connect(up).connect(sh); if (set.w && A.createMediaStreamDestination && g.document) { const d = A.createMediaStreamDestination(); sh.connect(d); el = el || document.createElement('audio'); el.setAttribute('playsinline', ''); el.srcObject = d.stream } else sh.connect(A.destination); // 작은 소리는 키우고 큰 소리는 부드럽게 눌러 찢어지지 않게
  sfx = A.createGain(); mus = A.createGain(); sfx.connect(main); mus.connect(main); vol();
  echo = A.createDelay(1); echo.delayTime.value = .28; const fb = A.createGain(), lp = A.createBiquadFilter(), w = A.createGain(); fb.gain.value = .34; lp.type = 'lowpass'; lp.frequency.value = 2400; w.gain.value = .5; echo.connect(lp).connect(fb).connect(echo); lp.connect(w).connect(mus);
  nbuf = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const a = nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
}
function vol() { if (!A) return; const t = A.currentTime, on = set.on ? 1 : 0; sfx.gain.setTargetAtTime(on * Math.pow(set.s / 10, 1.5) * 1.5, t, .02); mus.gain.setTargetAtTime(on * Math.pow(set.m / 10, 1.5) * 2.1, t, .05) }
const count = n => { live++; const c = A; n.onended = () => { if (c === A) live-- } };
/* 음 하나. f 높이, d 길이, to 끝 높이, a 커지는 시간, at 늦추기 */
function tone(f, d, o = {}) {
  const { type = 'square', v = .1, to: to0 = f, at = 0, a = .004, out = sfx, det = 0, vib = 0 } = o, to = to0 * P, t = (o.t0 === undefined ? A.currentTime + .005 : o.t0) + at, n = A.createOscillator(), G = A.createGain();
  G.gain.value = 0; f *= P; n.type = type; n.detune.value = det; n.frequency.setValueAtTime(f, t); if (to !== f) n.frequency.exponentialRampToValueAtTime(Math.max(25, to), t + d);
  if (vib) { const l = A.createOscillator(), k = A.createGain(); l.frequency.value = 6; k.gain.value = f * vib; l.connect(k).connect(n.frequency); l.start(t); l.stop(t + d) }
  G.gain.setValueAtTime(.0001, t); G.gain.linearRampToValueAtTime(v, t + a); G.gain.exponentialRampToValueAtTime(.0001, t + Math.max(d, a + .01)); n.connect(G); (Array.isArray(out) ? out : [out]).forEach(x => G.connect(x)); n.start(t); n.stop(t + d + .02); count(n);
}
/* 바람·타격 같은 잡음. f 필터 높이 */
function hiss(d, o = {}) {
  const { v = .1, f = 1200, to = f, q = .7, type = 'lowpass', at = 0, a = .003, out = sfx } = o, t = (o.t0 === undefined ? A.currentTime + .005 : o.t0) + at, n = A.createBufferSource(), F = A.createBiquadFilter(), G = A.createGain();
  G.gain.value = 0; n.buffer = nbuf; n.loop = true; F.type = type; F.Q.value = q; F.frequency.setValueAtTime(f, t); if (to !== f) F.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + d);
  G.gain.setValueAtTime(.0001, t); G.gain.linearRampToValueAtTime(v, t + a); G.gain.exponentialRampToValueAtTime(.0001, t + Math.max(d, a + .01)); n.connect(F).connect(G).connect(out); n.start(t, Math.random() * 1.5); n.stop(t + d + .02); count(n);
}
const seq = (ns, step, d, o = {}) => ns.forEach((n, i) => n !== null && tone(hz(n), d, { ...o, at: (o.at || 0) + i * step }));
/* 자주 쓰는 덩어리 */
const boom = (v = .4, at = 0, p = 1) => { tone(130 * p, .5, { type: 'sine', v, to: 36 * p, at }); hiss(.55, { v: v * .8, f: 1500 * p, to: 160, at }) },
  swish = (v = .16, at = 0, f = 1400) => hiss(.16, { v, f, to: f * 3, q: 1.4, type: 'bandpass', at, a: .05 }),
  clang = (v = .12, at = 0, f = 900) => { [1, 1.51, 2.37, 3.1].forEach((k, i) => tone(f * k, .3 - i * .05, { type: 'triangle', v: v / (1 + i * .5), at })); hiss(.04, { v, f: 6000, type: 'highpass', at }) },
  zapp = (v = .16, at = 0) => { hiss(.2, { v, f: 5000, type: 'highpass', at }); tone(1700, .18, { type: 'sawtooth', v: v * .5, to: 90, at }); tone(R(60, 80), .25, { v: v * .4, to: 40, at }) },
  bell = (n, v = .1, at = 0, d = .8) => { tone(hz(n), d, { type: 'sine', v, at }); tone(hz(n) * 2.76, d * .4, { type: 'sine', v: v * .35, at }) },
  ice = (v = .1, at = 0) => [96, 101, 92, 99, 104].forEach((n, i) => bell(n + R(-1, 1), v, at + i * .035, .35)),
  fire = (v = .2, at = 0, d = .45) => { hiss(d, { v, f: 500, to: 1800, q: .5, at, a: .08 }); for (let i = 0; i < 5; i++) hiss(.03, { v: v * .7, f: 3500, type: 'highpass', at: at + R(.05, d) }) };

/* 스킬 효과 72개. l: 닿기까지 걸리는 시간, i: 몇 번째 타격 */
const SK = {
  quake: l => { boom(.4, l); clang(.08, l, 380) }, bash: l => { clang(.16, l, 520); boom(.2, l, 1.6) }, spin: (l, i) => swish(.26, l, 900 + i * 260), cry: () => { [0, .02].forEach((a, i) => tone(196 + i * 3, .55, { type: 'sawtooth', v: .1, to: 294, at: a, a: .08 })); seq([67, 71, 74], .09, .3, { v: .05, at: .12 }) },
  dash: l => { hiss(.26, { v: .24, f: 500, to: 4500, q: 1, type: 'bandpass', at: l, a: .1 }); clang(.1, l + .16, 760) }, wall: () => { seq([60, 67, 72, 79], .06, .5, { type: 'triangle', v: .1 }); hiss(.4, { v: .05, f: 5000, type: 'highpass', a: .2 }) }, rift: l => { boom(.36, l, .8); [0, .09, .18, .27].forEach(a => hiss(.09, { v: .2, f: 700, at: l + a })) },
  disc: (l, i) => { swish(.12, 0, 1800); clang(.1, l, 780 + i * 130) }, drain: l => { swish(.24, l, 700); tone(150, .5, { type: 'sawtooth', v: .08, to: 420, at: l + .08, vib: .04, a: .1 }) }, flag: () => { [0, .14, .22].forEach(a => hiss(.09, { v: .14, f: 900, at: a })); seq([55, 62, 67, 74], .1, .35, { v: .055, at: .1 }) },
  sword: l => { tone(1900, l || .3, { type: 'sine', v: .07, to: 300 }); boom(.45, l); clang(.16, l, 620) }, rise: () => { tone(110, .7, { type: 'sawtooth', v: .1, to: 440, a: .1 }); seq([57, 64, 69, 76, 81], .08, .3, { v: .05, at: .2 }) },
  bless: () => [72, 76, 79, 84, 88].forEach((n, i) => bell(n, .085, i * .07, .8)), lance: l => { tone(700, .2, { type: 'sine', v: .09, to: 2200 }); bell(91, .12, l, .4); hiss(.1, { v: .1, f: 4000, type: 'highpass', at: l }) }, touch: () => { bell(79, .1); bell(86, .09, .09) }, halo: () => { [67, 71, 74, 78].forEach((n, i) => bell(n, .07, i * .1, 1)) },
  holy: l => { bell(84, .12, l); bell(91, .08, l); hiss(.4, { v: .2, f: 3000, to: 700, at: l }) }, spring: () => { for (let i = 0; i < 9; i++) tone(R(500, 900), .08, { type: 'sine', v: .07, to: R(1000, 1600), at: i * .065 }) }, bind: l => { seq([88, 85, 81, 76], .045, .2, { type: 'triangle', v: .09, at: l }); clang(.07, l + .18, 1300) },
  revive: () => { [60, 64, 67, 72, 76, 79, 84, 91].forEach((n, i) => bell(n, .09, i * .1, 1.2)); tone(130, 1, { type: 'triangle', v: .1, to: 523, a: .3 }) }, wings: () => { [0, .15, .3].forEach(a => hiss(.16, { v: .13, f: 700, to: 1800, type: 'bandpass', at: a, a: .06 })); bell(83, .08, .2); bell(90, .07, .35) }, judge: l => { [0, .06, .12].forEach((a, i) => { bell(79 + i * 5, .1, l + a); hiss(.25, { v: .13, f: 4500, to: 900, at: l + a }) }) }, grace: () => { [65, 69, 72, 76, 81, 84, 89].forEach((n, i) => bell(n, .08, i * .08, 1.3)); [65, 72].forEach(n => tone(hz(n), 1.1, { type: 'triangle', v: .06, a: .3 })) },
  rain: (l, i) => { hiss(.1, { v: .09, f: 3500, type: 'highpass', at: i * .01 }); hiss(.05, { v: .16, f: 1300, at: l }) }, power: l => { tone(140, .16, { type: 'triangle', v: .16, to: 60 }); hiss(.14, { v: .2, f: 2500, to: 7000, type: 'bandpass' }); boom(.2, l, 1.7) }, fan: l => [0, .03, .06].forEach((a, i) => { tone(330 + i * 90, .08, { type: 'triangle', v: .1, to: 120, at: a }); hiss(.05, { v: .12, f: 1700, at: l + a }) }), poison: l => { for (let i = 0; i < 6; i++) tone(R(180, 340), .1, { type: 'sine', v: .11, to: R(380, 620), at: l + i * .06 }) },
  focus: () => { tone(420, .4, { type: 'sine', v: .09, to: 1260, a: .05 }); tone(1680, .12, { v: .035, at: .36 }) }, frost: l => { swish(.1); ice(.075, l); hiss(.3, { v: .07, f: 5000, type: 'highpass', at: l }) }, rapid: (l, i) => { tone(360 + i * 28, .05, { type: 'triangle', v: .13, to: 150 }); hiss(.04, { v: .1, f: 2200, at: l }) }, blast: l => { hiss(l || .2, { v: .06, f: 4000, type: 'highpass' }); boom(.42, l, 1.15) }, pierce: l => { hiss(.22, { v: .22, f: 1500, to: 8000, q: 2, type: 'bandpass' }); tone(1500, .2, { type: 'sine', v: .07, to: 500, at: l }) }, wind: () => { hiss(.7, { v: .17, f: 400, to: 2400, q: 2, type: 'bandpass', a: .25 }); seq([74, 79, 83], .08, .2, { type: 'triangle', v: .06, at: .15 }) },
  hawk: (l, i) => { if (!i) tone(1900, .35, { type: 'sawtooth', v: .05, to: 1150, vib: .03 }); swish(.16, l, 1700) }, storm: (l, i) => { hiss(.5, { v: .16, f: 500, to: 2600, q: 1.5, type: 'bandpass', a: .15 }); for (let k = 0; k < 4; k++) hiss(.04, { v: .12, f: 1800, at: l + k * .04 }) },
  meteor: l => { tone(900, l || .4, { type: 'sawtooth', v: .05, to: 140 }); fire(.1, 0, l || .4); boom(.5, l, .85) }, fire: l => { fire(.2, 0, .3); boom(.22, l, 1.4) }, spike: l => { ice(.09, l); boom(.16, l, 1.8) }, bolt: l => zapp(.18, l), surge: () => { tone(90, .8, { type: 'sawtooth', v: .1, to: 520, vib: .05, a: .2 }); bell(81, .07, .5) }, bliz: (l, i) => { hiss(.4, { v: .14, f: 900 + i * 200, to: 2800, q: 2, type: 'bandpass', a: .15 }); if (i % 2 === 0) ice(.035, l) }, lava: (l, i) => { tone(R(70, 110), .22, { type: 'sine', v: .22, to: R(150, 210) }); hiss(.2, { v: .12, f: 600 }) },
  curse: () => { [57, 58, 63].forEach((n, i) => tone(hz(n), .9, { type: 'sawtooth', v: .045, to: hz(n - 5), a: .2, at: i * .05, vib: .02 })) }, thunder: l => { zapp(.17, l); hiss(.5, { v: .12, f: 260, at: l + .05 }) }, hole: (l, i) => tone(240 - i * 25, .5, { type: 'sine', v: .2, to: 45, vib: .1, a: .08 }), glacier: l => { tone(1500, l || .4, { type: 'sine', v: .06, to: 260 }); boom(.45, l, .9); ice(.1, l + .03) }, stars: l => { [96, 91, 88, 84, 79, 76, 72].forEach((n, i) => bell(n, .06, i * .06, .5)); boom(.45, l); bell(84, .1, l + .1, 1.2) },
  cross: () => { swish(.24, 0, 1300); swish(.24, .08, 1900); clang(.05, .1, 1500) }, knives: (l, i) => { hiss(.08, { v: .12, f: 4200, type: 'bandpass', q: 3 }); clang(.045, l, 1700 + i * 120) }, venom: l => { swish(.2); for (let i = 0; i < 5; i++) tone(R(150, 260), .1, { type: 'sine', v: .1, to: R(300, 480), at: .1 + i * .07 }) }, smoke: () => { hiss(.8, { v: .26, f: 900, to: 220, a: .04 }); tone(190, .12, { type: 'sine', v: .2, to: 70 }) }, stab: () => { hiss(.05, { v: .25, f: 5000, type: 'highpass' }); tone(1300, .12, { type: 'triangle', v: .12, to: 180, at: .03 }); boom(.16, .05, 2) }, dance: (l, i) => swish(.22, 0, 1200 + (i % 2 ? 700 : 0) + i * 120), mark: l => { tone(220, .5, { type: 'sawtooth', v: .07, to: 207, a: .02 }); tone(311, .5, { type: 'sawtooth', v: .05, to: 293, at: .1 }); hiss(.08, { v: .15, f: 3000, at: l }) },
  bladerain: (l, i) => { for (let k = 0; k < 3; k++) clang(.03, l + k * .035, R(1400, 2600)); hiss(.08, { v: .08, f: 5000, type: 'highpass' }) }, shadow: (l, i) => { tone(500 + i * 40, .1, { type: 'sine', v: .09, to: 160 }); swish(.18, .03, 1500 + i * 90) },
  thrust: () => { hiss(.18, { v: .24, f: 700, to: 5000, q: 1.2, type: 'bandpass', a: .05 }); clang(.09, .1, 640) }, sweep: () => { hiss(.36, { v: .28, f: 350, to: 1900, q: 1, type: 'bandpass', a: .14 }); boom(.14, .2, 1.4) }, dive: l => { boom(.42, l, 1.1); clang(.12, l, 560) }, dfire: (l, i) => { fire(.2, 0, .3); if (!i) tone(110, .6, { type: 'sawtooth', v: .09, to: 80, vib: .06 }) }, javelin: l => { hiss(.24, { v: .22, f: 900, to: 5000, type: 'bandpass', q: 2 }); clang(.13, l, 700); boom(.18, l, 1.5) }, guardian: () => { tone(98, .9, { type: 'sawtooth', v: .07, to: 147, a: .25, vib: .02 }); seq([62, 69, 74, 81], .1, .5, { type: 'triangle', v: .08, at: .1 }) },
  crumble: l => { boom(.46, l, .75); for (let i = 0; i < 6; i++) hiss(.06, { v: .16, f: R(400, 1100), at: l + .1 + i * .06 }) }, twin: l => { [0, .12].forEach((a, i) => tone(140 + i * 60, .7, { type: 'sawtooth', v: .08, to: 620 + i * 200, at: a, vib: .05, a: .1 })); boom(.34, l) }, king: (l, i) => { if (!i) { tone(82, 1, { type: 'sawtooth', v: .13, to: 62, vib: .05, a: .1 }); tone(165, 1, { type: 'sawtooth', v: .06, to: 110, vib: .05, a: .1 }) } fire(.22, l, .4); boom(.2, l, 1.2) }
};
/* 보스 스킬 24개 */
const BS = {
  root: l => { hiss(.35, { v: .2, f: 500, at: l }); [0, .07, .14].forEach(a => tone(130, .14, { type: 'triangle', v: .16, to: 260, at: l + a })) }, leaf: () => hiss(.32, { v: .18, f: 1800, to: 5200, q: 1.5, type: 'bandpass', a: .1 }), wood: () => { seq([48, 55, 60, 64], .14, .7, { type: 'triangle', v: .12 }); hiss(.8, { v: .07, f: 1200, a: .3 }) },
  rock: l => { swish(.14, 0, 500); boom(.46, l, .9) }, jump: l => { boom(.5, l, .7); hiss(.7, { v: .16, f: 260, at: l }) }, armor: () => { [0, .1, .2].forEach((a, i) => { boom(.16, a, 2); clang(.06, a, 300 + i * 60) }) },
  beam: l => { tone(1500, .2, { type: 'sawtooth', v: .07, to: 600 }); tone(1512, .2, { v: .04, to: 610 }) }, coin: l => { tone(1320, .07, { v: .05, at: l }); tone(1760, .2, { v: .05, at: l + .06 }) }, sand: () => hiss(.4, { v: .2, f: 2600, to: 1100, q: .9, type: 'bandpass', a: .12 }),
  breath: () => { hiss(.42, { v: .2, f: 700, to: 3200, q: 1.4, type: 'bandpass', a: .12 }); bell(R(92, 99), .04, .1, .3) }, spear: l => { swish(.14, 0, 1700); ice(.09, l) }, berg: l => { tone(1200, l || .5, { type: 'sine', v: .07, to: 180 }); boom(.5, l, .8); ice(.1, l + .04) },
  punch: l => { fire(.14, l, .2); boom(.3, l, 1.5) }, erupt: l => { boom(.36, l, .9); fire(.24, l, .6) }, bomb: l => { tone(240, .14, { type: 'triangle', v: .14, to: 520 }); boom(.26, l, 1.3) },
  orbs: l => { tone(300, .3, { type: 'sine', v: .11, to: 720, vib: .08 }); tone(180, .2, { type: 'triangle', v: .13, to: 70, at: l }) }, blink: l => { tone(1200, .18, { type: 'sine', v: .08, to: 120 }); swish(.32, l, 800); boom(.2, l, 1.6) }, sun: l => { tone(55, .9, { type: 'sawtooth', v: .13, to: 110, a: .4, vib: .04 }); boom(.55, l, .65) },
  judge: l => { zapp(.22, l); boom(.32, l) }, gale: () => hiss(.3, { v: .22, f: 1200, to: 4500, q: 3, type: 'bandpass', a: .08 }), storm: l => zapp(.18, l), saw: l => { tone(520, .34, { type: 'sawtooth', v: .055, to: 760, vib: .12 }); clang(.12, l, 1100) }, steam: () => hiss(.42, { v: .2, f: 3800, to: 1800, type: 'highpass', a: .04 }), core: l => { [0, .09, .18].forEach(a => tone(880, .06, { v: .06, at: a })); boom(.55, l + .1, .8); clang(.12, l + .1, 420) }
};
/* 맞는 소리: 괴물 몸마다 다르다 */
const HIT = {
  slime: v => tone(R(230, 280), .13, { type: 'sine', v: v * 1.5, to: 90 }), beast: v => { hiss(.07, { v: v * 1.3, f: 900 }); tone(R(140, 170), .08, { type: 'triangle', v, to: 80 }) }, plant: v => { hiss(.09, { v, f: 2600, type: 'bandpass' }); tone(310, .05, { type: 'triangle', v: v * .7, to: 170 }) },
  bat: v => { hiss(.05, { v, f: 2200 }); tone(R(1500, 1800), .07, { type: 'triangle', v: v * .5, to: 1000 }) }, golem: v => { hiss(.05, { v: v * 1.2, f: 1500 }); tone(R(290, 340), .12, { v: v * .5, to: 210 }) }, ghost: v => tone(R(480, 560), .18, { type: 'sine', v: v * 1.1, to: 260, vib: .06 }), hero: v => { hiss(.08, { v, f: 700 }); tone(R(170, 200), .1, { type: 'triangle', v: v * .9, to: 100 }) }
}, DIE = {
  slime: () => { tone(320, .1, { type: 'sine', v: .15, to: 120 }); tone(180, .16, { type: 'sine', v: .15, to: 520, at: .08 }) }, beast: () => { tone(300, .28, { type: 'sawtooth', v: .06, to: 90 }); hiss(.12, { v: .1, f: 800, at: .1 }) }, plant: () => { hiss(.25, { v: .13, f: 3200, to: 700, type: 'bandpass' }); tone(420, .2, { type: 'triangle', v: .08, to: 110 }) },
  bat: () => tone(1700, .24, { type: 'triangle', v: .08, to: 300, vib: .08 }), golem: () => [0, .06, .13].forEach(a => { hiss(.08, { v: .16, f: R(500, 1100), at: a }); tone(R(130, 210), .08, { v: .05, to: 70, at: a }) }), ghost: () => tone(700, .5, { type: 'sine', v: .11, to: 170, vib: .08 }),
  hero: () => { seq([64, 60, 55, 48], .1, .22, { type: 'triangle', v: .14 }) }, boss: () => { boom(.5, 0, .7); boom(.4, .22, .9); boom(.5, .45, .6); tone(200, 1.2, { type: 'sawtooth', v: .1, to: 40, vib: .05 }) }
};
const FX = {
  tap: () => tone(620, .045, { type: 'triangle', v: .08, to: 780 }), tab: () => { tone(500, .05, { type: 'triangle', v: .09 }); tone(750, .06, { type: 'triangle', v: .08, at: .035 }) }, open: () => { hiss(.12, { v: .06, f: 1500, to: 3500, type: 'bandpass' }); tone(660, .07, { type: 'triangle', v: .06, at: .03, to: 880 }) }, close: () => tone(700, .07, { type: 'triangle', v: .07, to: 440 }), map: () => { [0, .06, .12].forEach(a => hiss(.07, { v: .11, f: 2400, to: 4200, type: 'bandpass', at: a })); bell(79, .05, .12) }, no: () => { tone(200, .09, { v: .05 }); tone(160, .12, { v: .05, at: .09 }) },
  equip: () => { hiss(.05, { v: .13, f: 3500 }); clang(.07, .04, 1050); tone(700, .12, { type: 'triangle', v: .09, to: 1100, at: .06 }) }, lock: () => { tone(900, .03, { v: .05 }); tone(1250, .04, { v: .05, at: .06 }) }, scrap: () => { [0, .05, .1, .16].forEach(a => clang(.05, a, R(500, 1300))); hiss(.2, { v: .14, f: 2500, to: 600 }) }, skill: () => { seq([76, 83], .07, .2, { type: 'triangle', v: .09 }) }, squad: () => seq([60, 67, 72], .07, .2, { v: .05 }),
  hammer: i => { clang(.2, 0, 1050 + i * 130); hiss(.07, { v: .2, f: 4500 }) }, ok: () => seq([72, 76, 79, 84], .07, .24, { v: .065 }), great: () => { seq([72, 76, 79, 84, 88, 91], .07, .3, { v: .065 }); bell(96, .08, .45, 1) }, miss: () => { tone(260, .22, { v: .07, to: 150 }); tone(196, .3, { v: .06, to: 98, at: .16 }) }, burst: () => { boom(.6, 0, .9); for (let i = 0; i < 8; i++) clang(.04, .08 + i * .05, R(700, 2200)); tone(300, .9, { type: 'sawtooth', v: .08, to: 40, at: .1 }) },
  magic: () => { tone(400, .45, { type: 'sine', v: .11, to: 1500, vib: .03 }); for (let i = 0; i < 7; i++) bell(84 + [0, 3, 7, 10, 12, 15, 19][i], .045, i * .055, .4) }, magicok: () => [76, 80, 83, 88].forEach((n, i) => bell(n, .085, i * .06, .7)),
  drop0: () => tone(880, .06, { type: 'triangle', v: .06, to: 1100 }), drop1: () => seq([79, 84], .06, .12, { type: 'triangle', v: .08 }), drop2: () => seq([76, 81, 88], .07, .2, { type: 'triangle', v: .1 }), drop3: () => [72, 76, 79, 84, 88].forEach((n, i) => bell(n, .1, i * .08, .7)), drop4: () => { [60, 64, 67, 72, 76, 79, 84, 88, 91].forEach((n, i) => { bell(n, .1, i * .075, 1); tone(hz(n), .15, { v: .035, at: i * .075 }) }); hiss(1, { v: .06, f: 6000, type: 'highpass', a: .5 }) },
  level: () => seq([67, 72, 76, 79], .075, .2, { v: .055 }), learn: () => { seq([67, 72, 76, 79, 84], .075, .24, { v: .06 }); bell(91, .09, .38, 1) }, join: () => { seq([60, 64, 67, 72, 67, 72, 76, 79], .1, .26, { v: .065 }); seq([48, 52, 55, 60], .2, .4, { type: 'triangle', v: .13 }) }, wave: () => { [0, .11].forEach(a => { tone(150, .12, { type: 'sine', v: .26, to: 60, at: a }); hiss(.06, { v: .1, f: 900, at: a }) }) }, last: () => { [0, .11, .22, .33].forEach(a => tone(160, .13, { type: 'sine', v: .28, to: 55, at: a })); seq([57, 64], .22, .4, { type: 'sawtooth', v: .05, at: .1 }) },
  clear: () => { seq([67, 67, 67, 72, null, 71, 72, 76], .095, .24, { v: .07 }); seq([60, 64, 67], .19, .4, { type: 'triangle', v: .13 }); bell(84, .08, .76, 1) }, fail: () => { seq([64, 62, 59, 55], .19, .4, { type: 'triangle', v: .14 }); seq([52, 50, 47, 43], .19, .4, { v: .04 }) }, go: () => hiss(.5, { v: .12, f: 400, to: 2600, q: 1.2, type: 'bandpass', a: .2 }), reward: () => { seq([72, 76, 79, 84], .09, .3, { type: 'triangle', v: .1 }); [0, .07, .14, .21].forEach(a => tone(1600 + a * 1500, .08, { v: .03, at: .35 + a })) },
  arrow: () => { tone(R(300, 360), .06, { type: 'triangle', v: .09, to: 130 }); hiss(.08, { v: .07, f: 2800, to: 6000, type: 'bandpass' }) }, orb: () => tone(R(480, 540), .18, { type: 'sine', v: .09, to: 980, vib: .04 }), sholy: () => bell(R(83, 86), .06, 0, .3), dark: () => tone(R(330, 380), .2, { type: 'triangle', v: .07, to: 150, vib: .05 }), block: () => clang(.09, 0, R(760, 860)), heal: () => bell([84, 88, 91][Math.random() * 3 | 0], .05, 0, .4), crit: () => { hiss(.09, { v: .2, f: 4200 }); tone(1050, .09, { type: 'triangle', v: .11, to: 260 }) },
  swtank: () => swish(.12, 0, 900), swrogue: () => swish(.1, 0, 2100), swdrag: () => hiss(.15, { v: .11, f: 700, to: 3400, type: 'bandpass', a: .04 }), quake: () => boom(.4, 0, .8), roar: () => { [1, 1.5, 2.02].forEach(k => tone(105 * k, 1, { type: 'sawtooth', v: .1 / k, to: 52 * k, vib: .07, a: .08 })); hiss(.9, { v: .22, f: 900, to: 300, a: .08 }) }, rage: () => { [1, 1.42, 2.1].forEach(k => tone(80 * k, 1.3, { type: 'sawtooth', v: .13 / k, to: 150 * k, vib: .08, a: .1 })); boom(.4, .05, .7); hiss(1.1, { v: .2, f: 400, to: 1800, a: .2 }) }
};
/* 같은 소리가 겹쳐 시끄럽지 않게 이름마다 최소 간격을 두고, 한꺼번에 너무 많이 나면 잔소리부터 뺀다 */
const last = {}, up = () => A && A.state === 'running' && set.on;
function run(key, f, gap, small, args) { if (!up() || !set.s || small && live > 46 || live > 110) return; const t = A.currentTime; if (t - (last[key] === undefined ? -9 : last[key]) < gap) return; last[key] = t; f(...args) }
const play = (n, x) => run(n, FX[n], .04, false, [x]);
function ev(e, melee) {
  const u = e.u;
  if (e.e === 'hit') { if (e.src && !e.src.side && melee[e.src.r]) run('sw' + e.src.r, FX['sw' + e.src.r], .1, true, []); if (e.crit && u.side) run('crit', FX.crit, .1, true, []); else { const k = u.side ? u.kind : 'hero'; run('h' + k, HIT[k] || HIT.beast, u.side ? .07 : .12, true, [u.side ? .085 : .075]) } }
  else if (e.e === 'shot') { const k = { arrow: 'arrow', orb: 'orb', holy: 'sholy', dark: 'dark' }[e.k]; if (k) run(k, FX[k], .07, true, []) }
  else if (e.e === 'die') { const k = !u.side ? 'hero' : u.boss ? 'boss' : u.kind; run('d' + k, DIE[k] || DIE.beast, .08, false, []) }
  else if (e.e === 'heal') run('heal', FX.heal, .3, true, []); else if (e.e === 'block') run('block', FX.block, .12, true, []);
  else if (e.e === 'fx') run('s' + e.k.id, skill, .05, false, [e.k, e.i || 0]); else if (e.e === 'bfx') run('b' + e.k.id, BS[e.k.id], .05, false, [e.k.fl || 0, e.i || 0]);
  else if (e.e === 'quake') play('quake'); else if (e.e === 'roar') play(e.rage ? 'rage' : 'roar'); else if (e.e === 'drop') play('drop' + e.it.q); else if (e.e === 'level') play(e.sk && e.sk.length ? 'learn' : 'level'); else if (e.e === 'clear' || e.e === 'fail') play(e.e); else if (e.e === 'start') play('go');
}

/* 배경 음악. 여덟 칸이 한 마디, 글자는 음계의 몇 번째 음(0~e), . 쉼, - 앞 음 이어서. c 화음, 네 마디씩 A A B A 쉬는 마디 */
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], PHR = [0, 1, 4, 5, 7, 8, 10], LYD = [0, 2, 4, 6, 7, 9, 11], HAR = [0, 2, 3, 5, 7, 8, 11], DOR = [0, 2, 3, 5, 7, 9, 10];
const SONG = [
  { k: 60, s: MAJ, b: 98, w: 'triangle', v: .15, dr: 1, bs: 0, a: '4-2-4-7- 6-4-6-8- 7--65-7- 5--3--..', b2: 'a--975-- b--a86-- 9--875-- 6-8-b---', ca: [0, 4, 5, 3], cb: [3, 4, 5, 4], am: 'birds' },
  { k: 57, s: MIN, b: 78, w: 'sine', v: .17, dr: 0, bs: 2, ec: 1, a: '4---2--- 5---2--- 3---5-7- 6---4---', b2: '9---7-5- a---7--- 9---7-4- 8-6-4---', ca: [0, 5, 3, 4], cb: [5, 3, 0, 4], am: 'drops' },
  { k: 52, s: PHR, b: 102, w: 'sawtooth', v: .055, up: 12, dr: 3, bs: 1, a: '42-1210- 5-4-3-1- 4-2-4-7- 5-3-1-0-', b2: '7-5-3-5- 4-210-2- 8-7-5-3- 4-210---', ca: [0, 1, 0, 1], cb: [3, 0, 1, 0], am: 'wind' },
  { k: 65, s: LYD, b: 84, w: 'bell', v: .1, dr: 0, bs: 2, ec: 1, a: '7---4-2- 8---5-3- 9-7-5--- 4---2---', b2: 'c---9-7- a---8-5- b-9-7-4- 7-------', ca: [0, 1, 5, 0], cb: [5, 1, 0, 0], am: 'snow' },
  { k: 50, s: MIN, b: 118, w: 'square', v: .05, up: 12, dr: 2, bs: 1, a: '0-0-2-4- 5-4-2-0- 6-4-3-1- 4---2-0-', b2: 'a-7-5-3- 9-7-4-2- 9-7-5-7- 8-6-4-1-', ca: [0, 5, 6, 0], cb: [3, 0, 5, 4], am: 'lava' },
  { k: 59, s: HAR, b: 74, w: 'sine', v: .16, dr: 0, bs: 2, ec: 1, a: '7---9-8- a---7--- 9---c--- b-8-6---', b2: 'c-9-7-5- b-9-7-4- a-7-5-3- 6---8---', ca: [0, 3, 5, 4], cb: [5, 0, 3, 4], am: 'void' },
  { k: 55, s: MAJ, b: 110, w: 'triangle', v: .15, dr: 1, bs: 0, ec: 1, a: '4-7-9-b- c--ba-7- b--a8-6- 7---9---', b2: '9-c-e-c- c-a-7-a- a-8-5-8- b---8-6-', ca: [0, 3, 4, 0], cb: [5, 3, 1, 4], am: 'high' },
  { k: 60, s: DOR, b: 116, w: 'square', v: .05, dr: 4, bs: 0, a: '4.2.4.2. 5.3.7.5. 4.2.7.4. 6.3.1.6.', b2: '7.5.a.7. a.9.7.5. 9.7.4.7. 8.6.4.1.', ca: [0, 3, 0, 6], cb: [3, 3, 0, 4], am: 'gears' },
  { k: 57, s: HAR, b: 146, w: 'sawtooth', v: .055, dr: 2, bs: 3, a: '0-0-4-2- 5-5-7-5- 3-3-a-7- 8-6-4-6-', b2: 'b-9-7-9- c-9-7-5- d-a-8-6- b-8-6-4-', ca: [0, 5, 3, 4], cb: [0, 5, 6, 4] },
  { k: 52, s: MIN, b: 154, w: 'square', v: .052, up: 12, dr: 2, bs: 3, a: '7-7-4-7- 6-6-8-6- 5-5-9-7- 8-6-4-3-', b2: 'b-b-9-7- c-a-7-5- d-b-8-6- b-9-8-6-', ca: [0, 6, 5, 4], cb: [0, 3, 6, 4] }
].map(s => ({ ...s, a: s.a.split(' '), b2: s.b2.split(' ') }));
const FORM = [0, 0, 1, 0, 2];
let cur = null, timer = 0;
function note(S, d) { return S.k + S.s[d % 7] + 12 * Math.floor(d / 7) }
/* 마디 하나를 t 시각에 적어 둔다 */
function bar(S, n, t, out) {
  const e = 30 / S.b, part = FORM[Math.floor(n / 4) % 5], i = n % 4, mel = part === 2 ? null : (part ? S.b2 : S.a)[i], ch = (part === 1 ? S.cb : S.ca)[i], tri = [ch, ch + 2, ch + 4], wet = S.ec ? [out, echo] : [out], low = Math.min(...tri.map(d => note(S, d)));
  if (mel) for (let k = 0; k < 8; k++) { const c = mel[k]; if (c === '-' || c === '.') continue; let d = 1; while (mel[k + d] === '-') d++; const f = hz(note(S, parseInt(c, 16)) + (S.up || 0)), D = Math.max(.12, e * d * (S.dr === 4 ? .6 : 1.05)); if (S.w === 'bell') { tone(f, D * 1.7, { type: 'sine', v: S.v, t0: t + k * e, out: wet }); tone(f * 3, D * .5, { type: 'sine', v: S.v * .25, t0: t + k * e, out }) } else { tone(f, D, { type: S.w, v: S.v, t0: t + k * e, a: .012, out: wet, vib: d > 2 ? .006 : 0 }); if (part === 1) tone(f / 2, D, { type: 'triangle', v: S.v * .4, t0: t + k * e, a: .012, out }) } }
  let r = note(S, ch); while (r > 47) r -= 12; const B = (k, m, d, v = .17) => tone(hz(m), d, { type: 'triangle', v, t0: t + k * e, a: .008, out });
  if (S.bs === 0) { B(0, r, e * 1.8); B(3, r, e * .9); B(4, r + 7, e * 1.8); B(6, r + 12, e * .9) } else if (S.bs === 1) [0, 2, 3, 5, 6].forEach(k => B(k, r + (k === 5 ? 7 : 0), e * .95)); else if (S.bs === 2) { B(0, r, e * 5, .16); B(5, r + 7, e * 3, .1) } else for (let k = 0; k < 8; k++) B(k, r + (k % 4 === 3 ? 12 : 0), e * .8, .18);
  if (S.bs === 2) tri.forEach(d => tone(hz(note(S, d)), e * 8, { type: 'triangle', v: .026, t0: t, a: e * 2.5, out })); for (let k = 0; k < 8; k++) { if (S.bs !== 2 && part !== 2 && k % 2 === 0) continue; const d = tri[[0, 1, 2, 1, 0, 2, 1, 2][k]]; tone(hz(note(S, d) + (part === 2 ? 12 : 0)), e * .8, { type: S.bs === 2 ? 'sine' : 'square', v: S.bs === 2 ? .04 : .014, t0: t + k * e, out: part === 2 ? wet : out }) }
  const kick = k => tone(120, .13, { type: 'sine', v: .24, to: 42, t0: t + k * e, out }), sn = (k, v = .08) => hiss(.1, { v, f: 1700, type: 'highpass', t0: t + k * e, out }), hat = (k, v = .025) => hiss(.03, { v, f: 7500, type: 'highpass', t0: t + k * e, out });
  if (S.dr === 1) { kick(0); kick(4); sn(2, .045); sn(6, .045); for (let k = 1; k < 8; k += 2) hat(k) } else if (S.dr === 2) { [0, 3, 4].forEach(kick); sn(2); sn(6); for (let k = 0; k < 8; k++) hat(k, .03); if (i === 3) { sn(7, .06); sn(7.5, .06) } } else if (S.dr === 3) { [0, 3, 5].forEach(kick); [2, 4, 6, 7].forEach(k => tone(R(330, 360), .06, { type: 'triangle', v: .07, to: 230, t0: t + k * e, out })); for (let k = 0; k < 8; k++) hat(k, k % 2 ? .035 : .018) } else if (S.dr === 4) { kick(0); kick(4); for (let k = 0; k < 8; k++) tone(k % 2 ? 1900 : 2500, .02, { v: .018, t0: t + k * e, out }); sn(2, .04); sn(6, .04) }
  if (S.am) amb(S.am, t, e * 8, out);
}
/* 지역마다 다른 주변 소리 */
function amb(k, t, d, out) {
  const p = Math.random(), at = t + R(0, d * .6), w = (f, v, q = 1) => hiss(d * 1.4, { v, f, to: f * R(.7, 1.5), q, type: 'bandpass', t0: t, a: d * .6, out });
  if (k === 'birds') { if (p < .4) for (let i = 0; i < 3; i++) tone(R(2300, 2700), .07, { type: 'sine', v: .022, to: R(2900, 3500), t0: at + i * .13, out }) } else if (k === 'drops') { if (p < .7) tone(R(900, 1300), .09, { type: 'sine', v: .06, to: R(1700, 2300), t0: at, out: [out, echo] }) } else if (k === 'wind') w(600, .035, 2); else if (k === 'snow') w(1300, .03, 3); else if (k === 'lava') { w(140, .09); if (p < .6) tone(80, .2, { type: 'sine', v: .08, to: 170, t0: at, out }) } else if (k === 'void') { tone(hz(35), d * 1.2, { type: 'sine', v: .07, t0: t, a: d * .5, vib: .01, out }); if (p < .3) tone(R(1200, 1800), 1, { type: 'sine', v: .012, to: 700, t0: at, a: .4, out: [out, echo] }) } else if (k === 'high') w(900, .035, 1.5); else if (k === 'gears' && p < .5) hiss(.5, { v: .025, f: 4000, type: 'highpass', t0: at, a: .15, out });
}
function feed() { if (!A || A.state !== 'running' || !cur) return; if (!set.on || !set.m) { cur.t = 0; return } if (cur.t < A.currentTime) cur.t = A.currentTime + .08; while (cur.t < A.currentTime + .5) { bar(SONG[cur.id], cur.n++, cur.t, cur.out); cur.t += 240 / SONG[cur.id].b } }
let want = 0;
function track(id) { want = id; if (!A || cur && cur.id === id) return; const t = A.currentTime; if (cur) { const o = cur.out; o.gain.cancelScheduledValues(t); o.gain.setTargetAtTime(0, t, .22); setTimeout(() => o.disconnect(), 2500) } const out = A.createGain(); out.gain.value = 1; out.connect(mus); cur = { id, n: 0, t: cur ? t + .45 : 0, out }; feed() }

/* 켜기: 아이폰은 손을 뗄 때(touchend, click)만 소리를 켜 준다. 전화 등으로 끊겨도 다음에 누를 때 되살린다 */
const session = () => { try { if (navigator.audioSession) navigator.audioSession.type = set.q ? 'playback' : 'ambient' } catch (e) { } };
/* 아이폰 홈 화면 앱은 '나는 중'이라면서 무음이 되는 일이 있다(WebKit 291892). 화면을 떠났거나 시계가 멈췄으면 버리고 다음에 누를 때 새로 만든다 */
const IOS = !!(g.navigator && (/iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)); let chk = 0;
function drop() { if (!A) return; const c = A; A = null; cur = null; live = 0; for (const k in last) delete last[k]; if (el) { el.pause(); el.srcObject = null } try { c.close().catch(() => { }) } catch (e) { } }
function wake() {
  if (!set.on || g.document && document.hidden) return;
  try {
    if (!A) { const X = g.AudioContext || g.webkitAudioContext; if (!X) return; session(); wire(new X()); const b = A.createBufferSource(); b.buffer = A.createBuffer(1, 1, 22050); b.connect(A.destination); b.start(0) }
    if (el && el.srcObject && el.paused) { const p = el.play(); if (p) p.catch(() => { }) }
    if (A.state !== 'running') { const c = A, p = A.resume(); if (p) p.then(() => { if (c === A) { track(want); feed() } }, () => { }) } else if (!cur) track(want);
    if (Date.now() - chk > 3000) { chk = Date.now(); const c = A, t = A.currentTime; setTimeout(() => { if (c === A && set.on && !document.hidden && A.currentTime === t) drop() }, 1500) }
  } catch (e) { console.warn('소리', e) }
}
const Snd = g.Snd = {
  set, get had() { return had }, get state() { return !g.AudioContext && !g.webkitAudioContext ? 'none' : A ? A.state : 'wait' }, get cur() { return cur && cur.id }, get live() { return live }, canQ: !!(g.navigator && navigator.audioSession), wake, play, ev, drop,
  change(k, v) { set[k] = v; had = true; try { localStorage.setItem(KEY, JSON.stringify(set)) } catch (e) { } if (k === 'q' || k === 'w') { drop(); session() } if (k === 'on' && !v && A) { vol(); setTimeout(() => { if (!set.on && A) A.suspend() }, 150) } else { wake(); vol() } },
  music(stage, boss) { const r = Math.floor((stage - 1) / 10) % 8; track(boss ? 8 + r % 2 : r) },
  names: () => ({ FX: Object.keys(FX), SK: Object.keys(SK), BS: Object.keys(BS), HIT: Object.keys(HIT), DIE: Object.keys(DIE), SONG }), _test: { wire, skill, FX, SK, BS, HIT, DIE, SONG, bar, bus: () => ({ mus }) }
};
if (g.document) {
  for (const n of ['touchend', 'click', 'keydown']) addEventListener(n, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!A) return; if (document.hidden) IOS ? drop() : A.suspend(); else wake() });
  timer = setInterval(feed, 100);
}
})(typeof window === 'undefined' ? globalThis : window);
