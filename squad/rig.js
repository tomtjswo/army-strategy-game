/* 블록 스쿼드: 관절 모델과 동작. 앞 = +x, 위 = +y, 오른손 = +z */
(function (g) {
'use strict';
const T3 = g.THREE, C = g.Core;
const lin = h => new T3.Color(h).convertSRGBToLinear();
const shade = (h, k) => { const c = new T3.Color(h); if (k > 1) c.lerp(new T3.Color('#ffffff'), k - 1); else c.multiplyScalar(k); return '#' + c.getHexString() };
/* 상자 목록 [x,y,z, 너비,높이,깊이, 색] 을 한 덩어리 도형으로 */
function geo(list) {
  const pos = [], nor = [], col = [];
  for (const b of list) {
    const q = new T3.BoxGeometry(b[3], b[4], b[5]).toNonIndexed(), p = q.attributes.position.array, n = q.attributes.normal.array, c = lin(b[6]);
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i] + b[0], p[i + 1] + b[1], p[i + 2] + b[2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(c.r, c.g, c.b) }
    q.dispose();
  }
  const o = new T3.BufferGeometry(); o.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T3.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new T3.Float32BufferAttribute(col, 3)); return o;
}
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const EASE = { s: t => t * t * (3 - 2 * t), i: t => t * t * t, o: t => 1 - (1 - t) * (1 - t) * (1 - t), l: t => t };

/* 관절 값: p 위치, r 온몸, t 몸통, h 머리, a 위팔, f 아래팔, w 손목, l 허벅지, k 무릎 (R 오른쪽, L 왼쪽) */
const KEYS = ['px', 'py', 'rz', 'ry', 'tz', 'ty', 'hz', 'hy', 'aRz', 'aRy', 'aRx', 'fR', 'wR', 'aLz', 'aLy', 'aLx', 'fL', 'wL', 'lR', 'kR', 'lL', 'kL', 'pull'];
const STANCE = {
  tank: { py: -.04, tz: -.1, aRz: .35, aRx: -.15, fR: 1.05, wR: -.35, aLz: .75, aLy: .25, fL: .75, lR: -.4, kR: -.2, lL: .5, kL: -.45, hy: .05 },
  heal: { aRz: .45, aRx: -.12, fR: 1.1, aLz: .2, aLx: .15, fL: .7, lR: -.12, lL: .18, kL: -.15 },
  bow: { py: -.02, ry: -.25, hy: .2, aRz: -.1, aRx: -.2, fR: .6, aLz: .55, fL: .7, wL: 0, lR: -.3, kR: -.12, lL: .35, kL: -.25 },
  mage: { aRz: .5, aRx: -.12, fR: 1.05, aLz: .1, aLx: .2, fL: .9, lR: -.12, lL: .18, kL: -.15 },
  rogue: { py: -.09, tz: -.24, hz: .16, aRz: .15, aRx: -.3, fR: 1.5, wR: -1.1, aLz: .75, aLx: .3, fL: 1.2, wL: -1.3, lR: -.6, kR: -.5, lL: .6, kL: -.75 },
  drag: { py: -.03, tz: -.08, ty: -.2, hy: .2, aRz: .3, aRx: -.12, fR: 1, wR: -.75, aLz: .5, aLy: -.3, fL: 1, lR: -.4, kR: -.2, lL: .45, kL: -.4 }
};
/* 동작: [시각, 자세, 가속]. 준비로 힘을 모으고(느림) 타격은 가속(i), 뒤는 풀림(o). 타격 시각은 Core.ACT 와 같다. */
const CLIP = {
  tank: [
    [ // 내려베기: 칼을 머리 뒤로 넘겼다가 한 발 내디디며 가른다
      [.3, { px: -.14, py: -.08, tz: .28, ty: -.35, hz: -.1, hy: .3, aRz: 2.6, aRx: -.55, fR: .6, wR: -.95, aLz: 1, fL: .5, lR: -.55, kR: -.5, lL: .75, kL: -.8 }, 's'],
      [.4, { px: -.12, py: -.06, tz: .32, ty: -.4, hy: .35, aRz: 2.85, aRx: -.55, fR: .75, wR: -.85, aLz: 1.05, fL: .5, lR: -.55, kR: -.5, lL: .85, kL: -.8 }, 'l'],
      [.5, { px: .42, py: -.14, tz: -.42, ty: .3, hz: .2, hy: -.2, aRz: 1.05, aRx: -.05, fR: .1, wR: -1.15, aLz: -.2, fL: .9, lR: -.85, kR: -.15, lL: .95, kL: -.75 }, 'i'],
      [.64, { px: .46, py: -.17, tz: -.52, ty: .5, hz: .25, hy: -.35, aRz: .1, aRy: .35, fR: .1, wR: -1.2, aLz: -.35, fL: .9, lR: -.9, kR: -.1, lL: 1, kL: -.8 }, 'o'], [1, 0, 's']],
    [ // 가로베기: 허리를 끝까지 감았다가 풀어 낸다
      [.32, { px: -.06, py: -.1, tz: -.05, ty: -.95, hy: .75, aRz: 1.35, aRy: -.95, fR: .55, wR: -.6, aLz: .9, aLy: -.2, fL: .9, lR: -.5, kR: -.45, lL: .65, kL: -.7 }, 's'],
      [.41, { px: -.04, py: -.1, tz: -.05, ty: -1.05, hy: .85, aRz: 1.35, aRy: -1.05, fR: .6, wR: -.6, aLz: .9, fL: .9, lR: -.5, kR: -.45, lL: .7, kL: -.7 }, 'l'],
      [.5, { px: .32, py: -.14, tz: -.2, ty: .25, hy: -.1, aRz: 1.45, aRy: -.1, fR: .05, wR: -1.35, aLz: .1, aLx: .5, fL: .8, lR: -.75, kR: -.2, lL: .85, kL: -.7 }, 'i'],
      [.66, { px: .36, py: -.14, tz: -.15, ty: .95, hy: -.7, aRz: 1.4, aRy: .75, fR: .25, wR: -1.2, aLz: -.3, aLx: .55, fL: .8, lR: -.75, kR: -.2, lL: .85, kL: -.7 }, 'o'], [1, 0, 's']],
    [ // 방패 치기: 웅크렸다가 어깨로 들이받는다
      [.34, { px: -.2, py: -.16, tz: -.2, ty: .7, hy: -.5, aRz: -.3, fR: 1.2, wR: -.4, aLz: .3, aLy: .3, fL: 1.7, lR: -.7, kR: -.6, lL: .8, kL: -1 }, 's'],
      [.5, { px: .55, py: -.1, tz: -.35, ty: -.65, hy: .5, aRz: -.8, fR: .9, wR: -.3, aLz: 1.5, aLy: .35, fL: .1, lR: -.95, kR: -.1, lL: 1, kL: -.75 }, 'i'],
      [.66, { px: .5, py: -.1, tz: -.3, ty: -.6, hy: .5, aRz: -.7, fR: .9, wR: -.3, aLz: 1.5, aLy: .35, fL: .2, lR: -.9, kR: -.1, lL: .95, kL: -.75 }, 'o'], [1, 0, 's']]],
  tankS: [[ // 뛰어올라 방패로 땅을 찍는다
    [.18, { py: -.24, tz: -.4, hz: .2, aRz: -.7, fR: .5, aLz: -.4, fL: .5, lR: -.7, kR: -1.3, lL: 1, kL: -1.5 }, 's'],
    [.4, { py: .95, px: .2, tz: .3, hz: -.25, aRz: 2.6, aRx: -.5, fR: .5, wR: -.9, aLz: 2.6, fL: .5, lR: -.4, kR: -1.2, lL: .9, kL: -1.4 }, 'o'],
    [.47, { py: .9, px: .3, tz: .32, hz: -.2, aRz: 2.75, aRx: -.5, fR: .5, wR: -.85, aLz: 2.7, fL: .5, lR: -.4, kR: -1.3, lL: 1, kL: -1.5 }, 'l'],
    [.56, { py: -.24, px: .45, tz: -.65, hz: .5, aRz: .8, fR: .1, wR: -1.2, aLz: .9, fL: .1, lR: -.8, kR: -1.1, lL: 1.35, kL: -1.4 }, 'i'],
    [.78, { py: -.22, px: .45, tz: -.55, hz: .5, aRz: .75, fR: .2, wR: -1.1, aLz: .9, fL: .2, lR: -.8, kR: -1.1, lL: 1.3, kL: -1.4 }, 'o'], [1, { px: .1 }, 's']]],
  bow: [[ // 옆으로 서서 볼까지 당기고, 놓는 순간 손이 뒤로 튄다
    [.16, { ry: -.75, hy: .7, aRz: 1.2, aRy: .55, fR: .5, aLz: 1.35, aLy: .75, fL: .2, lR: -.45, lL: .45, kL: -.2, py: -.05 }, 's'],
    [.46, { ry: -1, hy: .95, tz: .08, aRz: 1.5, aRy: -.35, fR: 2.1, aLz: 1.52, aLy: 1, fL: 0, pull: 1, lR: -.55, kR: -.1, lL: .55, kL: -.3, py: -.08 }, 's'],
    [.61, { ry: -1.02, hy: .97, tz: .1, aRz: 1.5, aRy: -.42, fR: 2.2, aLz: 1.54, aLy: 1.02, fL: 0, pull: 1.05, lR: -.55, kR: -.1, lL: .55, kL: -.3, py: -.08 }, 'l'],
    [.67, { ry: -1.1, hy: 1.02, tz: .14, aRz: 1.45, aRy: -1.1, fR: 1.5, aLz: 1.62, aLy: 1.08, fL: 0, pull: 0, lR: -.55, kR: -.1, lL: .55, kL: -.3, py: -.06 }, 'o'],
    [.82, { ry: -.9, hy: .85, tz: .08, aRz: 1.1, aRy: -1, fR: 1.3, aLz: 1.45, aLy: .9, fL: .1, lR: -.5, lL: .5, kL: -.25 }, 's'], [1, 0, 's']]],
  bowS: [[ // 뛰어올라 하늘로 화살 다섯 대를 쏜다
    [.14, { py: -.2, ry: -.4, hy: .3, tz: -.25, aRz: .4, fR: 1, aLz: .8, fL: .5, lR: -.5, kR: -1.2, lL: .9, kL: -1.3 }, 's'],
    [.32, { py: .85, px: -.15, ry: -1, hy: .9, hz: .3, tz: .3, aRz: 2, aRy: -.3, fR: 2, aLz: 2.15, aLy: .95, fL: 0, pull: .9, lR: -.7, kR: -1, lL: .9, kL: -1.2 }, 'o'],
    [.48, { py: 1, px: -.2, ry: -1.05, hy: .95, hz: .35, tz: .4, aRz: 2.05, aRy: -.4, fR: 2.1, aLz: 2.2, aLy: 1, fL: 0, pull: 1.1, lR: -.6, kR: -1.1, lL: .9, kL: -1.2 }, 's'],
    [.54, { py: .98, px: -.26, ry: -1.1, hy: 1, hz: .35, tz: .45, aRz: 1.8, aRy: -1.1, fR: 1.2, aLz: 2.25, aLy: 1, fL: 0, pull: 0, lR: -.5, kR: -.9, lL: .8, kL: -1 }, 'o'],
    [.72, { py: -.18, px: -.25, ry: -.7, hy: .6, tz: -.25, aRz: .6, aRx: -.7, fR: .6, aLz: .9, fL: .4, lR: -.6, kR: -.9, lL: .95, kL: -1.2 }, 'i'], [1, 0, 's']]],
  mage: [[ // 지팡이를 뒤로 돌려 기운을 모으고 앞으로 내지른다
    [.3, { px: -.08, tz: .2, ty: -.6, hy: .45, aRz: 2, aRy: -.4, aRx: -.4, fR: .6, wR: -.7, aLz: 1.35, aLy: .1, fL: .4, lR: -.35, kR: -.25, lL: .4, kL: -.3 }, 's'],
    [.46, { px: -.12, tz: .28, ty: -.75, hy: .6, aRz: 2.3, aRy: -.5, aRx: -.45, fR: .7, wR: -.6, aLz: 1.5, aLy: .1, fL: .3, lR: -.4, kR: -.3, lL: .45, kL: -.4 }, 's'],
    [.56, { px: .26, py: -.08, tz: -.32, ty: .5, hy: -.4, aRz: 1.4, aRy: .1, fR: .1, wR: -1.1, aLz: -.5, aLx: .3, fL: .5, lR: -.7, kR: -.1, lL: .8, kL: -.65 }, 'i'],
    [.72, { px: .22, py: -.07, tz: -.26, ty: .45, hy: -.35, aRz: 1.5, aRy: .1, fR: .1, wR: -.95, aLz: -.45, aLx: .3, fL: .5, lR: -.65, kR: -.1, lL: .75, kL: -.6 }, 'o'], [1, 0, 's']]],
  mageS: [[ // 떠올라 두 팔로 운석을 불러 내리꽂는다
    [.16, { py: -.14, tz: -.3, hz: .1, aRz: .2, fR: .8, aLz: .2, fL: .8, lR: -.3, kR: -.6, lL: .5, kL: -.7 }, 's'],
    [.36, { py: .55, tz: .28, hz: .3, aRz: 2.75, aRx: -.35, fR: .2, wR: -.5, aLz: 2.7, aLx: .45, fL: .2, lR: -.25, kR: -.35, lL: .15, kL: -.5 }, 'o'],
    [.5, { py: .66, tz: .34, hz: .35, aRz: 2.95, aRx: -.4, fR: .25, wR: -.5, aLz: 2.9, aLx: .5, fL: .25, lR: -.3, kR: -.4, lL: .15, kL: -.55 }, 's'],
    [.6, { py: .42, px: .16, tz: -.42, hz: .1, aRz: 1.25, fR: .05, wR: -1.1, aLz: 1.25, aLx: .2, fL: .05, lR: -.5, kR: -.3, lL: .4, kL: -.5 }, 'i'],
    [.82, { py: .05, px: .14, tz: -.4, hz: .1, aRz: 1.15, fR: .1, wR: -1.05, aLz: 1.1, aLx: .2, fL: .1, lR: -.5, kR: -.3, lL: .5, kL: -.5 }, 's'], [1, 0, 's']]],
  heal: [[ // 지팡이를 크게 돌려 빛을 흘려보낸다
    [.34, { tz: .16, ty: -.4, hy: .3, hz: .12, aRz: 2.4, aRx: -.3, fR: .4, wR: -.2, aLz: .9, aLx: .4, fL: .9, lR: -.25, lL: .3, kL: -.25, py: .03 }, 's'],
    [.5, { px: .14, tz: -.2, ty: .3, hy: -.2, aRz: 1.35, aRy: .05, fR: .3, wR: -.75, aLz: .7, aLx: .7, fL: .4, lR: -.45, lL: .5, kL: -.4, py: -.05 }, 'i'],
    [.7, { px: .12, tz: -.16, ty: .35, hy: -.25, aRz: 1.2, aRy: .2, fR: .35, wR: -.65, aLz: .6, aLx: .75, fL: .4, lR: -.45, lL: .5, kL: -.4, py: -.05 }, 'o'], [1, 0, 's']]],
  healS: [[ // 기도하듯 웅크렸다가 지팡이를 하늘로
    [.24, { py: -.2, tz: -.45, hz: -.25, aRz: .9, fR: 1.3, aLz: .95, aLy: -.5, fL: 1.5, lR: -.6, kR: -1.1, lL: .95, kL: -1.2 }, 's'],
    [.5, { py: .28, tz: .25, hz: .3, aRz: 2.95, aRx: -.15, fR: .1, wR: -1.2, aLz: 2.2, aLx: .85, fL: .15, lR: -.15, kR: -.1, lL: .1, kL: -.35 }, 'o'],
    [.76, { py: .2, tz: .22, hz: .3, aRz: 2.95, aRx: -.15, fR: .1, wR: -1.2, aLz: 2.1, aLx: .95, fL: .15, lR: -.15, kR: -.1, lL: .1, kL: -.3 }, 's'], [1, 0, 's']]]
};
/* 스킬 동작 */
const SP = { py: -.12, tz: -.12, aRz: 1.5, aRy: .1, fR: .05, wR: -1.3, aLz: 1.2, aLx: -.3, fL: .4, lR: -.6, kR: -.4, lL: .7, kL: -.6 };
Object.assign(CLIP, {
  tankB: [CLIP.tank[2]], tankX: [CLIP.tank[0]], bowP: CLIP.bow, mageP: CLIP.mage, healP: CLIP.heal,
  tankT: [[ // 방패를 몸 뒤로 감았다가 원반처럼 던진다
    [.34, { px: -.1, py: -.1, ty: 1, hy: -.8, aRz: .2, fR: 1, wR: -.3, aLz: 1.3, aLy: 1, fL: 1.2, lR: -.5, kR: -.4, lL: .7, kL: -.8 }, 's'],
    [.5, { px: .3, py: -.12, tz: -.25, ty: -.8, hy: .6, aRz: -.6, fR: .8, wR: -.3, aLz: 1.5, aLy: -.5, fL: 0, lR: -.8, kR: -.1, lL: .9, kL: -.7 }, 'i'],
    [.7, { px: .28, py: -.1, tz: -.2, ty: -.9, hy: .7, aRz: -.6, fR: .8, wR: -.3, aLz: 1.4, aLy: -.8, fL: .1, lR: -.75, lL: .85, kL: -.65 }, 'o'], [1, 0, 's']]],
  tankSpin: [[ // 팔을 뻗고 세 바퀴
    [.16, Object.assign({}, SP, { ry: -.9, py: -.18 }), 's'], [.72, Object.assign({}, SP, { ry: 6.283 * 3 }), 'l'], [.7201, SP, 'l'], [.84, Object.assign({}, SP, { ty: .5 }), 'o'], [1, 0, 's']]],
  tankCry: [[ // 가슴을 움츠렸다가 칼을 하늘로 치켜든다
    [.24, { py: -.18, tz: -.38, hz: -.1, aRz: .5, fR: 1.6, wR: -.3, aLz: .5, fL: 1.6, lR: -.6, kR: -.8, lL: .8, kL: -1 }, 's'],
    [.45, { py: .12, tz: .26, hz: .35, aRz: 2.95, aRx: -.25, fR: .1, wR: -.3, aLz: 1.1, aLx: .9, fL: .6, lR: -.35, lL: .4, kL: -.2 }, 'o'],
    [.78, { py: .04, tz: .24, hz: .32, aRz: 2.9, aRx: -.3, fR: .12, wR: -.3, aLz: 1, aLx: .9, fL: .6, lR: -.35, lL: .4, kL: -.2 }, 's'], [1, 0, 's']]],
  tankDash: [[ // 낮게 웅크렸다가 멀리 뛰어 찌른다
    [.32, { px: -.35, py: -.26, tz: -.3, ty: -.8, hy: .65, aRz: .7, aRy: -.7, fR: 1.7, wR: -2.2, aLz: 1.2, fL: .5, lR: -1, kR: -.9, lL: .9, kL: -1.3 }, 's'],
    [.5, { px: 1.5, py: -.12, tz: -.5, ty: .55, hy: -.4, hz: .3, aRz: 1.75, fR: 0, wR: -1.55, aLz: -.8, fL: .4, lR: -1.1, kR: -.1, lL: 1.1, kL: -.7 }, 'i'],
    [.7, { px: 1.5, py: -.12, tz: -.45, ty: .5, hy: -.4, hz: .3, aRz: 1.7, fR: 0, wR: -1.55, aLz: -.8, fL: .4, lR: -1.1, kR: -.1, lL: 1.1, kL: -.7 }, 'o'], [1, 0, 's']]],
  bowB: [[ // 활을 치켜들고 바람을 탄다
    [.22, { py: -.16, tz: -.25, aRz: .4, fR: 1.4, aLz: .5, fL: 1.2, lR: -.5, kR: -.7, lL: .7, kL: -.9 }, 's'],
    [.45, { py: .32, tz: .2, hz: .25, aRz: .6, aRx: -.9, fR: .6, aLz: 2.8, fL: .05, lR: -.3, kR: -.5, lL: .4, kL: -.7 }, 'o'],
    [.76, { py: .04, tz: .16, hz: .22, aRz: .5, aRx: -.8, fR: .6, aLz: 2.8, fL: .05, lR: -.3, lL: .35, kL: -.25 }, 's'], [1, 0, 's']]],
  mageC: [[ // 두 손을 모아 쥐었다가 양옆으로 활짝 편다
    [.28, { py: -.12, tz: -.3, ty: -.2, hz: .05, aRz: 1.3, aRy: .5, fR: 1.1, wR: -1, aLz: 1.3, aLy: -.5, fL: 1.2, lR: -.4, kR: -.5, lL: .5, kL: -.6 }, 's'],
    [.48, { py: .3, tz: .22, hz: .25, aRz: 1.9, aRx: -1, fR: .1, wR: -.5, aLz: 1.9, aLx: 1.1, fL: .1, lR: -.2, kR: -.3, lL: .15, kL: -.45 }, 'o'],
    [.8, { py: .34, tz: .2, hz: .22, aRz: 2, aRx: -1.05, fR: .15, wR: -.5, aLz: 2, aLx: 1.15, fL: .15, lR: -.2, kR: -.3, lL: .15, kL: -.4 }, 's'], [1, 0, 's']]]
});
const RB = { px: .1, py: -.14, lR: -.8, kR: -.3, lL: .9, kL: -.8 };
const rA = [ // 오른손 찌르기: 어깨 뒤로 당겼다가 뛰어들며 꽂는다
  [.28, { px: -.2, py: -.18, tz: -.2, ty: -.8, hy: .6, aRz: -.6, fR: 1.9, wR: -1.35, aLz: 1.1, fL: .8, wL: -1.6, lR: -.7, kR: -.8, lL: .8, kL: -1.1 }, 's'],
  [.5, { ...RB, px: .8, tz: -.5, ty: .7, hy: -.5, hz: .3, aRz: 1.95, fR: 0, wR: -1.55, aLz: -.7, fL: .9, wL: -.6 }, 'i'], [.68, { ...RB, px: .75, tz: -.45, ty: .65, hy: -.45, hz: .3, aRz: 1.9, fR: .05, wR: -1.5, aLz: -.7, fL: .9, wL: -.6 }, 'o'], [1, 0, 's']];
const rB = [ // 왼손 올려 베기
  [.28, { px: -.05, py: -.24, tz: -.4, ty: .9, hy: -.7, aLz: -.5, fL: .5, wL: -.4, aRz: .8, fR: 1.2, wR: -1.4, lR: -.7, kR: -1, lL: .8, kL: -1.2 }, 's'],
  [.5, { ...RB, px: .7, py: .06, tz: .1, ty: -.6, hy: .5, aLz: 2.3, fL: .1, wL: -.7, aRz: -.6, fR: .8, wR: -1 }, 'i'], [.68, { ...RB, px: .65, py: .02, tz: .14, ty: -.8, hy: .6, aLz: 2.7, fL: .2, wL: -.5, aRz: -.6, fR: .8, wR: -1 }, 'o'], [1, 0, 's']];
const rC = [ // 두 칼 엇갈려 베기
  [.3, { px: -.1, py: .14, tz: .3, hz: -.15, aRz: 2.6, aRx: -.7, fR: .8, wR: -.8, aLz: 2.6, aLx: .7, fL: .8, wL: -.8, lR: -.4, kR: -.9, lL: .5, kL: -1.1 }, 's'],
  [.5, { ...RB, px: .8, py: -.2, tz: -.6, hz: .4, aRz: .9, aRy: .5, fR: 0, wR: -1.3, aLz: .9, aLy: -.5, fL: 0, wL: -1.3 }, 'i'], [.7, { ...RB, px: .75, py: -.2, tz: -.6, hz: .4, aRz: .2, aRy: .7, fR: .1, wR: -1.3, aLz: .2, aLy: -.7, fL: .1, wL: -1.3 }, 'o'], [1, 0, 's']];
const dA = [ // 창 찌르기: 두 손으로 뒤로 당겼다가 온몸으로 내지른다
  [.3, { px: -.25, py: -.1, tz: .06, ty: -.7, hy: .6, aRz: -.5, fR: 1.75, wR: -1.25, aLz: 1.2, aLy: -.4, fL: .4, lR: -.5, kR: -.5, lL: .75, kL: -.8 }, 's'], [.42, { px: -.3, py: -.12, tz: .08, ty: -.8, hy: .7, aRz: -.6, fR: 1.8, wR: -1.2, aLz: 1.25, aLy: -.4, fL: .4, lR: -.5, kR: -.55, lL: .8, kL: -.85 }, 'l'],
  [.5, { px: .55, py: -.14, tz: -.35, ty: .5, hy: -.4, hz: .2, aRz: 1.75, fR: 0, wR: -1.4, aLz: .5, aLy: -.5, fL: 1, lR: -.95, kR: -.15, lL: 1, kL: -.7 }, 'i'], [.68, { px: .5, py: -.14, tz: -.3, ty: .45, hy: -.35, hz: .2, aRz: 1.7, fR: 0, wR: -1.4, aLz: .5, aLy: -.5, fL: 1, lR: -.9, kR: -.15, lL: .95, kL: -.7 }, 'o'], [1, 0, 's']];
const dB = [ // 크게 돌려 내려치기
  [.32, { px: -.1, py: .02, tz: .3, ty: -.4, hy: .3, aRz: 2.6, aRx: -.4, fR: .5, wR: -.5, aLz: 1.8, fL: .8, lR: -.4, kR: -.4, lL: .6, kL: -.7 }, 's'], [.42, { px: -.1, py: .04, tz: .34, ty: -.45, hy: .35, aRz: 2.8, aRx: -.4, fR: .5, wR: -.4, aLz: 1.9, fL: .8, lR: -.4, kR: -.4, lL: .65, kL: -.7 }, 'l'],
  [.5, { px: .45, py: -.16, tz: -.45, ty: .3, hy: -.2, hz: .2, aRz: 1.3, fR: .05, wR: -1.25, aLz: .4, fL: .9, lR: -.9, kR: -.15, lL: 1, kL: -.75 }, 'i'], [.68, { px: .45, py: -.18, tz: -.5, ty: .4, hy: -.3, hz: .25, aRz: .7, fR: .1, wR: -1.1, aLz: .3, fL: .9, lR: -.9, kR: -.15, lL: 1, kL: -.75 }, 'o'], [1, 0, 's']];
const SW = { py: -.14, tz: -.15, aRz: 1.5, fR: .05, wR: -1.45, aLz: -.4, aLx: .5, fL: .4, lR: -.7, kR: -.4, lL: .8, kL: -.6 };
Object.assign(CLIP, {
  rogue: [rA, rB, rC], rogueD: [rC, rA], drag: [dA, dB], dragD: [dA],
  rogueT: [[ // 두 팔을 가슴에 모았다가 부채처럼 뿌린다
    [.32, { px: -.12, py: -.12, tz: -.1, ty: -.5, hy: .4, aRz: 1.5, aRy: .9, fR: 1.6, wR: -.8, aLz: 1.5, aLy: -.9, fL: 1.6, wL: -.8, lR: -.5, kR: -.5, lL: .6, kL: -.8 }, 's'],
    [.5, { ...RB, px: .25, tz: -.3, ty: .3, aRz: 1.6, aRy: -.5, fR: 0, wR: -1.4, aLz: 1.6, aLy: .5, fL: 0, wL: -1.4 }, 'i'], [.74, { ...RB, px: .22, tz: -.25, aRz: 1.4, aRy: -.8, fR: 0, wR: -1.2, aLz: 1.4, aLy: .8, fL: 0, wL: -1.2 }, 'o'], [1, 0, 's']]],
  rogueS: [[ // 두 칼을 펴고 네 바퀴
    [.16, { py: -.24, ry: -.8, tz: -.3, aRz: .9, fR: 1, aLz: .9, fL: 1, lR: -.6, kR: -.9, lL: .7, kL: -1 }, 's'], [.74, { py: -.12, ry: 6.283 * 4, aRx: -1.35, aLx: 1.35, aRz: .2, aLz: .2, wR: -1.2, wL: -1.2, lR: -.5, kR: -.5, lL: .6, kL: -.6 }, 'l'], [.7401, { py: -.12, aRx: -1.35, aLx: 1.35, aRz: .2, aLz: .2, wR: -1.2, wL: -1.2, lR: -.5, kR: -.5, lL: .6, kL: -.6 }, 'l'], [1, 0, 's']]],
  rogueB: [[ // 한 무릎을 꿇고 손을 모아 인을 맺는다
    [.24, { py: -.26, tz: -.4, hz: .1, aRz: 1, aRy: .6, fR: 1.7, wR: .3, aLz: 1, aLy: -.6, fL: 1.7, wL: .3, lR: -.9, kR: -1.1, lL: 1.2, kL: -1.6 }, 's'], [.45, { py: .1, tz: .12, hz: .15, aRz: 1.6, aRx: -.9, fR: .4, wR: -.3, aLz: 1.6, aLx: .9, fL: .4, wL: -.3, lR: -.4, kR: -.2, lL: .4, kL: -.4 }, 'o'], [.78, { py: -.02, tz: .06, hz: .12, aRz: 1.4, aRx: -.9, fR: .4, wR: -.3, aLz: 1.4, aLx: .9, fL: .4, wL: -.3, lR: -.4, kR: -.25, lL: .45, kL: -.4 }, 's'], [1, 0, 's']]],
  dragS: [[ // 창을 수평으로 두 바퀴
    [.2, { ...SW, ry: -1.2, py: -.2 }, 's'], [.66, { ...SW, ry: 6.283 * 2 }, 'l'], [.6601, SW, 'l'], [.8, { ...SW, ty: .5 }, 'o'], [1, 0, 's']]],
  dragJ: [[ // 높이 뛰어 창끝을 아래로 꽂는다
    [.18, { py: -.28, tz: -.4, hz: .2, aRz: -.3, fR: 1, wR: -.8, aLz: -.3, fL: .8, lR: -.8, kR: -1.4, lL: 1, kL: -1.6 }, 's'], [.42, { py: 1.7, px: .3, tz: .25, hz: -.2, aRz: 2.7, fR: .6, wR: -2.6, aLz: 2.4, aLx: .2, fL: .7, lR: -.4, kR: -1.3, lL: .8, kL: -1.5 }, 'o'], [.52, { py: 1.75, px: .45, tz: .28, hz: -.25, aRz: 2.8, fR: .6, wR: -2.8, aLz: 2.5, aLx: .2, fL: .7, lR: -.4, kR: -1.4, lL: .9, kL: -1.6 }, 'l'],
    [.6, { py: -.2, px: .9, tz: -.55, hz: .45, aRz: 2.3, fR: .3, wR: -3.1, aLz: 1.7, fL: .4, lR: -.9, kR: -1, lL: 1.3, kL: -1.3 }, 'i'], [.8, { py: -.2, px: .85, tz: -.5, hz: .4, aRz: 2.2, fR: .3, wR: -3.05, aLz: 1.6, fL: .5, lR: -.9, kR: -1, lL: 1.25, kL: -1.3 }, 'o'], [1, 0, 's']]],
  dragT: [[ // 창 던지기
    [.36, { px: -.3, py: -.06, tz: .3, ty: -.9, hy: .8, aRz: 2.5, aRy: -.5, fR: 1.1, wR: -2, aLz: 1.5, aLy: .3, fL: .1, lR: -.6, kR: -.4, lL: .6, kL: -.6 }, 's'], [.52, { px: .4, py: -.12, tz: -.45, ty: .7, hy: -.6, hz: .2, aRz: 1.6, fR: 0, wR: -1.3, aLz: -.6, fL: .5, lR: -1, kR: -.1, lL: 1, kL: -.7 }, 'i'], [.72, { px: .38, py: -.12, tz: -.45, ty: .8, hy: -.7, hz: .2, aRz: 1, fR: .1, wR: -1.1, aLz: -.6, fL: .5, lR: -.95, kR: -.1, lL: .95, kL: -.7 }, 'o'], [1, 0, 's']]],
  dragC: [[ // 창을 땅에 짚고 포효
    [.24, { py: -.18, tz: -.35, hz: -.1, aRz: .8, fR: 1.4, wR: -.7, aLz: .5, fL: 1.5, lR: -.6, kR: -.8, lL: .8, kL: -1 }, 's'], [.45, { py: .08, tz: .28, hz: .4, aRz: 1.5, aRx: -.4, fR: .3, wR: -.3, aLz: 1, aLx: 1.1, fL: .7, lR: -.45, lL: .5, kL: -.2 }, 'o'], [.8, { py: .02, tz: .25, hz: .36, aRz: 1.45, aRx: -.4, fR: .32, wR: -.3, aLz: .95, aLx: 1.1, fL: .7, lR: -.45, lL: .5, kL: -.2 }, 's'], [1, 0, 's']]],
  dragF: [[ // 창끝으로 불길을 뿜으며 훑는다
    [.22, { px: -.25, py: -.12, tz: .1, ty: -.6, hy: .5, aRz: -.4, fR: 1.7, wR: -1.2, aLz: 1.2, fL: .4, lR: -.6, kR: -.5, lL: .8, kL: -.8 }, 's'], [.32, { px: .25, py: -.14, tz: -.3, ty: .3, hy: -.2, hz: .2, aRz: 1.6, aRy: -.2, fR: .1, wR: -1.4, aLz: .8, fL: .9, lR: -.9, kR: -.2, lL: .95, kL: -.7 }, 'i'], [.82, { px: .2, py: -.14, tz: -.26, ty: .5, hy: -.4, hz: .2, aRz: 1.6, aRy: .2, fR: .1, wR: -1.35, aLz: .8, fL: .9, lR: -.9, kR: -.2, lL: .95, kL: -.7 }, 's'], [1, 0, 's']]]
});
{ // 연발: 활을 겨눈 채 시위만 여덟 번
  const base = { ry: -1, hy: .95, tz: .06, aLz: 1.52, aLy: 1, fL: 0, lR: -.6, kR: -.15, lL: .6, kL: -.35, py: -.1 }, on = Object.assign({}, base, { aRz: 1.5, aRy: -.35, fR: 2.1, pull: .8 }), off = Object.assign({}, base, { aRz: 1.4, aRy: -.7, fR: 1.5, pull: 0, tz: .12 }), k = [[.16, on, 's']];
  for (let i = 0; i < 8; i++) k.push([.2 + i * .075, off, 'o'], [.245 + i * .075, on, 's']); k.push([1, 0, 's']); CLIP.bowR = [k];
}
/* 전직 스킬 동작 */
{
  const W = c => c.find(k => k[2] === 's')[1], H = c => c.find(k => k[2] === 'i')[1];
  const flurry = (cs, t0, st) => { const out = [[t0 - .13, W(cs[0]), 's']]; cs.forEach((c, i) => { out.push([t0 + i * st, H(c), 'i']); if (cs[i + 1]) out.push([t0 + (i + .5) * st, W(cs[i + 1]), 'o']) }); out.push([t0 + (cs.length - .5) * st, H(cs[cs.length - 1]), 'o'], [1, 0, 's']); return [out] };
  const [a, b, c] = CLIP.tank; Object.assign(CLIP, { tankM: flurry([a, b, a], .3, .2), rogueM: flurry([rA, rB, rC], .25, .23), dragM: flurry([dA, dA, dB], .3, .18), healM: flurry([CLIP.heal[0]], .45, .3), mageM: flurry([CLIP.mage[0], CLIP.mage[0]], .4, .24) });
  const on = CLIP.bowR[0][1 - 1][1], off = CLIP.bowR[0][1][1], q = [[.2, on, 's']]; for (let i = 0; i < 4; i++) q.push([.35 + i * .12, off, 'o'], [.41 + i * .12, on, 's']); q.push([1, 0, 's']); CLIP.bowM = [q];
  CLIP.ultM = [[ // 깊이 웅크렸다가 하늘 높이 뛰어올라 내리찍는다
    [.18, { px: -.1, py: -.26, tz: -.5, hz: .3, aRz: -.6, fR: .9, aLz: -.5, fL: .8, lR: -1, kR: -1.4, lL: 1, kL: -1.5 }, 's'], [.42, { px: .3, py: 2.3, tz: .4, hz: .2, aRz: 2.9, aRx: -.4, fR: .6, wR: -.5, aLz: 2.6, aLx: .4, fL: .6, lR: -.7, kR: -1.3, lL: .5, kL: -1.6 }, 'o'],
    [.48, { px: .4, py: 2.35, tz: .5, hz: .1, aRz: 3.05, aRx: -.4, fR: .7, wR: -.4, aLz: 2.8, aLx: .4, fL: .7, lR: -.7, kR: -1.4, lL: .4, kL: -1.7 }, 'l'], [.55, { px: .8, py: -.24, tz: -.7, hz: .5, aRz: .8, fR: 0, wR: -1.2, aLz: .5, fL: .5, lR: -1.1, kR: -.3, lL: 1.1, kL: -1.1 }, 'i'],
    [.78, { px: .8, py: -.26, tz: -.74, hz: .45, aRz: .7, fR: .05, wR: -1.2, aLz: .4, fL: .6, lR: -1.1, kR: -.3, lL: 1.1, kL: -1.1 }, 'o'], [1, 0, 's']]];
  CLIP.ultC = [[ // 두 팔을 벌리며 떠올랐다가 힘을 쏟아 낸다
    [.16, { py: -.16, tz: -.4, hz: .4, aRz: .5, fR: 1.8, aLz: .5, fL: 1.8, lR: -.5, kR: -.8, lL: .5, kL: -.9 }, 's'], [.4, { py: 1.25, tz: .3, hz: -.4, aRz: 2.7, aRx: -.7, fR: .2, aLz: 2.7, aLx: .7, fL: .2, lR: -.2, kR: -.5, lL: .3, kL: -.9 }, 'o'], [.46, { py: 1.32, tz: .34, hz: -.45, aRz: 2.8, aRx: -.8, fR: .2, aLz: 2.8, aLx: .8, fL: .2, lR: -.2, kR: -.5, lL: .3, kL: -.9 }, 'l'],
    [.52, { px: .2, py: 1.15, tz: -.3, hz: .2, aRz: 1.6, fR: 0, wR: -.8, aLz: 1.6, fL: 0, lR: -.3, kR: -.3, lL: .5, kL: -.5 }, 'i'], [.8, { px: .2, py: 1.05, tz: -.26, hz: .15, aRz: 1.55, fR: .05, wR: -.8, aLz: 1.55, fL: .05, lR: -.3, kR: -.4, lL: .5, kL: -.6 }, 'l'], [1, 0, 's']]];
}
const RUN = (t, o) => { // 팔다리가 반대로 교차하고 무릎이 접히는 달리기
  const s = Math.sin(t), c = Math.cos(t); o.lR = s * .95; o.lL = -s * .95; o.kR = -.25 - Math.max(0, c) * 1.15; o.kL = -.25 - Math.max(0, -c) * 1.15;
  o.py = .03 + Math.abs(c) * .1 - .04; o.tz = -.24; o.ty = s * .18; o.hy = -s * .12; o.hz = .1;
};
const samplePose = (clip, base, p, out) => {
  let t0 = 0, a = base; for (const k of clip) { const b = k[1] || base; if (p <= k[0]) { const e = EASE[k[2]](clamp((p - t0) / (k[0] - t0))); for (const n of KEYS) out[n] = mix(a[n] || 0, b[n] || 0, e); return } t0 = k[0]; a = b }
  for (const n of KEYS) out[n] = base[n] || 0;
};

const group = (par, x, y, z, order) => { const o = new T3.Group(); o.position.set(x, y, z); if (order) o.rotation.order = order; par.add(o); return o };
const SKIN = '#ffd2ac', EYE = '#2a2030', BROWN = '#8a5a33';
const LOOK = { tank: ['#3f77d6', '#c9d4e6', '#7a4a2a'], heal: ['#f6f3ff', '#46c08a', '#ffd36b'], bow: ['#3fa35b', '#8a5a33', '#d9713a'], mage: ['#7a4fd0', '#ffc93d', '#e9e3ff'], rogue: ['#45406a', '#6b5a9e', '#2f2a45'], drag: ['#a83a38', '#d8a24a', '#f2ead8'] }, PLATE = { tank: 1, drag: 1 };

/* 전직한 모습. c [옷, 덧댄 쇠·장식, 머리카락], 나머지는 덧붙이는 조각: t 몸통, p 허리, a 어깨(s 좌우), h 머리, f 팔뚝, o 등 뒤에 떠서 도는 장식 */
const both = f => [...f(1), ...f(-1)], pad = (s, a, b, k = 1) => [[0, .06, .05 * s, .36 * k, .2, .32 * k, a], [0, .17, .06 * s, .24 * k, .06, .24 * k, b]], tail = (c, d, l) => both(s => [[-.1, -.26, .3 * s, .4, l, .08, c], [-.1, -.26 - l / 2, .3 * s, .4, .05, .1, d], [-.3, -.24, .16 * s, .08, l, .3, c]]), cape = (c, d, l) => [[-.36, .5 - l / 2, 0, .07, l, .82, c], [-.37, .5 - l, 0, .09, .08, .84, d], [-.3, .52, 0, .2, .1, .66, d]];
const fan = (c, d, n, z = .42) => both(s => Array.from({ length: n }, (_, i) => [-.46, .9 - i * .26, (z + .22 + (n - i) * .1) * s, .07, .15, .62 + (n - i) * .16, i % 2 ? d : c])), ringO = (c, d, r, n = 12) => Array.from({ length: n }, (_, i) => { const q = i / n * 6.283, k = i % 3 === 0; return [k ? .02 : 0, Math.cos(q) * r, Math.sin(q) * r, .07, k ? .24 : .14, k ? .24 : .3, k ? d : c] });
const LOOKJ = {
  tank: [{ c: ['#2f62c4', '#dfe8f5', '#7a4a2a'], a: s => pad(s, '#dfe8f5', '#6aaeff'), t: [[.27, .3, 0, .06, .3, .3, '#dfe8f5'], [.3, .3, 0, .04, .16, .1, '#6aaeff']], p: tail('#2f62c4', '#dfe8f5', .3) },
    { c: ['#f4f4fc', '#ffcf5a', '#c99a50'], a: s => [...pad(s, '#ffcf5a', '#ffffff', 1.2), [-.02, .3, .16 * s, .1, .22, .1, '#ffffff']], t: [...cape('#e8eefc', '#ffcf5a', .95), [.27, .3, 0, .06, .36, .1, '#ffcf5a'], [.27, .34, 0, .06, .1, .32, '#ffcf5a']], p: tail('#f4f4fc', '#ffcf5a', .42) },
    { c: ['#26348a', '#ffe28a', '#eef2ff'], a: s => [...pad(s, '#ffe28a', '#6fd8ff', 1.4), [0, .34, .18 * s, .16, .3, .14, '#ffe28a'], [0, .5, .22 * s, .1, .16, .1, '#6fd8ff']], t: [...cape('#26348a', '#ffe28a', 1.1), [.28, .3, 0, .06, .22, .22, '#6fd8ff']], p: tail('#26348a', '#ffe28a', .46), o: [...ringO('#ffe28a', '#6fd8ff', .98), [0, 0, 0, .05, .5, .16, '#6fd8ff']] }],
  bow: [{ c: ['#2e8f6a', '#7a5a3a', '#d9713a'], a: s => s < 0 ? pad(s, '#7a5a3a', '#8ff0b0') : [], t: [[-.3, .3, 0, .08, .62, .66, '#256e54'], [.1, .5, 0, .42, .12, .72, '#8ff0b0']], h: [[-.44, .7, .3, .12, .5, .1, '#8ff0b0']] },
    { c: ['#22949c', '#e8f0e0', '#e8b060'], a: s => pad(s, '#e8f0e0', '#7ff0e8', 1.1), t: [...cape('#7ff0e8', '#ffffff', .7), [.05, .52, 0, .5, .14, .74, '#e8f0e0']], p: tail('#22949c', '#7ff0e8', .38), h: both(s => [[-.2, .74, .48 * s, .5, .12, .06, '#ffffff'], [-.44, .86, .5 * s, .3, .1, .06, '#7ff0e8']]) },
    { c: ['#fbf4dc', '#ffb83a', '#fff0b0'], a: s => [...pad(s, '#ffb83a', '#ffffff', 1.25), [-.1, .3, .16 * s, .3, .08, .1, '#ffe88a']], t: [...cape('#ff8a3a', '#ffe88a', .9), [.27, .32, 0, .06, .2, .2, '#ff6a3a']], p: tail('#fbf4dc', '#ffb83a', .44), o: [...Array.from({ length: 8 }, (_, i) => { const q = i * .785; return [0, Math.cos(q) * .95, Math.sin(q) * .95, .07, i % 4 === 0 ? .5 : .2, i % 4 === 2 ? .5 : .2, i % 2 ? '#ffb83a' : '#ffe88a'] }), ...ringO('#ffcf5a', '#ffcf5a', .66, 10)] }],
  heal: [{ c: ['#fff6e6', '#5fb4e8', '#ffd36b'], t: [[.05, .5, 0, .52, .14, .74, '#5fb4e8'], [.27, .28, 0, .05, .4, .14, '#5fb4e8']], p: tail('#fff6e6', '#5fb4e8', .36), a: s => [[0, .02, .02 * s, .28, .14, .28, '#5fb4e8']] },
    { c: ['#ffffff', '#f0b83a', '#ffe8a8'], t: [...cape('#ffffff', '#f0b83a', 1), [.05, .52, 0, .54, .14, .76, '#f0b83a'], [.28, .2, 0, .05, .6, .16, '#c0392b']], p: tail('#ffffff', '#f0b83a', .44), a: s => pad(s, '#ffffff', '#f0b83a', 1.05), h: [[0, 1.02, 0, .3, .1, .3, '#f0b83a'], [.1, 1.16, 0, .08, .24, .08, '#fff6c8'], [.1, 1.18, 0, .08, .08, .22, '#fff6c8']] },
    { c: ['#fff2fa', '#ff9ad0', '#fff6e8'], t: [...fan('#ffffff', '#ffe0f2', 4), [.05, .52, 0, .54, .12, .76, '#ff9ad0'], [.28, .3, 0, .06, .2, .2, '#ffe88a']], p: tail('#fff2fa', '#ff9ad0', .46), a: s => pad(s, '#ffd8ec', '#ffffff', 1.1), o: ringO('#ffe88a', '#ffffff', .9, 14) }],
  mage: [{ c: ['#b8443a', '#ffb03a', '#e9e3ff'], t: [[.05, .5, 0, .54, .16, .78, '#ffb03a'], [.27, .28, 0, .05, .16, .16, '#8fe8ff']], p: tail('#b8443a', '#ffb03a', .36), a: s => [[0, .04, .03 * s, .3, .16, .3, s > 0 ? '#ff7a3a' : '#5fc8ff']] },
    { c: ['#2f3f9e', '#6fe0ff', '#cfe8ff'], t: [...cape('#24317e', '#6fe0ff', 1.05), [.05, .52, 0, .54, .12, .76, '#6fe0ff'], [.28, .3, 0, .06, .22, .22, '#ffffff']], p: tail('#2f3f9e', '#6fe0ff', .46), a: s => [...pad(s, '#24317e', '#6fe0ff', 1.15), [0, .34, .16 * s, .12, .18, .12, '#bff4ff']] },
    { c: ['#2a1a5e', '#ff8fe0', '#c8b0ff'], t: [...cape('#1a1040', '#ff8fe0', 1.1), [-.41, .3, .2, .03, .06, .06, '#fff'], [-.41, 0, -.16, .03, .06, .06, '#ffe88a'], [.28, .3, 0, .06, .2, .2, '#ffe88a']], p: tail('#2a1a5e', '#ff8fe0', .48), a: s => [...pad(s, '#3a2680', '#ffe88a', 1.2), [0, .36, .18 * s, .14, .22, .14, '#ff8fe0']], o: [...ringO('#8a6aff', '#ffe88a', 1, 9), ...ringO('#ff8fe0', '#ffffff', .6, 6)] }],
  rogue: [{ c: ['#3a2a5a', '#a06ae0', '#2f2a45'], t: [[.02, .5, 0, .52, .16, .74, '#a06ae0'], [-.4, .3, .16, .1, .7, .16, '#a06ae0']], a: s => s > 0 ? pad(s, '#5a4a80', '#a06ae0') : [] },
    { c: ['#28304e', '#c8d8ff', '#e4eaff'], t: [...cape('#1c2340', '#c8d8ff', .85), [.02, .52, 0, .54, .12, .76, '#c8d8ff']], p: tail('#28304e', '#c8d8ff', .36), a: s => [...pad(s, '#c8d8ff', '#ffffff', 1.05), [-.14, .24, .1 * s, .3, .08, .08, '#ffffff']] },
    { c: ['#1c1424', '#ff4a6a', '#9a1f3a'], t: [...both(s => [[-.42, .5, .5 * s, .06, .7, .5, '#1c1424'], [-.44, .8, .86 * s, .06, .5, .4, '#3a1428'], [-.44, 1.06, 1.02 * s, .06, .3, .12, '#ff4a6a'], [-.42, .1, .4 * s, .06, .3, .3, '#3a1428']]), [.02, .52, 0, .54, .14, .78, '#ff4a6a']], p: tail('#1c1424', '#ff4a6a', .4), a: s => [...pad(s, '#3a1428', '#ff4a6a', 1.2), [0, .32, .18 * s, .1, .24, .1, '#ff4a6a']], h: [[.43, .37, .18, .04, .1, .16, '#ff4a6a'], [.43, .37, -.18, .04, .1, .16, '#ff4a6a']], o: both(s => [[0, .5, .7 * s, .06, .7, .1, '#ffd8e0'], [0, .1, .7 * s, .08, .1, .3, '#ff4a6a'], [0, -.5, .5 * s, .06, .6, .1, '#ffd8e0'], [0, -.16, .5 * s, .08, .1, .3, '#ff4a6a']]) }],
  drag: [{ c: ['#3a5aa8', '#c8d4e6', '#f2ead8'], a: s => [...pad(s, '#c8d4e6', '#8fb8ff', 1.1), [-.06, .28, .1 * s, .24, .1, .1, '#ffffff']], t: [[-.33, .3, 0, .07, .72, .5, '#8fb8ff']], p: tail('#3a5aa8', '#c8d4e6', .32) },
    { c: ['#23805f', '#ffd060', '#e8fff0'], a: s => [...pad(s, '#ffd060', '#4fdcb0', 1.2), [-.06, .3, .16 * s, .1, .3, .1, '#fff6d8'], [-.14, .46, .18 * s, .1, .14, .1, '#fff6d8']], t: [...cape('#1a6a50', '#ffd060', .8), [.27, .3, 0, .07, .3, .4, '#4fdcb0']], p: tail('#23805f', '#ffd060', .4), h: both(s => [[-.1, .92, .34 * s, .3, .14, .12, '#fff6d8'], [-.3, 1.06, .36 * s, .2, .16, .1, '#fff6d8']]) },
    { c: ['#8a1a2a', '#ffc93d', '#ffe08a'], a: s => [...pad(s, '#ffc93d', '#ff7a3a', 1.4), [-.06, .34, .2 * s, .14, .34, .12, '#ffe8b0'], [-.16, .54, .24 * s, .12, .2, .1, '#ffe8b0']], t: [...both(s => [[-.42, .72, .56 * s, .08, .14, .9, '#ffc93d'], [-.44, .46, .6 * s, .06, .42, .74, '#a82030'], [-.44, .14, .72 * s, .06, .3, .4, '#a82030'], [-.42, .94, 1 * s, .1, .3, .12, '#ffe8b0']]), [.28, .3, 0, .07, .3, .3, '#ff7a3a']], p: tail('#8a1a2a', '#ffc93d', .44), h: both(s => [[-.1, .94, .34 * s, .34, .16, .14, '#ffc93d'], [-.32, 1.12, .38 * s, .22, .22, .12, '#ffc93d'], [-.44, 1.32, .4 * s, .12, .2, .1, '#ffe8b0']]) }]
};

/* 전직할수록 화려해지는 머리 장식 */
const plume = (c, d, n, y = 1) => Array.from({ length: n }, (_, i) => [-.1 - i * .16, y + .22 - Math.pow(i - 1, 2) * .05 + (i < 2 ? .06 : 0), 0, .2, .4 - i * .03, .2, i % 2 ? d : c]);
const HEADJ = {
  tank: [plume('#4a90ff', '#bfe0ff', 3), [...plume('#ffffff', '#ffcf5a', 5, 1.04), ...both(s => [[-.1, .7, .54 * s, .34, .4, .1, '#ffcf5a'], [-.3, .94, .56 * s, .24, .3, .08, '#ffffff']])], [...both(s => [[-.12, .8, .56 * s, .4, .5, .1, '#ffe28a'], [-.34, 1.14, .6 * s, .3, .4, .08, '#6fd8ff'], [-.5, 1.44, .62 * s, .2, .28, .08, '#ffffff']]), [.3, 1.14, 0, .14, .46, .16, '#6fd8ff'], [.1, 1.08, 0, .3, .2, .5, '#ffe28a']]],
  bow: [[[-.3, 1.1, .34, .14, .56, .1, '#8ff0b0'], [-.42, 1.34, .34, .14, .34, .1, '#ffffff']], both(s => [[-.2, 1, .5 * s, .5, .2, .08, '#7ff0e8'], [-.48, 1.16, .54 * s, .4, .18, .08, '#ffffff'], [-.72, 1.32, .56 * s, .26, .14, .08, '#7ff0e8']]), [[.32, 1.14, 0, .1, .34, .34, '#ff6a3a'], [.34, 1.14, 0, .1, .2, .2, '#fff6c8'], ...both(s => [[.2, 1.24, .3 * s, .1, .5, .12, '#ffb83a'], [-.1, 1.16, .46 * s, .1, .4, .12, '#ffe88a']]), [.24, 1.42, 0, .1, .4, .12, '#ffe88a']]],
  heal: [[[0, 1.14, 0, .5, .08, .1, '#ffe88a'], [.22, 1.14, 0, .08, .08, .5, '#ffe88a'], [-.22, 1.14, 0, .08, .08, .5, '#ffe88a'], [0, 1.14, .24, .46, .08, .08, '#ffe88a'], [0, 1.14, -.24, .46, .08, .08, '#ffe88a']], [[0, 1.16, 0, .52, .4, .56, '#ffffff'], [0, 1.44, 0, .4, .24, .44, '#ffffff'], [.27, 1.24, 0, .05, .5, .12, '#f0b83a'], [.28, 1.26, 0, .05, .12, .36, '#f0b83a'], [0, 1, 0, .6, .1, .64, '#f0b83a']], [...Array.from({ length: 10 }, (_, i) => { const q = i * .628; return [Math.cos(q) * .5, 1.42, Math.sin(q) * .5, .2, .1, .2, i % 2 ? '#ffffff' : '#ffe88a'] }), [.34, 1.06, 0, .1, .26, .2, '#ff9ad0'], ...both(s => [[.24, 1.06, .26 * s, .1, .2, .14, '#ffffff']])]],
  mage: [[[.42, .98, .3, .16, .3, .16, '#ff7a3a'], [.42, .98, -.3, .16, .3, .16, '#5fc8ff']], [...both(s => [[-.1, 1.2, .62 * s, .14, .44, .14, '#6fe0ff'], [-.1, 1.5, .62 * s, .08, .2, .08, '#ffffff']]), [.5, .98, 0, .1, .28, .28, '#6fe0ff'], [.53, .98, 0, .1, .14, .14, '#ffffff']], [...both(s => [[-.1, 1.34, .7 * s, .12, .5, .16, '#ffe88a'], [-.1, 1.34, .7 * s, .14, .16, .5, '#ffe88a'], [-.1, 1.34, .7 * s, .18, .2, .2, '#ffffff']]), [.52, 1, 0, .1, .4, .12, '#ff8fe0'], [.52, 1, 0, .1, .12, .4, '#ff8fe0']]],
  rogue: [both(s => [[-.1, 1.02, .32 * s, .22, .3, .2, '#3a2a5a'], [-.12, 1.22, .34 * s, .14, .2, .12, '#a06ae0']]), [[.36, 1.06, .16, .08, .14, .26, '#e8f0ff'], [.36, 1.2, .3, .08, .3, .14, '#ffffff'], [.36, 1.06, -.16, .08, .14, .26, '#e8f0ff'], [.36, 1.2, -.3, .08, .3, .14, '#ffffff'], [-.5, .5, .3, .12, .9, .12, '#e4eaff'], [-.5, .5, -.3, .12, .9, .12, '#e4eaff']], [...both(s => [[0, 1.06, .36 * s, .24, .36, .2, '#1c1424'], [-.12, 1.32, .46 * s, .18, .36, .16, '#ff4a6a'], [-.26, 1.58, .5 * s, .12, .26, .12, '#ffd8e0']]), [.36, 1.02, 0, .1, .26, .16, '#ff4a6a']]],
  drag: [both(s => [[-.14, 1.02, .34 * s, .34, .16, .14, '#c8d4e6'], [-.36, 1.12, .36 * s, .2, .14, .12, '#ffffff']]), [[-.1, 1.12, 0, .5, .2, .12, '#4fdcb0'], [-.3, 1.26, 0, .4, .22, .12, '#4fdcb0'], [-.5, 1.1, 0, .2, .4, .12, '#23805f']], [[.3, 1.1, 0, .12, .36, .2, '#ffc93d'], [.1, 1.04, 0, .5, .14, .6, '#ffc93d'], [-.4, .8, 0, .2, .5, .7, '#ff9a3a'], [-.56, .5, 0, .16, .7, .5, '#ffd84a']]]
};

class Unit {
  constructor(mat) {
    this.root = new T3.Group(); this.mat = mat.clone(); this.body = group(this.root, 0, 0, 0); this.meshes = []; this.act = null; this.run = 0; this.t = Math.random() * 9; this.flash = 0; this.flinch = 0; this.push = 0;
  }
  add(par, list) { const m = new T3.Mesh(geo(list), this.mat); m.castShadow = true; m.receiveShadow = true; par.add(m); this.meshes.push(m); return m }
  play(k, dur, c, n) { this.act = { k, dur, c, t: 0, n } }
  hit(f) { this.flash = 1; this.flinch = Math.max(this.flinch, f); }
  common(dt) { this.t += dt; this.flash = Math.max(0, this.flash - dt * 7); this.flinch = Math.max(0, this.flinch - dt * 4.5); const f = this.flash; this.mat.emissive.setRGB(f * .8, f * .7, f * .6); if (this.act) { this.act.t += dt; if (this.act.t >= this.act.dur) this.act = null } }
  dispose() { this.meshes.forEach(m => m.geometry.dispose()); this.mat.dispose() }
}

class Hero extends Unit {
  constructor(role, eq, mat, job = 0) {
    super(mat); this.role = role; const J = job ? LOOKJ[role][job - 1] : {}, [m, n, h] = J.c || LOOK[role], G = {};
    C.SLOTS.forEach(s => { const o = g.Gear.build(role, s, eq[s] ? eq[s].t : -1, eq[s] ? eq[s].q : 0); for (const k in o) G[k] = (G[k] || []).concat(o[k]) }); const on = k => G[k] || [], long = role === 'heal' || role === 'mage';
    const pel = this.pelvis = group(this.body, 0, .42, 0), tor = this.torso = group(pel, 0, 0, 0, 'YZX');
    if (long) this.add(pel, [[0, -.08, 0, .56, .26, .72, m]]);
    if (G.pel) this.add(pel, G.pel); this.add(tor, [[0, .26, 0, .46, .54, .64, m], ...on('tor')]); if (G.back) this.add(tor, G.back); if (G.float) { this.float = group(tor, 0, 0, 0); this.add(this.float, G.float) }
    if (role === 'bow' && !G.back) this.add(tor, [[-.32, .3, .05, .18, .6, .26, BROWN], [-.32, .66, 0, .06, .16, .06, '#fff'], [-.3, .64, .1, .06, .16, .06, '#e0483e']]);
    if (role === 'tank' && !G.back) this.add(tor, [[-.27, .16, 0, .06, .72, .62, '#c23b35']]);
    const leg = z => { const a = group(pel, 0, 0, z); this.add(a, [[0, -.1, 0, .24, .24, .25, PLATE[role] ? n : role === 'rogue' ? '#332e4c' : '#5b4334'], ...on('l')]); const k = group(a, 0, -.2, 0); this.add(k, [[0, -.09, 0, .23, .22, .24, PLATE[role] ? n : role === 'rogue' ? '#332e4c' : '#5b4334'], [.04, -.18, 0, .32, .09, .26, '#3b2b28'], ...on('k')]); return [a, k] };
    [this.lR, this.kR] = leg(.17); [this.lL, this.kL] = leg(-.17);
    const arm = z => { const a = group(tor, 0, .44, z, 'YZX'); this.add(a, [[0, -.12, 0, .2, .32, .2, m]]); const f = group(a, 0, -.27, 0); this.add(f, [...on('f'), [0, -.26, 0, .2, .13, .2, SKIN]]); const w = group(f, 0, -.27, 0); return [a, f, w] };
    [this.aR, this.fR, this.wR] = arm(.42); [this.aL, this.fL, this.wL] = arm(-.42);
    if (J.t) this.add(tor, J.t); if (J.p) this.add(pel, J.p); if (J.a) [[this.aR, 1], [this.aL, -1]].forEach(([a, s]) => { const l = J.a(s); if (l.length) this.add(a, l) }); if (J.o) { this.orn = group(tor, -.66, .62, 0, 'YXZ'); this.orn.rotation.y = .45; this.orn.scale.setScalar(1.3); this.add(this.orn, J.o) }
    const hd = this.head = group(tor, 0, .54, 0, 'YZX');
    const L = [[0, .42, 0, .84, .82, .86, SKIN], [-.05, .82, 0, .92, .16, .94, h], [-.38, .46, 0, .2, .74, .94, h], [-.16, .56, .44, .5, .46, .08, h], [-.16, .56, -.44, .5, .46, .08, h], [.41, .72, 0, .1, .16, .88, h], [.42, .36, .18, .04, .22, .12, EYE], [.42, .36, -.18, .04, .22, .12, EYE], [.445, .42, .16, .02, .07, .05, '#fff'], [.445, .42, -.2, .02, .07, .05, '#fff'], [.42, .2, .31, .03, .07, .13, '#f79a94'], [.42, .2, -.31, .03, .07, .13, '#f79a94'], [.42, .15, 0, .03, .05, .12, '#a5574a']];
    if (long) L.push([-.42, .04, 0, .19, .68, .8, h]); L.push(...on('head')); if (J.h) L.push(...J.h); if (job) L.push(...HEADJ[role][job - 1]);
    this.add(hd, L); this.tip = new T3.Object3D(); this.grip = new T3.Object3D();
    if (G.wR) this.add(this.wR, G.wR); if (G.fL) this.add(this.fL, G.fL);
    if (role !== 'bow') { this.wR.add(this.tip, this.grip); this.tip.position.set({ tank: 1.1, rogue: .7, drag: 1.6 }[role] || 1.15, 0, 0); this.grip.position.set({ tank: .25, rogue: .12, drag: .9 }[role] || .6, 0, 0) }
    if (role === 'rogue') this.add(this.wL, G.wL);
    if (role === 'bow') {
      this.add(this.wL, G.wL);
      const st = () => { const s = this.add(this.wL, [[.5, 0, 0, 1, .022, .022, '#fff']]); s.castShadow = false; return s }; this.s1 = st(); this.s2 = st();
      this.arrow = group(this.wL, 0, 0, 0); this.add(this.arrow, [[0, -.36, 0, .035, .78, .035, '#d9b98a'], [0, -.78, 0, .09, .12, .09, '#e8eef8'], [0, -.04, 0, .1, .14, .03, '#e0483e']]); this.wL.add(this.tip); this.tip.position.set(0, -.8, 0); this.wL.scale.setScalar(1.4);
    }
    this.pose = {}; this.a = {}; KEYS.forEach(k => this.pose[k] = 0); this.fall = 0;
  }
  update(dt, moving, dead) {
    this.common(dt); const B = STANCE[this.role], o = {}, t = this.t; this.run = clamp(this.run + (moving ? dt : -dt) * 7);
    for (const k of KEYS) o[k] = B[k] || 0;
    const br = Math.sin(t * 2.6); o.tz += br * .025; o.py += br * .012; o.hz -= br * .03; o.aRz += br * .04; o.aLz -= br * .03;
    if (this.run > 0) { const r = {}; RUN(t * 11, r); const s = Math.sin(t * 11), up = PLATE[this.role] ? .5 : 1; r.aRz = .3 - s * .6 * up; r.aLz = (this.role === 'tank' ? .8 : .3) + s * .6 * up; for (const k in r) o[k] = mix(o[k], r[k], this.run) }
    if (this.act) { const a = this.act, set = CLIP[a.k], clip = set[(a.n || 0) % set.length], p = a.t / a.dur; samplePose(clip, B, p, this.a); const w = Math.min(1, a.t / .05) * (p > .9 ? 1 - (p - .9) / .1 : 1); for (const k of KEYS) o[k] = mix(o[k], this.a[k], w) }
    if (this.flinch > 0 && !this.act) { const f = this.flinch; o.tz += f * .4; o.hz += f * .3; o.px -= f * .12; o.aRz -= f * .4; o.aLz -= f * .3 }
    this.fall = clamp(this.fall + (dead ? dt * 1.9 : -dt * 3)); if (this.fall > 0) { const f = this.fall < .75 ? EASE.i(this.fall / .75) : 1 - Math.sin((this.fall - .75) * 12.5) * .06; for (const k of KEYS) o[k] *= 1 - f; o.rz = f * 1.5; o.py = .14 * f; o.aRz = f * 1.9; o.aRx = -f * .6; o.aLz = f * 1.6; o.aLx = f * .7; o.lL = f * .5; o.kL = -f * .8; o.hz = f * .15 }
    const q = this.pose = o; this.body.position.set(q.px, q.py, 0); this.body.rotation.set(0, q.ry, q.rz);
    this.torso.rotation.set(0, q.ty, q.tz); this.head.rotation.set(0, q.hy, q.hz);
    this.aR.rotation.set(q.aRx, q.aRy, q.aRz); this.aL.rotation.set(q.aLx, q.aLy, q.aLz); this.fR.rotation.z = q.fR; this.fL.rotation.z = q.fL; this.wR.rotation.z = q.wR; this.wL.rotation.z = q.wL;
    this.lR.rotation.z = q.lR; this.lL.rotation.z = q.lL; this.kR.rotation.z = q.kR; this.kL.rotation.z = q.kL;
    if (this.orn) { if (this.role === 'rogue') this.orn.rotation.x = Math.sin(t * 1.4) * .25; else this.orn.rotation.x = t * .5; this.orn.position.y = .62 + Math.sin(t * 2) * .05 }
    if (this.float) { this.float.position.y = Math.sin(t * 2.2) * .07; this.float.position.z = Math.sin(t * 1.3) * .04 }
    if (this.role === 'bow') {
      const ny = .15 + q.pull * .42, l = Math.hypot(.58, ny - .15), an = Math.atan2(ny - .15, .58);
      this.s1.position.set(.58, .15, 0); this.s1.rotation.z = Math.PI - an; this.s2.position.set(-.58, .15, 0); this.s2.rotation.z = an; this.s1.scale.x = this.s2.scale.x = l; this.arrow.position.y = ny; const a = this.act; this.arrow.visible = !!a && a.t / a.dur > .13 && (a.k === 'bowR' || a.k === 'bowM' ? this.pose.pull > .3 : a.k !== 'bowB' && a.t / a.dur < a.c);
    }
  }
}

/* 괴물 */
/* 보스 전용 동작. [시각(0~1), 자세] 를 잇는다. y 높이, x 앞뒤, ry 온몸 돌기, tz 숙이기(-), hz 고개, aR·aL 팔 들기, sp 팔 벌리기, fR·fL 팔꿈치, py 앉기, l 다리 벌리기, s 크기 */
const MOVE = {
  mQuake: [[0, {}], [.26, { tz: .3, aR: 2.8, aL: 2.8, fR: .3, fL: .3, hz: .3, py: -.1 }], [.44, { y: .55, tz: .35, aR: 3, aL: 3, fR: .2, fL: .2, l: .2 }], [.56, { y: 0, tz: -.85, aR: .8, aL: .8, py: -.2, l: .55, x: .25 }], [.78, { tz: -.75, aR: .7, aL: .7, py: -.17, l: .5, x: .2 }], [1, {}]],
  bRoar: [[0, {}], [.24, { tz: -.55, aR: .5, aL: .5, fR: 1.7, fL: 1.7, hz: -.5, py: -.14, l: .3 }], [.42, { tz: .4, aR: .7, aL: .7, sp: 1.25, fR: .3, fL: .3, hz: .6, l: .45, y: .05 }], [.82, { tz: .34, aR: .8, aL: .8, sp: 1.2, fR: .4, fL: .4, hz: .5, l: .45 }], [1, {}]],
  bRoot: [[0, {}], [.34, { tz: .4, aR: 2.9, aL: 2.9, fR: .3, fL: .3, hz: .2, y: .12 }], [.5, { tz: -.95, aR: .9, aL: .9, fR: .1, fL: .1, hz: .5, py: -.2, l: .5, x: .25 }], [.8, { tz: -.9, aR: .85, aL: .85, fR: .1, fL: .1, hz: .4, py: -.19, l: .5, x: .25 }], [1, {}]],
  bSpin: [[0, {}], [.2, { ry: -.9, sp: .5, aR: .4, aL: .4, py: -.12, tz: -.2 }], [.3, { ry: .6, sp: 1.45, fR: .1, fL: .1, py: -.08, l: .3 }], [.82, { ry: 18.2, sp: 1.45, fR: .1, fL: .1, py: -.08, l: .3 }], [.92, { ry: 18.85, sp: .5, py: -.1, l: .3 }], [1, { ry: 18.85 }]],
  bRaise: [[0, {}], [.22, { tz: -.3, aR: .3, aL: .3, fR: 1.3, fL: 1.3, py: -.12, hz: -.2 }], [.5, { tz: .28, aR: 2.7, aL: 2.7, sp: .5, fR: .2, fL: .2, hz: .5, y: .08 }], [.84, { tz: .3, aR: 2.8, aL: 2.8, sp: .65, fR: .2, fL: .2, hz: .5, y: .04 }], [1, {}]],
  bThrow: [[0, {}], [.22, { tz: -.85, aR: .9, aL: .9, fR: .5, fL: .5, py: -.16, l: .35 }], [.46, { tz: .45, aR: 2.9, aL: 2.9, fR: .5, fL: .5, hz: .1, x: -.12, l: .4 }], [.58, { tz: -.6, aR: 1.3, aL: 1.3, fR: 0, fL: 0, hz: .3, x: .3, l: .6 }], [.76, { tz: -.55, aR: .7, aL: .7, fR: .1, fL: .1, x: .25, l: .5 }], [1, {}]],
  bJump: [[0, {}], [.24, { tz: -.4, aR: -.6, aL: -.6, py: -.24, hz: .2 }], [.44, { y: 1.35, tz: .2, aR: 2.9, aL: 2.9, sp: .3, l: .2, x: .1 }], [.54, { y: 1.2, tz: .1, aR: 2.9, aL: 2.9, l: .3, x: .2 }], [.62, { y: 0, tz: -.75, aR: .7, aL: .7, py: -.22, l: .7, x: .3 }], [.8, { tz: -.6, aR: .6, aL: .6, py: -.18, l: .6, x: .25 }], [1, {}]],
  bGuard: [[0, {}], [.3, { sp: 1.2, aR: .5, aL: .5, tz: .2 }], [.5, { aR: 1.5, aL: 1.5, sp: -.35, fR: 1.2, fL: 1.2, tz: -.25, py: -.12, l: .3 }], [.85, { aR: 1.5, aL: 1.5, sp: -.35, fR: 1.2, fL: 1.2, tz: -.22, py: -.1, l: .3 }], [1, {}]],
  bBeam: [[0, {}], [.28, { tz: -.4, aR: .9, aL: .9, fR: 1.8, fL: 1.8, sp: -.2, py: -.1, hz: -.2 }], [.38, { tz: .22, aR: -.5, aL: -.5, sp: .8, fR: .2, fL: .2, hz: .1, l: .45, x: -.08 }], [.82, { tz: .16, aR: -.5, aL: -.5, sp: .85, fR: .2, fL: .2, hz: .1, l: .45, x: -.14 }], [1, {}]],
  bBreath: [[0, {}], [.3, { tz: .5, hz: .5, aR: -.5, aL: -.5, sp: .5, s: .07, x: -.1 }], [.38, { tz: -.55, hz: .35, aR: -.4, aL: -.4, sp: .7, fR: .2, fL: .2, l: .45, x: .2 }], [.8, { tz: -.5, hz: .4, aR: -.4, aL: -.4, sp: .75, fR: .2, fL: .2, l: .45, x: .2 }], [1, {}]],
  bRush: [[0, {}], [.18, { ty: .8, aR: -.7, fR: 1.8, aL: .9, fL: 1.4, tz: -.1, py: -.08, l: .3 }], [.28, { ty: -.8, aR: 1.6, fR: 0, aL: -.5, fL: 1.8, tz: -.3, x: .45, l: .6 }], [.38, { ty: -.9, aR: .6, fR: 1.2, aL: -.7, fL: 1.9, x: .3, l: .3 }], [.47, { ty: .8, aL: 1.6, fL: 0, aR: -.5, fR: 1.8, tz: -.3, x: .5, l: -.5 }], [.57, { ty: .3, aR: 2.7, aL: 2.7, fR: .4, fL: .4, tz: .35, x: .2 }], [.66, { aR: .9, aL: .9, tz: -.7, py: -.16, x: .5, l: .6 }], [.82, { aR: .7, aL: .7, tz: -.6, py: -.14, x: .4, l: .5 }], [1, {}]],
  bBlink: [[0, {}], [.22, { aR: 2.6, fR: .8, sp: .5, tz: .25, y: .2, ry: -.4 }], [.36, { aR: 2.8, fR: .9, tz: .3, y: .4, s: -.98 }], [.43, { aR: 2.8, fR: .9, tz: .35, y: .3, ty: .8, s: -.98 }], [.48, { aR: 2.9, fR: .8, tz: .4, y: .25, ty: .9 }], [.56, { aR: .7, fR: 0, tz: -.6, ty: -.9, x: .3, l: .6 }], [.7, { aR: .6, fR: .1, tz: -.5, ty: -.8, x: .3, l: .5 }], [.76, { s: -.98, y: .3 }], [.82, { s: -.98, y: .3 }], [.9, { y: .15 }], [1, {}]],
  bCast: [[0, {}], [.3, { y: .3, tz: .2, aR: 1.2, aL: 1.2, sp: 1.2, fR: .8, fL: .8, hz: .2, l: .15 }], [.36, { y: .34, tz: -.25, aR: 1.6, aL: .4, sp: .4, fR: 0, fL: .8, l: .2 }], [.5, { y: .38, tz: -.2, aR: .5, aL: 1.6, sp: .4, fR: .8, fL: 0, l: .2 }], [.64, { y: .36, tz: -.25, aR: 1.6, aL: .5, sp: .4, fR: 0, fL: .8, l: .2 }], [.82, { y: .3, tz: -.3, aR: 1.6, aL: 1.6, sp: .2, fR: 0, fL: 0, l: .2 }], [1, {}]],
  bSun: [[0, {}], [.2, { tz: .25, aR: 2.8, aL: 2.8, sp: .45, y: .3, hz: .5, l: .15 }], [.52, { tz: .4, aR: 3, aL: 3, sp: .5, y: .55, hz: .6, l: .15 }], [.6, { tz: -.6, aR: 1, aL: 1, sp: .2, y: .4, hz: .2, l: .2 }], [.82, { tz: -.5, aR: .8, aL: .8, sp: .3, y: .15, l: .3 }], [1, {}]]
};
const poseAt = (k, p) => { const F = MOVE[k]; let i = 0; while (i < F.length - 2 && p > F[i + 1][0]) i++; const a = F[i], b = F[i + 1], t = clamp((p - a[0]) / (b[0] - a[0])), u = k === 'bSpin' && i === 2 ? t : EASE.s(t), o = {}; for (const q of ['x', 'y', 'ry', 'tz', 'ty', 'hz', 'aR', 'aL', 'sp', 'fR', 'fL', 'py', 'l', 's']) o[q] = mix(a[1][q] || 0, b[1][q] || 0, u); o.w = Math.min(1, p / .12, (1 - p) / .14); return o };
/* 보스별 생김새: h 머리, t 몸통, a 어깨, f 주먹 (s: 오른쪽 1, 왼쪽 -1) */
const GEM = (x, y, z, s, c) => [x, y, z, s, s, s, c];
const LOOKS = {
  '시련의 문지기': { h: () => [[0, .44, 0, .62, .16, .66, '#5a6484'], [.04, .56, 0, .5, .1, .54, '#dfe8f5'], [0, .72, .24, .16, .24, .12, '#5a6484'], [0, .72, -.24, .16, .24, .12, '#5a6484'], [.32, .3, 0, .06, .1, .5, '#6fd8ff']], t: () => [[.37, .3, 0, .07, .5, .12, '#ffd23a'], [.38, .36, 0, .07, .12, .4, '#ffd23a'], [.02, .02, 0, .74, .14, .96, '#5a6484']], a: s => [[0, .22, .06 * s, .5, .22, .46, '#5a6484'], [0, .36, .08 * s, .36, .08, .34, '#6fd8ff']], f: () => [[.04, -.3, 0, .48, .3, .46, '#5a6484'], [.04, -.14, 0, .46, .06, .44, '#ffd23a']] },
  '거울의 기사': { h: () => [[.02, .42, 0, .58, .2, .62, '#dff4ff'], [.3, .26, 0, .08, .3, .5, '#5f88c0'], [.35, .24, 0, .04, .06, .4, '#ffffff'], [-.1, .72, 0, .5, .3, .08, '#8fe0ff'], [-.3, .92, 0, .3, .24, .08, '#ffffff']], t: () => [[.37, .3, 0, .06, .5, .5, '#e8fbff'], [.4, .38, .08, .04, .3, .1, '#ffffff'], [.4, .24, -.12, .04, .2, .08, '#ffffff'], [-.4, .3, 0, .08, 1.1, .9, '#5f88c0']], a: s => [[0, .2, .1 * s, .52, .4, .14, '#e8fbff'], [0, .2, .18 * s, .34, .24, .08, '#8fe0ff']], f: s => [[.1, -.3, .16 * s, .6, .6, .08, '#dff4ff'], [.1, -.3, .2 * s, .4, .4, .06, '#ffffff']] },
  '별의 심판자': { h: () => [[0, .46, 0, .5, .14, .54, '#ffe88a'], [.1, .66, 0, .14, .4, .14, '#ffe88a'], [.1, .7, 0, .12, .12, .5, '#ffe88a'], [.31, .2, .12, .05, .1, .14, '#ffffff'], [.31, .2, -.12, .05, .1, .14, '#ffffff']], t: () => [[.38, .3, 0, .06, .3, .3, '#ffe88a'], [.4, .3, 0, .06, .16, .16, '#ffffff'], [-.44, .5, .7, .08, .9, .4, '#2a1a5e'], [-.44, .5, -.7, .08, .9, .4, '#2a1a5e'], [-.4, .9, .5, .1, .12, .8, '#ffc8ff'], [-.4, .9, -.5, .1, .12, .8, '#ffc8ff']], a: s => [[0, .24, .08 * s, .46, .2, .42, '#ffe88a'], [0, .48, .12 * s, .14, .3, .14, '#ffc8ff']], f: s => [[.04, -.3, 0, .46, .1, .44, '#ffe88a'], [.04, -.56, 0, .24, .14, .24, '#ffc8ff']] },
  '고목 거인': { h: () => [[0, .5, 0, .74, .26, .78, '#4f9a3c'], [-.05, .7, .05, .54, .24, .56, '#6fbf4a'], [.2, .56, .3, .26, .2, .24, '#e8923c'], [-.28, .54, -.3, .3, .22, .28, '#d8683a'], [.3, .02, 0, .1, .2, .34, '#6fa04a'], [.32, -.1, 0, .08, .16, .2, '#5b8a3c']], t: () => [[-.36, .3, .1, .1, .5, .3, '#5b8a3c'], [.36, .14, .28, .05, .3, .1, '#5b3f2a'], [.36, .1, -.3, .05, .24, .08, '#5b3f2a']], a: s => [[-.04, .24, .04 * s, .12, .36, .12, '#6a4a30'], [.06, .42, .12 * s, .3, .2, .3, s > 0 ? '#6fbf4a' : '#e8923c'], [-.1, .3, -.04 * s, .08, .3, .08, '#6a4a30']], f: s => [[.2, -.44, .1 * s, .12, .1, .1, '#5b3f2a'], [.2, -.44, -.1 * s, .12, .1, .1, '#5b3f2a'], [0, -.1, 0, .44, .08, .42, '#5b8a3c']] },
  '바위 군주': { h: () => [[.06, .48, 0, .5, .12, .54, '#ffc93d'], [.24, .6, .18, .12, .18, .1, '#ffc93d'], [.24, .6, -.18, .12, .18, .1, '#ffc93d'], [.24, .64, 0, .12, .26, .1, '#ffc93d'], GEM(.31, .52, 0, .1, '#5fd8ff'), [.3, 0, 0, .1, .14, .4, '#5a6270']], t: () => [[-.4, .5, .2, .24, .5, .26, '#8f98a8'], [-.42, .44, -.2, .24, .38, .24, '#a8b0be'], [-.4, .82, 0, .16, .3, .18, '#5fd8ff'], [.36, .1, 0, .06, .1, .5, '#5a6270']], a: s => [[0, .26, .08 * s, .46, .26, .42, '#969fae'], [-.02, .48, .12 * s, .2, .26, .2, '#b4bccb'], [.12, .42, .2 * s, .1, .22, .1, '#5fd8ff']], f: () => [[.04, -.3, 0, .5, .34, .48, '#8f98a8']] },
  '황금 골렘': { h: () => [[-.02, .42, 0, .56, .16, .62, '#3f78c8'], [-.02, .3, 0, .5, .08, .64, '#ffe07a'], [-.08, .12, .3, .3, .46, .1, '#3f78c8'], [-.08, .12, -.3, .3, .46, .1, '#3f78c8'], [-.08, .02, .32, .3, .08, .1, '#ffe07a'], [-.08, .02, -.32, .3, .08, .1, '#ffe07a'], [.28, .46, 0, .12, .24, .1, '#ffd23a'], GEM(.33, .5, 0, .09, '#ff4a5a'), [.3, -.1, 0, .1, .2, .1, '#3f78c8']], t: () => [[.36, .32, 0, .08, .34, .34, '#b8801c'], [.4, .32, 0, .06, .22, .22, '#ff4a5a'], [.02, .66, 0, .72, .08, .8, '#3f78c8'], [.36, .06, 0, .06, .1, .5, '#3f78c8']], a: s => [[0, .2, .04 * s, .46, .12, .44, '#3f78c8'], [0, .12, .04 * s, .44, .08, .42, '#ffe88a']], f: () => [[.02, -.06, 0, .44, .1, .42, '#3f78c8'], [.02, -.32, 0, .44, .06, .42, '#fff0a8']] },
  '빙하 거인': { h: () => [[.02, .5, .2, .14, .34, .14, '#e8fbff'], [.02, .5, -.2, .14, .34, .14, '#e8fbff'], [.06, .52, 0, .16, .5, .16, '#c8f2ff'], [.3, -.06, 0, .1, .22, .4, '#ffffff'], [.3, -.22, .06, .08, .2, .1, '#e8fbff'], [.3, -.2, -.1, .08, .14, .08, '#e8fbff'], [.32, .33, 0, .06, .06, .42, '#ffffff']], t: () => [[-.36, .62, .24, .2, .5, .2, '#d8f6ff'], [-.4, .66, -.16, .2, .66, .2, '#b8ecff'], [-.34, .34, 0, .14, .5, .5, '#8fd4f0'], [.02, .7, 0, .74, .1, .96, '#ffffff']], a: s => [[0, .2, .04 * s, .44, .12, .4, '#ffffff'], [-.02, .4, .14 * s, .16, .4, .16, '#c8f2ff'], [.12, -.3, .14 * s, .08, .2, .08, '#e8fbff']], f: s => [[.12, -.56, .1 * s, .12, .24, .12, '#e8fbff'], [.12, -.54, -.1 * s, .12, .2, .12, '#c8f2ff'], [-.08, -.54, 0, .12, .2, .12, '#e8fbff']] },
  '용암 거인': { h: () => [[-.02, .5, .24, .14, .3, .14, '#3a2028'], [-.02, .7, .3, .1, .2, .1, '#5a3038'], [-.02, .5, -.24, .14, .3, .14, '#3a2028'], [-.02, .7, -.3, .1, .2, .1, '#5a3038'], [.08, .42, 0, .3, .08, .28, '#ffb03a'], [.3, .02, 0, .06, .08, .3, '#ffd84a']], t: () => [[-.36, .5, 0, .34, .4, .6, '#3a2028'], [-.38, .76, 0, .26, .2, .4, '#4a2830'], [-.38, .87, 0, .18, .06, .28, '#ffc84a'], [.36, .3, .2, .05, .34, .07, '#ffb03a'], [.36, .2, -.16, .05, .3, .07, '#ff8a2a'], [.36, .36, .04, .05, .07, .34, '#ffd84a'], [.02, .68, 0, .6, .06, .8, '#3a2028']], a: s => [[0, .2, .06 * s, .46, .16, .42, '#3a2028'], [0, .3, .1 * s, .26, .1, .24, '#ffb03a'], [.16, -.12, 0, .04, .3, .08, '#ffb03a']], f: () => [[.04, -.34, 0, .48, .3, .46, '#3a2028'], [.06, -.34, 0, .48, .06, .48, '#ffb03a'], [.04, -.51, 0, .4, .06, .4, '#ff7a2a']] },
  '심연의 왕': { h: () => [[.04, .46, 0, .52, .12, .56, '#2a1850'], [.2, .64, .2, .1, .3, .1, '#c07aff'], [.2, .64, -.2, .1, .3, .1, '#c07aff'], [.24, .7, 0, .1, .42, .1, '#e8a8ff'], [-.14, .62, .24, .1, .24, .1, '#c07aff'], [-.14, .62, -.24, .1, .24, .1, '#c07aff'], [.31, .22, .12, .05, .08, .16, '#ff6ad0'], [.31, .22, -.12, .05, .08, .16, '#ff6ad0']], t: () => [[.38, .34, 0, .06, .26, .26, '#ff6ad0'], [.4, .34, 0, .06, .14, .14, '#ffd8ff'], [-.38, .64, 0, .12, .24, 1.1, '#2a1850']], a: s => [[0, .22, .06 * s, .46, .16, .42, '#2a1850'], [-.04, .44, .16 * s, .14, .36, .14, '#c07aff'], [.1, .36, .2 * s, .1, .2, .1, '#8a4ae0']], f: s => [[.18, -.56, .1 * s, .1, .22, .08, '#e8a8ff'], [.18, -.56, -.1 * s, .1, .22, .08, '#e8a8ff'], [0, -.1, 0, .44, .1, .42, '#2a1850']] },
  '폭풍의 천왕': { h: () => [[.04, .46, 0, .54, .1, .58, '#ffd84a'], [.26, .6, 0, .1, .34, .12, '#fff3a0'], [.2, .56, .22, .1, .22, .1, '#ffd84a'], [.2, .56, -.22, .1, .22, .1, '#ffd84a'], [.24, -.02, 0, .2, .2, .4, '#ffffff'], [.2, -.18, 0, .16, .18, .26, '#dce8ff'], [-.1, .4, .34, .5, .24, .1, '#ffffff'], [-.36, .54, .4, .3, .2, .08, '#dce8ff'], [-.1, .4, -.34, .5, .24, .1, '#ffffff'], [-.36, .54, -.4, .3, .2, .08, '#dce8ff']], t: () => [[.38, .3, 0, .06, .4, .1, '#ffe86a'], [.39, .4, .08, .05, .1, .2, '#ffe86a'], [.39, .22, -.08, .05, .1, .2, '#ffe86a'], [0, .02, 0, .72, .12, .96, '#ffd84a']], a: s => [[0, .2, .04 * s, .5, .22, .46, '#ffffff'], [-.06, .36, .1 * s, .36, .16, .36, '#dce8ff'], [-.02, .46, .16 * s, .1, .22, .1, '#ffd84a']], f: s => [[0, -.06, 0, .46, .1, .44, '#ffd84a'], [.24, -.3, .1 * s, .06, .24, .08, '#ffe86a']] },
  '태엽 군주': { h: () => [[.05, .48, 0, .56, .12, .6, '#5a4038'], [0, .62, 0, .4, .22, .42, '#5a4038'], [0, .56, 0, .43, .06, .45, '#ffb85a'], [.31, .2, .13, .07, .2, .2, '#ffb85a'], [.35, .2, .13, .05, .12, .12, '#8ff0e0'], [.3, .02, 0, .08, .08, .36, '#d8d0c8'], [-.16, .84, .1, .12, .3, .12, '#7a7480']], t: () => [[.37, .32, 0, .06, .46, .46, '#5a4038'], [.4, .32, 0, .06, .34, .34, '#ff8a3a'], [.42, .32, 0, .06, .16, .16, '#fff0a0'], [.41, .32, 0, .05, .06, .46, '#ffb85a'], [.41, .32, 0, .05, .46, .06, '#ffb85a'], [-.46, .4, 0, .26, .12, .12, '#d8a24a'], [-.62, .56, 0, .1, .26, .2, '#d8a24a'], [-.62, .24, 0, .1, .26, .2, '#d8a24a'], [-.3, .84, .3, .14, .4, .14, '#7a7480'], [-.3, .84, -.3, .14, .4, .14, '#7a7480']], a: s => [[0, .1, .2 * s, .5, .5, .1, '#d8a24a'], [0, .1, .24 * s, .24, .24, .1, '#5a4038'], [0, .4, .2 * s, .12, .14, .1, '#d8a24a'], [.3, .1, .2 * s, .14, .12, .1, '#d8a24a'], [-.3, .1, .2 * s, .14, .12, .1, '#d8a24a']], f: s => [[.02, -.12, 0, .46, .08, .44, '#ffb85a'], [.02, -.32, .22 * s, .3, .1, .06, '#7a7480'], [.24, -.44, 0, .1, .1, .34, '#d8d0c8']] }
};
class Monster extends Unit {
  constructor(u, mat) {
    super(mat); const c = u.col, d = shade(c, .72), l = shade(c, 1.35), kind = this.kind = u.kind; this.size = [1, 1.45, 2.05][u.rank]; this.rank = u.rank; const B = group(this.body, 0, 0, 0); this.b = B;
    const eyes = (x, y, z, s = 1) => [[x, y, z, .05, .2 * s, .13 * s, EYE], [x, y, -z, .05, .2 * s, .13 * s, EYE], [x + .02, y + .05 * s, z - .02, .03, .06 * s, .05 * s, '#fff'], [x + .02, y + .05 * s, -z - .02, .03, .06 * s, .05 * s, '#fff']];
    this.p = {}; const P = this.p, N = (n, x, y, z, list, par = B) => { P[n] = group(par, x, y, z, 'YZX'); if (list.length) this.add(P[n], list); return P[n] };
    if (kind === 'slime') { this.add(B, [[0, .36, 0, .98, .66, .98, c], [0, .06, 0, 1.08, .14, 1.08, d], [0, .72, 0, .74, .12, .74, l], ...eyes(.5, .4, .2), [.5, .24, 0, .04, .08, .16, '#8a2f3f']]); N('leaf', 0, .78, 0, [[0, .1, 0, .08, .2, .08, '#4d8f3a'], [.1, .24, 0, .32, .1, .2, '#58b545']]) }
    if (kind === 'beast') {
      N('tor', 0, .52, 0, [[0, 0, 0, 1.02, .5, .56, c], [-.05, .28, 0, .8, .1, .2, d], [0, -.2, 0, .8, .14, .46, l]]);
      N('head', .52, .16, 0, [[.16, .04, 0, .5, .5, .54, c], [.46, -.08, 0, .22, .22, .32, l], [.58, -.02, 0, .04, .1, .16, EYE], [.02, .34, .2, .14, .2, .14, d], [.02, .34, -.2, .14, .2, .14, d], [.46, -.22, .14, .1, .16, .07, '#fff'], [.46, -.22, -.14, .1, .16, .07, '#fff'], ...eyes(.42, .13, .18, .7)], P.tor);
      N('tail', -.5, .1, 0, [[-.16, .06, 0, .34, .12, .12, d]], P.tor); [['fR', .34, .18], ['fL', .34, -.18], ['bR', -.34, .18], ['bL', -.34, -.18]].forEach(([n, x, z]) => N(n, x, .34, z, [[0, -.16, 0, .19, .34, .18, d]]));
    }
    if (kind === 'bat') { this.add(B, [[0, 1.2, 0, .54, .54, .56, c], [.02, 1.54, .18, .16, .2, .14, d], [.02, 1.54, -.18, .16, .2, .14, d], ...eyes(.28, 1.26, .14, .8), [.28, 1.05, .09, .05, .1, .06, '#fff'], [.28, 1.05, -.09, .05, .1, .06, '#fff'], [0, .9, .1, .1, .12, .1, d], [0, .9, -.1, .1, .12, .1, d]]);
      [1, -1].forEach(s => { const a = N(s > 0 ? 'wR' : 'wL', 0, 1.26, s * .27, [[0, 0, s * .22, .42, .07, .46, d]]); N(s > 0 ? 'vR' : 'vL', 0, 0, s * .44, [[-.04, 0, s * .2, .32, .06, .4, c], [-.12, -.02, s * .42, .16, .05, .14, d]], a) }) }
    if (kind === 'ghost') { this.add(B, [[0, .95, 0, .7, .74, .7, c], [0, 1.36, 0, .52, .12, .52, l], ...eyes(.36, 1.05, .17), [.36, .82, 0, .04, .12, .14, EYE]]); N('t1', 0, .62, 0, [[0, -.08, 0, .58, .22, .58, c]]); N('t2', 0, -.2, 0, [[-.05, -.06, 0, .4, .2, .4, d]], P.t1); N('t3', 0, -.18, 0, [[-.1, -.04, 0, .22, .16, .22, d]], P.t2); N('aR', .05, .98, .42, [[.1, -.08, 0, .34, .16, .15, l]]); N('aL', .05, .98, -.42, [[.1, -.08, 0, .34, .16, .15, l]]) }
    if (kind === 'plant') { this.add(B, [[0, .08, 0, .8, .16, .8, '#7a5236']]); const s = N('s1', 0, .14, 0, [[0, .18, 0, .34, .4, .34, c]]), s2 = N('s2', 0, .36, 0, [[0, .15, 0, .3, .34, .3, d]], s), h = N('head', 0, .3, 0, [[0, .28, 0, .66, .5, .66, c], [0, .56, 0, .42, .12, .42, '#ff7f9f'], [0, .66, 0, .2, .12, .2, '#ffd95a'], ...eyes(.34, .34, .16, .9), [.34, .14, 0, .05, .1, .26, '#7d2438']], s2); N('aR', 0, .22, .16, [[.05, 0, .16, .14, .13, .34, d], [.05, .14, .3, .14, .3, .14, c]], s2); N('aL', 0, .22, -.16, [[.05, 0, -.16, .14, .13, .34, d], [.05, .14, -.3, .14, .3, .14, c]], s2) }
    if (kind === 'golem') {
      const pel = N('pel', 0, .42, 0, [[0, .02, 0, .5, .2, .56, d]]), t = N('tor', 0, .1, 0, [[0, .34, 0, .66, .56, .92, c], [.05, .54, 0, .7, .24, 1, l], [.34, .3, 0, .04, .2, .2, '#ffd95a']], pel); N('head', .1, .66, 0, [[.06, .18, 0, .46, .38, .5, c], [.06, .38, 0, .4, .08, .36, l], ...eyes(.3, .2, .12, .7)], t);
      const K = this.look = u.rank === 2 && LOOKS[u.name]; const CP = { '심연의 왕': ['#3a1f78', '#2a1850', '#c07aff'], '폭풍의 천왕': ['#e8f0ff', '#a8c4f0', '#ffd84a'] }[u.name]; this.king = u.rank === 2 && !!CP; if (K) { this.add(P.head, K.h()); this.add(t, K.t()); if (this.king) N('cape', -.42, .74, 0, [[0, -.42, 0, .08, .84, 1, CP[0]], [-.02, -.86, .3, .08, .16, .3, CP[1]], [-.02, -.88, -.2, .08, .2, .3, CP[1]], [.03, -.4, 0, .04, .7, .16, CP[2]]], t) }
      [1, -1].forEach(s => { const n = s > 0 ? 'R' : 'L', a = N('a' + n, 0, .56, s * .6, [[0, -.12, 0, .3, .4, .28, d], [0, .04, 0, .38, .22, .34, l]], t); N('f' + n, 0, -.32, 0, [[.02, -.2, 0, .4, .4, .38, c], [.02, -.42, 0, .42, .14, .4, d]], a); if (K) { this.add(a, K.a(s)); this.add(P['f' + n], K.f(s)) } const g1 = N('l' + n, 0, 0, s * .2, [[0, -.12, 0, .3, .26, .3, d]], pel); N('k' + n, 0, -.22, 0, [[.03, -.1, 0, .36, .2, .34, c]], g1) });
    }
    this.root.scale.setScalar(this.size);
  }
  /* a: 힘 모으기, s: 내지르기, r: 되돌아오기 */
  phase() { const A = this.act; if (!A) return [0, 0, 0]; const p = A.t / A.dur, c = A.c, w = c * .78; return p < w ? [EASE.s(p / w), 0, 0] : p < c ? [1 - EASE.i((p - w) / (c - w)), EASE.i((p - w) / (c - w)), 0] : p < c + .14 ? [0, 1, (p - c) / .14] : [0, 1 - EASE.s((p - c - .14) / (1 - c - .14)), 1] }
  update(dt, moving) {
    this.common(dt); this.run = clamp(this.run + (moving ? dt : -dt) * 6); const t = this.t, r = this.run, [a, s] = this.act && MOVE[this.act.k] ? [0, 0] : this.phase(), P = this.p, B = this.b, f = this.flinch , slam = false, mv = this.act && MOVE[this.act.k], sh = this.act && this.act.k === 'shoot';
    B.position.set(0, 0, 0); B.rotation.set(0, 0, 0); B.scale.set(1, 1, 1); let x = -a * .18 + s * (sh ? .1 : .5 / this.size), y = 0;
    if (this.kind === 'slime') { const h = Math.abs(Math.sin(t * 5)) * r, sq = (1 - h) * r * .16 + Math.sin(t * 3) * .03 * (1 - r) + a * .34 + (s > .9 ? .22 : 0) - s * .1; y = h * .35 + Math.sin(clamp(s) * Math.PI) * .5; B.scale.set(1 + sq * .55, 1 - sq, 1 + sq * .55); B.rotation.z = a * .2 - s * .25; P.leaf.rotation.z = Math.sin(t * 5 + 1) * .25 + a * .6 - s * .7 }
    if (this.kind === 'beast') { const w = Math.sin(t * 12) * .8 * r; P.fR.rotation.z = w + a * .7 - 0 + s * 1.3; P.fL.rotation.z = -w + a * .7 + s * 1.2; P.bR.rotation.z = -w - a * .2 - s * .9; P.bL.rotation.z = w - a * .2 - s * .9; y = Math.abs(Math.sin(t * 12)) * .06 * r + Math.sin(s * Math.PI * .5) * .28; P.tor.position.y = .52 - a * .14 + Math.sin(t * 3) * .015; P.tor.rotation.z = -a * .16 + s * .28; P.head.rotation.z = -a * .35 - s * .35 + Math.sin(t * 2.2) * .05; P.tail.rotation.y = Math.sin(t * 9) * .5 }
    if (this.kind === 'bat') { const sp = a > 0 ? 22 : 13, w = Math.sin(t * sp) * (.75 - s * .4); P.wR.rotation.x = -w; P.wL.rotation.x = w; P.vR.rotation.x = -Math.sin(t * sp - .9) * .7; P.vL.rotation.x = Math.sin(t * sp - .9) * .7; y = Math.sin(t * 13 + 2) * .06 + a * .3 - s * .25; B.rotation.z = -r * .25 + a * .35 - s * .5; x += s * .2 }
    if (this.kind === 'ghost') { y = Math.sin(t * 2.4) * .1 + .08 + a * .15; P.t1.rotation.z = -r * .3 + Math.sin(t * 3) * .12; P.t2.rotation.z = -r * .3 + Math.sin(t * 3 - .8) * .2; P.t3.rotation.z = Math.sin(t * 3 - 1.6) * .3; const k = 1 + a * .16 - s * .08; B.scale.set(k, k, k); B.rotation.z = a * .25 - s * .3; P.aR.rotation.set(0, a * .5 - s * .3, a * 2.2 + s * .2 + Math.sin(t * 2) * .15); P.aL.rotation.set(0, -a * .5 + s * .3, a * 2.2 + s * .2 + Math.sin(t * 2 + 1) * .15) }
    if (this.kind === 'plant') { const w = Math.sin(t * 2.2) * .08; P.s1.rotation.z = w + a * .45 - s * .3; P.s2.rotation.z = w + a * .4 - s * .35; P.head.rotation.z = -w + a * .3 - s * .1 + r * Math.sin(t * 10) * .1; const k = 1 + a * .18; P.head.scale.set(k, 1 - a * .1, k); P.aR.rotation.z = a * 1.2 - s * 1.3; P.aL.rotation.z = a * 1.2 - s * 1.3; B.rotation.y = r * Math.sin(t * 10) * .3 }
    if (this.kind === 'golem') {
      const w = Math.sin(t * 7), R = r * .55, n = this.act ? this.act.n % 2 : 0, both = slam; P.lR.rotation.z = w * R + a * .3 - s * .5; P.lL.rotation.z = -w * R - a * .3 + s * .6; P.kR.rotation.z = -Math.max(0, Math.cos(t * 7)) * R - a * .4; P.kL.rotation.z = -Math.max(0, -Math.cos(t * 7)) * R - s * .5; P.pel.position.y = .42 + Math.abs(Math.cos(t * 7)) * .05 * r - a * .06 - s * .1 + (both ? Math.sin(a * Math.PI * .5) * .2 : 0);
      const tw = both ? 0 : (n ? 1 : -1) * (a * .7 - s * .6); P.tor.rotation.set(0, tw + w * .1 * r, a * .3 - s * .55 - r * .1 + Math.sin(t * 2) * .02); P.head.rotation.set(0, -tw * .7, -a * .1 + s * .3);
      const up = a * 2.9 + s * .75, idle = k => .15 + k * w * .45 * r; const on = q => both || n === q; P.aR.rotation.z = on(0) ? idle(-1) * (1 - a - s) + up : idle(-1) - a * .3; P.aL.rotation.z = on(1) ? idle(1) * (1 - a - s) + up : idle(1) - a * .3; P.fR.rotation.z = on(0) ? .35 + a * .9 - s * .25 : .5; P.fL.rotation.z = on(1) ? .35 + a * .9 - s * .25 : .5; P.aR.rotation.x = P.aL.rotation.x = 0;
      if (this.king) { y = .2 + Math.sin(t * 1.8) * .07 - r * .05; P.cape.rotation.z = -.18 - r * .45 - s * .4 + Math.sin(t * 2.6) * .08 }
      if (mv) { const o = poseAt(this.act.k, clamp(this.act.t / this.act.dur)), k = o.w, tr = Math.sin(t * 46) * .025 * k, set = (g, q, v) => { g.rotation[q] = mix(g.rotation[q], v, k) }; x += o.x; y += o.y; B.rotation.y = o.ry; P.pel.position.y += o.py; const c = 1 + o.s; B.scale.set(c, c, c); set(P.tor, 'z', o.tz + tr); set(P.tor, 'y', o.ty); set(P.head, 'z', o.hz); set(P.head, 'y', -o.ty * .6); set(P.aR, 'z', o.aR + .1 + tr); set(P.aL, 'z', o.aL + .1 - tr); set(P.aR, 'x', -o.sp); set(P.aL, 'x', o.sp); set(P.fR, 'z', o.fR); set(P.fL, 'z', o.fL); set(P.lR, 'z', -o.l); set(P.lL, 'z', o.l); if (P.cape) P.cape.rotation.z -= .5 * k * Math.abs(o.tz) }
    }
    /* 일반 괴물 스킬: 평소 공격 자세 위에 더 크게 덧그린다 */
    const M = this.act && /^m[A-Z]/.test(this.act.k) && !mv ? this.act.k : ''; if (M) {
      const p = clamp(this.act.t / this.act.dur), c = this.act.c, w = clamp(p / c), o = clamp((p - c) / (1 - c)), back = 1 - EASE.s(o), arc = Math.sin(clamp((w - .4) / .6) * Math.PI);
      if (M === 'mHop') { const q = w < .4 ? Math.sin(w / .4 * Math.PI * .5) * .42 : w < 1 ? -.28 * arc : .5 * back * (1 - o); B.scale.set(1 + q * .6, 1 - q, 1 + q * .6); y = arc * 1.7; x = (w < .4 ? 0 : EASE.s((w - .4) / .6)) * 1.1 * back; B.rotation.z = w < 1 && w > .4 ? -(w - .7) * 1.1 : 0 }
      if (M === 'mRush') { const dash = EASE.i(clamp((w - .62) / .38)); x = (-.55 * Math.sin(clamp(w / .62) * Math.PI * .5) * (1 - dash) + 1.5 * dash) * back; const g = Math.sin(t * 30) * .9 * (w < .62 ? .35 : back); P.fR.rotation.z = g; P.fL.rotation.z = -g; P.bR.rotation.z = -g; P.bL.rotation.z = g; P.tor.rotation.z = (w < .62 ? .22 * w / .62 : -.3) * back; P.head.rotation.z = -.55 * w * back; y = dash * back * .12 }
      if (M === 'mWave') { y = (.75 * EASE.s(w) + Math.sin(t * 40) * .03) * back; x = -.3 * w * back; B.rotation.z = (w < 1 ? .45 * w : -.35) * back; const k = 1 + (w < 1 ? .1 * w : .3) * back; B.scale.set(k, k, k); const f2 = Math.sin(t * 34) * .3 + .9 * w * back; P.wR.rotation.x = -f2; P.wL.rotation.x = f2 }
      if (M === 'mSpit') { const sh2 = w < 1 ? w : 0; B.scale.set(1 + sh2 * .2, 1 - sh2 * .28, 1 + sh2 * .2); B.rotation.y = Math.sin(t * 26) * .12 * sh2; const k = 1 + (w < 1 ? w * .45 : -.15 * back); P.head.scale.set(k, k, k); P.head.rotation.z = (w < 1 ? .75 * w : -.8 * back); P.s1.rotation.z = (w < 1 ? .5 * w : -.45 * back); P.aR.rotation.z = P.aL.rotation.z = (w < 1 ? 1.8 * w : -.8 * back) }
      if (M === 'mHaunt') { y = .55 * EASE.s(w) * back + Math.sin(t * 5) * .06; B.rotation.y = EASE.s(p) * Math.PI * 4; const k = 1 + .28 * w * back; B.scale.set(k, k, k); P.aR.rotation.z = P.aL.rotation.z = 2.4 * w * back; P.t1.rotation.z = P.t2.rotation.z = Math.sin(t * 12) * .3 }
    }
    B.position.set(x - f * .16, y, 0); B.rotation.z += f * .22;
  }
}
g.Rig = { Hero, Monster, geo, lin, shade, clamp, mix, EASE, CLIP };
})(window);
