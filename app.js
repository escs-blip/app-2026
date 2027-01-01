const $=s=>document.querySelector(s),dlg=$('dialog'),key='brisa1',pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),today=()=>iso(new Date()),clock=()=>new Date().toTimeString().slice(0,5),fmt=(d,o)=>new Date(d+'T12:00').toLocaleDateString('pt-BR',o),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;"),cats=['Analgésico','Hipnótico','Benzodiazepínico','Outro','Triptano'],paths=['M3 11L12 3L21 11V21H15V14H9V21H3Z','M3 6H21V21H3ZM3 10H21M8 3V7M16 3V7','M4 20V12M12 20V4M20 20V8','M3 7H21M3 17H21M8 4V10M16 14V20','M5 18V16A9 9 0 1 1 21 12V20H11V16H5M13 6L10 10H14L11 14','M20 15A9 9 0 0 1 9 3A9 9 0 1 0 20 15Z','M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M8 14Q12 19 16 14M9 9V10M15 9V10','M13 2L4 14H11L10 22L20 9H13Z','M5 12L12 5A5 5 0 0 1 19 12L12 19A5 5 0 0 1 5 12M8 9L15 16'],icon=i=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" style="vertical-align:middle"><path d="'+paths[i]+'"/></svg>'
const RELEASE='6.0',FORMAT=1,rescueKey='brisa1-original-protegido'
let db={days:{},med:[],fav:[]},date=today(),month=date.slice(0,7),page=0,msg='',raw=null
let loadIssue='',unsaved=false,originalVerified=false
function compatible(obj){
 return !!obj && (obj.brisaFormat===undefined||obj.brisaFormat===FORMAT) && validNames(obj.names) && validBackup(obj)
}
function loadDiary(){
 try{raw=localStorage.getItem(key)}
 catch{loadIssue='unavailable';return}
 if(raw===null)return
 try{
  const obj=JSON.parse(raw)
  if(!compatible(obj)){loadIssue='incompatible';return}
  db=obj
 }catch{loadIssue='damaged'}
}
function recoveryScreen(){
 const unreadable=loadIssue==='unavailable'
 const reason=unreadable?'O navegador não liberou o armazenamento deste aparelho.':
  loadIssue==='damaged'?'O conteúdo salvo está ilegível.':'Há dados incompletos ou de uma versão que este Compasso não reconhece.'
 return `<section><h2>Não consegui abrir o diário</h2><p>${reason} O Compasso não substituiu seus registros.</p>
 <p>Use o ícone habitual. Não apague o app nem limpe os dados do navegador.</p>
 <button class="primary" onclick="location.reload()">Tentar abrir de novo</button></section>
 ${unreadable?'':`<section><h2>Recuperação</h2>
 <p>Guarde o conteúdo original com senha, mesmo que esteja incompleto. Esse arquivo serve para recuperação e fica separado das cópias normais.</p>
 <button class="wide" onclick="backup(false,true)">Guardar original com senha</button>
 <p>Se você já tem uma cópia anterior, pode conferir os registros antes de decidir se quer restaurar.</p>
 <button class="wide" onclick="backup(true)">Verificar ou restaurar cópia</button></section>`}
 ${rescuePanel()}`
}
function warning(message=''){
 const area=$('#warn')
 area.textContent=message
 if(message){
  const retry=document.createElement('button')
  retry.textContent='Tentar salvar'
  retry.onclick=()=>save()
  area.append(' ',retry)
 }
}
// Do not replace the active state when a restore fails. Compare with the
// exact snapshot read at startup, including the null value on a new device.
function commitDiary(next,restoring=false){
 if(loadIssue&&(!restoring||loadIssue==='unavailable'))throw Error('unavailable')
 if(!compatible(next))throw Error('invalid')
 const value=JSON.stringify(next)
 if(localStorage.getItem(key)!==raw)throw Error('conflict')
 localStorage.setItem(key,value)
 if(localStorage.getItem(key)!==value)throw Error('readback')
 raw=value
 db=next
 loadIssue=''
 unsaved=false
 warning()
}
function save(m='Salvo neste aparelho',refresh=true){
 if(loadIssue)return false
 db.first??=Date.now()
 try{commitDiary(db);msg=m}
 catch(err){
  unsaved=true
  msg=''
  warning(err.message==='conflict'?'Outra janela alterou o diário. Preserve suas alterações em uma cópia separada antes de reabrir.':
   'Alterações sem salvar. Guarde uma cópia em Ajustes antes de fechar.')
 }
 if(refresh)render()
 else if($('#notice'))$('#notice').textContent=msg||'Alterações sem salvar'
 return !unsaved
}

function go(i){if(i===2){trendMode=false;trendEnd='';trendData=null;trendSpan='90';trendGroup=null}page=i;if(!i)date=today();month=date.slice(0,7);msg='';render();scrollTo(0,0)}
function openBox(t,h){dlg.innerHTML='<div class="line"><h2>'+t+'</h2><button class="plain" onclick="dlg.close()">Fechar</button></div>'+h;if(!dlg.open)dlg.showModal()}
const art=`<svg viewBox="0 0 160 110" aria-hidden="true"><g opacity="0.35"><path d="M80 8L26.5 67.5" stroke="#8fae9c" stroke-width="1.6"/><circle cx="26.5" cy="67.5" r="6" fill="#acc8ac"/></g><g opacity="0.5"><path d="M80 8L51.3 82.7" stroke="#8fae9c" stroke-width="1.6"/><circle cx="51.3" cy="82.7" r="7" fill="#94b89d"/></g><g opacity="0.65"><path d="M80 8L80.0 88.0" stroke="#8fae9c" stroke-width="1.6"/><circle cx="80.0" cy="88.0" r="8" fill="#6a9982"/></g><g opacity="0.8"><path d="M80 8L108.7 82.7" stroke="#8fae9c" stroke-width="1.6"/><circle cx="108.7" cy="82.7" r="9" fill="#e5aa78"/></g><g opacity="1"><path d="M80 8L133.5 67.5" stroke="#8fae9c" stroke-width="1.6"/><circle cx="133.5" cy="67.5" r="11" fill="#d98652"/></g><circle cx="80" cy="8" r="3.5" fill="#6a9982"/></svg>`
// 1 was "Sim" before version 6. 2 is a smaller dose than usual.
const sleepUseLabels=['Não','Dose de sempre','Dose menor'],sleepUseOrder=[0,2,1]
const fields=[['pain','Cefaleia',['Sem dor','Leve','Moderada','Intensa']],['sleep','Sono',['Péssimo','Ruim','Regular','Bom','Ótimo']],['mood','Humor',['Péssimo','Ruim','Regular','Bom','Ótimo']],['energy','Energia',['Nula','Baixa','Média','Boa','Ótima','Excessiva']],['irritability','Irritabilidade',['Ausente','Leve','Moderada','Intensa']],['anxiety','Ansiedade',['Ausente','Leve','Moderada','Intensa']]]
// Mood, irritability and anxiety can be marked several times a day. d[key] is the latest
// value; the log keeps each time. A new tap within ten minutes corrects the previous one.
const logs={mood:'moodLog',irritability:'irritabilityLog',anxiety:'anxietyLog'}
const logLimit={moodLog:4,irritabilityLog:3,anxietyLog:3}
const clockMinutes=t=>+t.slice(0,2)*60+ +t.slice(3)
const soon=(a,b)=>clockMinutes(b)>=clockMinutes(a)&&clockMinutes(b)-clockMinutes(a)<10
const labelsOf=k=>fields.find(f=>f[0]===k)[2]
function recordScale(d,k,v){
 if(date!==today()){
  if(d[k]===v)return false
  d[k]=v
  return true
 }
 const log=d[logs[k]]??=[],last=log.at(-1),now=clock()
 if(last&&soon(last.time,now)){
  if(last.value===v&&d[k]===v)return false
  last.value=v
 }else log.push({time:now,value:v})
 d[k]=v
 return true
}
function undoScale(k){
 const d=db.days[date]
 if(!d)return
 const log=d[logs[k]]
 if(log?.length&&log.at(-1).value===d[k])log.pop()
 if(log?.length)d[k]=log.at(-1).value
 else{delete d[k];delete d[logs[k]]}
 if(!Object.keys(d).length)delete db.days[date]
 save('Última marcação desfeita')
}
// Older logs may hold corrections. Values replaced within ten minutes are skipped when
// reading, never deleted.
const moments=(d,k)=>(d?.[logs[k]]||[]).filter((e,i,all)=>!all[i+1]||!soon(e.time,all[i+1].time))
function range(d,k){
 if(d?.[k]==null)return null
 const values=[...moments(d,k).map(e=>e.value),d[k]]
 return [Math.min(...values),Math.max(...values)]
}
const best=(d,k)=>logs[k]?range(d,k)?.[1]??null:d?.[k]??null
const worst=(d,k)=>!logs[k]?d?.[k]??null:range(d,k)?.[k==='mood'?0:1]??null
const swing=d=>{const r=range(d,'mood');return r?r[1]-r[0]:null}
const rangeText=(d,k)=>{const r=range(d,k);return !r?'—':r[0]===r[1]?String(r[0]):r[0]+'-'+r[1]}
function momentsLine(d,k){
 const list=moments(d,k)
 return list.length?'<p class="moments">'+list.map(e=>'<span><small>'+e.time+'</small> '+labelsOf(k)[e.value]+'</span>').join('')+'</p>':''
}
function contextHelp(){
 const hints={
  busy:'Precisei dar conta de mais coisas, esforço mental ou decisões do que num dia comum.',
  stress:'Uma situação me deixou tensa ou preocupada e foi difícil desligar dela.',
  sensory:'Quis reduzir luz, barulho ou interação porque os estímulos estavam me incomodando.',
  focus:'Fiquei tão imersa que perdi a hora, deixei coisas de lado ou esqueci algo.',
  routine:'Almoço fora, evento, visita, viagem. Um dia diferente do meu normal, mesmo que bom.',
  rest:'Cochilei durante o dia.',
  exercise:'Caminhei ou fiz algum exercício. Qualquer duração conta.'
 }
 openBox('Quando marcar?','<p>Aqui entra o que aconteceu. O que você sentiu fica em Humor, Irritabilidade e Ansiedade.</p>'+contextIds.map(id=>'<p><b>'+factorName(id)+'</b><br>'+hints[id]+'</p>').join(''))
}
// Relative to recorded dates only. Never use the calendar forecast here.
function cycleGroup(starts,k){
 const {lastStart,next}=cycleAt(starts,k)
 if(lastStart&&between(lastStart,k)<5)return 1
 if(next&&between(k,next)<=7)return 0
 return lastStart&&next?2:null
}
const compareModes=[
 ['period','Ciclo menstrual',['Semana antes','Dias 1–5','Demais']],
 ['mood','Humor · pior momento',['Ruim¹','Regular','Bom¹']],
 ['irritability','Irritabilidade · pior momento',['Ausente','Leve','Mod. ou intensa']],
 ['anxiety','Ansiedade · pior momento',['Ausente','Leve','Mod. ou intensa']],
 ['appetite','{item}',['Abaixo','Habitual','Acima']],
 ['energy','Energia',['Baixa¹','Média','Boa¹','Excessiva']],
 ['sleep','Qualidade do sono',['Ruim¹','Regular','Bom¹']],
 ['pain','Cefaleia',['Sem dor','Leve','Mod. ou intensa']],
 ['missed','Dose esquecida',['No dia','Dia seguinte','Demais']]
]
function indicatorGroup(field,v){
 if(v==null)return null
 if(field==='appetite')return Math.sign(v)+1
 if(field==='pain'||field==='irritability'||field==='anxiety')return Math.min(2,v)
 if(field==='energy'&&v===5)return 3
 return Math.sign(v-2)+1
}
// The day after a missed dose is its own group, so it never counts as an ordinary day.
const missedGroup=(days,k)=>days[k]?.missed?0:days[later(k,-1)]?.missed?1:2
function rateCell(n,total){
 return total?Math.round(100*n/total)+'%<br><small>'+n+'/'+total+'</small>':'—'
}
function patterns(days,index,from=null){
 const [field,title,labels]=compareModes[index]
 const end=days.at(-1)<today()?days.at(-1):today(),begin=from||later(end,-89)
 const starts=startsOf(db.days),groups=labels.map(()=>[]),possible=labels.map(()=>0)
 const meds=new Map()
 for(const m of db.med){
  if(m.date<begin||m.date>end)continue
  if(!meds.has(m.date))meds.set(m.date,new Set())
  meds.get(m.date).add(m.name||'A completar')
 }
 let omitted=0
 for(let k=begin;k<=end;k=later(k,1)){
  const d=db.days[k]||{}
  const g=field==='period'?cycleGroup(starts,k):field==='missed'?missedGroup(db.days,k):indicatorGroup(field,worst(d,field))
  if(g!=null)possible[g]++
  if(!meds.has(k)&&!Object.keys(d).some(key=>key!=='period'&&!logLimit[key]))continue
  if(g==null){omitted++;continue}
  groups[g].push({k,d})
 }
 const cycle=field==='period'
 let info=`<p>${fullDate(begin)} a ${fullDate(end)} · ${pluralDays(between(begin,end)+1)}</p>`
 if(cycle){
  if(!starts.length)return info+'<p>Para comparar com o ciclo, registre o início da menstruação em Contexto do dia. As datas anteriores também podem ser incluídas.</p>'
  const n=starts.filter(s=>s>=begin&&s<=end).length
  info+=`<p>Semana antes = 7 dias anteriores a cada início registrado. Dia 1 é o início da menstruação. O grupo vai até o dia 5. Demais = outros dias entre dois inícios conhecidos.</p><small>${n} ${n===1?'início registrado':'inícios registrados'} no período. Ao registrar outro início, os grupos são recalculados. Confira se anotou todos. Datas fora do período também ajudam a delimitar os grupos.</small>`
 }else if(['sleep','energy','mood'].includes(field))info+='<p>¹ Nula e baixa, ou péssimo e ruim, ficam juntos. Boa e ótima, ou bom e ótimo, também.</p>'
 if(field==='missed')info+='<p>Demais reúne os dias sem marcação, o que não confirma que todas as doses foram tomadas. Dias anteriores à criação do botão também entram aí.</p>'
 const total=groups.flat().length
 if(!total)return info+'<p>Ainda não há registros que possam ser agrupados nesse período.</p>'
 function row(label,fn){
  return '<tr><th scope="row">'+esc(label)+'</th>'+groups.map(g=>'<td>'+(g.length?fn(g):'—')+'</td>').join('')+'</tr>'
 }
 let rows=cycle?'<tr><th scope="row">Dias com registro / possíveis</th>'+groups.map((g,i)=>'<td>'+(possible[i]?g.length+'/'+possible[i]:'—')+'</td>').join('')+'</tr>':row('Dias com registro',g=>g.length)
 if(cycle)rows+=row('Inícios com dados', (g)=>{
  const anchors=g.map(({k})=>{
   const {lastStart,next}=cycleAt(starts,k)
   return cycleGroup(starts,k)===0?next:lastStart
  })
  return new Set(anchors).size
 })
 function rate(key,label,test,read=worst){
  if(key===field)return
  rows+=row(label,g=>{
   const a=g.filter(({d})=>d[key]!=null)
   if(!a.length)return '—'
   const n=a.filter(({d})=>test(read(d,key))).length
   return rateCell(n,a.length)
  })
 }
 rate('irritability','Irritabilidade moderada ou intensa',v=>v>=2)
 rate('mood','Humor ruim ou péssimo',v=>v<2)
 rate('mood','Humor bom ou ótimo',v=>v>2,best)
 rate('mood','Humor variou 2 níveis ou mais',v=>v>=2,swing)
 rate('anxiety','Ansiedade moderada ou intensa',v=>v>=2)
 rate('appetite','{item} abaixo do habitual',v=>v<0)
 rate('appetite','{item} acima do habitual',v=>v>0)
 rate('energy','Energia baixa ou nula',v=>v<2)
 rate('energy','Energia boa ou ótima',v=>v===3||v===4)
 rate('energy','Energia excessiva',v=>v===5)
 rate('sleep','Sono ruim ou péssimo',v=>v<2)
 rows+=row('Sono médio',g=>{
  const values=g.map(({d})=>d.minutes).filter(Number.isInteger)
  return values.length?duration(Math.round(values.reduce((a,b)=>a+b,0)/values.length))+'<br><small>n='+values.length+'</small>':'—'
 })
 rate('pain','Cefaleia',v=>v>0)
 rate('hyp','Uso de hipnótico',v=>v>0)
 const names=new Set(groups.flat().flatMap(({k})=>Array.from(meds.get(k)||[])))
 for(const name of names)rows+=row(name+' · dias com tomada anotada',g=>rateCell(g.filter(({k})=>meds.get(k)?.has(name)).length,g.length))
 return info+`<table><thead><tr><th>${title}</th>${labels.map(l=>'<th>'+l+'</th>').join('')}</tr></thead><tbody>${rows}</tbody></table>`.replaceAll('{item}',itemHTML())+`
 <p>Cada sintoma usa apenas dias com resposta. Para cada medicamento, a fração mostra dias com tomada anotada entre os dias com registro no grupo. Várias doses no mesmo dia contam uma vez. Zero não confirma ausência de uso. O traço indica falta de dados.</p>
 <small>${omitted?pluralDays(omitted)+' sem informação suficiente para agrupar. ':''}O sono corresponde à noite anterior. Humor, irritabilidade e ansiedade contam o que apareceu em qualquer momento do dia, não só a última marcação. Poucos registros podem distorcer os percentuais. Uma diferença não demonstra causa.</small>`
}
function patternsPanel(days){
 const index=startsOf(db.days).length?0:1
 return `<section class="follow patterns"><h2>Padrões · 90 dias</h2>
 <label>Agrupar dias por<select onchange="changeGrouping(this.selectedIndex)">${compareModes.map(([,label],i)=>`<option ${index===i?'selected':''}>${label.replace('{item}',esc(itemName()))}</option>`).join('')}</select></label>
 <div id="groupsReport">${patterns(days,index)}</div></section>`
}
function changeGrouping(i){
 const end=iso(new Date(+month.slice(0,4),+month.slice(5),0))
 $('#groupsReport').innerHTML=patterns([end],i)
}
function together(days){
 const med=new Map()
 for(const m of db.med)if(m.date.startsWith(month)){
  if(!med.has(m.date))med.set(m.date,[])
  med.get(m.date).push(m.name||'A completar')
 }
 const keys=days.filter(k=>med.has(k)||db.days[k])
 if(!keys.length)return ''
 const scales=[...fields.slice(2),['appetite',esc(itemName()),appetiteLabels],fields[0],fields[1]]
 const colors=['#e1ebf5','#f2f7fc','#edece6','#fae9d6','#eec598']
 return `<details class="timeline"><summary>Ver o mês dia a dia</summary>
 <p>Azul indica o início da escala e laranja, o fim. Toque em uma data para ver as respostas. O traço indica um campo em branco.</p>
 <div class="matrix"><b>Dia</b>${['Humor','Ener.','Irrit.','Ans.','Item','Dor','Sono'].map(t=>'<b>'+t+'</b>').join('')}
 ${keys.map(k=>{
  const d=db.days[k]||{}
  return `<button onclick="showDaySummary('${k}')">${k.slice(-2)}${d.period?'*':''}</button>`+scales.map(([key,t,ls])=>{
   if(d[key]==null)return '<span>—</span>'
   const j=key==='appetite'?d[key]+2:worst(d,key)
   return `<span style="background:${colors[Math.round(j*4/(ls.length-1))]}" aria-label="${t} · ${ls[j]}">${key==='appetite'?level(d[key]):logs[key]?rangeText(d,key):j}</span>`
  }).join('')
 }).join('')}</div>
 <p>* Início da menstruação. Humor e qualidade do sono vão de 0 a 4. Energia vai de 0 a 5, e 5 é excessiva. Irritabilidade, ansiedade e dor vão de 0 a 3. Dois números, como 1-3, mostram a faixa do dia, e a cor segue o pior momento. ${itemHTML()} (coluna Item) vai de −2 a +2.</p></details>`
}
function showDaySummary(k){
 const d=db.days[k]||{},meds=db.med.filter(m=>m.date===k)
 openBox(fullDate(k),fields.map(([key,label,ls])=>`<div class="row">${label}<b>${ls[d[key]]??'—'}</b></div>${logs[key]?momentsLine(d,key):''}`).join('')+
 `<div class="row"><span>${itemHTML()}</span><b>${appetiteLabels[d.appetite+2]??'—'}</b></div>
 <div class="row">Tempo de sono<b>${d.minutes==null?'—':duration(d.minutes)}</b></div>`+
 (d.flow!=null?`<div class="row">Sangramento<b>${flowLabels[d.flow]}</b></div>`:'')+(d.cramp!=null?`<div class="row">Cólica<b>${crampLabels[d.cramp]}</b></div>`:'')+
 (d.context?`<div class="row"><span>Contexto</span><b>${[...new Set(d.context.map(factorName))].map(esc).join(', ')}</b></div>`:'')+
 paceItems.filter(([key])=>d[key]!=null).map(([key,label,ls])=>`<div class="row"><span>${label}</span><b>${ls[d[key]]}</b></div>`).join('')+
 (d.missed?'<p>Dose esquecida</p>':'')+(d.period?'<p>Início da menstruação</p>':'')+meds.map(m=>'<p>'+esc(m.time)+' · '+esc(m.name||'A completar')+' '+esc(m.dose)+'</p>').join(''))
}

function set(k,v,refresh=true){
 const d=db.days[date]??={}
 if(logs[k]){
  if(!recordScale(d,k,v))return
 }else if(d[k]===v||v==='')delete d[k]
 else d[k]=v
 if(!d.pain){delete d.mig;delete d.impact}
 if(!Object.keys(d).length)delete db.days[date]
 save(logs[k]&&date===today()?fields.find(f=>f[0]===k)[1]+' às '+d[logs[k]].at(-1).time+' · salvo':'Salvo neste aparelho',refresh)
}
// Calendar arithmetic works with civil dates. UTC is used only for counting days,
// never to decide what "today" means on the phone.
// Stored ids never change meaning. Retired ones stay valid, so old days and backups open.
const factors = [
 ['busy','Dia puxado'],
 ['stress','Estresse emocional'],
 ['sensory','Excesso de estímulos'],
 ['focus','Hiperfoco: perdi a hora ou esqueci algo'],
 ['routine','Mudança de rotina'],
 ['rest','Cochilo'],
 ['exercise','Caminhada ou exercício'],
 ['crying','Chorei'],
 ['demand','Dia muito exigente'],
 ['mental','Trabalho ou estudo intenso'],
 ['decisions','Muitas decisões'],
 ['pms','Sintomas de TPM'],
 ['sensitivity','Maior sensibilidade emocional'],
 ['pleasure','Atividade prazerosa']
]
const contextIds=['busy','stress','sensory','focus','routine','rest','exercise']
const busyParts=['demand','mental','decisions'],retired=['pms','sensitivity','pleasure']
const factorName=id=>id==='none'?'Nada de especial':factors.find(f=>f[0]===id)[1]
const marked=(d,id)=>{const c=d?.context||[];return c.includes(id)||id==='busy'&&busyParts.some(x=>c.includes(x))}
const reported=[...contextIds,'crying',...retired].map(id=>[id,factorName(id)+(retired.includes(id)?' (antigo)':'')])
const civilTime = k => Date.parse(k+'T00:00:00Z')
const realDate = k => typeof k==='string' && /^\d{4}-\d{2}-\d{2}$/.test(k) &&
 Number.isFinite(civilTime(k)) && new Date(civilTime(k)).toISOString().slice(0,10)===k
const between = (a,b) => (civilTime(b)-civilTime(a))/86400000
const later = (k,n) => new Date(civilTime(k)+n*86400000).toISOString().slice(0,10)
const shortDate = k => k.slice(8)+'/'+k.slice(5,7)
const fullDate = k => shortDate(k)+'/'+k.slice(0,4)
const pluralDays = n => n===1?'1 dia':n+' dias'
const startsOf = days => Object.keys(days).filter(k=>days[k].period===true).sort()
function cycleAt(starts,k){
 const lastStart=starts.filter(d=>d<=k).at(-1)
 const next=starts.find(d=>d>k)
 if(!lastStart)return {next}
 return {lastStart,next,number:between(lastStart,k)+1}
}
// This estimate is for the day card only. Comparisons never use predicted dates.
function cycleEstimate(starts){
 const recent=starts.slice(-7)
 const intervals=recent.slice(1).map((d,i)=>between(recent[i],d)).sort((a,b)=>a-b)
 const count=intervals.length,base=recent.at(-1)
 if(count<2)return {first:later(base,28),last:later(base,30),count}
 const median=(intervals[Math.floor((count-1)/2)]+intervals[Math.floor(count/2)])/2
 return {first:later(base,intervals[0]),last:later(base,intervals.at(-1)),count,center:later(base,Math.round(median))}
}
function validFactors(values){
 return Array.isArray(values) && values.length>0 &&
  new Set(values).size===values.length &&
  (values.every(x=>x==='none'||x==='crying')||values.every(x=>factors.some(([id])=>id===x)))
}
function toggleFactor(id){
 const row=db.days[date]??={},current=row.context||[]
 const same=x=>x===id||id==='busy'&&busyParts.includes(x)
 const result=marked(row,id)?current.filter(x=>!same(x)):
  id==='none'?[...current.filter(x=>x==='crying'),'none']:[...current.filter(x=>id==='crying'||x!=='none'),id]
 if(result.length)row.context=result
 else delete row.context
 if(!Object.keys(row).length)delete db.days[date]
 save()
}
const flowLabels=['Nenhum','Escape','Leve','Moderado','Intenso'],crampLabels=['Sem cólica','Leve','Moderada','Intensa']
// Bleeding that belongs to a period: logged days from its start, allowing one blank day.
function periodDays(days,start,next){
 const found=[]
 for(let k=start,gap=0;gap<2&&(!next||k<next);k=later(k,1)){
  if(days[k]?.flow>0){found.push(k);gap=0}
  else if(k!==start)gap++
 }
 return found
}
function cyclesPanel(begin,end){
 const all=startsOf(db.days),starts=all.filter(k=>k<=end&&k>=later(begin,-62)).slice(-6)
 const inside=new Set(all.flatMap((k,i)=>periodDays(db.days,k,all[i+1])))
 const logged=Object.keys(db.days).filter(k=>k>=begin&&k<=end)
 const outside=logged.filter(k=>db.days[k].flow>0&&!inside.has(k)),cramps=logged.filter(k=>db.days[k].cramp>0)
 if(!starts.length&&!outside.length&&!cramps.length)return ''
 const rows=starts.map(k=>{
  const i=all.indexOf(k),next=all[i+1],bled=periodDays(db.days,k,next),heavy=bled.filter(x=>db.days[x].flow===4).length
  const cramp=Object.keys(db.days).filter(x=>x>=later(k,-2)&&x<=(bled.at(-1)||later(k,4))&&db.days[x].cramp>0).length
  const near=[-2,-1,0,1,2].map(n=>db.days[later(k,n)]||{}),rated=near.filter(d=>d.pain!=null).length
  return `<tr><th scope="row">${shortDate(k)}${i?'<br><small>'+pluralDays(between(all[i-1],k))+' de ciclo</small>':''}</th><td>${bled.length?pluralDays(bled.length)+(heavy?'<br><small>'+heavy+(heavy===1?' intenso':' intensos')+'</small>':''):'—'}</td><td>${cramp?pluralDays(cramp):'—'}</td><td>${near.some(d=>d.mig)?'Sim':rated?'Não<br><small>'+rated+'/5 dias com resposta</small>':'—'}</td></tr>`
 }).join('')
 return `<section class="follow cycles"><h2>Ciclo</h2>${rows?`<table><thead><tr><th>Início</th><th>Sangrou</th><th>Cólica</th><th>Enxaqueca¹</th></tr></thead><tbody>${rows}</tbody></table>`:''}
 <div class="row"><span>Sangramento fora da menstruação</span><b>${pluralDays(outside.length)}</b></div><div class="row"><span>Dias com cólica no período</span><b>${pluralDays(cramps.length)}</b></div>
 <small>¹ De 2 dias antes até o 3º dia da menstruação, a janela da ICHD-3. O traço indica falta de registro. Dias sem marcar não confirmam ausência de sangramento.</small></section>`
}
function cycleDay(){
 const starts=startsOf(db.days),{number,next}=cycleAt(starts,date)
 return number&&(next||date<=cycleEstimate(starts).last)?'<br>Dia '+number+' do ciclo':''
}
function cycleCard(){
 const starts=startsOf(db.days),c=cycleAt(starts,date)
 let line=''
 if(c.lastStart){
  const startText='Início em '+fullDate(c.lastStart)
  if(c.next){
   line='<b class="cycle-day">Dia '+c.number+' do ciclo</b><br>'+startText+'. Próximo em '+fullDate(c.next)+'.'
  }else{
   const prediction=cycleEstimate(starts)
   const {first,last,center,count}=prediction
   const format=first.slice(0,4)!==last.slice(0,4)||last.slice(0,4)!==date.slice(0,4)?fullDate:shortDate
   if(date>last){
    line='<b>Último início em '+fullDate(c.lastStart)+'</b><br>A janela estimada já passou. Confira se falta registrar algum início.'
   }else{
    line='<b class="cycle-day">Dia '+c.number+' do ciclo</b><br>'+startText+'.<br>'
    if(!center)line+='Próxima: entre '+format(first)+' e '+format(last)+', pela estimativa padrão.'
    else line+='Próxima: perto de '+format(center)+(first!==last?', entre '+format(first)+' e '+format(last):'')+', pelos últimos '+count+' intervalos.'
   }
  }
 }else line='<b class="cycle-day">Ciclo</b><br>Registre o primeiro dia da menstruação, mesmo que tenha sido há alguns dias.'
 const d=db.days[date]||{}
 const noted=[d.flow!=null?(d.flow?'Fluxo: ':'')+(d.flow?flowLabels[d.flow].toLowerCase():'Sem sangramento'):'',d.cramp!=null?(d.cramp?'cólica '+crampLabels[d.cramp].toLowerCase():'sem cólica'):''].filter(Boolean).join(' · ')
 const pick=(k,title,ls)=>`<h3>${title}</h3><div class="options" role="group" aria-label="${title}">${ls.map((l,j)=>`<button aria-pressed="${d[k]===j}" onclick="set('${k}',${j})">${l}</button>`).join('')}</div>`
 const maybe=d.flow>1&&!d.period&&(!c.lastStart||c.number>10)
 return `<section class="cycle-card"><p>${line}</p>
 ${d.period?'<p><b>Início da menstruação registrado neste dia.</b></p>':'<button class="wide start" onclick="editStart()">Minha menstruação começou</button>'}
 <details id="bleed" data-day="${date}"><summary>Sangramento ou cólica <small>· ${noted||'só quando tiver'}</small></summary>
 ${pick('flow','Sangramento',flowLabels)}${maybe?'<p>Se este é o primeiro dia da menstruação, confirme no botão acima.</p>':''}${pick('cramp','Cólica',crampLabels)}</details>
 ${starts.length?'<button class="wide plain" onclick="listStarts()">Ver ou corrigir datas</button>':''}</section>`
}
function contextCard(d){
 const chip=id=>`<button data-factor="${id}" aria-pressed="${marked(d,id)}" onclick="toggleFactor('${id}')">${factorName(id)}</button>`
 const old=(d.context||[]).filter(id=>retired.includes(id)||busyParts.includes(id))
 return `<section id="context" data-day="${date}"><b>O que aconteceu hoje?</b> <small>· opcional</small>
 <div class="chips" role="group" aria-label="Contexto do dia">${[...contextIds,'none'].map(chip).join('')}</div>
 ${old.length?'<small>Marcações antigas guardadas: '+old.map(factorName).join(', ')+'.</small>':''}
 <button class="plain wide" onclick="contextHelp()">Quando marcar cada opção?</button></section>`
}
// Optional comparison with the person's own usual state. Blank never means "no".
const paceItems=[
 ['wake','Sono e energia ao acordar',['Dormi o que preciso','Dormi pouco, acordei sem energia','Dormi pouco, acordei com energia']],
 ['thought','Pensamento',['Lento','Habitual','Acelerado','Muito acelerado']],
 ['body','Corpo, fala e atividade',['Lento','Habitual','Agitado','Muito agitado']],
 ['speed','Pensamento, fala ou atividade (junto, antigo)',['Como de costume','Um pouco acima','Muito acima']],
 ['impulse','Gastos, promessas, projetos ou exposição',['Habitual','Um pouco acima','Muito acima']],
 ['confidence','Autoconfiança',['Abaixo','Habitual','Um pouco acima','Muito acima']]
]
// 'speed' joined thought and body until version 6. It is shown only on days that have it.
const crossed=d=>d.thought>1&&d.body===0
const paceUsual={thought:1,body:1,impulse:0,confidence:1}
// One strong item, two mild ones, or little sleep with energy. A single mild item is not enough.
function paceRaised(d){
 if(!d)return false
 const mild=(d.speed>0)+(d.thought>1)+(d.body>1)+(d.impulse>0)+(d.confidence>1)
 return d.wake===2||d.energy===5||d.speed===2||d.thought===3||d.body===3||d.impulse===2||d.confidence===3||mild>1
}
const allUsual=d=>Object.entries(paceUsual).every(([k,v])=>d[k]===v)
function setUsual(){
 const d=db.days[date]??={}
 if(allUsual(d))for(const k in paceUsual)delete d[k]
 else Object.assign(d,paceUsual)
 if(!Object.keys(d).length)delete db.days[date]
 save()
}
function paceCard(d){
 return `<section id="pace" data-day="${date}"><b>Ritmo do dia</b> <small>· comparado ao seu normal</small>
 <div class="chips"><button aria-pressed="${allUsual(d)}" onclick="setUsual()">Tudo habitual</button></div>
 ${paceItems.slice(1).filter(([k])=>k!=='speed'||d.speed!=null).map(([k,t,ls])=>`<div class="factor-group" role="group" aria-label="${t}"><h3>${t}</h3><div class="options">${ls.map((l,j)=>`<button data-pace="${k+j}" aria-pressed="${d[k]===j}" onclick="set('${k}',${j})">${ls[j]}</button>`).join('')}</div></div>`).join('')}</section>`
}
// Longest run of consecutive dates with something above usual, and longest stretch
// without any entry between the first entry ever made and the end of the period.
function paceSummary(data,begin,end){
 const logged=new Set([...Object.keys(data.days),...data.med.map(m=>m.date)])
 let first=''
 for(const k of logged)if(!first||k<first)first=k
 let run=0,gap=0,answered=0,raised=0,longest={n:0},silence={n:0}
 for(let k=begin;k<=end;k=later(k,1)){
  const d=data.days[k]
  if(d&&(d.energy===5||paceItems.some(([key])=>d[key]!=null)))answered++
  if(paceRaised(d)){raised++;run++}else run=0
  if(run>longest.n)longest={n:run,from:later(k,1-run),to:k}
  gap=first&&k>first&&!logged.has(k)?gap+1:0
  if(gap>silence.n)silence={n:gap,from:later(k,1-gap),to:k}
 }
 return {answered,raised,longest,silence}
}
function paceReport(begin,end){
 // Today may still be filled in, so it does not count as a day without entries.
 const last=end>=today()?later(today(),db.days[today()]?0:-1):end
 if(last<begin)return ''
 const {answered,raised,longest,silence}=paceSummary(db,begin,last)
 if(!answered&&silence.n<4)return ''
 const span=x=>pluralDays(x.n)+' · '+shortDate(x.from)+(x.n>1?' a '+shortDate(x.to):'')
 const keys=Object.keys(db.days).filter(k=>k>=begin&&k<=last)
 const line=(a,b)=>`<div class="row"><span>${a}</span><b${b.length<9?' style="white-space:nowrap"':''}>${b}</b></div>`
 const spread=([k,t,ls])=>{
  const v=keys.map(x=>db.days[x][k]).filter(x=>x!=null)
  return v.length?(t?`<p><b>${t}</b></p>`:'')+ls.map((l,j)=>line(l,v.filter(x=>x===j).length+'/'+v.length)).join(''):''
 },detail=paceItems.map(spread).join('')
 const tired=keys.map(k=>db.days[k]).filter(d=>d.thought!=null&&d.energy!=null)
 const pairs=keys.map(k=>db.days[k]).filter(d=>d.thought!=null&&d.body!=null)
 return `<section><h2>Ritmo do dia</h2><small>${pluralDays(answered)} com resposta</small>
 ${answered?(pairs.length?line('Pensamento acelerado com corpo lento',pairs.filter(crossed).length+'/'+pairs.length):'')+(tired.length?line('Pensamento acelerado com energia baixa',tired.filter(d=>d.thought>1&&d.energy<2).length+'/'+tired.length):'')+line('Dias acima do habitual',raised+'/'+answered)+(raised?line('Maior sequência acima do habitual',span(longest)):'')+(detail?'<details class="more"><summary>Respostas detalhadas</summary>'+detail+'</details>':''):''}
 ${silence.n>=4?line('Maior intervalo sem nenhum registro',span(silence)):''}
 <p>Energia excessiva ou dormir pouco e acordar com energia conta como acima do habitual. Também conta um item muito acima ou dois um pouco acima. Um só item um pouco acima não conta. Dias em branco interrompem a sequência. Um intervalo sem registros pode ter muitos motivos. Estes itens não fazem diagnóstico.</p></section>`
}
function listStarts(){
 const starts=startsOf(db.days).reverse()
 openBox('Inícios registrados',starts.map((k,i)=>
  `<button class="wide row" onclick="editStart('${k}')"><span>${fullDate(k)}${starts[i+1]?'<br><small>'+pluralDays(between(starts[i+1],k))+' desde o anterior</small>':''}</span><b>Editar</b></button>`).join('')+
  '<button class="wide" onclick="editStart()">Adicionar outra data</button>')
}
// Editing a start changes just that marker, even if there are entries on both dates.
function moveStart(days,from,to,limit){
 if(from&&!days[from]?.period)return false
 if(to&&(!realDate(to)||to>limit||to!==from&&days[to]?.period))return false
 if(from===to)return true
 if(from){
  delete days[from].period
  if(!Object.keys(days[from]).length)delete days[from]
 }
 if(to)(days[to]??={}).period=true
 return true
}
function editStart(from=''){
 openBox(from?'Corrigir início':'Início da menstruação',`<form id="startForm">
 <label>Primeiro dia da menstruação<input required id="startDay" type="date" max="${today()}" value="${from||date}"></label>
 <p id="startError" role="alert"></p>
 <button class="primary">${from?'Salvar alteração':'Confirmar data'}</button></form>
 ${from?'<button id="removeStart" class="wide plain">Remover este início</button>':''}`)
 function commit(to){
  if(!moveStart(db.days,from,to,today())){
   $('#startError').textContent='Confira a data. Cada início só pode ser registrado uma vez, até hoje.'
   return
  }
  dlg.close()
  save(to?'Início salvo em '+fullDate(to):'Início removido')
 }
 $('#startForm').onsubmit=e=>{
  e.preventDefault()
  const to=$('#startDay').value
  if(!realDate(to)||to>today())return
  const near=startsOf(db.days).find(k=>k!==from&&k!==to&&Math.abs(between(k,to))<7)
  if(near&&!db.days[to]?.period&&!confirm('Já existe um início em '+fullDate(near)+'. Quer manter as duas datas? Para corrigir a anterior, use “Ver ou corrigir datas”.'))return
  commit(to)
 }
 if(from)$('#removeStart').onclick=()=>{
  if(confirm('Remover apenas o início de '+fullDate(from)+'? Os demais registros serão mantidos.'))commit('')
 }
}
function contextSummary(days,keys){
 const logged=keys.filter(k=>days[k]?.context?.some(id=>id!=='crying'))
 const groups=[...reported,['none',factorName('none')]].map(([id,label])=>{
  const dates=keys.filter(k=>marked(days[k],id))
  const pain=dates.map(k=>days[k].pain).filter(v=>v!=null)
  return {id,label,count:dates.length,pain:pain.filter(v=>v>0).length,evaluated:pain.length}
 }).filter(r=>r.count)
 return {logged:logged.length,groups}
}
function painRelation(starts,k){
 const {lastStart,next,number}=cycleAt(starts,k)
 if(number===1)return 'Dia 1 · início registrado'
 if(!next)return lastStart?'Dia '+number+' desde o início de '+fullDate(lastStart):''
 return (lastStart?'Dia '+number+' do ciclo · ':'')+pluralDays(between(k,next))+' antes de '+fullDate(next)
}
// Count each exposure date once per row. Follow-up uses calendar dates,
// including the next month, and never substitutes zero for a missing rating.
function energyAfter(days,keys){
 const groups=[...reported,['none',factorName('none')]].map(([id,label])=>[label,keys.filter(k=>marked(days[k],id))])
 return groups.filter(([,dates])=>dates.length).map(([label,dates])=>({
  label,counts:[0,1,2].map(offset=>{
   const values=dates.map(k=>days[later(k,offset)]?.energy).filter(Number.isInteger)
   return {low:values.filter(v=>v<=1).length,total:values.length}
  })
 }))
}
// Exercise is compared with the FOLLOWING night, saved on the next date. Days without the
// mark only count after its first use, so older records are not read as "no exercise".
function exercisePanel(keys){
 const days=db.days,first=Object.keys(days).filter(k=>marked(days[k],'exercise')).sort()[0]
 const base=keys.filter(k=>first&&k>=first&&days[k]?.context)
 const rows=[['Com caminhada ou exercício',true],['Sem essa marcação',false]].map(([label,yes])=>{
  const nights=base.filter(k=>marked(days[k],'exercise')===yes).map(k=>days[later(k,1)]||{})
  const rated=nights.map(d=>d.sleep).filter(Number.isInteger),timed=nights.map(d=>d.minutes).filter(Number.isInteger)
  return {label,good:rated.filter(v=>v>=3).length,rated:rated.length,timed:timed.length,mean:timed.length?Math.round(timed.reduce((a,b)=>a+b,0)/timed.length):null}
 })
 if(!rows[0].rated&&!rows[0].timed)return ''
 return `<section class="follow"><h2>Exercício e a noite seguinte</h2><table><thead><tr><th>Dia</th><th>Sono bom ou ótimo</th><th>Tempo médio de sono</th></tr></thead>
 <tbody>${rows.map(r=>`<tr><th scope="row">${r.label}</th><td>${r.rated?r.good+'/'+r.rated:'—'}</td><td>${r.timed?duration(r.mean)+'<br><small>n='+r.timed+'</small>':'—'}</td></tr>`).join('')}</tbody></table>
 <small>Cada dia é comparado com o sono anotado na manhã seguinte. Poucos registros enganam, e a tabela não indica causa.</small></section>`
}
// Consecutive days marked as a change of routine. A run still open today has no "after".
function routineGroups(days,begin,end){
 const on=k=>marked(days[k],'routine'),g={alone:[],next:[],other:[],first:[],second:[],third:[],after:[]}
 for(let k=begin;k<=end;k=later(k,1)){
  const prev=later(k,-1),next=later(k,1)
  if(on(k)){
   let n=1
   while(on(later(k,-n)))n++
   if(n===1&&!on(next)){if(next<=today())g.alone.push(k)}
   else g[n===1?'first':n===2?'second':'third'].push(k)
  }else if(on(prev))g[on(later(prev,-1))?'after':'next'].push(k)
  else if(days[k])g.other.push(k)
 }
 return g
}
function routinePanel(end){
 const last=end>today()?today():end,begin=later(last,-89),g=routineGroups(db.days,begin,last)
 if(!g.alone.length&&!g.first.length)return ''
 const tests=[['Humor ruim ou péssimo','mood',v=>v<2],['Irritabilidade moderada ou intensa','irritability',v=>v>=2],['Ansiedade moderada ou intensa','anxiety',v=>v>=2],['Energia baixa ou nula','energy',v=>v<2],['Cefaleia','pain',v=>v>0]]
 const table=(title,cols)=>`<table aria-label="${title}"><thead><tr><th>${title}</th>${cols.map(([t])=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${tests.map(([label,key,test])=>`<tr><th scope="row">${label}</th>${cols.map(([,keys])=>{
  const v=keys.map(k=>worst(db.days[k],key)).filter(x=>x!=null)
  return '<td>'+(v.length?v.filter(test).length+'/'+v.length:'—')+'</td>'
 }).join('')}</tr>`).join('')}</tbody></table>`
 return `<section class="follow routine"><h2>Mudança de rotina · 90 dias</h2>
 ${g.alone.length?table('Dia isolado',[['No dia',g.alone],['Dia seguinte',g.next],['Demais dias',g.other]]):''}
 ${g.first.length?table('Dias seguidos',[['1º dia',g.first],['2º dia',g.second],['3º ou mais',g.third],['Depois',g.after]]):''}
 <small>2/5 significa que aconteceu em 2 de 5 dias com resposta. Poucos dias enganam, e a tabela não indica causa.</small></section>`
}
function energyPanel(keys){
 const groups=energyAfter(db.days,keys)
 if(!groups.length)return ''
 return `<section class="follow"><h2>Energia e contexto</h2>
 <p>Em quantos dias sua energia foi baixa ou nula?</p>
 <table><thead><tr><th>Fator marcado</th><th>No dia</th><th>1 dia depois</th><th>2 dias depois</th></tr></thead>
 <tbody>${groups.map(({label,counts})=>`<tr><th scope="row">${label}</th>${counts.map(v=>`<td>${v.total?v.low+'/'+v.total:'—'}</td>`).join('')}</tr>`).join('')}</tbody></table>
 <p>2/5 significa energia baixa ou nula em 2 de 5 dias avaliados. O traço indica que faltam avaliações.</p>
 <small>O Compasso acompanha cada data marcada neste mês, mesmo quando os dias seguintes caem no próximo mês. Se um fator se repetir, o mesmo dia pode aparecer em colunas diferentes. Os fatores podem coincidir e não indicam causa.</small></section>`
}
function contextReport(keys){
 const {logged,groups}=contextSummary(db.days,keys)
 const starts=startsOf(db.days),inMonth=keys.filter(k=>db.days[k]?.period)
 const pain=keys.filter(k=>db.days[k]?.pain>0).map(k=>[k,painRelation(starts,k)]).filter(([,text])=>text)
 const overview=groups.length?`<section><h2>O que aconteceu</h2><small>Contexto registrado em ${pluralDays(logged)}. Um dia pode ter mais de um item.</small>
 ${groups.map(g=>`<div class="row"><span>${g.label}<br><small>${g.evaluated?'Cefaleia em '+g.pain+' de '+pluralDays(g.evaluated)+' com avaliação de dor':'Dor sem avaliação'}</small></span><b style="white-space:nowrap">${pluralDays(g.count)}</b></div>`).join('')}</section>`:''
 const cycle=inMonth.length||pain.length?`<section class="cycle-report"><h2>Ciclo e cefaleia</h2>
 ${inMonth.length?'<p>Inícios neste mês · '+inMonth.map(fullDate).join(', ')+'</p>':''}
 ${pain.length?'<small>Datas da dor em relação aos inícios registrados, inclusive de outros meses. As estimativas ficam fora deste cálculo.</small>'+pain.map(([k,text])=>`<div class="row"><b>${shortDate(k)}</b><span>${text}</span></div>`).join(''):''}</section>`:''
 return {overview,cycle}
}

// The person names this item on their own device. The name is stored with the diary and
// its encrypted copies, never in this code. The stored field name stays the same.
const itemDefault='Item pessoal'
const itemName=()=>db.names?.screen||itemDefault
const itemExport=()=>db.names?.pdf||itemDefault
const itemHTML=()=>'<span data-item>'+esc(itemName())+'</span>'
const validNames=n=>n===undefined||!!n&&typeof n==='object'&&!Array.isArray(n)&&Object.entries(n).every(([k,v])=>['screen','pdf'].includes(k)&&typeof v==='string'&&v.trim()&&v.length<=24)
function saveNames(form){
 const names={}
 for(const k of ['screen','pdf']){
  const v=form.elements[k].value.replace(/\s+/g,' ').trim().slice(0,24)
  if(v)names[k]=v
 }
 if(Object.keys(names).length)db.names=names
 else delete db.names
 save()
 $('#namesNotice').textContent=msg||'Alterações sem salvar'
}
function namesPanel(){
 const field=(k,label,hint)=>`<label>${label}<input name="${k}" maxlength="24" autocomplete="off" placeholder="${itemDefault}" value="${esc(db.names?.[k]||'')}"></label><small>${hint}</small>`
 return `<section id="names"><h2>Item pessoal</h2><p>Dê ao item o nome que quiser. Ele fica neste aparelho e nas cópias com senha. Trocar o nome não altera as respostas.</p>
 <form onsubmit="event.preventDefault();saveNames(this)">${field('screen','Nome na tela','Aparece em Hoje e nos relatórios.')}${field('pdf','Nome no PDF e na impressão','Se ficar em branco, sai como “'+itemDefault+'”.')}
 <button class="primary">Salvar nomes</button><p id="namesNotice" role="status"></p></form></section>`
}
// The PDF has no password, so the on-screen name is swapped while it is generated.
function swapItem(name){
 for(const e of document.querySelectorAll('[data-item]'))e.textContent=name
}
const appetiteLabels=['Ausente','Reduzido','Habitual','Aumentado','Excessivo']
const level=v=>v>0?'+'+v:String(v).replace('-','−')
const validAppetite=v=>Number.isInteger(v)&&Math.abs(v)<=2
function appetiteCard(d){
 return `<section class="appetite"><b><span class="dot" style="background:#ede8da">◐</span>${itemHTML()}</b>
 <span class="print-only">${validAppetite(d.appetite)?level(d.appetite)+' · '+appetiteLabels[d.appetite+2]:'Sem registro'}</span>
 <div class="options" role="group" aria-label="${esc(itemName())}">${appetiteLabels.map((label,i)=>`<button aria-pressed="${d.appetite===i-2}" onclick="set('appetite',${i-2})">${level(i-2)}<br>${label}</button>`).join('')}</div></section>`
}
const appetiteMetrics=[
 ['Tempo médio de sono',d=>d.minutes,duration],
 ['Sono bom ou ótimo',d=>d.sleep>=3,'sleep'],
 ['Humor bom ou ótimo',d=>best(d,'mood')>=3,'mood'],
 ['Energia boa ou ótima',d=>d.energy===3||d.energy===4,'energy'],
 ['Cefaleia',d=>d.pain>0,'pain'],
 ['Irritabilidade moderada ou intensa',d=>worst(d,'irritability')>=2,'irritability'],
 ['Ansiedade moderada ou intensa',d=>worst(d,'anxiety')>=2,'anxiety'],
 ['Uso de hipnótico',d=>d.hyp>0,'hyp'],
 ['Ciclo menstrual',null,'period'],
 ...reported.map(([id,name])=>[name,d=>marked(d,id),'context'])
]
function appetiteByCycle(keys,starts){
 const groups=[[],[],[]]
 let skipped=0
 for(const k of keys){
  const group=cycleGroup(starts,k)
  if(group==null)skipped++
  else groups[group].push(db.days[k].appetite)
 }
 return `<table aria-label="Por período do ciclo"><caption class="print-only">Por período do ciclo</caption>
 <thead><tr><th>${itemHTML()}</th><th>Semana antes</th><th>Dias 1–5</th><th>Demais</th></tr></thead>
 <tbody>${['Abaixo','Habitual','Acima'].map((name,i)=>`<tr><th>${name}</th>${groups.map(g=>'<td>'+rateCell(g.filter(v=>Math.sign(v)===i-1).length,g.length)+'</td>').join('')}</tr>`).join('')}</tbody></table>
 <p>Dos dias deste mês com avaliação deste item, quantos ficaram abaixo, no habitual ou acima em cada período? Semana antes inclui os 7 dias anteriores ao início registrado. Demais inclui apenas dias entre dois inícios conhecidos. ${skipped?pluralDays(skipped)+' sem datas suficientes para classificar.':''}</p>`
}
function appetiteTable(keys,index){
 const [label,read,field]=appetiteMetrics[index],numeric=typeof field==='function',starts=startsOf(db.days)
 if(field==='period')return appetiteByCycle(keys,starts)
 function cell(group,offset){
  const values=[]
  for(const k of group){
   const dayKey=later(k,offset),d=db.days[dayKey]
   if(!d||(!numeric&&d[field]==null))continue
   const value=read(d,dayKey,starts)
   if(value!=null)values.push(value)
  }
  if(!values.length)return '<td>—</td>'
  const n=values.length,yes=values.filter(Boolean).length
  return numeric?`<td>${field(Math.round(values.reduce((a,b)=>a+b,0)/n))}<br><small>n=${n}</small></td>`:`<td>${Math.round(100*yes/n)}%<br><small>${yes}/${n}</small></td>`
 }
 return `<table aria-label="${label}"><caption class="print-only">${label}</caption><thead><tr><th>${itemHTML()}</th><th>Véspera</th><th>No dia</th><th>Dia após</th></tr></thead><tbody>${['Abaixo','Habitual','Acima'].map((name,i)=>{
  const group=keys.filter(k=>Math.sign(db.days[k].appetite)===i-1)
  return `<tr><th>${name}</th>${[-1,0,1].map(n=>cell(group,n)).join('')}</tr>`
 }).join('')}</tbody></table><p>${numeric?'n indica quantos dias entraram na média.':'A fração mostra em quantos dias com resposta o item foi registrado.'} Só entram datas com os dois dados, inclusive entre meses. O sono fica na data de despertar. Associações não indicam causa.</p>`
}
function updateAppetiteTable(index){
 const keys=Object.keys(db.days).filter(k=>k.startsWith(month+'-')&&validAppetite(db.days[k].appetite))
 $('#appetiteTable').innerHTML=appetiteTable(keys,index)
}
function appetiteReport(days){
 const score=k=>db.days[k]?.appetite,keys=days.filter(k=>validAppetite(score(k)))
 if(!keys.length)return ''
 const x=i=>26+i*284/(days.length-1),y=v=>74-v*30
 function plot(values,colour,r){
  return values.map((v,i)=>v==null?'':(values[i-1]==null?'':`<line x1="${x(i-1)}" y1="${y(values[i-1])}" x2="${x(i)}" y2="${y(v)}" stroke="${colour}" stroke-width="${r-0.5}"/>`)+`<circle cx="${x(i)}" cy="${y(v)}" r="${r}" fill="${colour}"><title>${shortDate(days[i])} · ${level(+v.toFixed(2))}</title></circle>`).join('')
 }
 const means=days.map(k=>{
  const week=Array.from({length:7},(_,i)=>score(later(k,-i)))
  return week.every(validAppetite)?week.reduce((a,b)=>a+b,0)/7:null
 })
 function streak(sign){
  let run=0,best=0
  for(const k of days){run=Math.sign(score(k))===sign?run+1:0;best=Math.max(best,run)}
  return best
 }
 return `<section class="appetite follow"><div class="trend"><h2>${itemHTML()}</h2><small>${pluralDays(keys.length)} com avaliação</small>
 <svg viewBox="0 0 325 160" width="100%" font-size="11" fill="#435c56" role="img" aria-label="Item pessoal por dia do mês. Zero indica o habitual.">
 ${[-2,-1,0,1,2].map(v=>`<text x="2" y="${y(v)+4}">${level(v)}</text><path d="M22 ${y(v)}H315" stroke="${v?'#e7e4de':'#85958e'}"/>`).join('')}
 ${[0,6,13,20,days.length-1].map(i=>`<text x="${x(i)}" y="154" text-anchor="middle">${i+1}</text>`).join('')}
 ${plot(days.map(score),'#486579',2.7)}${plot(means,'#b16b32',2)}
 </svg><small><b style="color:#486579">● Diário</b>　<b style="color:#99511f">● Média de 7 dias</b><br>A média aparece após sete dias seguidos com registro. Lacunas indicam dias sem resposta.</small>
 <p>Maior sequência no mês abaixo do habitual · ${pluralDays(streak(-1))}<br>Acima do habitual · ${pluralDays(streak(1))}</p>
 </div>
 <div class="print-only"><b>Dias por intensidade</b>
 ${appetiteLabels.map((label,i)=>`<div class="line"><span>${level(i-2)} · ${label}</span><b>${keys.filter(k=>score(k)===i-2).length}</b></div>`).join('')}</div>
 <details><summary>Dias por intensidade</summary>${appetiteLabels.map((l,i)=>bar(level(i-2)+' · '+l,keys.map(score),i-2)).join('')}</details>
 <label>Comparar com<select onchange="updateAppetiteTable(this.selectedIndex)">${appetiteMetrics.map(([l])=>`<option>${l}</option>`).join('')}</select></label>
 <div id="appetiteTable">${appetiteTable(keys,0)}</div></section>`
}

// Reminds at the top of today's page only. "Agora não" lasts until the app is reopened.
let reminderHidden=false
function backupReminder(){
 if(reminderHidden||!raw||!hasContent(db))return ''
 const since=db.savedCopy||db.first
 if(!since||Date.now()-since<=604800000)return ''
 const days=Math.floor((Date.now()-since)/86400000)
 return `<section class="reminder"><p>${db.savedCopy?'Última cópia de segurança confirmada há '+pluralDays(days)+'.':'Você ainda não confirmou nenhuma cópia de segurança.'}</p>
 <button onclick="backup(false)">Fazer cópia</button><button class="plain" onclick="reminderHidden=true;render()">Agora não</button></section>`
}
function day(){
 const d=db.days[date]||{},now=date===today()
 const tint=['#fae2d6','#e8e4f6','#f8e9c2','#dfede0','#f5e0da','#dfe8ef'],glyph=i=>i===4?'☼':i===5?'≈':icon(i+4)
 const check=(k,label)=>`<label><input type="checkbox" ${d[k]?'checked':''} onchange="set('${k}',true)"> ${label}</label>`
 const extra={
  pain:()=>d.pain?check('mig','Foi enxaqueca')+check('impact','Atrapalhou o que eu tinha para fazer'):'',
  sleep:()=>`<label class="line" style="margin-bottom:0">Tempo dormido<input aria-label="Tempo dormido em horas e minutos" style="width:115px" placeholder="7h 30" value="${d.minutes==null?'':duration(d.minutes)}" onchange="hours(this)"></label>
   <div class="chips"><button aria-pressed="${d.wake===2}" onclick="set('wake',2)">Dormi pouco e acordei com energia</button></div>
   <small>Hipnótico na última noite</small><div class="options">${sleepUseOrder.map(j=>`<button aria-pressed="${d.hyp===j}" onclick="set('hyp',${j})">${sleepUseLabels[j]}</button>`).join('')}</div>`,
  mood:()=>`<div class="chips"><button data-factor="crying" aria-pressed="${marked(d,'crying')}" onclick="toggleFactor('crying')">Chorei</button></div>`
 }
 const scale=([k,t,labels],i)=>`<section><b><span class="dot" style="background:${tint[i]};color:#445c52">${glyph(i)}</span>${t}</b>${logs[k]&&d[k]!=null?`<button class="plain clear-mood" aria-label="Desfazer a última marcação de ${t.toLowerCase()}" onclick="undoScale('${k}')">Desfazer</button>`:''}${i===1?'<small> · última noite</small>':logs[k]&&now?'<small> · agora</small>':''}
 <div class="options${k==='energy'?' three':''}">${labels.map((l,j)=>`<button aria-pressed="${d[k]===j}" onclick="set('${k}',${j})">${l}</button>`).join('')}</div>${logs[k]?momentsLine(d,k):''}${extra[k]?.()||''}</section>`
 return `<div class="hero"><div><small>${fmt(date,{weekday:'long',day:'numeric',month:'long'})}${cycleDay()}</small><h1>${now?'Como você está?':'Seu registro'}</h1></div>${art}</div>
${now?backupReminder():''}<button class="primary" onclick="quick()">${icon(8)}　${now?'Tomei um medicamento':'Registrar tomada em '+shortDate(date)}</button>
<button class="wide missed" aria-pressed="${d.missed===true}" onclick="set('missed',true)">${d.missed?'✓ ':''}${now?'Esqueci dose hoje':'Esqueci dose neste dia'}</button>
<div id="notice" aria-live="polite">${msg||(now?'Mudou ao longo do dia? Toque de novo, cada horário fica guardado':'Toque nas opções · salvamento automático')}</div>${db.med.map((a,i)=>a.date===date?'<button class="row wide" onclick="edit('+i+')">'+esc(a.time)+' · '+esc(a.name||'Completar registro')+' '+esc(a.dose)+'<span>›</span></button>':'').join('')}
${[0,1,2,4,5,3].map(i=>scale(fields[i],i)).join('')}
${paceCard(d)}
${appetiteCard(d)}
${contextCard(d)}
${cycleCard()}
<button class="wide" onclick="go(1)">Consultar outro dia</button>`
}
function duration(n){return Math.floor(n/60)+'h '+pad(n%60)}
function parseMinutes(input){
 const value=input.trim().toLowerCase()
 const decimal=value.match(/^(\d{1,2})[.,](\d{1,2})$/)
 if(decimal){
  const hours=Number(decimal[1]+'.'+decimal[2])
  return hours<=24?Math.round(hours*60):null
 }
 const match=value.match(/^(\d{1,2})(?:\s*[h:]\s*(\d{0,2}))?$/)||value.match(/^(\d{1,2})(\d{2})$/)
 if(!match)return null
 const h=Number(match[1]),m=Number(match[2]||0)
 return m<60&&h*60+m<=1440?h*60+m:null
}
function hours(el){
 // Change events occur before a tap on the next control. Keep it in the DOM.
 const old=db.days[date]?.minutes, input=el.value.trim()
 const n=input?parseMinutes(input):''
 if(n===null){
  el.value=old==null?'':duration(old)
  alert('Use 7h30, 7:30, 730 ou 7,5. Com vírgula ou ponto, o valor é em horas decimais.')
  return
 }
 el.value=n===''?'':duration(n)
 if(n!==(old??''))set('minutes',n,false)
}
function quick(){
 const past=date!==today()
 const input=past?`<label>Horário da tomada em ${fullDate(date)}<input type="time" id="pastTime" required></label><p id="timeError" role="alert"></p>`:''
 openBox(past?'Registrar tomada':'O que você tomou?',input+
  db.fav.map((a,i)=>`<button class="wide" onclick="add(${i})">${esc(a.name)} · ${esc(a.dose)}</button>`).join('')+
  '<button class="primary" onclick="add(-1)">Só registrar o horário</button><button class="wide" onclick="edit(-1)">Informar medicamento e dose</button><p>Você pode tocar no registro para completar ou corrigir depois.</p>')
}
function add(i){
 let time
 if(date!==today()){
  const input=$('#pastTime')
  if(!input)return quick()
  if(!validTime(input.value)){
   $('#timeError').textContent='Informe o horário antes de registrar a tomada.'
   input.focus()
   return
  }
  time=input.value
 }else time=clock()
 const a={...(db.fav[i]||{name:'',dose:'',tags:[]}),date,time}
 if(db.med.some(b=>b.date===date&&b.name===a.name&&b.time===a.time)&&!confirm('Já existe um registro neste minuto. Registrar outra tomada?'))return
 db.med.push(a)
 dlg.close()
 save('Horário salvo · toque abaixo para editar')
}
function validTime(t){return typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)}

function edit(i,f=false){
 const list=f?db.fav:db.med
 const a=list[i]||{date,time:date===today()?clock():($('#pastTime')?.value||''),tags:[]}
openBox(f?'Favorito':'Medicamento',`<form><label>Nome<input name="drug" maxlength="80" required value="${esc(a.name)}"></label><label>Dose<input name="dose" placeholder="Quantidade e unidade" maxlength="40" value="${esc(a.dose)}"></label>${cats.map((t,j)=>`<label><input type="checkbox" name="tag" value="${j}" ${a.tags.includes(j)?'checked':''}> ${t}</label>`).join('')}${f?'':`<label>Data<input type="date" name="date" max="${today()}" required value="${esc(a.date)}"></label><label>Horário<input type="time" name="time" required value="${esc(a.time)}"></label><label>Motivo ou resposta<input name="note" maxlength="200" value="${esc(a.note)}"></label><label><input type="checkbox" name="fav" ${i<0?'checked':''}> Adicionar aos favoritos</label>`}<button class="primary">Salvar</button></form>${i>=0?'<button id="del">Excluir</button>':''}`)
if(!f&&i<0){
 const when=$('input[name=time]'),dayField=$('input[name=date]')
 dayField.onchange=()=>{when.value=dayField.value===today()?clock():''}
}
if(i>=0)$('#del').onclick=()=>{if(confirm('Excluir este item?')){list.splice(i,1);dlg.close();save()}}
$('dialog form').onsubmit=e=>{e.preventDefault();let data=new FormData(e.target),b={name:data.get('drug').trim(),dose:data.get('dose').trim(),tags:data.getAll('tag').map(Number)};if(!b.name)return alert('Informe o nome.');if(!b.tags.length)b.tags=[3];if(data.has('fav')&&!db.fav.some(x=>x.name===b.name&&x.dose===b.dose))db.fav.push({...b});if(!f){for(let k of ['date','time','note'])b[k]=data.get(k);date=b.date}list[i<0?list.length:i]=b;dlg.close();save()}}

function shift(n){let d=new Date(month+'-01T12:00');d.setMonth(d.getMonth()+n);month=iso(d).slice(0,7);render()}
// The date on a sleep entry is the day of waking, so energy on that same
// date is the next-day disposition after the night. Never infer a negative
// exposure from missing medication logs.
function sleepComparison(rows){
 const evaluated=rows.filter(r=>r.sleep!=null||r.minutes!=null||r.energy!=null)
 const groups=[1,0].map(hyp=>{
  const group=evaluated.filter(r=>hyp?r.hyp>0:r.hyp===0)
  const sleep=group.filter(r=>r.sleep!=null),dur=group.filter(r=>r.minutes!=null),energy=group.filter(r=>r.energy!=null)
  return {hyp,n:group.length,sleep:{n:sleep.length,good:sleep.filter(r=>r.sleep>=3).length},minutes:{n:dur.length,avg:dur.length?Math.round(dur.reduce((a,r)=>a+r.minutes,0)/dur.length):null},energy:{n:energy.length,low:energy.filter(r=>r.energy<=1).length}}
 })
 return {groups,unknown:evaluated.filter(r=>r.hyp==null).length}
}
function sleepWeeks(end){
 const last=end>today()?today():end
 const weeks=Array.from({length:8},(_,i)=>{
  const to=later(last,-7*(7-i)),days=Array.from({length:7},(_,j)=>db.days[later(to,j-6)]||{})
  return {from:later(to,-6),count:v=>days.filter(d=>d.hyp===v).length,logged:days.filter(d=>d.hyp!=null).length,sleep:days.map(d=>d.sleep).filter(v=>v!=null)}
 }).filter(w=>w.logged)
 if(!weeks.some(w=>w.count(1)||w.count(2)))return ''
 return `<section class="follow routine"><h2>Hipnótico por semana</h2><table aria-label="Noites por semana"><thead><tr><th>Semana de</th><th>Sem</th><th>Dose menor</th><th>Dose de sempre</th><th>Sono bom</th></tr></thead>
 <tbody>${weeks.map(w=>`<tr><th scope="row">${shortDate(w.from)}</th><td>${w.count(0)}</td><td>${w.count(2)}</td><td>${w.count(1)}</td><td>${w.sleep.length?w.sleep.filter(v=>v>2).length+'/'+w.sleep.length:'—'}</td></tr>`).join('')}</tbody></table>
 <small>Número de noites com resposta. Antes da versão 6, "Sim" não informava a dose e aparece como dose de sempre.</small></section>`
}
function comparisonPanel(rows){
 const {groups,unknown}=sleepComparison(rows),fraction=(a,b)=>b?a+'/'+b:'—'
 return `<section><h2>Sono e hipnóticos</h2><small>Compare a noite anterior e a energia ao acordar ou durante o dia seguinte.</small><div class="compare"><span></span><b>Com uso</b><b>Sem uso</b><span>Noites avaliadas¹</span>${groups.map(g=>'<b>'+g.n+'</b>').join('')}<span>Sono bom ou ótimo</span>${groups.map(g=>'<b>'+fraction(g.sleep.good,g.sleep.n)+'</b>').join('')}<span>Tempo médio de sono</span>${groups.map(g=>'<b>'+(g.minutes.n?duration(g.minutes.avg)+'<small> ('+g.minutes.n+' noites)</small>':'—')+'</b>').join('')}<span>Energia baixa ou nula no dia seguinte</span>${groups.map(g=>'<b>'+fraction(g.energy.low,g.energy.n)+'</b>').join('')}</div><p>¹ Dias com ao menos um dado de sono ou energia e resposta explícita sobre uso de hipnótico. ${unknown} dia(s) sem essa resposta ficam fora da comparação.</p><small>Os dados descrevem associações, sem demonstrar efeito do medicamento. Cada linha usa somente os registros disponíveis.</small></section>`
}
// Build a local A4 document from the current report, including the selected comparison.
function reportPDF(root,period,trend=null){
 const pages=[],ink='0.13 0.27 0.24',muted='0.29 0.38 0.36',green='0.15 0.39 0.32'
 let stream='',y=0
 const generated=fullDate(today())+' '+clock()
 const clean=s=>String(s).replace(/\s+/g,' ').trim().replace(/[−–—]/g,'-').replace(/●/g,'•')
  .replace(/μ/g,'µ').replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/±/g,'+/-')
  .replace(/→/g,'->').replace(/α/g,'alfa').replace(/β/g,'beta').replace(/γ/g,'gama')
  .replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/₂/g,'2').replace(/²/g,'^2').replace(/³/g,'^3')
 const hex=s=>Array.from(clean(s),c=>(c==='•'?149:c.charCodeAt(0)<=255?c.charCodeAt(0):63).toString(16).padStart(2,'0')).join('')
 function text(s,x,top,size=10,bold=false,color=ink){
  stream+=`BT /F${bold?2:1} ${size} Tf ${color} rg ${x} ${842-top} Td <${hex(s)}> Tj ET\n`
 }
 function line(x,a,z,b,color='0.83 0.88 0.86',width=0.7){
  stream+=`${color} RG ${width} w ${x} ${842-a} m ${z} ${842-b} l S\n`
 }
 function start(){
  if(stream)pages.push(stream)
  stream=''
  text('Compasso',42,48,21,true,green)
  text((trend?'Evolução  /  ':'Relatório mensal  /  ')+period,160,47,12,true)
  line(42,63,553,63,green)
  line(42,792,553,792)
  text('Compasso '+RELEASE+'   /   '+period+'   /   Gerado em '+generated,42,810,9,false,muted)
  text('Pág. '+(pages.length+1),505,810,9)
  y=85
 }
 function room(h){if(y+h>785)start()}
 function wrap(value,w,size){
  const lines=[]
  let part='',width=0
  const measure=c=>size*('ilI.,:;! |'.includes(c)?0.34:'MWmw@%'.includes(c)?1:c===c.toUpperCase()?0.78:0.61)
  for(const word of clean(value).split(' ')){
   const len=Array.from(word).reduce((n,c)=>n+measure(c),0)
   if(part&&width+len+size*.34>w){lines.push(part);part='';width=0}
   if(part){part+=' ';width+=size*.34}
   for(const c of word){
    if(width+measure(c)>w){lines.push(part);part='';width=0}
    part+=c;width+=measure(c)
   }
  }
  return [...lines,part]
 }
 function paragraph(s,bold=false){
  if(!clean(s))return
  const lines=wrap(s,507,10)
  room(lines.length*14+6)
  lines.forEach(l=>{text(l,42,y,10,bold,bold?ink:muted);y+=14})
  y+=5
 }
 function row(cells,head=false,cycle=false){
  const widths=cells.length===8?[36,58,86,72,80,73,45,61]:cells.length===5?[163,87,87,87,87]:cells.length===4?[197,104,104,106]:cells.length===3?[259,126,126]:cycle?[85,426]:[389,122]
  const cols=cells.map((v,i)=>wrap(v,widths[i]-12,10))
  const h=Math.max(...cols.map(c=>c.length))*13+(cells.length===8?4:7)
  room(h)
  if(head)stream+='0.91 0.95 0.93 rg 42 '+(842-y-h+13)+' 511 '+h+' re f\n'
  let x=46
  cols.forEach((col,i)=>{
   col.forEach((s,j)=>text(s,x,y+j*13,10,head||i>0))
   x+=widths[i]
  })
  y+=h
  line(42,y-13,553,y-13)
 }
 function graph(svg){
  room(285)
  const scale=1.48,X=x=>54+Number(x)*scale,Y=a=>y+Number(a)*scale
  for(const v of [-2,-1,0,1,2])line(X(22),Y(74-v*30),X(315),Y(74-v*30),v?'0.86 0.89 0.88':muted)
  for(const e of svg.querySelectorAll('text'))text(e.textContent,X(e.getAttribute('x'))-4,Y(e.getAttribute('y')))
  for(const e of svg.querySelectorAll('line,circle')){
   const color=(e.getAttribute('stroke')||e.getAttribute('fill'))==='#486579'?'0.22 0.37 0.47':'0.68 0.35 0.12'
   const a=k=>e.getAttribute(k)
   if(e.localName==='line')line(X(a('x1')),Y(a('y1')),X(a('x2')),Y(a('y2')),color,1.7)
   else{
    const r=Number(a('r')),cx=X(a('cx')),cy=842-Y(a('cy')),b=r*0.55228475
    stream+=`${color} rg ${cx+r} ${cy} m ${cx+r} ${cy+b} ${cx+b} ${cy+r} ${cx} ${cy+r} c ${cx-b} ${cy+r} ${cx-r} ${cy+b} ${cx-r} ${cy} c ${cx-r} ${cy-b} ${cx-b} ${cy-r} ${cx} ${cy-r} c ${cx+b} ${cy-r} ${cx+r} ${cy-b} ${cx+r} ${cy} c f\n`
   }
  }
  y+=249
  text('Diário',52,y,10,true,'0.22 0.37 0.47')
  text('Média de 7 dias',132,y,10,true,'0.68 0.35 0.12')
  y+=18
 }
 const value=e=>e.nodeType===3?e.textContent:Array.from(e.childNodes,value).join(' ')
 function visit(e){
  if(e.nodeType===3){paragraph(e.textContent);return}
  if(e.nodeType!==1)return
  const tag=e.localName,has=c=>e.classList.contains(c)
  if(tag==='details'&&has('more')){for(const child of e.children)if(child.localName!=='summary')visit(child);return}
  if(['button','label','details','br','select'].includes(tag)||has('bar'))return
  if(tag==='section'){
   if(has('daily-report')){
    if(e.hidden)return
    if(y>85)start()
   }
   room(e.querySelectorAll('.compare').length?310:has('appetite')?405:has('follow')?Math.min(670,150+e.querySelectorAll('tr').length*24):Math.min(265,80+e.querySelectorAll('.line,.row').length*20))
   y+=8
   for(const child of e.childNodes)visit(child)
   y+=7
  }else if(tag==='h2'){
   text(value(e),42,y,15,true,green);y+=22
  }else if(tag==='svg')graph(e)
  else if(tag==='table'){
   y+=6
   const rows=Array.from(e.querySelectorAll('tr'),tr=>Array.from(tr.children,value))
   room(48+Math.min(5,rows.length)*24)
   if(e.getAttribute('aria-label'))paragraph(e.getAttribute('aria-label'),true)
   rows.forEach((r,i)=>{if(i&&y+54>785){start();row(rows[0],true)}row(r,!i)})
  }else if(has('compare')){
   const cells=Array.from(e.children,value)
   room(160)
   for(let i=0;i<cells.length;i+=3)row(cells.slice(i,i+3),!i)
  }else if(has('line')||has('row')){
   const cells=Array.from(e.childNodes,value).filter(v=>clean(v))
   if(e.children[0]?.querySelectorAll('small').length)cells[0]=cells[0].replace(/ (Cefaleia em|Dor sem)/,' · $1')
   if(cells.length===2)row(cells,false,e.children[0]?.localName==='b')
   else paragraph(value(e))
  }else if(tag==='div'){
   if(has('print-only'))room(130)
   for(const child of e.childNodes)visit(child)
  }else if(tag==='small'&&e.previousElementSibling?.localName==='svg'){
   paragraph(e.lastChild.textContent)
  }else paragraph(value(e),tag==='b')
 }
 function plotPages(data){
  const colors=new Map()
  function color(c){
   if(!colors.has(c))colors.set(c,c.slice(1).match(/../g).map(v=>(parseInt(v,16)/255).toFixed(3)).join(' '))
   return colors.get(c)
  }
  const n=x=>+x.toFixed(2),X=x=>n(66+x*1.31),Y=a=>n(105+a*1.22)
  const painter={
   label:(x,a,t,size,c,bold)=>text(t,X(x),Y(a),n(size*1.1),bold,color(c)),
   stroke:(x,a,x2,b,c,w)=>line(X(x),Y(a),X(x2),Y(b),color(c),n(w*1.13)),
   dot:(x,a,r,c)=>{stream+=`${color(c)} RG 1 J ${n(r*2.4)} w ${X(x)} ${n(842-Y(a))} m ${X(x)} ${n(842-Y(a))} l S 0 J\n`}
  }
  const pagesNeeded=Math.ceil(data.length/90)
  let cursor=0
  for(let j=0;j<pagesNeeded;j++){
   const offset=Math.floor(j*data.length/pagesNeeded),limit=Math.floor((j+1)*data.length/pagesNeeded)
   const begin=later(data.begin,offset),end=later(data.begin,limit-1),records=[]
   while(cursor<data.records.length&&data.records[cursor].k<=end)records.push(data.records[cursor++])
   if(!records.length)continue
   start()
   text(fullDate(begin)+' a '+fullDate(end),42,87,13,true,green)
   text(pluralDays(records.length)+' com registro',375,87,10,false,muted)
   paintTrend({...data,records,begin,end,length:limit-offset},painter)
   line(44,768,44,782,color('#d88572'),2)
   text('Início menstrual',51,779,9,true,muted)
   text('Lacunas indicam falta de resposta. Barras contam tomadas anotadas.',158,779,9,false,muted)
  }
 }
 if(trend)plotPages(trend)
 start()
 for(const e of root.children)if(['section','p'].includes(e.localName)||e.classList.contains('more'))visit(e)
 pages.push(stream)
 // ASCII streams and hex-encoded WinAnsi text keep byte offsets exact.
 const objects=['<< /Type /Catalog /Pages 2 0 R >>',
  `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_,i)=>(5+i*2)+' 0 R').join(' ')}] >>`,
  ...['Helvetica','Helvetica-Bold'].map(f=>`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`)]
 pages.forEach((s,i)=>objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6+i*2} 0 R >>`,`<< /Length ${s.length} >>\nstream\n${s}endstream`))
 let pdf='%PDF-1.4\n',xref='0000000000 65535 f \n'
 objects.forEach((obj,i)=>{xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n';pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'})
 pdf+='xref\n0 '+(objects.length+1)+'\n'+xref+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+pdf.length+'\n%%EOF\n'
 return new Blob([pdf],{type:'application/pdf'})
}
function exportReport(){
 try{
  const trend=trendMode?trendData:null
  const period=trend?fullDate(trend.begin)+' a '+fullDate(trend.end):fmt(month+'-01',{month:'long',year:'numeric'})
  const named=trend&&{...trend,scales:trend.scales.map(x=>x[0]==='appetite'?[x[0],itemExport(),...x.slice(2)]:x)}
  let blob
  try{swapItem(itemExport());blob=reportPDF($('main'),period,named)}
  finally{swapItem(itemName())}
  const name='Compasso-'+(trend?'Evolucao-'+trend.begin+'-a-'+trend.end:month)+'.pdf',url=URL.createObjectURL(blob)
  let file,share=false
  try{file=new File([blob],name,{type:blob.type});share=!!(navigator.share&&navigator.canShare?.({files:[file]}))}catch{}
  openBox('PDF pronto',`<p>${name}</p>${share?'<button class="primary" id="sendPDF">Salvar ou compartilhar PDF</button><p>No iPhone, escolha “Salvar em Arquivos”.</p>':''}
  <a class="download" href="${url}" download="${name}">Baixar PDF</a>
  <a class="download" href="${url}" target="_blank" rel="noopener">Abrir PDF</a>
  <small id="pdfHelp" role="status">O PDF contém dados de saúde e não tem senha. Se o download não iniciar, abra o PDF e use Compartilhar.</small>`)
  dlg.addEventListener('close',()=>setTimeout(()=>URL.revokeObjectURL(url),60000),{once:true})
  if(share)$('#sendPDF').onclick=async()=>{
   try{await navigator.share({files:[file]})}
   catch(err){if(err.name!=='AbortError')$('#pdfHelp').textContent='Não foi possível compartilhar. Use Baixar PDF ou Abrir PDF.'}
  }
 }catch(err){openBox('PDF indisponível','<p>Não foi possível gerar o arquivo. Você ainda pode usar Imprimir.</p>')}
}

globalThis.addEventListener?.('beforeprint',()=>{swapItem(itemExport());document.querySelectorAll('details.more').forEach(e=>e.open=true)})
globalThis.addEventListener?.('afterprint',()=>swapItem(itemName()))
function dailyReport(days,used){
 if(!used.length)return ''
 const cols=['mood','energy','irritability','anxiety','appetite','pain','sleep']
 return `<label class="include-grid"><input type="checkbox" onchange="document.getElementById('dailyReport').hidden=!this.checked"> Incluir tabela diária no PDF e na impressão</label>
 <section id="dailyReport" class="daily-report follow" hidden><h2>Dia a dia</h2>
 <p>Humor e qualidade do sono vão de 0 a 4, do menor ao maior nível. Energia vai de 0 a 5, e 5 é excessiva. Irritabilidade, ansiedade e dor vão de 0 a 3. Dois números mostram a faixa do dia. ${itemHTML()} vai de −2 a +2, com 0 no habitual. O traço indica ausência de resposta. * Início da menstruação.</p>
 <table><thead><tr><th>Dia</th><th>Humor</th><th>Energia</th><th>Irritab.</th><th>Ansiedade</th><th>${itemHTML()}</th><th>Dor</th><th>Sono</th></tr></thead>
 <tbody>${days.map(k=>{
  const d=db.days[k]||{}
  return '<tr><th>'+k.slice(-2)+(d.period?'*':'')+'</th>'+cols.map(c=>'<td>'+(d[c]==null?'—':c==='appetite'?level(d[c]):logs[c]?rangeText(d,c):d[c])+'</td>').join('')+'</tr>'
 }).join('')}</tbody></table></section>`
}
// Evolution is a read-only view. All selections are temporary.
let trendMode=false,trendSpan='90',trendEnd='',trendData=null,trendGroup=null
const spans=[['30','30 dias'],['90','90 dias'],['6m','6 meses'],['1y','1 ano'],['all','Todo o histórico']]
function trendBegin(end,span,first){
 if(span==='all')return first||end
 if(span==='30'||span==='90')return later(end,1-Number(span))
 // Inclusive calendar months. Clamp the anniversary to the last day of a shorter month.
 const d=new Date(civilTime(end)),n=d.getUTCDate()
 d.setUTCDate(1)
 d.setUTCMonth(d.getUTCMonth()-(span==='6m'?6:12))
 const last=new Date(d)
 last.setUTCMonth(last.getUTCMonth()+1,0)
 if(n>last.getUTCDate())return later(last.toISOString().slice(0,10),1)
 d.setUTCDate(n)
 return later(d.toISOString().slice(0,10),1)
}
function buildTrend(data,span,end){
 const entries=new Map()
 function entry(k){
  if(!entries.has(k))entries.set(k,{k,d:data.days[k]||{},med:[]})
  return entries.get(k)
 }
 for(const k of Object.keys(data.days))if(k<=end)entry(k)
 for(const m of data.med)if(m.date<=end)entry(m.date).med.push(m)
 const all=Array.from(entries.values()).sort((a,b)=>a.k.localeCompare(b.k))
 const begin=trendBegin(end,span,all[0]?.k)
 const records=all.filter(r=>r.k>=begin)
 let maxSleep=12,maxMeds=1
 for(const r of records){
  maxSleep=Math.max(maxSleep,Math.ceil((r.d.minutes||0)/60))
  maxMeds=Math.max(maxMeds,r.med.length)
 }
 const scales=[
  ['mood','Humor',0,4,'#246757'],
  ['irritability','Irritabilidade',0,3,'#ab563d'],
  ['anxiety','Ansiedade',0,3,'#8a6a1f'],
  ['energy','Energia',0,5,'#536897'],
  ['appetite',itemName(),-2,2,'#805486'],
  ['minutes','Tempo de sono',0,maxSleep,'#346f85'],
  ['pain','Cefaleia',0,3,'#a34758'],
  ['med','Tomadas anotadas',0,maxMeds,'#665b38']
 ]
 return {begin,end,length:between(begin,end)+1,records,scales}
}
function trendValue(r,key){
 if(key==='med')return r.med.length||null
 if(key==='minutes')return r.d.minutes==null?null:r.d.minutes/60
 return r.d[key]??null
}
function trendX(d,k){
 return d.length===1?178:29+298*between(d.begin,k)/(d.length-1)
}
// The same plotting commands draw the SVG and the vector pages of the PDF.
function paintTrend(d,{label,stroke,dot}){
 const grey='#53685e',light='#dfe6df'
 const count=Math.min(4,d.length-1)
 for(let j=0;j<=count;j++){
  const k=later(d.begin,count?Math.round(j*(d.length-1)/count):0)
  const x=trendX(d,k)
  const t=d.length>365?k.slice(5,7)+'/'+k.slice(2,4):shortDate(k)
  for(const y of [10,526])label(x-13,y,t,9,grey,false)
 }
 const marks=d.records.filter(r=>r.d.period)
 d.scales.forEach(([key,name,min,max,color],row)=>{
  const t=18+row*62,top=t+19,bottom=top+37
  const y=v=>bottom-(v-min)*37/(max-min)
  const a=d.records.filter(r=>trendValue(r,key)!=null)
  label(4,t+10,name,11.7,color,true)
  label(226,t+10,a.length?pluralDays(a.length)+(key==='med'?' com tomada':' com dados'):'sem dados',9,grey,false)
  const unit=key==='minutes'?'h':''
  label(4,top+3,(min<0?'+':'')+max+unit,9,grey,false)
  label(4,bottom+3,level(min),9,grey,false)
  stroke(29,top,327,top,light,.65)
  stroke(29,bottom,327,bottom,light,.65)
  if(min<0)stroke(29,y(0),327,y(0),'#a2ada9',.85)
  for(const r of marks){
   const x=trendX(d,r.k)
   stroke(x,t+14,x,t+57,'#d88572',1.05)
  }
  let prev
  const radius=d.length<=40?2.1:d.length<=100?1.45:.88
  for(const r of a){
   const x=trendX(d,r.k),v=y(trendValue(r,key))
   if(key==='med')stroke(x,bottom,x,v,color,Math.max(.85,Math.min(4,170/d.length)))
   else if(prev&&between(prev.k,r.k)===1)stroke(prev.x,prev.v,x,v,color,d.length>100?.85:1.3)
   const r2=logs[key]&&range(r.d,key)
   if(r2&&r2[0]!==r2[1])stroke(x,y(r2[0]),x,y(r2[1]),color,d.length>100?1.4:3)
   dot(x,v,radius,color)
   prev={x,v,k:r.k}
  }
 })
}
function trendSvg(data){
 const svg=[]
 const n=x=>Number(x.toFixed(2))
 paintTrend(data,{
  label:(x,y,t,size,c,b)=>svg.push(`<text x="${n(x)}" y="${y}" fill="${c}" font-weight="${b?600:400}" font-size="${size}"${t===itemName()?' data-item':''}>${esc(t)}</text>`),
  stroke:(x,y,x2,y2,c,w)=>svg.push(`<path d="M${n(x)} ${n(y)}L${n(x2)} ${n(y2)}" stroke="${c}" stroke-width="${n(w)}"/>`),
  dot:(x,y,r,c)=>svg.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${c}"/>`)
 })
 return `<svg viewBox="0 0 350 535" class="trend-chart" role="img" aria-label="Oito gráficos diários alinhados por data" onclick="inspectTrend(event,this)">${svg.join('')}</svg>`
}
function inspectTrend(e,svg){
 const box=svg.getBoundingClientRect()
 const x=(e.clientX-box.left)*350/box.width
 const p=Math.max(0,Math.min(1,(x-29)/298))
 openTrendDay(later(trendData.begin,Math.round(p*(trendData.length-1))))
}
function openTrendDay(k){
 if(!realDate(k)||k<trendData.begin||k>trendData.end)return
 showDaySummary(k)
 dlg.insertAdjacentHTML('beforeend',`<div class="line"><button ${k===trendData.begin?'disabled':''} onclick="openTrendDay('${later(k,-1)}')">‹ Anterior</button><button ${k===trendData.end?'disabled':''} onclick="openTrendDay('${later(k,1)}')">Seguinte ›</button></div>`)
}
function reportTabs(){
 return `<div class="report-tabs"><button aria-pressed="${!trendMode}" onclick="changeReport(false)">Mensal</button><button aria-pressed="${trendMode}" onclick="changeReport(true)">Evolução</button></div>`
}
function changeReport(mode){
 trendMode=mode
 if(mode&&!trendEnd)trendEnd=month===today().slice(0,7)?today():iso(new Date(+month.slice(0,4),+month.slice(5),0))
 render()
 scrollTo(0,0)
}
function changeSpan(span){
 trendSpan=span
 if(span==='all')trendEnd=today()
 render()
}
function changeTrendEnd(k){
 if(!realDate(k)||k>today()||k<'0002-01-01')return render()
 trendEnd=k
 render()
}
function trendGrouping(i){
 trendGroup=i
 $('#trendTable').innerHTML=patterns([trendData.end],i,trendData.begin)
}
function trendReport(){
 const end=trendSpan==='all'?today():(trendEnd||today())
 const d=trendData=buildTrend(db,trendSpan,end)
 const i=trendGroup??(startsOf(db.days).length?0:1)
 const controls=`<h1>Relatório</h1>${reportTabs()}
 <div class="trend-filter"><label>Período<select onchange="changeSpan(this.value)">${spans.map(([v,t])=>`<option value="${v}" ${v===trendSpan?'selected':''}>${t}</option>`).join('')}</select></label>
 ${trendSpan==='all'?'':`<label>Até<input type="date" value="${d.end}" max="${today()}" min="0002-01-01" onchange="changeTrendEnd(this.value)"></label>`}</div>`
 if(!d.records.length)return controls+'<section><h2>Sem registros no período</h2><p>Selecione outra data ou consulte todo o histórico.</p></section>'
 const medStats=new Map()
 for(const {k,med} of d.records)for(const m of med){
  const name=m.name||'A completar'
  if(!medStats.has(name))medStats.set(name,{dates:new Set(),n:0})
  const stat=medStats.get(name)
  stat.dates.add(k);stat.n++
 }
 return controls+`<div class="trend-block">
 <b>${fullDate(d.begin)} a ${fullDate(d.end)}</b>
 <p>${d.records.length} de ${d.length} dias com registro · <span class="period-key">Início menstrual</span></p>
 ${trendSvg(d)}
 <small>Toque no gráfico para consultar um dia. As lacunas indicam falta de resposta. Em humor, irritabilidade e ansiedade, o traço vertical mostra a variação dentro do dia e o ponto, a última marcação. O sono corresponde à noite anterior. Cada barra mostra o número de tomadas anotadas.</small>
 <label>Abrir uma data<input type="date" min="${d.begin}" max="${d.end}" value="${d.records.at(-1).k}" onchange="openTrendDay(this.value)"></label>
 <button class="wide" onclick="openTrendDay(this.previousElementSibling.querySelector('input').value)">Ver detalhes do dia</button></div>
 <section class="follow patterns"><h2>Padrões do período</h2>
 <label>Agrupar dias por<select onchange="trendGrouping(this.selectedIndex)">${compareModes.map(([,t],j)=>`<option ${j===i?'selected':''}>${t.replace('{item}',esc(itemName()))}</option>`).join('')}</select></label>
 <div id="trendTable">${patterns([d.end],i,d.begin)}</div></section>
 ${medStats.size?`<section><h2>Medicamentos</h2><small>Dias com tomada anotada · total de tomadas</small>${Array.from(medStats,([name,s])=>`<div class="row"><span>${esc(name)}</span><b>${pluralDays(s.dates.size)} · ${s.n}×</b></div>`).join('')}</section>`:''}
 ${cyclesPanel(d.begin,d.end)}${routinePanel(d.end)}${sleepWeeks(d.end)}${paceReport(d.begin,d.end)}
 <button class="primary" onclick="exportReport()">Exportar PDF do período</button>`
}

function overview(){
 if(page===2&&trendMode)return trendReport()
let d=new Date(month+'-01T12:00'),n=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),days=Array.from({length:n},(_,i)=>month+'-'+pad(i+1)),med=db.med.filter(a=>a.date.startsWith(month)),rows=days.map(k=>db.days[k]||{}),used=days.filter(k=>db.days[k]||med.some(a=>a.date===k)),title=`<h1>${page===1?'Histórico':'Relatório'}</h1>${page===2?reportTabs():''}<div class="line"><button onclick="shift(-1)">‹</button><b>${fmt(days[0],{month:'long',year:'numeric'})}</b><button onclick="shift(1)" ${month>=today().slice(0,7)?'disabled':''}>›</button></div><p>${used.length} de ${n} dias com algum registro no mês, incluindo datas do ciclo e horários de humor</p>`
if(page===1)return title+`<section><div class="grid">${[...'DSTQQSS'].map(l=>'<small>'+l+'</small>').join('')}${'<span></span>'.repeat(d.getDay())}${days.map((k,i)=>`<button class="${db.days[k]?.pain?'pain':used.includes(k)?'past':''}" ${k>today()?'disabled':''} onclick="date='${k}';page=0;msg='';render();scrollTo(0,0)">${i+1}</button>`).join('')}</div><p>Verde · registro &nbsp; Pêssego · cefaleia</p>Toque no dia para consultar ou editar.</section><section><b>Tomadas</b>${med.sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)).map(a=>`<button class="wide row" onclick="date='${a.date}';page=0;render();edit(${db.med.indexOf(a)})">${a.date.slice(-2)} · ${esc(a.time)}　${esc(a.name||'Completar')} ${esc(a.dose)} ›</button>`).join('')||'<p>Nenhuma registrada</p>'}</section>`
let vals=k=>rows.map(r=>worst(r,k)).filter(x=>x!=null),{overview:happened,cycle}=contextReport(days),mins=vals('minutes'),stat=(t,a)=>`<div class="row"><span>${esc(t)}</span><b>${new Set(a.map(x=>x.date)).size} d · ${a.length}×</b></div>`
return title+`${together(days)}${patternsPanel(days)}${cyclesPanel(days[0],days.at(-1))}${routinePanel(days.at(-1))}${sleepWeeks(days.at(-1))}<section><h2>Cefaleia</h2><b>Dias com dor · ${vals('pain').filter(Boolean).length} de ${vals('pain').length} com avaliação</b><p>${vals('mig').length} dias marcados como enxaqueca · ${vals('impact').length} em que atrapalhou</p>${fields[0][2].map((l,j)=>bar(l,vals('pain'),j)).join('')}</section>${paceReport(days[0],days.at(-1))}${happened}<details class="more"><summary>Mais detalhes do mês</summary><section><h2>Medicamentos</h2><small>Dias de uso · número de tomadas</small>${cats.map((t,j)=>stat(t,med.filter(a=>a.tags.includes(j)))).join('')}${stat('A completar',med.filter(a=>!a.name))}${stat('Total',med)}<p>Uma tomada pode pertencer a duas categorias. O total conta cada tomada uma vez, pela data do horário registrado.</p>${[...new Set(med.map(a=>a.name).filter(Boolean))].map(t=>stat(t,med.filter(a=>a.name===t))).join('')}</section>${fields.slice(1).map(([k,t,ls])=>`<section><h2>${t}${logs[k]?' · pior momento':''}</h2>${k==='sleep'&&mins.length?'Média de '+duration(Math.round(mins.reduce((a,b)=>a+b)/mins.length))+' em '+mins.length+' noites<br>':''}<small>${vals(k).length} avaliações</small>${ls.map((l,j)=>bar(l,vals(k),j)).join('')}</section>`).join('')}${appetiteReport(days)}${comparisonPanel(rows)}${energyPanel(days)}${exercisePanel(days)}${cycle}</details><p>Campos em branco ficam fora das avaliações. Os totais refletem apenas o que você registrou.</p>${dailyReport(days,used)}<button class="primary" onclick="exportReport()">Exportar PDF</button><button class="wide plain" onclick="window.print()">Imprimir</button>`}
function bar(l,v,j){let n=v.filter(x=>x===j).length;return '<div class="line"><small>'+l+'</small>'+n+'</div><div class="bar"><div style="width:'+100*n/(v.length||1)+'%"></div></div>'}
function settings(){return `<h1>Ajustes</h1><details><summary>Como usar o Compasso no iPhone</summary><p>Abra o endereço do Compasso no Safari. Toque em Compartilhar e em Adicionar à Tela de Início. Caso apareça a opção Abrir como app web, deixe-a ativada. Use o novo ícone sempre que registrar algo.</p><p>Na aba Hoje, toque em qualquer opção para salvar automaticamente. Humor, irritabilidade e ansiedade podem ser marcados várias vezes ao dia, e cada horário fica guardado. Um toque diferente em menos de 10 minutos corrige o anterior. Desfazer retira a última marcação. Nas outras escalas, toque de novo para limpar. O sono corresponde à noite anterior. A pergunta sobre o hipnótico é independente do registro da tomada. Para registrar uma tomada, toque em Tomei um medicamento e complete quando tiver tempo.</p><p>Em Ritmo do dia, compare o dia com o seu habitual. Para o ciclo, confirme o primeiro dia de cada menstruação e marque sangramento ou cólica quando tiver. Em Histórico você pode editar outros dias. Em Relatório, escolha o mês pelas setas ou abra Evolução para comparar períodos maiores e exportar os gráficos em PDF.</p></details><section><h2>Favoritos</h2>${db.fav.map((a,i)=>`<button class="wide row" onclick="edit(${i},true)">${esc(a.name)} ${esc(a.dose)} ›</button>`).join('')}<button class="wide" onclick="edit(-1,true)">+ Adicionar medicamento</button></section><section><h2>Backup com senha</h2><p>Uma cópia leva todo o histórico e os favoritos. Faça uma quando quiser, de preferência semanalmente.</p><ol class="steps"><li>Toque em Criar cópia e escolha uma senha forte.</li><li>Use Salvar em Arquivos e escolha uma pasta no iCloud Drive, no Google Drive ou em outro serviço com espaço livre.</li><li>Confira o arquivo .enc no app Arquivos. Retorne ao Compasso e verifique a cópia com a senha.</li></ol><p>Guarde a senha separadamente, por exemplo no app Senhas da Apple. Sem ela não há recuperação.</p><button class="primary" onclick="backup(false)">Criar cópia</button><button class="wide" onclick="backup(true)">Verificar ou restaurar cópia</button><p>${db.savedCopy?'Última cópia confirmada por você: '+new Date(db.savedCopy).toLocaleDateString('pt-BR'):'Nenhuma cópia confirmada ainda.'}</p><p>${db.verified?'Última leitura de arquivo bem-sucedida: '+new Date(db.verified).toLocaleString('pt-BR'):'Nenhuma leitura de backup verificada ainda.'}</p></section>${rescuePanel()}${namesPanel()}${devicePanel()}<section><h2>Privacidade</h2><p>O diário fica neste navegador, sem senha própria. Quem tiver acesso ao app aberto poderá vê-lo. As cópias com senha e o original protegido são criptografados pelo Compasso. O PDF é legível.</p><p>Use sempre o mesmo ícone. Limpar dados, apagar o app ou trocar de aparelho pode apagar registros. Faça cópias regularmente.</p><small id="offlineState">${offline}</small><p>Compasso · versão ${RELEASE}</p></section>`}
const themes=[['auto','Automático'],['light','Claro'],['dark','Escuro']]
function currentTheme(){
 try{return localStorage.getItem('brisa-tema')||'auto'}catch{return 'auto'}
}
function setTheme(t){
 try{t==='auto'?localStorage.removeItem('brisa-tema'):localStorage.setItem('brisa-tema',t)}catch{}
 applyTheme()
 render()
}
// Time from the start of page loading. The system's own launch happens before this clock.
let openedIn=null,storageState='Proteção contra limpeza automática ainda não verificada.'
function devicePanel(){
 return `<section><h2>Aparência</h2><div class="options" role="group" aria-label="Aparência">${themes.map(([v,t])=>`<button aria-pressed="${currentTheme()===v}" onclick="setTheme('${v}')">${t}</button>`).join('')}</div><p>Automático acompanha o modo claro ou escuro do aparelho.</p></section>
 <section><h2>Diagnóstico</h2><p>${openedIn==null?'Tempo de abertura não medido.':'O Compasso levou '+(openedIn/1000).toFixed(1).replace('.',',')+' s para abrir desta vez. A espera antes disso é do próprio aparelho e não entra na conta.'}</p>
 <small id="storageState">${storageState}</small></section>`
}
function protectStorage(){
 const show=ok=>{
  storageState=ok?'O aparelho aceitou proteger os registros contra limpeza automática. O backup continua necessário.':
   'O aparelho não confirmou a proteção contra limpeza automática. Mantenha o backup em dia.'
  const el=$('#storageState')
  if(el)el.textContent=storageState
 }
 if(!navigator.storage?.persist)return show(false)
 navigator.storage.persisted().then(ok=>ok||navigator.storage.persist()).then(show).catch(()=>show(false))
}
// iOS shows a blank screen at launch unless the page supplies an image in the exact
// screen size. Drawing it here fits any iPhone without extra files to download.
function launchImage(){
 if(!navigator.standalone||matchMedia('(orientation:landscape)').matches)return
 const w=screen.width,h=screen.height,r=devicePixelRatio
 const dark=document.documentElement.dataset.theme==='dark'
 const c=document.createElement('canvas')
 c.width=w*r;c.height=h*r
 const g=c.getContext('2d')
 g.scale(r,r)
 g.fillStyle=dark?'#17211e':'#faf7f1'
 g.fillRect(0,0,w,h)
 g.textAlign='center'
 g.strokeStyle=g.fillStyle='#d9805e'
 g.lineWidth=5
 g.lineCap='round'
 const x=w/2,top=h/2-96
 g.beginPath();g.arc(x,top-8,38,Math.PI*.21,Math.PI*.79);g.stroke()
 g.beginPath();g.moveTo(x,top-8);g.lineTo(x+13,top+22);g.stroke()
 g.beginPath();g.arc(x+15,top+26,9,0,7);g.fill()
 g.fillStyle=dark?'#dbe6e0':'#294c43'
 g.font='38px Georgia'
 g.fillText('Compasso',w/2,h/2+24)
 const link=document.createElement('link')
 link.rel='apple-touch-startup-image'
 link.href=c.toDataURL('image/png')
 document.head.append(link)
}
let offline='Modo offline ainda não confirmado.'
function render(){
 const settingsButton=$('header button')
 if(settingsButton)settingsButton.hidden=!!loadIssue
 if(loadIssue){
  $('main').innerHTML=recoveryScreen()
  $('nav').hidden=true
  return
 }
 $('nav').hidden=false
 const previous=$('#bleed')
 const keepOpen=previous?.open && previous.dataset.day===date && page===0
 const pace=$('#pace')
 const paceOpen=pace?.dataset?.day===date && page===0
 const activePace=document.activeElement?.dataset?.pace
 const activeFactor=document.activeElement?.dataset?.factor
 $('main').innerHTML=page===0?day():page===3?settings():overview()
 if(keepOpen){
  $('#bleed').open=true
 }
 if(activeFactor&&page===0)document.querySelector('[data-factor="'+activeFactor+'"]')?.focus({preventScroll:true})
 if(paceOpen){
  if(activePace)document.querySelector('[data-pace="'+activePace+'"]')?.focus({preventScroll:true})
 }
 $('nav').innerHTML=['Hoje','Histórico','Relatório','Ajustes'].map((t,i)=>`<button class="${page===i?'active':''}" onclick="go(${i})">${icon(i)}${t}</button>`).join('')}
const enc=new TextEncoder(),rnd=n=>crypto.getRandomValues(new Uint8Array(n))
async function crypt(password,salt,iv,data,mode){let k=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']),aes=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},k,{name:'AES-GCM',length:256},false,[mode]);return crypto.subtle[mode]({name:'AES-GCM',iv},aes,data)}
function validBackup(obj){
 if(!obj||typeof obj!=='object'||Array.isArray(obj)||!obj.days||typeof obj.days!=='object'||Array.isArray(obj.days)||!Array.isArray(obj.med)||!Array.isArray(obj.fav))return false
 const validDate=realDate
 const medOk=a=>a&&typeof a.name==='string'&&typeof a.dose==='string'&&Array.isArray(a.tags)&&a.tags.every(t=>Number.isInteger(t)&&t>=0&&t<cats.length)
 return Object.entries(obj.days).every(([d,r])=>validDate(d)&&r&&typeof r==='object'&&!Array.isArray(r)&&Object.entries(r).every(([k,v])=> logLimit[k]?Array.isArray(v)&&v.length>0&&v.every(a=>a&&validTime(a.time)&&Number.isInteger(a.value)&&a.value>=0&&a.value<=logLimit[k]):k==='appetite'?validAppetite(v):k==='period'||k==='missed'||k==='impact'?v===true:k==='context'?validFactors(v):k==='mig'?typeof v==='boolean':k==='minutes'?Number.isInteger(v)&&v>=0&&v<=1440:k==='hyp'?v===0||v===1||v===2:[...fields,...paceItems,['flow','',flowLabels],['cramp','',crampLabels]].some(([f,t,l])=>k===f&&Number.isInteger(v)&&v>=0&&v<l.length)))&&obj.fav.every(medOk)&&obj.med.every(a=>medOk(a)&&validDate(a.date)&&validTime(a.time)&&(!('note'in a)||typeof a.note==='string'))
}
// Keep the original file format. Format metadata lives inside the encrypted
// data, so archives created before version 5 still use the same reader.
const fileLimit=20*1024*1024
function counts(obj){
 const days=new Set([...Object.keys(obj.days),...obj.med.map(a=>a.date)]).size
 return pluralDays(days)+' com registro · '+obj.med.length+(obj.med.length===1?' tomada':' tomadas')+' · '+obj.fav.length+(obj.fav.length===1?' favorito':' favoritos')
}
function hasHistory(obj){return Object.keys(obj.days).length>0||obj.med.length>0}
function hasContent(obj){return hasHistory(obj)||obj.fav.length>0}
function fileStamp(){return today()+'-'+clock().replace(':','')+'-'+Date.now().toString().slice(-5)}
async function makeCopy(payload,password,original=false){
 const data=enc.encode(JSON.stringify(payload))
 if(data.length+44>fileLimit)throw Error('size')
 const salt=rnd(16),iv=rnd(12),buf=await crypt(password,salt,iv,data,'encrypt')
 const name=(original?'Compasso-Original-':'Compasso-')+fileStamp()+'.enc'
 return new File([salt,iv,buf],name,{type:'application/octet-stream'})
}
function originalData(){return {kind:'brisa-original',brisaFormat:FORMAT,original:raw}}
async function readCopy(file,password){
 if(!file||file.size<44)throw Error('file')
 if(file.size>fileLimit)throw Error('size')
 const bytes=new Uint8Array(await file.arrayBuffer())
 let data
 try{data=await crypt(password,bytes.slice(0,16),bytes.slice(16,28),bytes.slice(28),'decrypt')}
 catch{throw Error('password')}
 let obj
 try{obj=JSON.parse(new TextDecoder().decode(data))}catch{throw Error('file')}
 if(obj?.kind==='brisa-original'&&obj.brisaFormat===FORMAT&&typeof obj.original==='string')return obj
 if(!compatible(obj))throw Error('invalid')
 return obj
}
const fileErrors={
 file:'Arquivo incompleto ou em formato diferente de uma cópia do Compasso.',
 size:'O limite de tamanho é 20 MB. Mantenha o arquivo original.',
 password:'Senha incorreta ou arquivo danificado. Confira a senha e tente outra cópia se necessário.',
 invalid:'Este Compasso não reconhece todos os dados. Preserve o arquivo e confira se o aplicativo está atualizado.',
 conflict:'O diário foi alterado em outra janela. Nenhum registro foi substituído por esta tentativa.',
 readback:'Não consegui confirmar a gravação. Preserve os arquivos e confira o diário ao reabrir.',
 unavailable:'O armazenamento está indisponível. Tente abrir de novo pelo mesmo ícone.',
 rescue:'Não foi possível guardar o original no aparelho. Use “Guardar original com senha” e depois verifique esse arquivo antes de restaurar.',
 empty:'O diário está vazio. Nenhuma cópia foi criada.',
 newer:'O diário mudou enquanto a cópia era preparada. Abra a opção de backup novamente.'
}
function explainFailure(err,fallback){return Object.hasOwn(fileErrors,err.message)?fileErrors[err.message]:fallback}
// On a damaged installation, keep the encrypted original outside the diary.
// If local storage is full, an independently saved and verified original
// is an alternative. Never overwrite a previous recovery file.
function rescuePanel(){
 try{
  if(!localStorage.getItem(rescueKey))return ''
 }catch{return ''}
 return `<section><h2>Original protegido</h2><p>Há um arquivo anterior à recuperação neste aparelho. Use a senha da cópia que restaurou. Ele serve para recuperar dados e não substitui seu backup normal.</p>
 <button class="wide" onclick="downloadOriginal()">Baixar original protegido</button>
 <button class="plain wide" onclick="removeOriginal()">Remover original deste aparelho</button></section>`
}
function downloadOriginal(){
 try{
  const stored=JSON.parse(localStorage.getItem(rescueKey))
  const bytes=Uint8Array.from(atob(stored.content),v=>v.charCodeAt(0))
  const file=new File([bytes],'Compasso-Original-'+fileStamp()+'.enc',{type:'application/octet-stream'})
  openBox('Original protegido','<div id="status"></div>')
  showCopy(file,$('#status'),true)
 }catch{alert('Não consegui abrir o original protegido. Mantenha os dados deste aparelho.')}
}
function removeOriginal(){
 if(!confirm('Remover do aparelho a cópia de recuperação do original? Faça isso somente se já guardou o arquivo. O diário atual será mantido.'))return
 try{localStorage.removeItem(rescueKey);render()}catch{alert('Não foi possível remover o arquivo.')}
}
async function protectedOriginal(password){
 const file=await makeCopy(originalData(),password,true)
 const bytes=new Uint8Array(await file.arrayBuffer())
 let binary=''
 for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
 return JSON.stringify({content:btoa(binary)})
}
function retainOriginal(copy){
 if(!loadIssue||originalVerified)return
 try{
  if(copy&&localStorage.getItem(rescueKey)===copy)return
  if(!copy||localStorage.getItem(rescueKey)!==null)throw Error()
  localStorage.setItem(rescueKey,copy)
  if(localStorage.getItem(rescueKey)!==copy)throw Error()
 }catch{throw Error('rescue')}
}
function showCopy(file,s,original,description=''){
 const url=URL.createObjectURL(file)
 let share=false
 try{share=!!(navigator.share&&navigator.canShare?.({files:[file]}))}catch{}
 s.innerHTML=`<p><b>${original?'Original protegido para recuperação':'Falta salvar o arquivo'}</b></p>
 ${description?'<p>'+description+'</p>':''}<p>${esc(file.name)}</p>
 ${share?'<button class="primary" id="shareCopy">Salvar em Arquivos ou compartilhar</button>':''}
 <a class="download" download="${esc(file.name)}" href="${url}">${share?'Ou baixar arquivo':'Baixar arquivo'}</a>
 <p>No iPhone, escolha “Salvar em Arquivos” e guarde a senha separadamente.</p>
 ${original?'<p>Este arquivo guarda o conteúdo original, inclusive partes que o Compasso não conseguiu ler. Ele não é uma cópia restaurável.</p>':'<button class="wide" id="confirmCopy">Já conferi o arquivo em Arquivos</button>'}
 <p id="fileNotice" role="status">Use “Verificar ou restaurar cópia” para conferir o arquivo e a senha.</p>`
 if(share)$('#shareCopy').onclick=async()=>{try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')$('#fileNotice').textContent='Não foi possível compartilhar. Use Baixar arquivo.'}}
 if(!original)$('#confirmCopy').onclick=()=>{db.savedCopy=Date.now();dlg.close();save('Cópia confirmada por você')}
 dlg.addEventListener('close',()=>setTimeout(()=>URL.revokeObjectURL(url),60000),{once:true})
}
function showVerified(obj,s,retained){
 if(obj.kind==='brisa-original'){
  const same=!!loadIssue&&obj.original===raw
  if(same)originalVerified=true
  s.textContent='Arquivo de recuperação legível. '+(same?'O conteúdo confere com o original deste aparelho. ':'')+'Este arquivo não substitui o diário. Para restaurar, selecione uma cópia normal.'
  return
 }
 if(!loadIssue&&!unsaved){
  try{commitDiary({...db,verified:Date.now()});render()}catch{/* Verification is read-only if the metadata cannot be saved. */}
 }
 const empty=!hasContent(obj)
 const wouldLoseHistory=!hasHistory(obj)&&(!!loadIssue||hasHistory(db))
 const canRestore=!empty&&!wouldLoseHistory&&!unsaved
 s.innerHTML=`<p><b>Arquivo legível e senha correta.</b></p><p>${counts(obj)}</p>
 <p>Nenhum registro foi substituído.</p>
 ${empty||wouldLoseHistory?'<p>Esta cópia não contém histórico. Para evitar perdas, ela não pode substituir este diário.</p>':''}
 ${unsaved?'<p>Há alterações sem salvar. Guarde uma cópia delas antes de reabrir o diário.</p>':''}
 <button class="primary" id="finishVerify">Concluir verificação</button>
 ${canRestore?`<details><summary>Preciso restaurar o histórico</summary>
 <p>${loadIssue?(originalVerified?'O original foi verificado em arquivo separado.':'Antes de substituir o conteúdo ilegível, o Compasso vai protegê-lo neste aparelho com a senha da cópia escolhida.'):'Neste aparelho · '+counts(db)+'. Guarde uma cópia atual antes de substituir o diário.'}</p>
 <p>A restauração substitui os registros. Não junta os dois históricos.</p>
 <button class="wide" id="restoreCopy">Substituir histórico pela cópia</button>
 <p id="restoreError" role="alert"></p></details>`:''}`
 $('#finishVerify').onclick=()=>dlg.close()
 if(!canRestore)return
 $('#restoreCopy').onclick=()=>{
  if(!confirm('Substituir o diário por esta cópia? '+counts(obj)+'. Registros mais recentes não serão incluídos.'))return
  try{
   retainOriginal(retained)
   commitDiary({...obj,verified:Date.now()},true)
  }catch(err){
   $('#restoreError').textContent=explainFailure(err,'A restauração não foi concluída. Confira o espaço disponível e guarde a cópia.')
   return
  }
  originalVerified=false
  dlg.close()
  page=0;date=today();month=date.slice(0,7)
  msg='Histórico restaurado e conferido'
  render()
  scrollTo(0,0)
 }
}
function backup(read,original=false){
 if(loadIssue==='unavailable'||(!read&&Boolean(loadIssue)!==original))return
 if(!read&&!original&&!hasContent(db)){
  openBox('Diário vazio','<p>'+fileErrors.empty+'</p><button class="wide" onclick="backup(true)">Verificar ou restaurar cópia</button>')
  return
 }
 const title=read?'Verificar ou restaurar':original?'Guardar original':'Criar cópia'
 const intro=read?'Escolha o arquivo .enc. A verificação não substitui o diário.':original?'Guarde este arquivo separadamente. Ele protege o conteúdo ilegível para recuperação.':'Confira o que será incluído · '+counts(db)+'. A cópia sai do aparelho com senha.'
 openBox(title,`<p>${intro}</p><form>
 ${read?'<label>Arquivo de backup<input aria-label="Arquivo de backup" type="file" accept=".enc,application/octet-stream" required></label>':''}
 <label>Senha de pelo menos 10 caracteres<input class="secret" type="password" autocomplete="${read?'current-password':'new-password'}" minlength="10" required></label>
 ${read?'':'<label>Repita a senha<input class="secret" type="password" autocomplete="new-password" minlength="10" required></label>'}
 <button class="primary">${read?'Verificar arquivo':'Preparar arquivo'}</button></form>
 <div id="status" aria-live="polite"></div>`)
 $('dialog form').onsubmit=async e=>{
  e.preventDefault()
  const form=e.target,pw=form.querySelector('.secret').value,s=$('#status'),submit=form.querySelector('button')
  if(submit.disabled)return
  submit.disabled=true;s.textContent='Processando…'
  try{
   if(read){
    const obj=await readCopy(form.querySelector('input[type=file]').files[0],pw)
    let retained=null
    if(loadIssue&&!originalVerified&&obj.kind!=='brisa-original'&&hasHistory(obj)){
     try{retained=await protectedOriginal(pw)}catch{/* An external verified copy also works. */}
    }
    if(!dlg.open||s!==$('#status'))return
    form.reset()
    showVerified(obj,s,retained)
   }else{
    if(pw!==form.querySelectorAll('.secret')[1].value){s.textContent='As senhas são diferentes.';return}
    if(!original&&(!hasContent(db)||!compatible(db)))throw Error('invalid')
    const snapshot=JSON.stringify(db)
    const file=await makeCopy(original?originalData():{...db,brisaFormat:FORMAT},pw,original)
    if(snapshot!==JSON.stringify(db))throw Error('newer')
    form.reset()
    if(!dlg.open||s!==$('#status')){
     // iOS can close the box while the file is being prepared. Show the result.
     if(dlg.open)return
     openBox(title,'<div id="status" aria-live="polite"></div>')
     showCopy(file,$('#status'),original,original?'':counts(db))
     return
    }
    showCopy(file,s,original,original?'':counts(db))
   }
   form.hidden=true
  }catch(err){s.textContent=explainFailure(err,'Não foi possível processar o arquivo. Confira o acesso ao armazenamento e tente novamente.')}
  finally{submit.disabled=false}
 }
}

loadDiary()

render()
if(globalThis.performance&&globalThis.requestAnimationFrame)requestAnimationFrame(()=>{openedIn=performance.now()})
// Everything below the first screen waits until the diary is usable.
if(globalThis.addEventListener)addEventListener('load',()=>setTimeout(()=>{
 protectStorage()
 try{launchImage()}catch{}
},1200),{once:true})
if('serviceWorker'in navigator){
 const showUpdate=()=>{
  const notice=$('#updateNotice')
  if(notice)notice.textContent='Nova versão pronta. Quando terminar e salvar, feche todas as telas do Compasso e abra de novo.'
 }
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(registration=>{
  const watch=worker=>{
   if(!worker)return
   const status=()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)showUpdate()}
   worker.addEventListener('statechange',status)
   status()
  }
  if(registration.waiting&&navigator.serviceWorker.controller)showUpdate()
  watch(registration.installing)
  registration.addEventListener('updatefound',()=>watch(registration.installing))
  document.addEventListener('visibilitychange',()=>{
   if(document.visibilityState==='visible'&&navigator.onLine)registration.update().catch(()=>{})
  })
  return navigator.serviceWorker.ready
 }).then(()=>{
  offline='Modo offline registrado. Para conferir, abra pelo ícone em modo avião.'
  const status=$('#offlineState')
  if(status)status.textContent=offline
 }).catch(()=>{})
}
let last=today()
function rollover(){if(last!==today()&&!dlg.open){if(date===last&&page===0)go(0);last=today()}}
document.addEventListener('visibilitychange',rollover)
setInterval(rollover,30000)

