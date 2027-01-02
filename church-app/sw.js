const V="hanullim-app-5",SHELL=["./","app.js","supabase.js","manifest.webmanifest","icon-192.png","icon-180.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("hanullim-app-")&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// newest first; the saved copy only when the network fails
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!=="GET")return;
 const mine=u.origin===location.origin&&u.pathname.startsWith(new URL("./",location.href).pathname),json=/\/hanullim-homepage\/.*\.json$/.test(u.pathname);
 if(!mine&&!json)return;
 e.respondWith(fetch(r).then(x=>{if(x.ok){const c=x.clone();e.waitUntil(caches.open(V).then(k=>k.put(r,c)))}return x}).catch(()=>caches.match(r,{ignoreSearch:true}).then(x=>x||(r.mode==="navigate"?caches.match("./"):Response.error()))))});
