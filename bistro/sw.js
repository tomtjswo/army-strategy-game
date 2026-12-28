/* 꼬마 식당 오프라인 저장. 파일을 고치면 N과 index.html의 ?v= 숫자를 함께 올린다 */
const N = 22, V = 'bistro-' + N, FONT = 'bistro-font', v = '?v=' + N;
const CORE = ['index.html', 'style.css' + v, '../three.min.js', '../squad/cloud-config.js', '../squad/fb/firebase-app-compat.js', '../squad/fb/firebase-auth-compat.js', ...['sim', 'city', 'view', 'audio', 'cloud', 'ui'].map(f => f + '.js' + v), 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))) });
// 같은 주소의 다른 게임 저장분은 건드리지 않는다
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('bistro-') && x !== V && x !== FONT).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const kept = (r, n = V) => caches.open(n).then(c => c.match(r)), keep = (e, r, n) => fetch(r).then(x => { if (x.ok) { const c = x.clone(); e.waitUntil(caches.open(n).then(q => q.put(r, c))) } return x });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') { e.respondWith(kept(r, FONT).then(m => m || keep(e, r, FONT))); return }
  if (u.origin !== location.origin || u.searchParams.has('t')) return; // ?t= 는 새 버전 확인이라 늘 인터넷에서 받는다
  if (r.mode === 'navigate') { // 켤 때는 새 버전 먼저, 4초 안에 안 오면 저장분
    const net = fetch(r.url, { cache: 'no-store' }).then(x => { if (!x.ok) throw 0; return x });
    e.respondWith(Promise.race([net, new Promise((_, no) => setTimeout(no, 4000))]).catch(() => kept('index.html').then(m => m || net))); return;
  }
  e.respondWith(kept(r).then(m => m || keep(e, r, V)));
});
