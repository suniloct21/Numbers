// Existing cache-first installs check this URL as a classic script. Keep it valid in both worker types.
const APP_VERSION = '1.1.1';
const CACHE='numberverse-shell-v'+APP_VERSION;
const FILES=['./','./index.html','./privacy.html','./terms.html','./style.css','./js/version.js','./js/start.js','./js/auth.js','./js/firebase-client.js','./js/firebase-config.js','./js/app.js','./js/lab.js','./js/lab-log.js','./js/lab-math.js','./js/history.js','./js/review.js','./js/insights.js','./js/mistakes.js','./js/smart.js','./js/math.js','./js/storage.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
const SDK=['app','auth'].map(name=>'https://www.gstatic.com/firebasejs/12.6.0/firebase-'+name+'.js');
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(FILES.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
  // Only static SDK modules are cached. Auth endpoints and photos bypass the worker.
  await cache.addAll(SDK).catch(()=>{});
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('numberverse-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(request.method!=='GET'||(url.origin!==self.location.origin&&!SDK.includes(url.href)))return;
  if(url.href===new URL('./js/firebase-config.js',self.registration.scope).href){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      try {
        const response=await fetch(request,{cache:'no-store'});
        if(response.ok)await cache.put(request,response.clone()).catch(()=>{});
        return response;
      } catch {return cache.match(request);}
    })());
    return;
  }
  event.respondWith(caches.match(request,{cacheName:CACHE}).then(cached=>cached||fetch(request).catch(()=>request.mode==='navigate'?caches.match('./index.html'):Response.error())));
});
