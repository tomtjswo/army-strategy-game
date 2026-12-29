/* 새 가게를 처음 열 때 한 번 나오는 짧은 이야기. 가게 앞에서 사장과 매니저가 직접 움직이고 말한다.
   STORY({ view, s, sfx, done })가 돌려주는 step(dt)를 매 장면 부른다. 끝나거나 건너뛰면 done을 한 번 부른다 */
window.STORY = ({ view, s, sfx, done, mode, rival }) => {
  const L = view.L, X = L.door, Z = L.D + 1.75, PI = Math.PI, m = s.staff.find(p => p.mgr), ease = t => t * t * (3 - 2 * t), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // 보는 자리: 가운데, 꼭 담을 너비와 높이, 옆으로 돈 각도, 내려다보는 각도
  const V = { far: [[X, 1.9, L.D - 1.5], 5.2, 5.6, .3, .3], back: [[X + .15, 1.55, L.D + .4], 3.1, 3.7, .12, .16], boss: [[X, 1.25, Z], 2.5, 2.9, -.16, .12], two: [[X - .15, 1.15, Z], 2.85, 2.9, .06, .15], mgr: [[X - .1, 1.15, Z], 2.7, 2.6, .3, .12], vow: [[X + .6, 1.25, Z], 1.75, 2.2, -.2, .04], end: [[X, 1.6, L.D - .5], 4.2, 4.8, 0, .24], riv: [[X + .75, 1.2, Z], 2.1, 2.5, -.12, .08], all: [[X, 1.35, Z - .3], 4.5, 4.4, 0, .24] };
  const A = { boss: { x: X + 2.9, z: Z + .1, ang: -PI / 2, id: 'boss', look: s.boss.look, k: 'boss', n: '사장님' }, mgr: { x: X - 6, z: Z + .25, ang: PI / 2, id: m.id, look: m.look, k: 'mgr', n: m.name, off: true } }, { boss, mgr } = A; boss.w = { k: s.wear }; mgr.w = { k: m.wear };
  if (mode) { boss.x = X - .65; boss.z = Z; boss.ang = 1.1; mgr.off = false; mgr.x = X - 1.35; mgr.z = Z - .35; mgr.ang = .9 }
  if (mode === 'duel') A.riv = { x: X + 4, z: Z, ang: -PI / 2, id: 'rival', look: rival.look, k: 'boss', w: { k: rival.cos }, n: rival.n }; else if (mode) SIM.RIVAL.forEach((q, i) => { A['r' + i] = { x: X + [-1.7, -.6, .6, 1.7, -1.2, 0, 1.2, 5][i], z: Z - (i < 4 ? .75 : 1.3), ang: 0, id: 'rival' + i, look: q.look, k: 'boss', w: { k: i === 7 ? 'suit' : q.cos }, n: q.n } }); // 왕관을 넘겨준 왕대박은 왕 옷을 벗고 나온다
  const cast = Object.values(A), riv = A.riv || A.r7, joy = (n = 3) => { for (const a of cast) { a.act = 'hooray'; hop(a, n) } };
  const go = (a, x, z, v) => { a.to = [x, z]; a.v = v }, hop = (a, n = 1) => { a.hop = n; a.ht = 0 }, face = (a, t) => { a.ang = t };
  const B = mode === 'duel' ? [
    { shot: 'riv', who: 'riv', say: rival.say, on() { go(riv, X + .7, Z, 3.4); face(riv, -.55); riv.end = 'vow'; sfx.play('rude') } },
    { shot: 'two', who: 'boss', say: rival.re, on() { riv.end = riv.act = null; face(riv, -1); boss.act = 'fist'; face(boss, .55); hop(boss, 1); sfx.play('win') } },
    { shot: 'all', d: 1.9, cap: SIM.RULE[rival.k], on() { boss.act = riv.act = 'fist'; face(boss, .8); face(riv, -.8); sfx.play('bell') } },
  ] : mode === 'crown' ? [
    { shot: 'riv', who: 'r7', say: '이제 자네가 외식왕일세!', on() { riv.x = X + 3; boss.w = { k: 'king' }; boss.x = X; boss.z = Z + .1; boss.ang = 1; go(riv, X + .85, Z, 2.4); face(riv, -.8); mgr.x = X - .95; mgr.z = Z + .05; mgr.ang = .6 } },
    { shot: 'boss', who: 'boss', say: '접시 닦던 내가… 정말 외식왕이 됐어!', on() { face(boss, -.1); boss.act = 'heart'; sfx.play('win') } },
    { shot: 'two', sun: 1, who: 'mgr', say: '처음부터 믿었어요, 사장님!', on() { boss.act = null; face(boss, -.9); mgr.act = 'vow'; face(mgr, .7); hop(mgr, 2); sfx.play('hire') } },
    { shot: 'all', sun: 1, who: 'boss', say: '다들 고마워! 오늘은 내가 한턱낸다!', on() { face(boss, 0); face(mgr, .1); face(riv, -.15); joy(); sfx.play('cheer') } },
    { shot: 'all', sun: 1, d: 2.6, cap: '이렇게 작은 식당의 꿈이 이루어졌어요', on() { joy(5); sfx.play('unlock') } },
  ] : [
    { shot: 'far', d: 2.4, cap: '어느 이른 아침', on() { go(boss, X + .1, Z, 1.3) } },
    { shot: 'back', who: 'boss', say: '드디어… 내 가게가 생겼어!', on() { boss.to = null; face(boss, PI + .35) }, at: [1.3, () => { face(boss, -.1); boss.act = 'hooray'; hop(boss, 2); sfx.play('bell') }] },
    { shot: 'boss', who: 'boss', say: '접시만 10년을 닦으며 꿈꾸던 곳이야.', on() { boss.act = 'heart'; face(boss, -.15) } },
    { shot: 'two', who: 'mgr', say: '사장님! 저 왔어요!', on() { boss.act = null; go(boss, X + .55, Z, 1.2); mgr.off = false; go(mgr, X - .65, Z, 3.6); face(boss, -1.1); mgr.end = 'wave' } },
    { shot: 'mgr', who: 'mgr', say: `테이블 ${s.tables}개에 직원은 저 하나… 괜찮을까요?`, on() { mgr.end = null; mgr.act = 'think'; face(mgr, 2.7); face(boss, -1.3) }, at: [1.5, () => face(mgr, .85)] },
    { shot: 'two', who: 'boss', say: '지금은 작아도, 두고 봐!', on() { mgr.act = null; face(mgr, 1.2); boss.act = 'fist'; face(boss, -.7) } },
    { shot: 'vow', sun: 1, who: 'boss', say: '내 꿈은 우리나라 외식업계를 주름잡는 외식왕이 되는 거야!', on() { boss.act = 'vow'; face(boss, .1); go(mgr, X - .95, Z - .05, .9); sfx.play('win') } },
    { shot: 'two', sun: 1, who: 'mgr', say: '그럼 저는 외식왕의 오른팔 할래요!', on() { boss.act = null; face(boss, -.9); mgr.act = 'vow'; face(mgr, .35); hop(mgr, 1); sfx.play('hire') } },
    { shot: 'end', sun: 1, who: 'boss', say: '좋아, 문 열자! 오늘이 전설의 첫날이야!', on() { for (const a of [boss, mgr]) { a.act = 'hooray'; face(a, a === boss ? -.15 : .15); hop(a, 3) } sfx.play('cheer') } },
  ];
  const el = document.createElement('div'); el.id = 'film'; el.innerHTML = '<i class="fb up"></i><i class="fb lo"></i><p class="cap"></p><div class="tlk" hidden><b></b><p aria-live="polite"></p><u></u></div><span class="hint">화면을 누르면 넘어가요</span><button class="skip">건너뛰기</button><i class="dim"></i>'; document.body.append(el); document.body.classList.add('film');
  const q = c => el.querySelector(c), talk = q('.tlk'), dim = q('.dim'), fov = view.cam.fov; let i = -1, t = 0, n = 0, c0 = null, c1 = null, sun = mode ? 1 : 0, over = 0, b;
  const pick = k => { const [p, w, h, yaw, tilt] = V[k]; return view.w > view.h ? [p[0], k === 'end' || k === 'far' ? 1.55 : 1.2, k === 'far' ? p[2] + 1.6 : Z, w, h * (view.h < 480 ? 1.5 : 1.32), yaw, tilt] : [...p, w, h, yaw, tilt] } /* 옆으로 넓은 화면은 위아래 띠에 몸이 안 잘리게 물러선다 */, cur = () => { const e = calm ? 1 : ease(Math.min(1, t / 1.1)); return c0 ? c1.map((v, j) => c0[j] + (v - c0[j]) * e) : c1 };
  function beat() { c0 = c1 && cur(); if (!B[i + 1]) return end(); b = B[++i]; for (const a of cast) if (a.to) { if (Math.hypot(a.to[0] - a.x, a.to[1] - a.z) > .8) c0 = null; [a.x, a.z] = a.to; a.to = null } // 빨리 넘기면 걷던 사람은 도착한 것으로 친다
     t = n = 0; c1 = pick(b.shot); b.hit = 0; b.on(); q('.cap').textContent = b.cap || ''; talk.hidden = !b.say; if (b.say) { talk.className = 'tlk ' + (b.who === 'boss' ? '' : 'two'); q('.tlk b').textContent = A[b.who].n; q('.tlk p').innerHTML = `<span></span><em>${b.say}</em>`; sfx.play('talk') } }
  const next = () => { if (over) return; if (b.say && n < b.say.length) n = b.say.length; else beat() };
  const end = () => { if (over) return; over = .001; talk.hidden = true; dim.classList.add('on') };
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); end() } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) e.target === q('.skip') ? end() : next() } };
  function stop() { if (!el.isConnected) return; removeEventListener('keydown', key, true); el.remove(); document.body.classList.remove('film'); view.cam.fov = fov; view.street(true); for (const p of view.people.values()) for (const m of p.a) m.rotation.z = 0 }
  function step(dt) {
    if (over && (over += dt) > .5) { stop(); done(); return } if (!over) { t += dt; if (b.at && !b.hit && t > b.at[0]) { b.hit = 1; b.at[1]() } }
    if (b && b.say) { n = Math.max(n, Math.min(b.say.length, t / .055)); const [a, e] = q('.tlk p').children, k = n | 0; if (a.textContent.length !== k) { a.textContent = b.say.slice(0, k); e.textContent = b.say.slice(k) } if (!over && t > b.say.length * .055 + 1.1 + b.say.length * .03) beat() } else if (!over && t > b.d) beat();
    for (const p of view.people.values()) p.seen = false; view.street(false);
    for (const a of cast) { if (a.off) continue;
      const p = view.who(a.id, a.look, a.k, a.w); let mv = false, ang = a.ang; p.seen = true; p.setCarry(null);
      if (a.to) { const dx = a.to[0] - a.x, dz = a.to[1] - a.z, d = Math.hypot(dx, dz), g = a.v * dt; if (d <= g + .01) { [a.x, a.z] = a.to; a.to = null; if (a.end) a.act = a.end } else { a.x += dx / d * g; a.z += dz / d * g; mv = d > .06; ang = Math.atan2(dx, dz) } }
      p.pose(dt, { x: a.x, z: a.z, ang, v: mv ? a.v : 0, move: mv, act: mv ? null : a.act }); if (p.ring) p.ring.visible = false;
      if (a.hop) { a.ht += dt; const u = a.ht / .42; if (u >= a.hop) a.hop = 0; else p.g.position.y += Math.sin(u % 1 * PI) * .24 }
      const sp = a.act === 'hooray' && !mv ? [.62, .62] : (a.act === 'vow' || a.act === 'wave') && !mv ? [.05, .6] : [0, 0]; p.a.forEach((m, j) => { m.rotation.z += ((j ? 1 : -1) * sp[j] - m.rotation.z) * Math.min(1, dt * 12) }); // 머리가 커서 팔을 바깥으로 벌려야 만세가 보인다
      const on = !over && b.say && A[b.who] === a && n < b.say.length; p.h.rotation.x += on ? Math.sin(t * 17) * .055 : 0; if (a.act) p.h.rotation.y *= .25; if (a.act === 'think') p.h.rotation.z += .2; if (a.act === 'vow') p.h.rotation.x -= .22; if (b.shot === 'back' && !b.hit && a === boss) p.h.rotation.x -= .3;
    }
    if (b && b.sun) sun = Math.min(1, sun + dt / 2.2); view.light(1 - ease(sun) * .88); if (b && (b.shot === 'vow' || b.shot === 'end' || mode === 'crown' && b.shot === 'all') && Math.random() < dt * 9) view.bit(X + (Math.random() - .5) * 2.6, 1.6 + Math.random(), Z - .7, ['#ffd23e', '#ff8fa8', '#8fd6f0', '#ffffff'][Math.random() * 4 | 0], 2, 1.3);
    for (const [k, p] of view.people) if (!p.seen) { view.freeP(p); view.people.delete(k) } view.tip(false, dt); view.stepFx(dt);
    const [x, y, z, w, h, yaw, tilt] = cur(), c = view.cam, F = Math.tan(46 * PI / 360), asp = view.w / view.h, R = Math.max(w / 2 / F / asp, h / 2 / F) * (1 - Math.min(t, 6) * .008); c.fov = 46; c.aspect = asp; c.clearViewOffset(); c.position.set(x + Math.sin(yaw) * Math.cos(tilt) * R, y + Math.sin(tilt) * R, z + Math.cos(yaw) * Math.cos(tilt) * R); c.lookAt(x, y, z); c.updateProjectionMatrix(); c.updateMatrixWorld();
    if (b && b.say && !over) { const p = view.people.get(A[b.who].id), [hx, hy] = view.toScreen(p.g.position.x, 1.42 * p.sc * (view.pk || 1), p.g.position.z), W = talk.offsetWidth, H = talk.offsetHeight, top = q('.fb.up').offsetHeight + 8, left = Math.max(10, Math.min(view.w - W - 10, hx - W / 2)); talk.style.transform = `translate(${Math.round(left)}px,${Math.round(Math.max(top, hy - H - 16))}px)`; q('.tlk u').style.left = Math.max(22, Math.min(W - 22, hx - left)) + 'px' }
  }
  el.onclick = e => { sfx.wake(); e.target.closest('.skip') ? end() : next() }; addEventListener('keydown', key, true); beat(); step(0); requestAnimationFrame(() => el.classList.add('on'));
  return { step, stop, next, end, get at() { return i }, get len() { return B.length } };
};
