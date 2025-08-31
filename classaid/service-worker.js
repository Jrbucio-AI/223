const CACHE='classaid-ultra-v1';
const ASSETS=['./','./index.html','./styles.css','./manifest.webmanifest',
'./js/main.js','./js/db.js','./js/ui.js','./js/sections.js','./js/utils.js','./js/auth.js','./js/paywall.js','./js/analytics.js',
'./assets/icon-192.png','./assets/icon-512.png','./assets/favicon.svg','./offline.html'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))); self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.map(k=>k!==CACHE?caches.delete(k):null)))); self.clients.claim();});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(u.origin===location.origin){
    e.respondWith(caches.match(e.request).then(c=>c||fetch(e.request).catch(()=>caches.match('./offline.html'))));
  }
});
