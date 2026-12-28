/* 꼬마 식당: 구글 아이디별 저장. 로그인하면 그 아이디의 저장 칸 3개를 서버와 맞춘다.
   칸마다 마지막으로 맞춘 시각(base)을 기억한다. 한쪽만 바뀌었으면 바뀐 쪽을, 둘 다 바뀌었으면 사람에게 물어본다.
   서버에는 마지막으로 읽은 그대로일 때만 써서 다른 기기의 저장을 모르고 덮는 일이 없다 */
(function (g) {
'use strict';
const CFG = g.CLOUD_CONFIG, N = [1, 2, 3], API = CFG && (CFG.fs || 'https://firestore.googleapis.com') + '/v1/', ROOT = CFG && `projects/${CFG.projectId}/databases/(default)/documents`;
const sid = Math.random().toString(36).slice(2, 12);
let H, auth = null, user = null, ready = false, say = '', lock = false, again = false, token = '', cloud = {}, ut = null, timer = 0;
const tell = t => { say = t; H.redraw() }, name = () => `${ROOT}/bistro/${user.uid}`;
const mk = () => 'bistro-m-' + user.uid, base = () => { try { return JSON.parse(H.store.get(mk())) || {} } catch (e) { return {} } };
const local = n => { try { const o = JSON.parse(H.store.get(H.key(user.uid, n))); return o && +o.at ? o : null } catch (e) { return null } };
const dirty = () => { const b = base(); return N.some(n => (local(n)?.at || 0) !== (b[n] || 0)) };
async function call(method, path, body, keepalive = false) { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { return await fetch(API + path, { method, cache: 'no-store', keepalive, signal: c.signal, headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body }) } finally { clearTimeout(t) } }
async function pull() {
  const r = await call('GET', name()); if (r.status === 404) return { ut: null, slots: {}, v: 0 }; if (!r.ok) throw new Error('GET ' + r.status);
  const d = await r.json(), f = d.fields; return { ut: d.updateTime, slots: JSON.parse(f.data.stringValue).slots || {}, v: +f.v.stringValue || 0 };
}
async function put(slots, when, keepalive) { // 서버 저장이 when 그대로일 때만 쓴다. 달라졌으면 null
  const body = JSON.stringify({ writes: [{ update: { name: name(), fields: { data: { stringValue: JSON.stringify({ slots }) }, at: { integerValue: String(Date.now()) }, sid: { stringValue: sid }, v: { stringValue: String(H.v) } } }, currentDocument: when ? { updateTime: when } : { exists: false } }] });
  const r = await call('POST', ROOT + ':commit', body, keepalive && body.length < 30000); if (r.ok) { const d = await r.json(); return d.writeResults[0].updateTime || d.commitTime }
  const e = await r.json().catch(() => ({})), s = e.error && e.error.status; if (['FAILED_PRECONDITION', 'NOT_FOUND', 'ALREADY_EXISTS', 'ABORTED'].includes(s)) return null; throw new Error('commit ' + r.status);
}
const done = (slots, t) => { cloud = slots; ut = t; H.store.set(mk(), JSON.stringify(Object.fromEntries(N.filter(n => slots[n]).map(n => [n, slots[n].at])))) };
async function sync() {
  if (!user || H.busy()) return; if (lock) { again = true; return } lock = true; const u = user; if (!say || say === OK) tell('저장 맞추는 중');
  try {
    for (let i = 0; i < 4; i++) {
      token = await u.getIdToken(); const r = await pull(); if (user !== u) return; if (r.v > H.v) { tell('새 버전에서 저장했어요. 게임을 껐다 켜 주세요'); return }
      H.adopt(u.uid, n => !local(n) && !r.slots[n]); // 로그인 전에 하던 가게를 빈 칸에 가져온다
      const b = base(), out = { ...r.slots }; let push = false;
      for (const n of N) { let l = local(n); const c = r.slots[n], la = l?.at || 0, ca = c?.at || 0; if (la === ca) continue; let mine = ca === (b[n] || 0);
        if (!mine && l && c && la !== (b[n] || 0)) { if (l.gone || c.gone) mine = !l.gone; else if (H.same(l, c)) mine = false; else { mine = await H.choose(n, l, c) === 'here'; if (user !== u) return; l = local(n) } }
        if (mine && l) { out[n] = l; push = true } else if (c) { if (l && !l.gone) H.store.set('bistro-bak', JSON.stringify(l)); if (!H.take(u.uid, n, c)) { again = true; return } } }
      if (!push) { done(out, r.ut); tell(OK); return }
      const t = await put(out, r.ut); if (user !== u) return; if (t) { done(out, t); tell(OK); if (dirty()) again = true; return }
    }
    throw new Error('busy');
  } catch (e) { console.warn('저장 맞추기', e); if (user === u) tell(/ 403$/.test(e.message) ? '서버 규칙을 아직 안 바꿔서 이 기기에만 저장 중이에요' : navigator.onLine === false ? '인터넷이 없어 이 기기에만 저장 중이에요' : '서버에 닿지 않아 이 기기에만 저장 중이에요') }
  finally { lock = false; if (again) { again = false; soon(1500) } }
}
const OK = '모두 저장했어요';
const soon = (ms = 4000) => { if (!user) return; clearTimeout(timer); timer = setTimeout(() => { if (H.busy()) return; sync() }, ms) };
const script = u => new Promise((y, n) => { const s = document.createElement('script'); s.src = u; s.onload = y; s.onerror = n; document.head.append(s) });
g.BCLOUD = { on: !!CFG, get user() { return user }, get ready() { return ready }, get say() { return say }, soon, sync,
  async init(h) { H = h; if (!CFG) return;
    try { await script('../squad/fb/firebase-app-compat.js'); await script('../squad/fb/firebase-auth-compat.js'); auth = g.firebase.initializeApp({ apiKey: CFG.apiKey, authDomain: CFG.authDomain, projectId: CFG.projectId, appId: CFG.appId }, 'bistro').auth(); auth.languageCode = 'ko' } catch (e) { console.warn(e); return tell('로그인을 켜지 못했어요. 인터넷을 확인해 주세요') } // 이름을 따로 붙여 블록 스쿼드의 로그인과 섞이지 않는다
    auth.onAuthStateChanged(u => { user = u; ready = true; cloud = {}; ut = null; token = ''; say = ''; if (u) { H.login(u.uid, u.displayName || '사장님'); sync() } else H.redraw() });
    addEventListener('online', () => sync()); document.addEventListener('visibilitychange', () => document.hidden ? this.hide() : sync()); addEventListener('pagehide', () => this.hide()) },
  async login() { try { await auth.signInWithPopup(new g.firebase.auth.GoogleAuthProvider()) } catch (e) { const c = e && e.code || ''; tell(c.includes('closed') || c.includes('cancelled') ? '' : c.includes('blocked') ? '브라우저가 로그인 창을 막았어요. 팝업을 허용해 주세요' : '로그인하지 못했어요. 잠시 뒤 다시 해 주세요') } },
  // 서버에 다 올리지 못했으면 false. 그래도 이 기기에는 남아 있다
  async logout() { if (user && dirty()) await sync(); const all = !user || !dirty(); if (user) await auth.signOut(); return all },
  hide() { if (!user || !token || !ut || lock || H.busy() || !dirty()) return; const b = base(), out = { ...cloud }; for (const n of N) { const l = local(n); if (l && l.at !== (b[n] || 0)) out[n] = l } lock = true; const u = user; put(out, ut, true).then(t => { if (t && user === u) done(out, t) }).catch(() => {}).finally(() => { lock = false; if (again) { again = false; soon(500) } }) } };
})(window);
