const C='keuangan-v2';
const SHELL=['./','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png'];

async function addClean(c,u){
  try{
    const r=await fetch(u);
    if(!r.ok)return;
    // respons hasil redirect tidak boleh dipakai untuk navigasi: salin jadi respons biasa
    const res=r.redirected?new Response(await r.blob(),{status:200,headers:r.headers}):r;
    await c.put(u,res);
  }catch(e){}
}

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(C).then(c=>Promise.all(SHELL.map(u=>addClean(c,u)))).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));
});

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  if(req.mode==='navigate'){
    // buka halaman lewat jaringan; hanya jika gagal (offline) pakai salinan tersimpan
    e.respondWith(fetch(req).then(res=>{
      if(res.ok&&!res.redirected&&res.type==='basic'){const cp=res.clone();caches.open(C).then(c=>c.put('./',cp))}
      return res;
    }).catch(()=>caches.match('./').then(r=>r||Response.error())));
    return;
  }
  e.respondWith(caches.match(req).then(r=>r||fetch(req).then(res=>{
    if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(req,cp))}
    return res;
  })));
});
