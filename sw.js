// Run node tools/sync-release.cjs after changing the application.
const revision='ee3e73c8e95c94a975e12c092d2e51ecf0b188720ace2d9e86a7bcb9f6f02b39'
const build='97cd4f145cf0b801'
const script='app.js?v='+build
const key='brisa-10-'+build
const files=['./',script,'icon.png','small.png','manifest.webmanifest']
const root=new URL('./',self.location.href)
self.oninstall=e=>e.waitUntil((async()=>{
 const assets=[]
 for(const file of files){
  const r=await fetch(new URL(file,root).href,{cache:'reload',credentials:'same-origin'})
  if(!r.ok||r.redirected||(file!=='./'&&r.headers.get('content-type')?.includes('text/html')))throw Error('App asset unavailable')
  if(file==='./'){
   const html=await r.clone().text()
   if(!html.includes('<title>Compasso</title>')||!html.includes('src="'+script+'"'))throw Error('Page version mismatch')
  }
  if(file===script){
   const digest=await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer())
   const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
   if(hash!==revision)throw Error('Script version mismatch')
  }
  assets.push([file,r])
 }
 const cache=await caches.open(key)
 for(const [file,response] of assets)await cache.put(file,response)
})())
self.onactivate=e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(/^brisa-\d+(-[a-f0-9]+)?$/.test(name)&&name!==key)await caches.delete(name)
 await self.clients.claim()
})())
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||u.origin!==root.origin)return
 const match=u.pathname===root.pathname||u.pathname===root.pathname+'index.html'?'./':
  files.find(f=>new URL(f,root).href===u.href)
 if(match)e.respondWith((async()=>{
  const cached=await caches.open(key).then(c=>c.match(match))
  return cached||fetch(e.request)
 })())
}
