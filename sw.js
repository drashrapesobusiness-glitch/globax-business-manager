// Keeps a copy of the app so it opens without internet.
const FILES=['./','index.html','style.css','db.js','app.js','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open('drash').then(c=>c.addAll(FILES))));
self.addEventListener('fetch',e=>e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open('drash').then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.match(e.request))));
