/* 블록 스쿼드: PC 작은 창. 다른 창 위에 늘 떠 있는 창(Document Picture-in-Picture, 크롬·엣지)에 전투만 옮겨 그린다.
   게임은 원래 창에서 그대로 돌고, 원래 창이 가려져도 작은 창이 떠 있으면 '보고 있는 중'으로 친다(asleep) */
(function (g) {
'use strict';
const doc = document; let win = null, ui = null, H = null;
g.asleep = () => doc.hidden && !win;
const CSS = u => `@font-face{font-family:G11;font-weight:400 700;src:url(${u}) format('woff2')}
*{box-sizing:border-box;margin:0}html,body{height:100%;overflow:hidden;background:#181226;color:#fff8ec;font:700 14px/1.2 G11,"Malgun Gothic",sans-serif;user-select:none}
body{display:grid;grid-template-rows:minmax(0,1fr) auto}#v{position:relative;min-height:0;overflow:hidden}canvas{position:absolute;inset:0;width:100%;height:100%}
#t{position:absolute;left:6px;top:6px;max-width:calc(100% - 12px);display:flex;gap:8px;align-items:center;padding:4px 8px;background:#181226d9;white-space:nowrap;overflow:hidden}#t b{font-size:18px;color:#ffd86b}
#m{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:12px;background:#181226c9;font-size:16px;line-height:1.5}[hidden]{display:none!important}
#p{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;padding:6px 8px}#p span{display:grid;grid-template:"a b" 17px "a c" 6px/26px minmax(0,1fr);gap:1px 5px;align-items:center}#p img{grid-area:a;width:26px;height:26px}#p em{display:none}#p u{height:6px;background:#3d2f5c;overflow:hidden}#p i{display:block;height:100%;background:#5fe07a}
@media(max-height:150px){#p{display:none}}@media(max-width:230px){#r{display:none}}`;
const size = () => { const r = ui.v.getBoundingClientRect(), d = Math.min(3, win.devicePixelRatio || 1); if (r.width < 20 || r.height < 20) return; ui.c.width = Math.round(r.width * d); ui.c.height = Math.round(r.height * d); ui.d = d; H.size(r.width, r.height) };
const txt = (e, s) => { if (e.textContent !== s) e.textContent = s };
g.Mini = {
  can: 'documentPictureInPicture' in g, get win() { return win },
  init(h) { H = h },
  async open() {
    if (win) return win.close(); let w; try { w = await g.documentPictureInPicture.requestWindow({ width: 440, height: 300 }) } catch (e) { return H.fail(e) }
    const D = w.document; D.documentElement.lang = 'ko'; D.title = '블록 스쿼드'; const s = D.createElement('style'); s.textContent = CSS(new URL('font/Galmuri11-Bold.woff2', location.href)); D.head.append(s);
    D.body.innerHTML = '<div id="v"><canvas></canvas><div id="t"><b></b><span id="r"></span></div><div id="m" hidden></div></div><div id="p"></div>'; const q = x => D.querySelector(x);
    win = w; ui = { v: q('#v'), c: q('canvas'), x: q('canvas').getContext('2d'), s: q('#t b'), r: q('#r'), m: q('#m'), p: q('#p'), d: 1, team: '' };
    w.addEventListener('resize', size); w.addEventListener('pagehide', () => { win = ui = null; H.close(); if (doc.hidden) doc.dispatchEvent(new Event('visibilitychange')) }); size(); H.open();
  },
  /* 전투를 그린 바로 다음에 부른다 */
  draw(gl, ov, cw, ch) { if (!win) return; const { x, c, d } = ui; x.imageSmoothingEnabled = false; x.drawImage(gl, 0, 0, cw * d, ch * d); x.drawImage(ov, 0, 0, c.width, c.height) },
  hud(stage, round, team, msg) { if (!win) return; txt(ui.s, stage); txt(ui.r, round); if (ui.team !== team) { ui.team = team; ui.p.innerHTML = team } ui.m.hidden = !msg; txt(ui.m, msg) }
};
})(window);
