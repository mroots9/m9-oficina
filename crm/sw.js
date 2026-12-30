// Guarda só a casca do aplicativo. Conversa e cliente nunca ficam guardados aqui.
const V = 'm9crm-4', CASCA = ['./', 'index.html', 'app.js', 'estilo.css', 'manifest.webmanifest', 'icone-192.png'];
addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(CASCA.map(x => new Request(x, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('m9crm-') && x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request.mode === 'navigate' ? u.href : e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(V).then(x => x.put(e.request.mode === 'navigate' ? './' : e.request, c))); } return r; }).catch(async () => await caches.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
addEventListener('push', e => e.waitUntil((async () => {
  let d = {}; try { d = e.data.json(); } catch (x) {} const l = Number(d.l) || 0, tag = l ? 'c' + l : 'geral';
  // várias mensagens do mesmo cliente ficam na mesma notificação, como no WhatsApp
  const antes = l && !d.p ? (await registration.getNotifications({ tag })).flatMap(n => n.data?.linhas || []) : [], linhas = [...antes, String(d.c || 'Mensagem nova')].slice(-4);
  await registration.showNotification(String(d.t || 'M9 CRM'), { body: linhas.join('\n'), tag, renotify: true, icon: 'icone-192.png', badge: 'selo.png', data: { l, linhas: d.p ? [] : linhas }, vibrate: [120, 60, 120] });
  if (Number.isFinite(d.n) && navigator.setAppBadge) await (d.n ? navigator.setAppBadge(d.n) : navigator.setAppBadge()).catch(() => {});
})()));
addEventListener('notificationclick', e => { e.notification.close(); const l = e.notification.data?.l || 0; e.waitUntil((async () => {
  const j = await clients.matchAll({ type: 'window', includeUncontrolled: true }), c = j.find(x => new URL(x.url).pathname.startsWith(new URL(registration.scope).pathname));
  if (c) { c.postMessage({ abrir: l }); return c.focus(); } return clients.openWindow(l ? './#c=' + l : './');
})()); });
