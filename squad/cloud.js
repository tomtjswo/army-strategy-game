/* 블록 스쿼드: 기기끼리 이어하기. 구글로 로그인하면 같은 저장을 쓴다.
   한 번에 한 기기만 서버에 쓴다: 마지막으로 본 서버 저장(ut)이 그대로일 때만 덮어쓰고, 달라졌으면 멈추고 맞춘다. */
(function (g) {
'use strict';
const CFG = g.CLOUD_CONFIG, MKEY = 'block-squad-1-cloud', EVERY = 120000, LOOK = 30000, GAP = 3000, REST = 5000, SMALL = 180000;
const sid = Math.random().toString(36).slice(2, 12);
let H, user = null, auth = null, ready = false, say = '', token = '', lock = false, paused = false, again = null, meta = {};
try { meta = JSON.parse(localStorage.getItem(MKEY)) || {} } catch (e) { }
const mine = [sid, meta.sid];
const keep = m => { meta = { ...meta, ...m, sid }; try { localStorage.setItem(MKEY, JSON.stringify(meta)) } catch (e) { } };
const tell = t => { if (say === t) return; say = t; H.redraw() };
const ROOT = CFG && `projects/${CFG.projectId}/databases/(default)/documents`, API = CFG && (CFG.fs || 'https://firestore.googleapis.com') + '/v1/', name = () => `${ROOT}/saves/${user.uid}`;
const newer = (a, b) => { const x = a.split('.'), y = b.split('.'); for (let i = 0; i < 3; i++) { const d = (+x[i] || 0) - (+y[i] || 0); if (d) return d > 0 } return false };

async function call(method, path, body, keepalive = false) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
  try { return await fetch(API + path, { method, cache: 'no-store', keepalive, signal: c.signal, headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body }) } finally { clearTimeout(t) }
}
async function pull() {
  token = await user.getIdToken(); const r = await call('GET', name()); if (r.status === 404) return null; if (!r.ok) throw new Error('GET ' + r.status);
  const d = await r.json(), f = d.fields; return { ut: d.updateTime, raw: f.data.stringValue, at: +f.at.integerValue, sid: f.sid.stringValue, v: f.v.stringValue };
}
/* 서버 저장이 ut 그대로일 때만 쓴다. 달라졌으면 false */
async function put(ut, hide) {
  const uid = user.uid, at = Date.now(), body = JSON.stringify({ writes: [{ update: { name: name(), fields: { data: { stringValue: H.data() }, at: { integerValue: String(at) }, sid: { stringValue: sid }, v: { stringValue: H.v } } }, currentDocument: ut ? { updateTime: ut } : { exists: false } }] });
  if (!hide) token = await user.getIdToken();
  const r = await call('POST', ROOT + ':commit', body, !!hide && body.length < 60000);
  if (r.ok) { const d = await r.json(); if (user && user.uid === uid) keep({ uid, ut: d.writeResults[0].updateTime || d.commitTime, t: at }); return true }
  if (r.status === 400 || r.status === 404 || r.status === 409) { const e = await r.json().catch(() => ({})), s = e.error && e.error.status; if (s === 'FAILED_PRECONDITION' || s === 'NOT_FOUND' || s === 'ALREADY_EXISTS' || s === 'ABORTED') return false }
  throw new Error('commit ' + r.status);
}
const ok = () => { paused = false; H.unlock(); tell('모든 기기가 같은 저장이에요') };
/* playT: 이 기기에서 마지막으로 실제로 논 시각 */
async function sync(playT) {
  if (!user || !ready) return; if (lock) { again = playT; return } lock = true; const u = user;
  try {
    for (let i = 0; i < 4; i++) {
      const r = await pull(); if (user !== u) return;
      if (r && newer(r.v, H.v)) { paused = true; H.lockOld(); tell('새 버전에서 저장했어요. 이 기기도 새 버전으로 바꿔 주세요'); return }
      let ut = r && r.ut;
      if (r) { // 읽을 수 없는 서버 저장은 덮어쓰지 않는다
        let o; try { o = H.parse(r.raw) } catch (e) { tell('서버 저장을 읽지 못했어요. 이 기기의 저장은 그대로예요'); return }
        const known = meta.uid === u.uid, same = known && r.ut === meta.ut || known && mine.includes(r.sid);
        if (!same) {
          let asked = false, take = H.isNew() || known && playT - (meta.t || 0) < SMALL;
          if (!take) { asked = paused = true; take = await H.choose(o, r.at) === 'server'; if (user !== u) return }
          if (take) { H.adopt(o, !!asked); keep({ uid: u.uid, ut: r.ut, t: Date.now() }) } else H.backup(r.raw);
        }
      }
      if (await put(ut)) return ok(); // 그 사이 다른 기기가 썼으면 처음부터
    }
    throw new Error('busy');
  } catch (e) { console.warn('이어하기', e); if (!paused) tell(/ 403$/.test(e.message) ? '서버가 저장을 거절했어요. Firebase의 Firestore 규칙을 확인해 주세요' : navigator.onLine === false ? '인터넷이 없어 이 기기에만 저장 중이에요' : '서버에 닿지 않아 이 기기에만 저장 중이에요'); else H.lockRetry() }
  finally { lock = false; if (again !== null) { const p = again; again = null; sync(p) } else if (!paused && user === u) H.unlock() }
}
/* 스테이지를 깨면 바로, 강화는 손을 멈추고 5초 뒤에 묶어서 한 번 보낸다(계속 누르면 20초마다). 화면을 끄면 hide()가 바로 보낸다 */
let soonT = 0, first1 = 0; const soon = bundle => {
  if (!user || !ready || paused) return; const n = Date.now(); clearTimeout(soonT); first1 = first1 || n;
  const w = bundle ? Math.min(REST, Math.max(0, first1 + REST * 4 - n)) : 0;
  soonT = setTimeout(() => { if (lock) return soon(); first1 = 0; tick() }, Math.max(lock ? 300 : 0, w, (meta.t || 0) + GAP - n));
};
async function tick() {
  if (!user || !ready || lock || paused || document.hidden) return; if (meta.uid !== user.uid || !meta.ut) return sync(Date.now()); lock = true; let gone = false;
  try {
    if (await put(meta.ut)) { if (say !== '모든 기기가 같은 저장이에요') tell('모든 기기가 같은 저장이에요') } else gone = true;
  } catch (e) { if (user) tell('인터넷이 없어 이 기기에만 저장 중이에요') } finally { lock = false }
  if (gone && user) moved();
}
const kicked = () => { paused = true; H.lockOther(); tell('다른 기기에서 접속해 연결이 끊겼어요') };
/* 다른 기기가 접속했는지 자주 본다. 시간만 읽어서 가볍다 */
async function look() {
  if (!user || !ready || lock || paused || document.hidden || meta.uid !== user.uid || !meta.ut) return; lock = true; let gone = false;
  try { token = await user.getIdToken(); const r = await call('GET', name() + '?mask.fieldPaths=sid'); if (r.ok && user) gone = (await r.json()).updateTime !== meta.ut } catch (e) { } finally { lock = false }
  if (gone) moved();
}
const moved = () => { if (Date.now() - (meta.t || 0) < SMALL) kicked(); else sync(Date.now()) }; // 오래 따로 했으면 고르게 한다
const script = u => new Promise((y, n) => { const s = document.createElement('script'); s.src = u; s.onload = y; s.onerror = n; document.head.append(s) });
const Cloud = g.Cloud = {
  on: !!CFG, get user() { return user }, get ready() { return ready }, get say() { return say }, get paused() { return paused },
  async init(h, bootT) {
    H = h; if (!CFG) return;
    try { await script('fb/firebase-app-compat.js'); await script('fb/firebase-auth-compat.js'); g.firebase.initializeApp({ apiKey: CFG.apiKey, authDomain: CFG.authDomain, projectId: CFG.projectId, appId: CFG.appId }); auth = g.firebase.auth(); auth.languageCode = 'ko' } catch (e) { console.warn(e); say = '이어하기를 켜지 못했어요'; H.redraw(); H.unlock(); return }
    let first = true; ready = true;
    auth.onAuthStateChanged(u => { user = u; token = ''; if (u) { tell('맞추는 중'); sync(first ? bootT : Date.now()) } else { paused = false; H.unlock(); tell(''); H.askLogin() } first = false });
    setInterval(() => Date.now() - (meta.t || 0) >= EVERY - LOOK / 2 ? tick() : look(), LOOK); addEventListener('online', () => { if (!paused) tick() });
  },
  async login() { try { await auth.signInWithPopup(new g.firebase.auth.GoogleAuthProvider()) } catch (e) { const c = e && e.code || ''; tell(c.includes('closed') || c.includes('cancelled') ? '로그인을 그만뒀어요' : c.includes('blocked') ? '브라우저가 로그인 창을 막았어요. 팝업을 허용해 주세요' : '로그인하지 못했어요. 잠시 뒤 다시 해 주세요') } },
  async logout() { if (!paused) await tick(); await auth.signOut(); try { localStorage.removeItem(MKEY) } catch (e) { } meta = {}; tell('') },
  /* 화면이 가려질 때: 기다리지 않고 보낸다. 실패해도 다시 켤 때 맞춘다 */
  hide() { if (user && token && !paused && !lock && meta.uid === user.uid && meta.ut) { lock = true; put(meta.ut, true).catch(() => { }).finally(() => { lock = false; if (again !== null) { const p = again; again = null; sync(p) } }) } },
  show(playT) { if (user && !paused) sync(playT) }, resume() { sync(meta.t || 0) }, now() { if (!paused) tick() }, soon, known: () => !!meta.uid
};
})(window);
