const {test}=require('node:test'),assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8')
const base='https://example.org/diary/'
function simulate(replacement={}){
 const saved=new Map(),keys=['brisa-9','other'],removed=[]
 const self={location:{href:base+'sw.js'},clients:{claim:async()=>{}}}
 const caches={
  open:async key=>{if(!keys.includes(key))keys.push(key);return {put:async(p,r)=>saved.set(p,r),match:async p=>saved.get(p)}},
  keys:async()=>keys,delete:async key=>removed.push(key)
 }
 const fetch=async url=>{
  const p=new URL(url).pathname.slice('/diary/'.length)||'index.html'
  return new Response(replacement[p]??(p.endsWith('.png')?'image':read(p)))
 }
 vm.runInNewContext(read('sw.js'),{URL,crypto,self,fetch,caches})
 function event(handler,options){
  let result
  const handle=p=>{result=p}
  handler({waitUntil:handle,respondWith:handle,...options})
  return result
 }
 return {install:()=>event(self.oninstall),activate:()=>event(self.onactivate),
  get:p=>event(self.onfetch,{request:{url:base+p,method:'GET'}}),saved,removed}
}
test('inconsistent scripts and stale pages are rejected before the old cache is touched',async()=>{
 for(const mismatched of [{'app.js':'older script'},{'index.html':'<title>Compasso</title><script src="app.js"></script>'}]){
  const sw=simulate(mismatched)
  await assert.rejects(sw.install(),/version mismatch/)
  assert.equal(sw.saved.size,0)
  assert.equal(sw.removed.length,0)
 }
})
test('the page and its exact versioned script work from cache, both root and index.html',async()=>{
 const sw=simulate()
 await sw.install()
 assert.equal(sw.saved.size,5)
 await sw.activate()
 assert.deepEqual(sw.removed,['brisa-9'])
 assert.equal(await (await sw.get('')).clone().text(),read('index.html'))
 assert.equal(await (await sw.get('index.html')).clone().text(),read('index.html'))
 const script=read('index.html').match(/src="(app\.js\?v=\w+)"/)[1]
 assert.equal(await (await sw.get(script)).text(),read('app.js'))
 assert.equal(sw.get('app.js?v=other'),undefined)
})
