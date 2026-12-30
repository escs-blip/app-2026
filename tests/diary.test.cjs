// Local regression suite. Run with node --test tests/*.test.cjs (Node 22+).
const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const script=new vm.Script(fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'))
const password='test-only-2026'
const sample={days:{'2025-11-12':{sleep:3,mood:0,minutes:445,period:true},'2025-11-15':{pain:1,context:['focus']}},med:[{name:'Example',time:'08:25',date:'2025-11-15',tags:[3],dose:''}],fav:[]}
function app(value=null){
 const store={brisa1:value},files=[],elements={},alerts=[]
 function element(){return {open:false,value:'',textContent:'',innerHTML:'',focus(){},append(){},showModal(){this.open=true},close(){this.open=false},addEventListener(){},reset(){},
  querySelectorAll(){return [{value:password},{value:password}]},
  querySelector(q){return q==='input[type=file]'?{files:[store.file]}:q==='.secret'?{value:password}:{}}}}
 const el=s=>elements[s]??=element()
 const state=vm.createContext({navigator:{},console,TextEncoder,TextDecoder,File,Blob,crypto,atob,btoa,alert:text=>alerts.push(text),confirm:()=>true,
  URL:{createObjectURL:f=>{files.push(f);return 'blob:test'}},
  document:{querySelector:el,createElement:element,addEventListener(){}},
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{if(store.fail===k)throw Error('out of space');store[k]=v},removeItem:k=>delete store[k]},
  setInterval(){},scrollTo(){},sample:structuredClone(sample),password})
 script.runInContext(state)
 const run=s=>vm.runInContext(s,state)
 async function submit(file=null,original=false){
  store.file=file
  for(const key of ['dialog form','#status','#restoreCopy','#restoreError'])delete elements[key]
  run('backup('+!!file+','+original+')')
  if(el('dialog form').onsubmit)await el('dialog form').onsubmit({target:el('dialog form'),preventDefault(){}})
  return el('#status')
 }
 return {el,run,store,files,submit,alerts}
}
// Independently generate the format used by Compasso 4, without using the new writer.
async function legacyCopy(value){
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
 const key=await crypto.subtle.importKey('raw',Buffer.from(password),'PBKDF2',false,['deriveKey'])
 const aes=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},key,{name:'AES-GCM',length:256},false,['encrypt'])
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},aes,Buffer.from(JSON.stringify(value)))
 return new File([salt,iv,bytes],'old.enc')
}
test('two taps keep mood, clearing is explicit and past edits are untimed',()=>{
 const {run}=app()
 run("set('mood',2);set('mood',2)")
 assert.equal(run('db.days[date].mood'),2)
 assert.equal(run('db.days[date].moodLog.length'),1)
 assert.match(run('day()'),/Limpar avaliação/)
 run("set('mood',3);set('mood','')")
 assert.equal(run('db.days[date].mood'),undefined)
 assert.equal(run('db.days[date].moodLog.length'),2)
 run("date='2025-02-02';set('mood',1)")
 assert.equal(run('db.days[date].moodLog'),undefined)
})
test('sleep formats and no replacing the next tap target',()=>{
 const {run,el}=app()
 for(const s of ['7.5','7,5','730','0730','7h30','7:30','7 h 30'])assert.equal(run('parseMinutes('+JSON.stringify(s)+')'),450)
 for(const s of ['25','24:45','7400','7.123','7:61','-1'])assert.equal(run('parseMinutes('+JSON.stringify(s)+')'),null)
 el('main').innerHTML='keep'
 run("hours({value:'7,5'})")
 assert.equal(el('main').innerHTML,'keep')
 assert.equal(run('db.days[date].minutes'),450)
})
test('medication time on past days is entered explicitly for all paths',()=>{
 const {run,el}=app()
 run("add(-1);date='2025-01-01';quick();add(-1)")
 assert.equal(run('db.med.length'),1)
 assert.match(el('#timeError').textContent,/horário/)
 run('edit(-1)')
 assert.match(el('dialog').innerHTML,/name="time" required value=""/)
 el('#pastTime').value='05:52'
 run('add(-1)')
 assert.equal(run('db.med[1].time'),'05:52')
 assert.equal(run('db.med[1].date'),'2025-01-01')
})
test('existing saves are opened as-is, failed writes clear on retry and conflicts never overwrite',()=>{
 const raw=JSON.stringify(sample),{run,el,store}=app(raw)
 assert.equal(store.brisa1,raw)
 store.fail='brisa1';run("set('sleep',2)")
 assert.match(el('#warn').textContent,/sem salvar/)
 assert.equal(store.brisa1,raw)
 delete store.fail;run("save()")
 assert.equal(el('#warn').textContent,'')
 assert.equal(JSON.parse(store.brisa1).days[run('date')].sleep,2)
 store.brisa1=raw
 run("set('pain',1)")
 assert.match(el('#warn').textContent,/janela/)
 assert.equal(store.brisa1,raw)
})
test('invalid or partial records never open an empty editor or produce an ordinary backup',async()=>{
 for(const original of ['','null','{"days":','{"days":{},"fav":[]}',JSON.stringify({...sample,brisaFormat:500}),JSON.stringify({...sample,days:{'2025-03-02':{unknown:1}}})]){
  const a=app(original)
  assert.ok(a.run('loadIssue'))
  assert.match(a.el('main').innerHTML,/Guardar original/)
  await a.submit()
  assert.equal(a.files.length,0)
  assert.equal(a.store.brisa1,original)
 }
 const empty=app()
 await empty.submit()
 assert.equal(empty.files.length,0)
})
test('a corrupted diary can be restored, original is preserved, disk failure never reports success',async()=>{
 const broken='{"days":{"2025-01-01":{"mood":2}}',a=app(broken)
 const copy=await legacyCopy(sample)
 const verification=await a.submit(copy)
 assert.match(verification.innerHTML,/2 dias com registro/)
 assert.equal(a.store.brisa1,broken)
 a.store.fail='brisa1'
 a.el('#restoreCopy').onclick()
 assert.match(a.el('#restoreError').textContent,/não foi concluída/)
 assert.equal(a.store.brisa1,broken)
 assert.ok(a.run('loadIssue'))
 delete a.store.fail
 a.el('#restoreCopy').onclick()
 assert.equal(a.run('loadIssue'),'')
 assert.deepEqual(JSON.parse(a.store.brisa1).days,sample.days)
 const restarted=app(a.store.brisa1)
 assert.equal(restarted.run('db.med.length'),1)
 assert.equal(restarted.run('loadIssue'),'')
 a.run('downloadOriginal()')
 const original=a.files.at(-1)
 assert.ok(original)
 a.store.file=original
 assert.equal((await a.run('readCopy(localStorage.getItem("file"),password)')).original,broken)
})
test('recovery with a verified external copy works if there is no room for an additional local copy',async()=>{
 const raw='invalid',a=app(raw),copy=await legacyCopy(sample)
 a.store.fail=a.run('rescueKey')
 await a.submit(copy)
 a.el('#restoreCopy').onclick()
 assert.equal(a.store.brisa1,raw)
 assert.match(a.el('#restoreError').textContent,/Guardar original/)
 await a.submit(null,true)
 assert.equal(a.files.length,1)
 const status=await a.submit(a.files[0])
 assert.match(status.textContent,/confere/)
 await a.submit(copy)
 a.el('#restoreCopy').onclick()
 assert.deepEqual(JSON.parse(a.store.brisa1).days,sample.days)
})
test('verify does not replace data, refuses empty or future backups, new copies round-trip',async()=>{
 const a=app(JSON.stringify(sample))
 const oldEmpty=await legacyCopy({days:{},med:[],fav:[]})
 assert.doesNotMatch((await a.submit(oldEmpty)).innerHTML,/id="restoreCopy"/)
 const future=await legacyCopy({...sample,brisaFormat:5})
 assert.match((await a.submit(future)).textContent,/não reconhece/)
 assert.match((await a.submit(new File(['xx'],'tiny.enc'))).textContent,/incompleto/)
 assert.match((await a.submit({size:21*1024*1024})).textContent,/20 MB/)
 assert.deepEqual(JSON.parse(a.store.brisa1).days,sample.days)
 await a.submit()
 const next=app()
 await next.submit(a.files[0])
 next.el('#restoreCopy').onclick()
 const restored=JSON.parse(next.store.brisa1)
 assert.equal(restored.brisaFormat,1)
 assert.deepEqual(restored.med,sample.med)
 assert.deepEqual(restored.days,sample.days)
})
test('the 90-day table compares logged days, not doses, even with different group sizes',()=>{
 const {run}=app()
 const html=run(`(()=>{
  for(let i=0;i<62;i++){
   const k=later('2025-02-01',i)
   const g=i<11?0:i<23?1:2
   db.days[k]={mood:[1,2,4][g]}
   if(i<[2,15,35][g])for(const time of ['09:30','17:00'])db.med.push({name:'A & <B>',dose:'',date:k,time,tags:[]})
  }
  return patterns(['2025-04-03'],1)
 })()`)
 assert.match(html,/A &amp; &lt;B&gt;/)
 assert.ok(html.includes('18%<br><small>2/11</small>'))
 assert.ok(html.includes('33%<br><small>4/12</small>'))
 assert.ok(html.includes('31%<br><small>12/39</small>'))
 assert.ok(html.includes('Cefaleia</th><td>—</td>'))
})
test('cycle estimates use historical intervals independently of the three observed windows',()=>{
 const {run}=app()
 assert.equal(run("cycleEstimate(['2025-01-01','2025-02-05','2025-03-12']).center"),'2025-04-16')
 assert.equal(run("cycleEstimate(['2025-01-01']).first"),'2025-01-29')
 assert.equal(run("cycleEstimate(['2025-01-01','2025-02-05','2025-03-12','2025-05-21']).center"),'2025-06-25')
 assert.equal(run("cycleGroup(['2025-01-01'],'2025-01-29')"),null)
 assert.equal(run("cycleGroup(['2025-01-01','2025-02-05'],'2025-01-29')"),2)
 assert.equal(run("cycleGroup(['2025-01-01','2025-02-05'],'2025-01-31')"),0)
 assert.equal(run("cycleGroup(['2025-01-01','2025-02-05'],'2025-02-09')"),1)
 const html=run(`(()=>{
  db.days={'2025-01-01':{period:true,appetite:1},'2025-01-05':{appetite:-1},'2025-01-14':{appetite:0},'2025-01-31':{appetite:0},'2025-02-05':{period:true},'2025-03-02':{appetite:-1}}
  return patterns(['2025-03-31'],0)
 })()`)
 assert.ok(html.includes('<td>1/5</td><td>2/10</td><td>1/25</td>'))
 const appetite=run("appetiteTable(Object.keys(db.days).filter(k=>db.days[k].appetite!=null),appetiteMetrics.findIndex(m=>m[2]==='period'))")
 assert.match(appetite,/1 dia sem datas suficientes/)
 assert.ok(appetite.includes('50%<br><small>1/2</small>'))
 assert.ok(!run("appetiteReport(['2025-01-01','2025-01-02'])").includes('Dia médio do ciclo'))
})
test('a year of daily logs still supports every comparison, missing days interrupt moving averages',()=>{
 const {run}=app()
 run(`for(let i=0;i<365;i++){
  const k=later('2024-01-01',i)
  db.days[k]={pain:0,mood:i%5,appetite:i%5-2,energy:3,sleep:3,minutes:420}
  if(i%30===0)db.days[k].period=true
  if(i%30!==1)db.days[k].irritability=i%30>=25?3:0
 }`)
 assert.ok(run('validBackup(db)'))
 assert.ok(run("compareModes.every((m,i)=>patterns(['2024-03-30'],i).includes('<table>'))"))
 const panel=run("patterns(['2024-03-30'],0)")
 assert.ok(panel.includes('100%<br><small>15/15'))
 assert.ok(panel.includes('0%<br><small>0/12'))
 assert.ok(panel.includes('0%<br><small>0/60'))
 run("month='2024-02';page=2;render()")
 assert.equal(run("overview().match(/<circle /g).length"),58)
 run("delete db.days['2024-02-10'].appetite")
 assert.equal(run("overview().match(/<circle /g).length"),50)
 assert.ok(run("appetiteMetrics.every((m,i)=>appetiteTable(['2024-02-03'],i).includes('<table'))"))
})
test('only recorded starts count, and medication-only dates appear in backup summaries',()=>{
 const a=app()
 assert.equal(a.run("counts({days:{},med:sample.med,fav:[]})"),'1 dia com registro · 1 tomada · 0 favoritos')
 assert.equal(a.run("counts(sample)"),'2 dias com registro · 1 tomada · 0 favoritos')
 const html=a.run("db=sample;patterns(['2025-12-01'],0)")
 assert.ok(html.includes('Inícios com dados'))
 assert.ok(html.includes('2/5'))
})

test('evolution uses inclusive periods across leap days and short months',()=>{
 const {run}=app()
 assert.equal(run("trendBegin('2024-03-01','30')"),'2024-02-01')
 assert.equal(run("trendBegin('2024-03-30','90')"),'2024-01-01')
 assert.equal(run("trendBegin('2024-08-31','6m')"),'2024-03-01')
 assert.equal(run("trendBegin('2024-02-29','1y')"),'2023-03-01')
 assert.equal(run("buildTrend(sample,'1y','2024-12-31').length"),366)
 assert.equal(run("buildTrend(sample,'all','2023-12-31').length"),1)
})
test('evolution keeps medicine-only dates, counts doses and clips both ends',()=>{
 const {run}=app()
 run(`sample.med.push({...sample.med[0],date:'2025-09-30'},{...sample.med[0],time:'19:20'})
      sample.days['2025-11-16']={mood:3}
      trendData=buildTrend(sample,'all','2025-11-15')`)
 assert.equal(run('trendData.begin'),'2025-09-30')
 assert.equal(run("trendData.records.map(r=>r.k).join(',')"),'2025-09-30,2025-11-12,2025-11-15')
 assert.equal(run("trendValue(trendData.records[1],'med')"),null)
 assert.equal(run("trendValue(trendData.records[2],'med')"),2)
 assert.equal(run("buildTrend(sample,'30','2025-11-15').records.length"),2)
})
test('plot preserves zeros, breaks missing days and aligns cycle marks on seven scales',()=>{
 const {run}=app()
 run(`sample.days['2025-11-13']={mood:1}
      sample.days['2025-11-15'].mood=2
      const plot=buildTrend(sample,'30','2025-11-15'), strokes=[], dots=[]
      paintTrend(plot,{label(){},stroke(...v){strokes.push(v)},dot(...v){dots.push(v)}})`)
 assert.equal(run("dots.filter(d=>d[3]===plot.scales[0][4]).length"),3)
 assert.equal(run("strokes.filter(s=>s[4]===plot.scales[0][4]).length"),1)
 assert.equal(run("strokes.filter(s=>s[4]==='#d88572'&&s[0]===trendX(plot,'2025-11-12')).length"),7)
})
test('switching periods, reading days and regrouping leave monthly data intact',()=>{
 const original=JSON.stringify(sample),{run,el,store}=app(original)
 el('dialog').insertAdjacentHTML=()=>{}
 run("go(2);changeReport(true);changeTrendEnd('2025-11-15')")
 assert.equal(run('trendData.length'),90)
 run("changeSpan('30');trendGrouping(1)")
 assert.match(el('#trendTable').innerHTML,/17\/10\/2025 a 15\/11\/2025 · 30 dias/)
 run("inspectTrend({clientX:337},{getBoundingClientRect:()=>({left:10,width:350})})")
 assert.match(el('dialog').innerHTML,/15\/11\/2025/)
 assert.match(el('dialog').innerHTML,/Example/)
 run("changeTrendEnd('2025-10-01')")
 assert.match(el('main').innerHTML,/Sem registros no período/)
 run('changeReport(false)')
 assert.match(el('main').innerHTML,/Imprimir/)
 assert.equal(store.brisa1,original)
 assert.equal(run('JSON.stringify(db)'),original)
})
test('PDF keeps each chart page within 90 days including a leap year',async()=>{
 const {run}=app()
 const pdf=run(`const days={}
 for(let i=0;i<366;i++)days[later('2024-01-01',i)]={mood:i%5}
 reportPDF({children:[]},'2024',buildTrend({days,med:[]},'1y','2024-12-31'))`)
 const source=await pdf.text()
 assert.match(source,/\/Count 6\b/) // Five charts and one page for the report sections.
 assert.doesNotMatch(source,/NaN|Infinity/)
})
test('backup reminder is due after a week, only with content, and can be postponed',()=>{
 const old=Date.now()-9*86400000
 const {run,store}=app(JSON.stringify({...sample,first:old}))
 const before=store.brisa1
 assert.match(run('day()'),/ainda não confirmou/)
 run('reminderHidden=true')
 assert.doesNotMatch(run('day()'),/class="reminder"/)
 assert.equal(store.brisa1,before)
 const recent=app(JSON.stringify({...sample,first:old,savedCopy:Date.now()}))
 assert.doesNotMatch(recent.run('day()'),/class="reminder"/)
})
test('daily pace is optional, validated and summarised without treating blanks as answers',async()=>{
 const a=app(JSON.stringify(sample)),{run,store}=a
 assert.equal(store.brisa1,JSON.stringify(sample))
 assert.match(run('day()'),/Ritmo do dia <small>· opcional/)
 run("date='2025-11-20';set('wake',2);set('speed',1);set('impulse',0);set('impulse',0)")
 assert.deepEqual(JSON.parse(store.brisa1).days['2025-11-20'],{wake:2,speed:1})
 assert.equal(run("validBackup({days:{'2025-01-01':{speed:3}},med:[],fav:[]})"),false)
 const x=JSON.parse(run(`JSON.stringify(paceSummary({med:[{date:'2025-01-14'}],days:{'2025-01-03':{mood:1},'2025-01-04':{speed:1},'2025-01-05':{wake:2},'2025-01-06':{wake:1},'2025-01-07':{impulse:2}}},'2025-01-01','2025-01-20'))`))
 assert.deepEqual(x,{answered:4,raised:3,longest:{n:2,from:'2025-01-04',to:'2025-01-05'},silence:{n:6,from:'2025-01-08',to:'2025-01-13'}})
 assert.equal(run("paceReport('2025-11-15','2025-11-17')"),'')
 await a.submit()
 const next=app();await next.submit(a.files[0]);next.el('#restoreCopy').onclick()
 assert.deepEqual(JSON.parse(next.store.brisa1).days,JSON.parse(store.brisa1).days)
})
test('personal item name stays with the diary and only the export name reaches the PDF',async()=>{
 const a=app(JSON.stringify(sample)),{run,store}=a
 assert.match(run('day()'),/data-item>Item pessoal</)
 run("saveNames({elements:{screen:{value:'  <b>Nome  teste</b>'},pdf:{value:''}}})")
 assert.deepEqual(JSON.parse(store.brisa1).names,{screen:'<b>Nome teste</b>'})
 assert.doesNotMatch(run('day()')+run('settings()')+run("go(2);overview()"),/<b>Nome teste/)
 assert.equal(run('itemExport()'),'Item pessoal')
 assert.deepEqual(JSON.parse(store.brisa1).days,sample.days)
 await a.submit()
 const next=app();await next.submit(a.files[0]);next.el('#restoreCopy').onclick()
 assert.equal(next.run('itemName()'),'<b>Nome teste</b>')
 assert.equal(run("compatible({...sample,names:{screen:5}})"),false)
 run("saveNames({elements:{screen:{value:''},pdf:{value:' '}}})")
 assert.equal(JSON.parse(store.brisa1).names,undefined)
 assert.equal(run("paceRaised({confidence:1})||paceRaised({confidence:0})"),false)
 assert.equal(run("paceRaised({confidence:2})"),true)
})

test('every box form is looked up inside the dialog, never behind it',()=>{
 const fs=require('node:fs'),path=require('node:path')
 assert.doesNotMatch(fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8'),/\$\('form'\)/)
})
test('missed dose toggles, compares in two groups and survives a backup',async()=>{
 const {run,submit,files}=app()
 run("set('irritability',3);set('missed',true)")
 assert.equal(run('db.days[date].missed'),true)
 assert.match(run('day()'),/✓ Esqueci dose hoje/)
 run("db.days[later(date,-1)]={irritability:0}")
 const html=run("patterns([date],compareModes.findIndex(m=>m[0]==='missed'))")
 assert.match(html,/<th>Sem marcação<\/th><th>Marcada<\/th>/)
 assert.match(html,/Irritabilidade moderada ou intensa<\/th><td>0%<br><small>0\/1<\/small><\/td><td>100%<br><small>1\/1/)
 assert.equal(run('validBackup(db)'),true)
 assert.equal(run("validBackup({days:{'2026-01-01':{missed:1}},med:[],fav:[]})"),false)
 await submit()
 const before=run('JSON.stringify(db.days)')
 const copy=files.at(-1)
 const fresh=app()
 const read=await fresh.run('readCopy')(copy,password)
 assert.equal(JSON.stringify((read.data||read).days),before)
 run("set('missed',true)")
 assert.equal(run('db.days[date].missed'),undefined)
 run("date='2026-02-02'")
 assert.match(run('day()'),/Esqueci dose neste dia/)
})
