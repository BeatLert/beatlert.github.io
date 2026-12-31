// Shows alerts, and keeps the prototype usable if the network drops after a first visit.
const C='beatlert-1',F=['app.html','worker.js','model.json','model.bin','ecgs.json','ecgs.bin','icon.png','icon-512.png','red.mp3','page.mp3','manifest.json'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const n=new URL(e.request.url).pathname.split('/').pop();if(e.request.method!='GET'||!F.includes(n)||e.request.headers.get('range'))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok&&r.status==200){const k=r.clone();caches.open(C).then(c=>c.put(n,k))}return r}).catch(()=>caches.open(C).then(c=>c.match(n)).then(r=>r||Response.error())))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(a=>a[0]?a[0].focus():clients.openWindow('app.html')))});
