/* 블록 스쿼드 오프라인 저장. 파일을 고치면 N과 index.html의 ?v= 숫자를 함께 올린다 */
const N = 47, V = 'squad-' + N, v = '?v=' + N;
const CORE = ['index.html', 'style.css' + v, '../three.min.js', ...['skills', 'bosses', 'jobs', 'classes', 'core', 'rig', 'gear', 'land', 'world', 'patch', 'view', 'mini', 'cloud-config', 'cloud', 'audio', 'ui'].map(f => f + '.js' + v), 'font/Galmuri11-Bold.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'fb/firebase-app-compat.js', 'fb/firebase-auth-compat.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))) });
// 같은 주소의 다른 게임 저장분은 건드리지 않는다
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('squad-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const kept = r => caches.open(V).then(c => c.match(r));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin || r.url.includes('?t=')) return; // ?t= 는 버전 확인이라 늘 서버에서
  if (r.mode === 'navigate') { // 켤 때는 새 버전 먼저, 4초 안에 안 오면 저장분
    const net = fetch(r.url, { cache: 'no-store' }).then(x => { if (!x.ok) throw 0; return x });
    e.respondWith(Promise.race([net, new Promise((_, no) => setTimeout(no, 4000))]).catch(() => kept('index.html').then(m => m || net))); return;
  }
  e.respondWith(kept(r).then(m => m || fetch(r).then(x => { if (x.ok) { const c = x.clone(); e.waitUntil(caches.open(V).then(q => q.put(r, c))) } return x })));
});
