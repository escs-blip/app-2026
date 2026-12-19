// Increment the cache identifier whenever the application files change.
const key='brisa-8',files=['./','app.js','icon.png','small.png','manifest.webmanifest']
self.oninstall=e=>e.waitUntil((async()=>{
 const c=await caches.open(key)
 for(const f of files){
  const r=await fetch(f,{cache:'reload',credentials:'same-origin'})
  if(!r.ok||r.redirected||(!f.endsWith('/')&&r.headers.get('content-type')?.includes('text/html')))throw Error('App asset unavailable')
  if(f==='./'&&!(await r.clone().text()).includes('<title>Brisa</title>'))throw Error('App unavailable')
  await c.put(f,r)
 }
})())
self.onactivate=e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('brisa-')&&name!==key)await caches.delete(name)
 await self.clients.claim()
})())
self.onfetch=e=>{
 const u=new URL(e.request.url),root=new URL('./',self.location.href)
 if(e.request.method!=='GET'||u.origin!==root.origin)return
 const match=files.find(f=>new URL(f,root).href===u.origin+u.pathname)
 if(match)e.respondWith((async()=>{
  const cached=await caches.open(key).then(c=>c.match(match))
  return cached||fetch(e.request)
 })())
}

