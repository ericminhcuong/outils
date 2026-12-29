/* Outils Shōnen, hors ligne.
   À chaque changement de la page : changer VERSION, puis envoyer les fichiers. */
const VERSION="2026-12-29.3";
const PREFIXE="outils-shonen-",CACHE=PREFIXE+VERSION;
const FICHIERS=["./","manifest.webmanifest","familjen-latin.woff2","familjen-latin-ext.woff2","lavis.webp","icone-180.png","icone-192.png","icone-512.png","icone-512-maskable.png"];
const adresse=f=>new URL(f,self.registration.scope).href;

self.addEventListener("install",e=>{
  /* tout ou rien : si un fichier manque, l'ancienne version reste en place */
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FICHIERS.map(f=>new Request(adresse(f),{cache:"reload"})))).then(()=>self.skipWaiting()))});

self.addEventListener("activate",e=>{
  /* seulement nos anciennes réserves : Mes notes vit sur la même adresse */
  e.waitUntil(caches.keys().then(L=>Promise.all(L.filter(k=>k.startsWith(PREFIXE)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});

/* le réseau d'abord, toujours revérifié ; la réserve si rien ne vient en trois secondes */
async function frais(e,cle){
  const c=await caches.open(CACHE);
  const reseau=fetch(e.request,{cache:"no-cache"}).then(async r=>{if(r.ok&&!r.redirected)await c.put(cle,r.clone());return r});
  e.waitUntil(reseau.catch(()=>{}));
  const garde=await c.match(cle);
  if(!garde)return reseau;
  const tard=new Promise(ok=>setTimeout(ok,3000));
  const r=await Promise.race([reseau.catch(()=>null),tard]);
  return r&&(r.ok||r.type==="opaqueredirect")?r:garde;
}
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url),racine=adresse("./");
  if(e.request.method!=="GET"||!u.href.startsWith(racine))return;
  const page=u.origin+u.pathname;
  if(page===racine||page===racine+"index.html")return e.respondWith(frais(e,racine));
  if(!FICHIERS.some(f=>adresse(f)===page))return;
  if(page.endsWith(".woff2"))return e.respondWith(caches.match(page,{cacheName:CACHE}).then(r=>r||fetch(e.request)));
  e.respondWith(frais(e,page))});
