'use strict';
// 그림은 모두 여기서 그린다. 발 밑이 (0,0), 한 칸이 1인 좌표를 쓴다.
const INK = '#16211f';
function P(c, fill, pts, line) { // pts: 'M x y L x y Q ..' 문자열
  const p = new Path2D(pts); if (fill) { c.fillStyle = fill; c.fill(p); }
  if (line !== 0) { c.strokeStyle = INK; c.lineWidth = line || .028; c.lineJoin = c.lineCap = 'round'; c.stroke(p); }
}
function O(c, fill, x, y, rx, ry, line) { c.beginPath(); c.ellipse(x, y, rx, ry === undefined ? rx : ry, 0, 0, 7); c.fillStyle = fill; c.fill(); if (line !== 0) { c.strokeStyle = INK; c.lineWidth = line || .028; c.stroke(); } }
function L(c, col, w, x1, y1, x2, y2) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
const pole = (c, x1, y1, x2, y2) => { L(c, INK, .075, x1, y1, x2, y2); L(c, '#b5793f', .035, x1, y1, x2, y2); };
function soldier(c, coat, dark, hat) {
  P(c, '#f1eee2', 'M-.15 -.14 L-.17 -.01 L-.02 -.01 L0 -.1 L.02 -.01 L.17 -.01 L.15 -.14 Z');
  P(c, coat, 'M-.13 -.42 Q-.25 -.25 -.22 -.1 L.22 -.1 Q.25 -.25 .13 -.42 Z');
  P(c, dark, 'M.04 -.42 Q.25 -.3 .22 -.1 L.06 -.1 Z', 0);
  L(c, '#fffdf6', .035, -.09, -.42, .03, -.3); L(c, INK, .05, -.215, -.2, .215, -.2);
  O(c, '#f6cfa4', 0, -.53, .165, .15);
  O(c, INK, -.06, -.52, .018, .024, 0); O(c, INK, .07, -.52, .018, .024, 0);
  O(c, '#ee9a7d', -.1, -.475, .026, .016, 0); O(c, '#ee9a7d', .11, -.475, .026, .016, 0);
  if (hat === 'felt') { O(c, '#2a3331', 0, -.62, .25, .065); P(c, '#39433f', 'M-.13 -.63 Q-.12 -.79 0 -.79 Q.12 -.79 .13 -.63 Z'); L(c, '#dd4630', .04, 0, -.79, .1, -.87); }
}
const SPRITES = {
  spear(c) { pole(c, .27, 0, .27, -.84); P(c, '#eef3f2', 'M.27 -1 L.33 -.83 L.21 -.83 Z'); L(c, '#dd4630', .05, .27, -.81, .32, -.72); soldier(c, '#d4472f', '#a93322', 'felt'); O(c, '#f6cfa4', .24, -.29, .045); },
  shield(c) { soldier(c, '#2f6fa8', '#235682', 'felt'); O(c, '#c98b4a', -.1, -.24, .2, .22); O(c, '#dd4630', -.1, -.24, .12, .135); O(c, '#ffcf5c', -.1, -.24, .05, .055); },
  archer(c) { soldier(c, '#3f8a55', '#2e6a40', 'felt'); c.strokeStyle = INK; c.lineWidth = .075; c.beginPath(); c.arc(.13, -.34, .27, -1.25, 1.25); c.stroke(); c.strokeStyle = '#b5793f'; c.lineWidth = .035; c.stroke(); L(c, '#fffdf6', .014, .215, -.595, .215, -.085); L(c, INK, .02, .02, -.34, .46, -.34); P(c, '#eef3f2', 'M.5 -.34 L.42 -.375 L.42 -.305 Z', .015); },
  hook(c) { soldier(c, '#8b5aa3', '#69407e', ''); P(c, '#f1eee2', 'M-.17 -.58 Q0 -.74 .17 -.58 L.16 -.64 Q0 -.8 -.16 -.64 Z'); O(c, INK, 0, -.74, .05); pole(c, .25, -.02, .25, -.7); c.strokeStyle = INK; c.lineWidth = .085; c.beginPath(); c.arc(.34, -.72, .09, 3.1, 6.9); c.stroke(); c.strokeStyle = '#dfe7e6'; c.lineWidth = .04; c.stroke(); },
  cannon(c) { soldier(c, '#dd8a2f', '#b56b1d', 'felt'); c.save(); c.translate(.17, -.14); c.rotate(-.55); P(c, '#4a5b60', 'M-.14 -.08 L.2 -.06 L.2 .06 L-.14 .08 Q-.19 0 -.14 -.08 Z'); P(c, '#7f9398', 'M.14 -.08 L.21 -.08 L.21 .08 L.14 .08 Z'); c.restore(); O(c, '#b5793f', .15, -.06, .075); O(c, INK, .15, -.06, .018, .018, 0); },
  mage(c) { soldier(c, '#f4f4ef', '#cfd8d8', ''); P(c, '#f4f4ef', 'M-.07 -.42 Q0 -.25 .07 -.42 Q0 -.38 -.07 -.42 Z'); O(c, '#22302e', 0, -.63, .27, .055); P(c, '#33423f', 'M-.1 -.64 L-.085 -.84 L.085 -.84 L.1 -.64 Z'); P(c, '#ffd966', 'M.2 -.5 L.34 -.5 L.34 -.22 L.2 -.22 Z'); L(c, '#dd4630', .025, .27, -.46, .27, -.27); L(c, '#dd4630', .025, .23, -.4, .31, -.4); L(c, '#dd4630', .025, .23, -.33, .31, -.33); },
  imp(c) { P(c, '#6f5a92', 'M-.2 -.3 Q-.24 -.62 0 -.62 Q.24 -.62 .2 -.3 Q.22 -.1 .3 -.03 Q.14 -.01 .08 -.09 Q0 .03 -.08 -.09 Q-.14 0 -.28 -.03 Q-.2 -.12 -.2 -.3 Z'); P(c, '#33264a', 'M-.17 -.5 Q-.14 -.74 .02 -.7 Q.2 -.72 .18 -.48 L.1 -.56 L.04 -.47 L-.03 -.57 L-.1 -.48 Z'); O(c, '#fff3b0', -.07, -.39, .045, .055, .015); O(c, '#fff3b0', .09, -.39, .045, .055, .015); O(c, INK, -.06, -.38, .017, .025, 0); O(c, INK, .08, -.38, .017, .025, 0); P(c, '#fff', 'M-.07 -.27 L.1 -.27 L.06 -.21 L.02 -.26 L-.03 -.21 Z', .015); },
  fox(c) { P(c, '#ffb03a', 'M.12 -.1 Q.5 -.12 .38 -.5 Q.36 -.62 .44 -.74 Q.16 -.62 .2 -.34 Z'); P(c, '#fff1a8', 'M.2 -.17 Q.38 -.22 .31 -.46 Q.22 -.38 .2 -.17 Z', 0); P(c, '#e86a28', 'M-.18 0 Q-.24 -.34 0 -.34 Q.24 -.34 .2 0 Z'); P(c, '#fff6e6', 'M-.08 0 Q-.1 -.24 0 -.24 Q.1 -.24 .08 0 Z', 0); P(c, '#e86a28', 'M-.25 -.72 L-.08 -.6 L.08 -.6 L.25 -.72 L.22 -.42 Q.1 -.27 0 -.25 Q-.1 -.27 -.22 -.42 Z'); P(c, '#fff6e6', 'M-.2 -.42 Q-.04 -.4 0 -.25 Q.04 -.4 .2 -.42 Q.1 -.28 0 -.25 Q-.1 -.28 -.2 -.42 Z', 0); L(c, INK, .03, -.13, -.48, -.06, -.45); L(c, INK, .03, .13, -.48, .06, -.45); O(c, INK, 0, -.28, .025, .02, 0); },
  ogre(c) { c.save(); c.translate(.27, -.22); c.rotate(.35); P(c, '#9a6a3b', 'M-.04 .05 L-.1 -.5 Q0 -.62 .1 -.5 L.04 .05 Z'); for (const [x, y] of [[-.03, -.45], [.04, -.36], [-.02, -.26]]) O(c, '#e8d9a0', x, y, .022, .022, .012); c.restore(); P(c, '#2f4a6b', 'M-.24 -.2 L-.2 0 L-.04 0 L0 -.08 L.04 0 L.2 0 L.24 -.2 Z'); P(c, '#d9503c', 'M-.26 -.16 Q-.32 -.48 -.12 -.5 L.12 -.5 Q.32 -.48 .26 -.16 Z'); P(c, '#d9503c', 'M-.2 -.5 Q-.24 -.8 0 -.8 Q.24 -.8 .2 -.5 Q0 -.38 -.2 -.5 Z'); P(c, '#fff1c9', 'M-.15 -.74 L-.2 -.96 L-.05 -.8 Z'); P(c, '#fff1c9', 'M.15 -.74 L.2 -.96 L.05 -.8 Z'); L(c, INK, .035, -.14, -.67, -.05, -.63); L(c, INK, .035, .14, -.67, .05, -.63); O(c, '#fff', -.08, -.6, .035, .03, .012); O(c, '#fff', .08, -.6, .035, .03, .012); O(c, INK, -.07, -.6, .015, .015, 0); O(c, INK, .07, -.6, .015, .015, 0); P(c, '#fff', 'M-.1 -.52 L.1 -.52 L.07 -.46 L.04 -.51 L-.04 -.51 L-.07 -.46 Z', .015); },
  bomb(c) { L(c, INK, .06, 0, -.5, .1, -.66); L(c, '#d9c08a', .03, 0, -.5, .1, -.66); O(c, '#ffcf5c', .12, -.69, .055, .055, 0); O(c, '#dd4630', .12, -.69, .03, .03, 0); O(c, '#39434a', 0, -.27, .25, .25); O(c, '#5d6b73', -.09, -.37, .07, .05, 0); L(c, '#ff8a5c', .035, -.13, -.33, -.05, -.28); L(c, '#ff8a5c', .035, .13, -.33, .05, -.28); P(c, '#ff8a5c', 'M-.11 -.2 Q0 -.12 .11 -.2 Q0 -.02 -.11 -.2 Z', 0); },
  statue(c) { P(c, '#99a5a3', 'M-.2 0 L-.19 -.66 Q-.18 -.88 0 -.88 Q.18 -.88 .19 -.66 L.2 0 Z'); P(c, '#78858a', 'M.06 0 L.07 -.87 Q.18 -.86 .19 -.66 L.2 0 Z', 0); P(c, '#6c7879', 'M-.24 -.74 L.24 -.74 L.17 -.86 L-.17 -.86 Z'); O(c, '#eef1ea', -.08, -.59, .065, .06); O(c, '#eef1ea', .09, -.59, .065, .06); O(c, INK, -.08, -.585, .022, .022, 0); O(c, INK, .09, -.585, .022, .022, 0); P(c, '#b7c1be', 'M0 -.55 L-.055 -.42 L.06 -.42 Z'); P(c, '#3c4747', 'M-.13 -.36 L.13 -.36 L.1 -.26 L-.1 -.26 Z'); for (const x of [-.06, 0, .06]) L(c, '#eef1ea', .03, x, -.35, x, -.28); L(c, '#55624f', .03, 0, -.19, 0, -.05); },
  drum(c) { P(c, '#a9c3cf', 'M-.19 -.3 Q-.22 -.74 0 -.74 Q.22 -.74 .19 -.3 L.22 -.02 L.1 -.07 L0 0 L-.1 -.07 L-.22 -.02 Z'); P(c, INK, 'M-.17 -.5 Q-.2 -.8 0 -.79 Q.2 -.8 .17 -.5 L.1 -.62 L-.1 -.62 Z', 0); O(c, '#dd4630', -.07, -.53, .025, .03, 0); O(c, '#dd4630', .08, -.53, .025, .03, 0); P(c, '#c23f2b', 'M-.22 -.34 L.22 -.34 L.22 -.1 L-.22 -.1 Z'); O(c, '#f3e6c4', 0, -.22, .15, .13); O(c, '#2f6fa8', 0, -.22, .06, .05, 0); L(c, '#b5793f', .035, -.33, -.46, -.1, -.28); L(c, '#b5793f', .035, .33, -.46, .1, -.28); },
  general(c) { pole(c, .36, .02, .36, -.9); P(c, '#dfe7e6', 'M.34 -.82 Q.62 -1.02 .46 -1.22 Q.3 -1.14 .32 -.82 Z'); P(c, '#252f3d', 'M-.34 -.02 Q-.4 -.56 -.16 -.62 L.16 -.62 Q.4 -.56 .34 -.02 Z'); for (let y = 0; y < 4; y++) for (let x = -2; x < 3; x++) O(c, y % 2 ? '#8f2b22' : '#b53a2b', x * .11 + (y % 2) * .02, -.46 + y * .12, .05, .055, .015); P(c, '#4d5d75', 'M-.42 -.5 Q-.34 -.68 -.16 -.62 L-.22 -.42 Z'); P(c, '#4d5d75', 'M.42 -.5 Q.34 -.68 .16 -.62 L.22 -.42 Z'); O(c, '#87a79b', 0, -.75, .18, .17); L(c, '#ffd23f', .045, -.11, -.77, -.04, -.74); L(c, '#ffd23f', .045, .11, -.77, .04, -.74); P(c, INK, 'M-.12 -.68 Q0 -.74 .12 -.68 Q.06 -.5 0 -.52 Q-.06 -.5 -.12 -.68 Z', 0); P(c, '#39465a', 'M-.22 -.8 Q-.2 -1.04 0 -1.06 Q.2 -1.04 .22 -.8 Z'); P(c, '#ffcf5c', 'M-.04 -1.05 L0 -1.24 L.04 -1.05 Z'); },
  serpent(c) { P(c, '#2b8c84', 'M-.42 -.02 Q-.5 -.26 -.1 -.26 L.2 -.26 Q.48 -.22 .42 -.02 Z'); P(c, '#36a59b', 'M-.3 -.2 Q-.36 -.44 0 -.43 Q.36 -.42 .28 -.2 Z'); P(c, '#36a59b', 'M-.02 -.34 Q-.32 -.5 -.2 -.84 Q-.1 -1.08 .16 -1 L.2 -.72 Q.04 -.7 .1 -.56 Q.2 -.42 .12 -.34 Z'); P(c, '#f3d98b', 'M.02 -.35 Q-.16 -.5 -.06 -.72 L.1 -.68 Q.04 -.62 .1 -.52 Q.16 -.42 .1 -.35 Z', 0); P(c, '#36a59b', 'M-.14 -1.02 Q.1 -1.2 .34 -.98 Q.48 -.88 .44 -.78 Q.24 -.68 .04 -.74 Z'); P(c, '#dd4630', 'M-.08 -1.06 L-.24 -1.22 L.04 -1.12 Z'); P(c, '#dd4630', 'M-.2 -.86 L-.36 -.94 L-.2 -.72 Z'); O(c, '#ffe27a', .17, -.94, .05, .05, .018); O(c, INK, .185, -.94, .016, .034, 0); L(c, INK, .025, .22, -.79, .43, -.82); P(c, '#fff', 'M.3 -.8 L.33 -.7 L.37 -.81 Z', .012); for (const x of [-.3, -.1, .1, .3]) O(c, '#f3d98b', x, -.08, .04, .03, 0); },
  house(c) { P(c, '#f3eddc', 'M-.3 -.04 L-.3 -.36 L.3 -.36 L.3 -.04 Z'); P(c, '#d9ceb2', 'M.12 -.04 L.12 -.36 L.3 -.36 L.3 -.04 Z', 0); P(c, '#8a5a32', 'M-.09 -.04 L-.09 -.28 L.09 -.28 L.09 -.04 Z'); L(c, INK, .018, 0, -.28, 0, -.04); P(c, '#33505c', 'M-.44 -.3 Q-.28 -.42 -.22 -.6 L.22 -.6 Q.28 -.42 .44 -.3 Q0 -.4 -.44 -.3 Z'); for (const x of [-.16, -.05, .06, .17]) L(c, '#587886', .025, x * .9, -.57, x * 1.5, -.39); L(c, INK, .07, -.22, -.61, .22, -.61); },
  beacon(c, t) { const w = Math.sin((t || 0) / 170) * .025; P(c, '#a9a08c', 'M-.34 -.02 L-.25 -.5 L.25 -.5 L.34 -.02 Z'); P(c, '#857c6c', 'M.08 -.02 L.08 -.5 L.25 -.5 L.34 -.02 Z', 0); for (const [a, y, b2] of [[-.28, -.18, .3], [-.27, -.34, .27]]) L(c, '#5f584c', .018, a, y, b2, y); L(c, '#5f584c', .018, -.06, -.18, -.06, -.34); L(c, '#5f584c', .018, .1, -.02, .1, -.18); P(c, '#6b6253', 'M-.29 -.5 L.29 -.5 L.26 -.58 L-.26 -.58 Z'); P(c, '#f26a2a', `M-.18 -.57 Q-.26 -.78 -.07 -.9 Q-.06 -.8 0 -.79 Q${.02 + w} -1 ${.06 + w * 2} -1.08 Q.13 -.94 .13 -.84 L.19 -.9 Q.28 -.7 .16 -.57 Z`); P(c, '#ffdb5e', `M-.09 -.57 Q-.13 -.72 0 -.76 Q${.06 + w} -.84 .06 -.88 Q.18 -.7 .09 -.57 Z`, 0); },
};
const G = ['#93bd6b', '#8ab463'];
const hsh = (x, y, n) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };
function drawTile(c, x, y, v, t) { // c는 칸 왼쪽 위가 (0,0), 한 칸이 1
  c.fillStyle = v === 'W' ? '#3d8fb3' : v === 'H' ? '#d3b56c' : G[(x + y) % 2]; c.fillRect(0, 0, 1.01, 1.01);
  if (v === '.') { for (let i = 0; i < 3; i++) { const a = .15 + hsh(x, y, i) * .7, b = .2 + hsh(x, y, i + 9) * .65; L(c, '#73a050', .03, a, b, a - .03, b - .07); L(c, '#73a050', .03, a, b, a + .035, b - .06); } }
  if (v === 'W') { const s = Math.sin((t || 0) / 900 + x + y) * .05; c.strokeStyle = '#a7dcec'; c.lineWidth = .035; c.lineCap = 'round'; for (const [a, b] of [[.18, .3], [.5, .58], [.14, .82]]) { c.beginPath(); c.moveTo(a + s, b); c.quadraticCurveTo(a + .09 + s, b - .09, a + .18 + s, b); c.quadraticCurveTo(a + .27 + s, b + .09, a + .36 + s, b); c.stroke(); } }
  if (v === 'H') { c.fillStyle = '#e9d28f'; c.fillRect(0, 0, 1.01, .8); c.fillStyle = '#a98543'; c.fillRect(0, .9, 1.01, .11); P(c, null, 'M.14 .3 Q.3 .16 .46 .3', .025); P(c, null, 'M.54 .62 Q.7 .48 .86 .62', .025); }
  c.strokeStyle = '#2b4a2c40'; c.lineWidth = .02; c.strokeRect(0, 0, 1, 1);
}
function drawTop(c, x, y, v) { // 바위와 숲은 병사와 앞뒤를 맞춰 그린다. 발 밑이 (0,0)
  if (v === 'R') { c.fillStyle = '#20302840'; c.beginPath(); c.ellipse(.04, 0, .44, .12, 0, 0, 7); c.fill(); P(c, '#5d83a0', 'M-.42 0 L-.38 -.34 L-.16 -.72 L.1 -.62 L.3 -.44 L.42 0 Z'); P(c, '#8fb3c8', 'M-.38 -.34 L-.16 -.72 L.1 -.62 L-.08 -.36 Z', 0); P(c, '#426681', 'M.1 -.62 L.3 -.44 L.42 0 L.12 0 L-.08 -.36 Z', 0); P(c, null, 'M-.42 0 L-.38 -.34 L-.16 -.72 L.1 -.62 L.3 -.44 L.42 0 Z'); }
}
function pine(c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); L(c, INK, .1, 0, 0, .03, -.3); L(c, '#9c5b36', .055, 0, 0, .03, -.3); O(c, '#2f7a56', -.12, -.32, .17, .1); O(c, '#2f7a56', .16, -.36, .17, .1); O(c, '#3d9469', .02, -.47, .2, .12); c.restore(); }
function drawWood(c, x, y, front) { if (front) { pine(c, -.3, .06, .62); pine(c, .34, .07, .56); } else { pine(c, -.14, -.5, .7); pine(c, .24, -.46, .74); } }
const pics = {};
function pic(type) { // 초상화 그림 주소
  if (pics[type]) return pics[type];
  const k = document.createElement('canvas'); k.width = 160; k.height = 180; const c = k.getContext('2d'), big = type === 'general' || type === 'serpent' ? .76 : 1;
  c.translate(76, 172); c.scale(150 * big, 150 * big); SPRITES[type](c, 0); return pics[type] = k.toDataURL();
}
function tilePic(v) {
  if (pics['t' + v]) return pics['t' + v];
  const k = document.createElement('canvas'); k.width = 160; k.height = 180; const c = k.getContext('2d'); c.translate(8, 34); c.scale(144, 144); drawTile(c, 0, 0, v, 0); c.translate(.5, .9); if (v === 'R') drawTop(c, 0, 0, v); if (v === 'F') { drawWood(c, 0, 0, false); drawWood(c, 0, 0, true); }
  return pics['t' + v] = k.toDataURL();
}
function paintBoard(c, tiles, list, t, under) { // 한 칸이 1인 좌표계
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { c.save(); c.translate(x, y); drawTile(c, x, y, tiles[y * W + x], t); c.restore(); }
  if (under) under(c);
  const sorted = list.slice().sort((a, b) => a.y - b.y);
  let i = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) { const v = tiles[y * W + x]; if (v === 'F' || v === 'R') { c.save(); c.translate(x + .5, y + .9); v === 'R' ? drawTop(c, x, y, v) : drawWood(c, x, y, false); c.restore(); } }
    for (; i < sorted.length && sorted[i].y < y + .5; i++) {
      const e = sorted[i], big = e.type === 'general' || e.type === 'serpent' ? .95 : .86;
      c.save(); c.globalAlpha = e.a === undefined ? 1 : e.a; c.translate(e.x + .5 + (e.ox || 0), e.y + .88 + (e.oy || 0));
      c.fillStyle = '#16211f4d'; c.beginPath(); c.ellipse(.02, 0, .3, .09, 0, 0, 7); c.fill();
      if (e.sh) { c.fillStyle = '#fff3a855'; c.beginPath(); c.ellipse(0, -.36, .44, .5, 0, 0, 7); c.fill(); c.strokeStyle = '#fff3a8'; c.lineWidth = .035; c.stroke(); }
      if (e.grey) c.globalAlpha *= .6;
      c.scale(big, big * (1 + (e.sq || 0))); SPRITES[e.type](c, t); c.restore();
    }
    for (let x = 0; x < W; x++) if (tiles[y * W + x] === 'F') { c.save(); c.translate(x + .5, y + .9); drawWood(c, x, y, true); c.restore(); }
  }
}
function paintScene(cv, types) { // 첫 화면과 끝 화면 그림
  const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth; let h = cv.clientHeight; cv.width = w * d; cv.height = h * d;
  const c = cv.getContext('2d'); c.scale(d, d);
  const full = h, hero = cv.nextElementSibling, side = w > h && h < 520;
  if (!side && hero) h = Math.max(h * .5, hero.offsetTop / .72); // 글씨 위에 그림이 다 들어오게
  const g = c.createLinearGradient(0, 0, 0, h * .62); g.addColorStop(0, '#e7664a'); g.addColorStop(1, '#ffd79a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  O(c, '#fff0c4', w * (side ? .3 : .74), h * .2, Math.min(w, h) * .1, undefined, 0);
  const cols = ['#d99a82', '#8f9f8c', '#4b8476', '#245c55', '#123a36'];
  const u = Math.max(46, Math.min(h * .12, 110));
  cols.forEach((col, i) => {
    const y0 = h * (.34 + i * .085), amp = h * (.09 - i * .012), f = (x) => y0 + Math.sin(x / w * (5 + i) + i * 2.1) * amp + Math.sin(x / w * 13 + i * 4) * amp * .3;
    c.fillStyle = col; c.beginPath(); c.moveTo(0, full); for (let x = 0; x <= w + 8; x += 8) c.lineTo(x, f(x)); c.lineTo(w, full); c.fill();
    const bx = w * [.18, .62, .3, .8, 0][i], s = u * [.28, .42, .6, .95, 0][i];
    if (s) { c.save(); c.translate(bx, f(bx) + s * .08); c.scale(s, s); c.fillStyle = '#fff4dc4d'; c.beginPath(); c.ellipse(.1, -1.6, .16, .55, .25, 0, 7); c.ellipse(.35, -2.5, .26, .7, .35, 0, 7); c.fill(); SPRITES.beacon(c, 0); c.restore(); }
    if (i === 4) (types || ['archer', 'spear', 'shield']).forEach((t, n) => { const x = w * .12 + n * u * .82 + 10; c.save(); c.translate(x, f(x) + u * .08); c.scale(u * 1.1, u * 1.1); SPRITES[t](c, 0); c.restore(); });
  });
  if (!side) { c.fillStyle = '#123a36'; c.fillRect(0, h * .76, w, full); }
}
