const files=["./", "index.html", "game.js","room.js","engine.js","assets/200.png","assets/plouf.wav","assets/splash.wav","peerjs.min.js", "manifest.webmanifest", "180.png", "192.png", "512.png", "assets/502.png", "assets/206.png", "assets/100.png", "assets/51.png", "assets/54.png", "assets/2.wav", "assets/52.png", "assets/103.png", "assets/102.png", "assets/205.png", "assets/900.png", "assets/503.png", "assets/4.wav", "assets/50.png", "assets/101.png", "assets/53.png", "assets/201.png", "assets/2.png", "assets/203.png", "assets/3.wav", "assets/106.png", "assets/57.png", "assets/music.mp3", "assets/55.png", "assets/105.png", "assets/104.png", "assets/202.png", "assets/501.png", "assets/56.png", "assets/504.png", "assets/1.wav", "favicon.ico", "apple-touch-icon.png", "icons/icon-100.png", "icons/icon-1024.png", "icons/icon-114.png", "icons/icon-120.png", "icons/icon-128.png", "icons/icon-144.png", "icons/icon-150.png", "icons/icon-152.png", "icons/icon-16.png", "icons/icon-167.png", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-196.png", "icons/icon-20.png", "icons/icon-24.png", "icons/icon-256.png", "icons/icon-284.png", "icons/icon-29.png", "icons/icon-310.png", "icons/icon-32.png", "icons/icon-36.png", "icons/icon-384.png", "icons/icon-40.png", "icons/icon-48.png", "icons/icon-50.png", "icons/icon-512.png", "icons/icon-57.png", "icons/icon-58.png", "icons/icon-60.png", "icons/icon-64.png", "icons/icon-72.png", "icons/icon-76.png", "icons/icon-80.png", "icons/icon-87.png", "icons/icon-96.png", "icons/maskable-1024.png", "icons/maskable-192.png", "icons/maskable-512.png"]
const key='pix-frogger-16-'+self.registration.scope
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files)))
self.onfetch=e=>{const req=e.request
 if(req.method!=='GET')return
 e.respondWith((async()=>{
 const res=await (await caches.open(key)).match(req)||await caches.match(req,{cacheName:key+'-backup'})
 if(!res)return fetch(req)
 const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.get('Range'))
 if(!m)return res
 const data=await res.blob(),a=Number(m[1]),b=Math.min(data.size-1,m[2]?+m[2]:data.size-1)
 return new Response(data.slice(a,b+1,data.type),{status:206,headers:{'Content-Range':'bytes '+a+'-'+b+'/'+data.size,'Content-Length':b-a+1,'Content-Type':data.type}})
 })())
}

// Nettoyer uniquement les caches de cette installation, même sous GitHub Pages.
let cleaning
async function clean(){
 const scope=self.registration.scope
 for(const name of await caches.keys()){
  if(name===key||Number(name.split('-')[2])>=16||!/^pix-frogger-\d+(-.*)?$/.test(name))continue
  const old=await caches.open(name)
  for(const req of await old.keys())if(req.url.startsWith(scope)&&files.some(f=>new URL(f,scope).href===req.url))await old.delete(req)
  if(!(await old.keys()).length)await caches.delete(name)
 }
 // Conserver une copie hors ligne pendant la reconstruction.
 const original=await caches.open(key)
 const saved=await Promise.all(files.map(async f=>{
  const cached=await original.match(f)
  if(self.navigator.onLine===false)return [f,cached]
  try{
   const fresh=await fetch(f,{cache:'reload',signal:AbortSignal.timeout(7000)})
   if(fresh.ok)return [f,fresh]
  }catch{}
  return [f,cached]
 }))
 if(saved.some(([,res])=>!res))return
 const backup=await caches.open(key+'-backup')
 await Promise.all(saved.map(([f,res])=>backup.put(f,res.clone())))
 await caches.delete(key)
 const fresh=await caches.open(key)
 await Promise.all(saved.map(([f,res])=>fresh.put(f,res)))
 await caches.delete(key+'-backup')
}
self.addEventListener('message',e=>{
 if(e.data!=='round-finished')return
 if(!cleaning)cleaning=clean().finally(()=>{cleaning=null})
 e.waitUntil(cleaning)
})
