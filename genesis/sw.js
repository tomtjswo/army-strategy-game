/* 창세 오프라인 저장. 파일을 고치면 N과 index.html의 ?v= 숫자를 함께 올린다 */
const N = 16, V = 'genesis-' + N, FONT = 'genesis-font', v = '?v=' + N;
const CORE = ['index.html', 'style.css' + v, 'three.min.js', '../squad/cloud-config.js', '../squad/fb/firebase-app-compat.js', '../squad/fb/firebase-auth-compat.js', ...['core', 'chief', 'chiefwalk', 'chiefrun', 'chiefwar', 'audio', 'models', 'view', 'keep', 'chiefui', 'cloud', 'ui', 'chiefhud', 'chiefpad'].map(f => f + '.js' + v), 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))); });
// 같은 주소의 다른 게임 저장분은 건드리지 않는다
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('genesis-') && x !== V && x !== FONT).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const find = (n, r) => caches.open(n).then(c => c.match(r)), keep = (e, n, r, k = r) => fetch(r).then(x => { if (x.ok || x.type === 'opaque') { const c = x.clone(); e.waitUntil(caches.open(n).then(q => q.put(k, c))); } return x; });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(find(FONT, r).then(m => m || keep(e, FONT, r)));
  if (u.origin !== location.origin) return;
  if (r.mode !== 'navigate' && u.searchParams.has('t')) return; // 새 버전 확인은 늘 인터넷에서
  if (r.mode === 'navigate') { // 켤 때는 새 버전 먼저, 4초 안에 안 오면 저장해 둔 것
    const net = keep(e, V, new Request('index.html' + u.search, { cache: 'no-store' }), 'index.html'), old = () => find(V, 'index.html'); return e.respondWith(Promise.race([net.catch(() => null), new Promise(f => setTimeout(f, 4000))]).then(x => x && x.ok ? x : old().then(m => m || net))); }
  e.respondWith(find(V, r).then(m => m || keep(e, V, r)));
});
