// Run before publishing. The --check form is read-only.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const root=path.join(__dirname,'..')
const read=p=>fs.readFileSync(path.join(root,p),'utf8')
const revision=crypto.createHash('sha256').update(read('app.js')).digest('hex')
const scriptPattern=/src="app\.js(?:\?v=[\da-f]+)?"/
const revisionPattern=/const revision='[^']+'/
const buildPattern=/const build='[^']+'/
const template=read('index.html').replace(scriptPattern,'src="app.js"')
const worker=read('sw.js').replace(revisionPattern,'').replace(buildPattern,'')
const build=crypto.createHash('sha256').update(revision+template+worker).digest('hex').slice(0,16)
const src='app.js?v='+build
function sync(name,pattern,value){
 const raw=read(name)
 if(!pattern.test(raw))throw Error('Missing version in '+name)
 const next=raw.replace(pattern,value)
 if(raw===next)return
 if(process.argv.includes('--check'))throw Error('Run node tools/sync-release.cjs before publishing '+name)
 fs.writeFileSync(path.join(root,name),next)
}
sync('index.html',scriptPattern,'src="'+src+'"')
sync('sw.js',revisionPattern,"const revision='"+revision+"'")
sync('sw.js',buildPattern,"const build='"+build+"'")
