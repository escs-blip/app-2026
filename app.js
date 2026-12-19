const $=s=>document.querySelector(s),dlg=$('dialog'),key='brisa1',pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),today=()=>iso(new Date()),clock=()=>new Date().toTimeString().slice(0,5),fmt=(d,o)=>new Date(d+'T12:00').toLocaleDateString('pt-BR',o),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),cats=['Analgésico','Hipnótico','Benzodiazepínico','Outro'],paths=['M3 11L12 3L21 11V21H15V14H9V21H3Z','M3 6H21V21H3ZM3 10H21M8 3V7M16 3V7','M4 20V12M12 20V4M20 20V8','M3 7H21M3 17H21M8 4V10M16 14V20','M5 18V16A9 9 0 1 1 21 12V20H11V16H5M13 6L10 10H14L11 14','M20 15A9 9 0 0 1 9 3A9 9 0 1 0 20 15Z','M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M8 14Q12 19 16 14M9 9V10M15 9V10','M13 2L4 14H11L10 22L20 9H13Z','M5 12L12 5A5 5 0 0 1 19 12L12 19A5 5 0 0 1 5 12M8 9L15 16'],icon=i=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" style="vertical-align:middle"><path d="'+paths[i]+'"/></svg>'
let db={days:{},med:[],fav:[]},date=today(),month=date.slice(0,7),page=0,msg='',raw=null,blocked=false
try{raw=localStorage.getItem(key);if(raw)db=JSON.parse(raw);localStorage.setItem('brisaCheck','1')}catch{blocked=true;$('#warn').textContent='Armazenamento indisponível. Não feche sem exportar uma cópia.'}
function save(m='Salvo neste aparelho'){db.first??=Date.now();try{if(blocked||localStorage.getItem(key)!==raw)throw Error();let t=JSON.stringify(db);localStorage.setItem(key,t);raw=t;msg=m}catch{$('#warn').textContent='Alterações sem salvar. Exporte uma cópia antes de recarregar.';msg=''}render()}
function go(i){page=i;if(!i)date=today();month=date.slice(0,7);msg='';render();scrollTo(0,0)}
function openBox(t,h){dlg.innerHTML='<div class="line"><h2>'+t+'</h2><button class="plain" onclick="dlg.close()">Fechar</button></div>'+h;if(!dlg.open)dlg.showModal()}
const art=`<svg viewBox="0 0 160 110" aria-hidden="true"><circle cx="91" cy="51" r="37" fill="#f6cc8d"/><path d="M9 76Q36 34 85 66T155 72Q129 112 49 96Z" fill="#acc8ac"/><path d="M20 84Q70 89 106 63Q147 36 157 71Q123 118 20 84" fill="#6a9982"/><path d="M13 38Q22 28 31 37Q39 14 55 35Q64 30 70 40Z" fill="#fff" stroke="#e9e0cd"/>${[[40,65],[23,76],[121,50],[143,68],[63,82]].map(([x,y])=>'<g transform="translate('+x+' '+y+')"><path d="M0 0L-3 19" stroke="#365d49"/>'+Array.from({length:6},(_,i)=>'<ellipse cy="-5" rx="3" ry="5" fill="#fff8e6" transform="rotate('+60*i+')"/>').join('')+'<circle r="3.4" fill="#d98652"/></g>').join('')}</svg>`
const sleepUseLabels=['Não','Sim']
const fields=[['pain','Cefaleia',['Sem dor','Leve','Moderada','Intensa']],['sleep','Sono',['Péssimo','Ruim','Regular','Bom','Ótimo']],['mood','Humor',['Péssimo','Ruim','Regular','Bom','Ótimo']],['energy','Disposição',['Nula','Baixa','Média','Boa','Ótima']],['irritability','Irritabilidade',['Ausente','Leve','Moderada','Intensa']]]
// A change made while reviewing an older day is not a measurement taken that day.
function recordMood(d,v){
 if(v===''||v===d.mood){delete d.mood;return}
 d.mood=v
 if(date===today()){
  const log=d.moodLog??=[]
  log.push({time:clock(),value:v})
 }
}
function moodHistory(d,editable=true){
 if(!d.moodLog?.length)return ''
 return `<details><summary>Registros de humor · ${d.moodLog.length}</summary>
 <p>Horários dos toques feitos neste dia. Podem incluir correções. Só a opção selecionada acima entra no resumo diário.</p>
 ${d.moodLog.map(({time,value})=>`<div class="row"><span>${time}</span><b>${fields[2][2][value]}</b></div>`).join('')}
 ${editable?'<button class="plain" onclick="clearMoodLog()">Apagar histórico de horários</button>':''}</details>`
}
function clearMoodLog(){
 if(confirm('Apagar o histórico de humor deste dia? A avaliação selecionada será mantida.'))set('moodLog','')
}
function contextHelp(){
 const hints={
  focus:'Foi difícil parar uma atividade mesmo querendo fazer outra, como ir dormir.',
  mental:'Precisei manter a concentração para resolver algo trabalhoso, como estudar um assunto difícil.',
  decisions:'Tive de pesar várias alternativas em sequência, como ao organizar uma viagem.',
  rest:'Depois da pausa, ficou mais fácil retomar o que eu estava fazendo.',
  pleasure:'Gostei de fazer algo enquanto fazia, mesmo que tenha sido produtivo ou cansativo.',
  sensory:'Quis reduzir luz, barulho ou interação porque os estímulos estavam me incomodando.',
  stress:'Uma situação me deixou tensa ou preocupada e foi difícil desligar dela.',
  sensitivity:'Algo me afetou mais do que costuma me afetar em situações parecidas.',
  crying:'Chorei, mesmo que por pouco tempo.',
  routine:'Algo mudou meu horário ou meus hábitos de forma perceptível.',
  demand:'Precisei fazer ou conciliar mais coisas do que num dia comum.',
  pms:'Reconheci sintomas que costumo associar à TPM. A data do ciclo sozinha não basta.'
 }
 openBox('Quando marcar?', '<p>Escolha o que reconheceu. Uma atividade pode ser prazerosa e difícil de interromper ao mesmo tempo. Se ficar em dúvida, pode deixar em branco.</p>'+factorGroups.map(([,ids])=>ids.map(id=>'<p><b>'+factors.find(f=>f[0]===id)[1]+'</b><br>'+hints[id]+'</p>').join('')).join(''))
}
// Relative to recorded dates only. Never use the calendar forecast here.
function cycleGroup(starts,k){
 const {lastStart,next}=cycleAt(starts,k)
 if(lastStart&&between(lastStart,k)<5)return 1
 if(next&&between(k,next)<=5)return 0
 return lastStart&&next?2:null
}
const compareModes=[
 ['period','Ciclo menstrual',['Antes','Dias 1–5','Demais']],
 ['mood','Humor',['Ruim¹','Regular','Bom¹']],
 ['irritability','Irritabilidade',['Ausente','Leve','Mod. ou intensa']],
 ['appetite','Apetite',['Abaixo','Habitual','Acima']],
 ['energy','Disposição',['Baixa¹','Média','Boa¹']],
 ['sleep','Qualidade do sono',['Ruim¹','Regular','Bom¹']],
 ['pain','Cefaleia',['Sem dor','Leve','Mod. ou intensa']]
]
function indicatorGroup(field,v){
 if(v==null)return null
 if(field==='appetite')return Math.sign(v)+1
 if(field==='pain'||field==='irritability')return Math.min(2,v)
 return Math.sign(v-2)+1
}
function patterns(days,index){
 const [field,title,labels]=compareModes[index]
 const end=days.at(-1)<today()?days.at(-1):today(),begin=later(end,-89)
 const starts=startsOf(db.days),groups=[[],[],[]]
 const meds=new Map()
 for(const m of db.med){
  if(m.date<begin||m.date>end)continue
  if(!meds.has(m.date))meds.set(m.date,new Set())
  meds.get(m.date).add(m.name||'A completar')
 }
 let omitted=0
 for(let k=begin;k<=end;k=later(k,1)){
  const d=db.days[k]||{}
  if(!meds.has(k)&&!Object.keys(d).some(key=>key!=='period'&&key!=='moodLog'))continue
  const g=field==='period'?cycleGroup(starts,k):indicatorGroup(field,d[field])
  if(g==null){omitted++;continue}
  groups[g].push({k,d})
 }
 const cycle=field==='period'
 let info=`<p>${fullDate(begin)} a ${fullDate(end)} · 90 dias</p>`
 if(cycle){
  if(!starts.length)return info+'<p>Para comparar com o ciclo, registre o início da menstruação em Contexto do dia. As datas anteriores também podem ser incluídas.</p>'
  const n=starts.filter(s=>s>=begin&&s<=end).length
  info+=`<p>Antes = 5 dias anteriores a cada início registrado. Dia 1 é o início da menstruação. O grupo vai até o dia 5. Demais = outros dias entre dois inícios conhecidos.</p><small>${n} ${n===1?'início registrado':'inícios registrados'} no período. Usamos também datas confirmadas fora dele. Os grupos são recalculados quando você registra outro início. Se faltou anotar algum, confira as datas.</small>`
 }else if(['sleep','energy','mood'].includes(field))info+='<p>¹ Os dois níveis mais baixos ficam juntos, assim como os dois mais altos.</p>'
 const total=groups.flat().length
 if(!total)return info+'<p>Ainda não há registros que possam ser agrupados nesse período.</p>'
 function row(label,fn){
  return '<tr><th scope="row">'+esc(label)+'</th>'+groups.map(g=>'<td>'+(g.length?fn(g):'—')+'</td>').join('')+'</tr>'
 }
 let rows=row('Dias com registro',g=>g.length)
 function rate(key,label,test){
  if(key===field)return
  rows+=row(label,g=>{
   const a=g.filter(({d})=>d[key]!=null)
   if(!a.length)return '—'
   const n=a.filter(({d})=>test(d[key])).length
   return Math.round(100*n/a.length)+'%<br><small>'+n+'/'+a.length+'</small>'
  })
 }
 rate('irritability','Irritabilidade moderada ou intensa',v=>v>=2)
 rate('mood','Humor ruim ou péssimo',v=>v<2)
 rate('mood','Humor bom ou ótimo',v=>v>2)
 rate('appetite','Apetite abaixo do habitual',v=>v<0)
 rate('appetite','Apetite acima do habitual',v=>v>0)
 rate('energy','Disposição baixa ou nula',v=>v<2)
 rate('energy','Disposição boa ou ótima',v=>v>2)
 rate('sleep','Sono ruim ou péssimo',v=>v<2)
 rows+=row('Sono médio',g=>{
  const values=g.map(({d})=>d.minutes).filter(Number.isInteger)
  return values.length?duration(Math.round(values.reduce((a,b)=>a+b,0)/values.length))+'<br><small>n='+values.length+'</small>':'—'
 })
 rate('pain','Cefaleia',v=>v>0)
 rate('hyp','Uso de hipnótico',v=>v===1)
 const names=new Set(groups.flat().flatMap(({k})=>Array.from(meds.get(k)||[])))
 for(const name of names)rows+=row(name+' · dias com tomada anotada',g=>g.filter(({k})=>meds.get(k)?.has(name)).length)
 return info+`<table><thead><tr><th>${title}</th>${labels.map(l=>'<th>'+l+'</th>').join('')}</tr></thead><tbody>${rows}</tbody></table>
 <p>As frações mostram os dias com a característica entre os dias avaliados. O traço indica falta de dados. Para medicamentos, contamos dias com tomada registrada, mesmo se houve várias doses. Zero não confirma ausência de uso.</p>
 <small>${omitted?pluralDays(omitted)+' sem informação suficiente para agrupar. ':''}O sono corresponde à noite anterior. Para o humor, vale a avaliação final do dia. Poucos registros podem distorcer os percentuais. Uma diferença não demonstra causa.</small>`
}
function patternsPanel(days){
 const index=startsOf(db.days).length?0:1
 return `<section class="follow patterns"><h2>Padrões · 90 dias</h2>
 <label>Agrupar dias por<select onchange="changeGrouping(this.selectedIndex)">${compareModes.map(([,label],i)=>`<option ${index===i?'selected':''}>${label}</option>`).join('')}</select></label>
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
 const scales=[...fields.slice(2),['appetite','Apetite',appetiteLabels],fields[0],fields[1]]
 const colors=['#e1ebf5','#f2f7fc','#edece6','#fae9d6','#eec598']
 return `<details class="timeline"><summary>Ver o mês dia a dia</summary>
 <p>Azul indica o início da escala e laranja, o fim. Toque em uma data para ver as respostas. O traço indica um campo em branco.</p>
 <div class="matrix"><b>Dia</b>${['Humor','Disp.','Irrit.','Apet.','Dor','Sono'].map(t=>'<b>'+t+'</b>').join('')}
 ${keys.map(k=>{
  const d=db.days[k]||{}
  return `<button onclick="showDaySummary('${k}')">${k.slice(-2)}${d.period?'*':''}</button>`+scales.map(([key,t,ls])=>{
   if(d[key]==null)return '<span>—</span>'
   const j=key==='appetite'?d[key]+2:d[key]
   return `<span style="background:${colors[Math.round(j*4/(ls.length-1))]}" aria-label="${t} · ${ls[j]}">${key==='appetite'?level(d[key]):j}</span>`
  }).join('')
 }).join('')}</div>
 <p>* Início da menstruação. Disposição e humor vão de 0 a 4, assim como a qualidade do sono. Irritabilidade e dor vão de 0 a 3. Apetite vai de −2 a +2.</p></details>`
}
function showDaySummary(k){
 const d=db.days[k]||{},meds=db.med.filter(m=>m.date===k)
 openBox(fullDate(k),fields.map(([key,label,ls])=>`<div class="row">${label}<b>${ls[d[key]]??'—'}</b></div>`).join('')+
 `<div class="row">Apetite<b>${appetiteLabels[d.appetite+2]??'—'}</b></div>
 <div class="row">Tempo de sono<b>${d.minutes==null?'—':duration(d.minutes)}</b></div>`+
 (d.period?'<p>Início da menstruação</p>':'')+meds.map(m=>'<p>'+esc(m.time)+' · '+esc(m.name||'A completar')+' '+esc(m.dose)+'</p>').join('')+moodHistory(d,false))
}

function set(k,v){let d=db.days[date]??={};if(k==='mood')recordMood(d,v);else if(d[k]===v||v==='')delete d[k];else d[k]=v;if(!d.pain)delete d.mig;if(!Object.keys(d).length)delete db.days[date];save()}
// Calendar arithmetic works with civil dates. UTC is used only for counting days,
// never to decide what "today" means on the phone.
const factors = [
 ['pms','Percebi sintomas de TPM'],
 ['sensory','Excesso de estímulos'],
 ['demand','Dia muito exigente'],
 ['stress','Estresse emocional'],
 ['sensitivity','Maior sensibilidade emocional'],
 ['crying','Episódio de choro'],
 ['routine','Mudança de rotina'],
 ['mental','Trabalho ou estudo intenso'],
 ['focus','Hiperfoco prolongado'],
 ['decisions','Muitas decisões'],
 ['rest','Descanso efetivo'],
 ['pleasure','Atividade prazerosa']
]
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
 const first=later(lastStart,28),last=later(lastStart,30)
 return {lastStart,next,number:between(lastStart,k)+1,first,last}
}
function validFactors(values){
 return Array.isArray(values) && values.length>0 &&
  new Set(values).size===values.length &&
  (values.length===1&&values[0]==='none'||values.every(x=>factors.some(([id])=>id===x)))
}
function toggleFactor(id){
 const row=db.days[date]??={}
 const current=row.context||[]
 const result=current.includes(id)?current.filter(x=>x!==id):
  id==='none'?['none']:[...current.filter(x=>x!=='none'),id]
 if(result.length)row.context=result
 else delete row.context
 if(!Object.keys(row).length)delete db.days[date]
 save()
}
function cycleCard(){
 const starts=startsOf(db.days),c=cycleAt(starts,date)
 let line=''
 if(c.lastStart){
  const startText='Início em '+fullDate(c.lastStart)
  if(c.next){
   line='<b>'+startText+'</b><br>Próximo início registrado em '+fullDate(c.next)+'.'
  }else if(date>c.last){
   line='<b>Último início em '+fullDate(c.lastStart)+'</b><br>A janela estimada já passou. Registre o próximo início quando souber a data.'
  }else{
   const yr=c.first.slice(0,4)!==c.last.slice(0,4)||c.last.slice(0,4)!==date.slice(0,4)
   const format=yr?fullDate:shortDate
   line='<b>'+startText+' · Dia '+c.number+' do ciclo</b><br>Próximo início estimado de '+format(c.first)+' a '+format(c.last)+' (ciclo de 28 a 30 dias).'
  }
 }else line='Registre o primeiro dia da menstruação, mesmo que tenha sido há alguns dias.'
 return `<div class="cycle"><h3>Ciclo menstrual</h3><p>${line}</p>
 ${!db.days[date]?.period?'<button class="wide" onclick="editStart()">Minha menstruação começou</button>':''}
 ${starts.length?'<button class="wide plain" onclick="listStarts()">Ver ou corrigir datas</button>':''}</div>`
}
const factorGroups=[
 ['Demanda cognitiva',['mental','focus','decisions']],
 ['Recuperação',['rest','pleasure']],
 ['Outros fatores',['sensory','stress','sensitivity','crying','routine','demand','pms']]
]
function contextCard(d){
 const picked=d.context||[]
 const chip=id=>{
  const label=id==='none'?'Nenhum fator relevante':factors.find(f=>f[0]===id)[1]
  return `<button data-factor="${id}" aria-pressed="${picked.includes(id)}" onclick="toggleFactor('${id}')">${label}</button>`
 }
 return `<details id="context" data-day="${date}"><summary>Contexto do dia <small>· opcional</small></summary>
 ${factorGroups.map(([label,ids])=>`<div class="factor-group" role="group" aria-label="${label}"><h3>${label}</h3><div class="chips">${ids.map(chip).join('')}</div></div>`).join('')}
 <div class="chips">${chip('none')}</div>
 <button class="plain wide" onclick="contextHelp()">Quando marcar cada opção?</button>
 <small>Marque quantos quiser. Sem seleção, o contexto fica em branco.</small>
 ${cycleCard()}</details>`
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
 const logged=keys.filter(k=>days[k]?.context)
 const groups=[...factors,['none','Nenhum fator relevante']].map(([id,label])=>{
  const dates=logged.filter(k=>days[k].context.includes(id))
  const pain=dates.map(k=>days[k].pain).filter(v=>v!=null)
  return {id,label,count:dates.length,pain:pain.filter(v=>v>0).length,evaluated:pain.length}
 }).filter(r=>r.count)
 return {logged:logged.length,groups}
}
function painRelation(starts,k){
 const {lastStart,next}=cycleAt(starts,k)
 if(lastStart===k)return 'No dia do início registrado'
 if(next){
  const n=between(k,next)
  return (lastStart?pluralDays(between(lastStart,k))+' após o início de '+fullDate(lastStart)+' · ':'')+pluralDays(n)+' antes do início de '+fullDate(next)
 }
 return lastStart?pluralDays(between(lastStart,k))+' após o início de '+fullDate(lastStart):''
}
// Count each exposure date once per row. Follow-up uses calendar dates,
// including the next month, and never substitutes zero for a missing rating.
function energyAfter(days,keys){
 const mental=factorGroups[0][1]
 const marked=(k,id)=>days[k]?.context?.includes(id)
 const groups=[...factors,['none','Nenhum fator relevante']].map(([id,label])=>
  [id==='pms'?'Sintomas de TPM':label,keys.filter(k=>marked(k,id))])
 const both=keys.filter(k=>mental.some(id=>marked(k,id))&&marked(k,'rest'))
 if(both.length)groups.push(['Demanda cognitiva e descanso efetivo',both])
 return groups.filter(([,dates])=>dates.length).map(([label,dates])=>({
  label,counts:[0,1,2].map(offset=>{
   const values=dates.map(k=>days[later(k,offset)]?.energy).filter(Number.isInteger)
   return {low:values.filter(v=>v<=1).length,total:values.length}
  })
 }))
}
function energyPanel(keys){
 const groups=energyAfter(db.days,keys)
 if(!groups.length)return ''
 return `<section class="follow"><h2>Disposição e contexto</h2>
 <p>Em quantos dias sua disposição foi baixa ou nula?</p>
 <table><thead><tr><th>Fator marcado</th><th>No dia</th><th>1 dia depois</th><th>2 dias depois</th></tr></thead>
 <tbody>${groups.map(({label,counts})=>`<tr><th scope="row">${label}</th>${counts.map(v=>`<td>${v.total?v.low+'/'+v.total:'—'}</td>`).join('')}</tr>`).join('')}</tbody></table>
 <p>2/5 significa disposição baixa ou nula em 2 de 5 dias avaliados. O traço indica que faltam avaliações.</p>
 <small>O Brisa acompanha cada data marcada neste mês, mesmo quando os dias seguintes caem no próximo mês. Os fatores podem coincidir e não indicam causa.</small></section>`
}
function contextReport(keys){
 const {logged,groups}=contextSummary(db.days,keys)
 const starts=startsOf(db.days),inMonth=keys.filter(k=>db.days[k]?.period)
 const pain=keys.filter(k=>db.days[k]?.pain>0).map(k=>[k,painRelation(starts,k)]).filter(([,text])=>text)
 const overview=logged?`<section><h2>Contexto do dia</h2><small>Contexto registrado em ${pluralDays(logged)}. Um dia pode ter mais de um fator.</small>
 ${groups.map(g=>`<div class="row"><span>${g.id==='pms'?'Sintomas de TPM':g.label}<br><small>${g.evaluated?'Cefaleia em '+g.pain+' de '+pluralDays(g.evaluated)+' com avaliação de dor':'Dor sem avaliação'}</small></span><b style="white-space:nowrap">${pluralDays(g.count)}</b></div>`).join('')}</section>`:''
 const cycle=inMonth.length||pain.length?`<section class="cycle-report"><h2>Ciclo e cefaleia</h2>
 ${inMonth.length?'<p>Inícios neste mês · '+inMonth.map(fullDate).join(', ')+'</p>':''}
 ${pain.length?'<small>Datas da dor em relação aos inícios registrados, inclusive de outros meses. As estimativas ficam fora deste cálculo.</small>'+pain.map(([k,text])=>`<div class="row"><b>${shortDate(k)}</b><span>${text}</span></div>`).join(''):''}</section>`:''
 return overview+energyPanel(keys)+cycle
}

const appetiteLabels=['Ausente','Reduzido','Habitual','Aumentado','Excessivo']
const level=v=>v>0?'+'+v:String(v).replace('-','−')
const validAppetite=v=>Number.isInteger(v)&&Math.abs(v)<=2
function appetiteCard(d){
 return `<section class="appetite"><b><span class="dot" style="background:#ede8da">◐</span>Apetite</b>
 <span class="print-only">${validAppetite(d.appetite)?level(d.appetite)+' · '+appetiteLabels[d.appetite+2]:'Sem registro'}</span>
 <div class="options" role="group" aria-label="Apetite">${appetiteLabels.map((label,i)=>`<button aria-pressed="${d.appetite===i-2}" onclick="set('appetite',${i-2})">${level(i-2)}<br>${label}</button>`).join('')}</div></section>`
}
const appetiteMetrics=[
 ['Tempo médio de sono',d=>d.minutes,duration],
 ['Sono bom ou ótimo',d=>d.sleep>=3,'sleep'],
 ['Humor bom ou ótimo',d=>d.mood>=3,'mood'],
 ['Disposição boa ou ótima',d=>d.energy>=3,'energy'],
 ['Cefaleia',d=>d.pain>0,'pain'],
 ['Irritabilidade moderada ou intensa',d=>d.irritability>=2,'irritability'],
 ['Uso de hipnótico',d=>d.hyp===1,'hyp'],
 ['Dia médio do ciclo',(_,k,starts)=>cycleAt(starts,k).number,n=>String(n)],
 ...factors.map(([id,name])=>[name,d=>d.context.includes(id),'context'])
]
function appetiteTable(keys,index){
 const [label,read,field]=appetiteMetrics[index],numeric=typeof field==='function',starts=startsOf(db.days)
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
 return `<table aria-label="${label}"><caption class="print-only">${label}</caption><thead><tr><th>Apetite</th><th>Véspera</th><th>No dia</th><th>Dia após</th></tr></thead><tbody>${['Abaixo','Habitual','Acima'].map((name,i)=>{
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
 return `<section class="appetite follow"><div class="trend"><h2>Apetite</h2><small>${pluralDays(keys.length)} com avaliação</small>
 <svg viewBox="0 0 325 160" width="100%" font-size="11" fill="#435c56" role="img" aria-label="Apetite por dia do mês. Zero indica o habitual.">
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

function day(){
let d=db.days[date]||{},now=date===today()
return `<div class="hero"><div><small>${fmt(date,{weekday:'long',day:'numeric',month:'long'})}</small><h1>${now?'Como você está?':'Seu registro'}</h1></div>${art}</div>
<button class="primary" onclick="quick()">${icon(8)}　Tomei um medicamento</button>
<div id="notice" aria-live="polite">${msg||'Toque nas opções · salvamento automático'}</div>${db.med.map((a,i)=>a.date===date?'<button class="row wide" onclick="edit('+i+')">'+a.time+' · '+esc(a.name||'Completar registro')+' '+esc(a.dose)+'<span>›</span></button>':'').join('')}
${fields.map(([k,t,labels],i)=>`<section><b><span class="dot" style="background:${['#fae2d6','#e8e4f6','#f8e9c2','#dfede0','#f5e0da'][i]};color:#445c52">${i===4?'☼':icon(i+4)}</span>${t}</b>${i===1?'<small> · última noite</small>':''}<div class="options">${labels.map((l,j)=>`<button aria-pressed="${d[k]===j}" onclick="set('${k}',${j})">${l}</button>`).join('')}</div>${i===1?`<label class="line" style="margin-bottom:0">Tempo dormido<input aria-label="Tempo dormido em horas e minutos" style="width:115px" placeholder="7h 30" value="${d.minutes==null?'':duration(d.minutes)}" onchange="hours(this)"></label><div style="margin-top:14px"><small>Usou hipnótico para dormir na última noite?</small><div class="options">${sleepUseLabels.map((l,j)=>`<button aria-pressed="${d.hyp===j}" onclick="set('hyp',${j})">${l}</button>`).join('')}<button aria-pressed="${d.hyp==null}" onclick="set('hyp','')">Não informar</button></div><small>Vale tanto antes quanto depois da meia-noite.</small></div>`:i===0&&d.pain?'<label><input type="checkbox" '+(d.mig?'checked':'')+' onchange="set(\'mig\',true)"> Foi enxaqueca</label>':''}${i===2?moodHistory(d):''}</section>`).join('')}
${appetiteCard(d)}
${contextCard(d)}
<button class="wide" onclick="go(1)">Consultar outro dia</button>${raw&&Date.now()-(db.savedCopy||db.first||Date.now())>604800000?'<p>Que tal guardar uma cópia? <button onclick="go(3)">Backup</button></p>':''}`}
function duration(n){return Math.floor(n/60)+'h '+pad(n%60)}
function hours(el){let v=el.value.trim();if(!v)return set('minutes','');let a=v.match(/^(\d{1,2})(?:[h:]\s*(\d{0,2}))?$/i);if(!a||+a[1]>24||+a[2]>=60||(+a[1]===24&&+a[2])){alert('Use, por exemplo, 7h30 ou 7:30.');render();return}let n=60*a[1]+Number(a[2]||0);if(db.days[date]?.minutes!==n)set('minutes',n)}
function quick(){openBox('O que você tomou?',db.fav.map((a,i)=>`<button class="wide" onclick="add(${i})">${esc(a.name)} · ${esc(a.dose)}</button>`).join('')+'<button class="primary" onclick="add(-1)">Só registrar o horário</button><button class="wide" onclick="edit(-1)">Informar medicamento e dose</button><p>Você pode tocar no registro para completar ou corrigir depois.</p>')}
function add(i){let a={...(db.fav[i]||{name:'',dose:'',tags:[]}),date,time:clock()};if(db.med.some(b=>b.date===date&&b.name===a.name&&b.time===a.time)&&!confirm('Já existe um registro neste minuto. Registrar outra tomada?'))return;db.med.push(a);dlg.close();save('Horário salvo · toque abaixo para editar')}
function edit(i,f=false){let list=f?db.fav:db.med,a=list[i]||{date,time:clock(),tags:[]}
openBox(f?'Favorito':'Medicamento',`<form><label>Nome<input name="drug" maxlength="80" required value="${esc(a.name)}"></label><label>Dose<input name="dose" placeholder="Quantidade e unidade" maxlength="40" value="${esc(a.dose)}"></label>${cats.map((t,j)=>`<label><input type="checkbox" name="tag" value="${j}" ${a.tags.includes(j)?'checked':''}> ${t}</label>`).join('')}${f?'':`<label>Data<input type="date" name="date" max="${today()}" required value="${a.date}"></label><label>Horário<input type="time" name="time" required value="${a.time}"></label><label>Motivo ou resposta<input name="note" maxlength="200" value="${esc(a.note)}"></label><label><input type="checkbox" name="fav" ${i<0?'checked':''}> Adicionar aos favoritos</label>`}<button class="primary">Salvar</button></form>${i>=0?'<button id="del">Excluir</button>':''}`)
if(i>=0)$('#del').onclick=()=>{if(confirm('Excluir este item?')){list.splice(i,1);dlg.close();save()}}
$('form').onsubmit=e=>{e.preventDefault();let data=new FormData(e.target),b={name:data.get('drug').trim(),dose:data.get('dose').trim(),tags:data.getAll('tag').map(Number)};if(!b.name)return alert('Informe o nome.');if(!b.tags.length)b.tags=[3];if(data.has('fav')&&!db.fav.some(x=>x.name===b.name&&x.dose===b.dose))db.fav.push({...b});if(!f){for(let k of ['date','time','note'])b[k]=data.get(k);date=b.date}list[i<0?list.length:i]=b;dlg.close();save()}}

function shift(n){let d=new Date(month+'-01T12:00');d.setMonth(d.getMonth()+n);month=iso(d).slice(0,7);render()}
// The date on a sleep entry is the day of waking, so energy on that same
// date is the next-day disposition after the night. Never infer a negative
// exposure from missing medication logs.
function sleepComparison(rows){
 const evaluated=rows.filter(r=>r.sleep!=null||r.minutes!=null||r.energy!=null)
 const groups=[1,0].map(hyp=>{
  const group=evaluated.filter(r=>r.hyp===hyp)
  const sleep=group.filter(r=>r.sleep!=null),dur=group.filter(r=>r.minutes!=null),energy=group.filter(r=>r.energy!=null)
  return {hyp,n:group.length,sleep:{n:sleep.length,good:sleep.filter(r=>r.sleep>=3).length},minutes:{n:dur.length,avg:dur.length?Math.round(dur.reduce((a,r)=>a+r.minutes,0)/dur.length):null},energy:{n:energy.length,low:energy.filter(r=>r.energy<=1).length}}
 })
 return {groups,unknown:evaluated.filter(r=>r.hyp!==0&&r.hyp!==1).length}
}
function comparisonPanel(rows){
 const {groups,unknown}=sleepComparison(rows),fraction=(a,b)=>b?a+'/'+b:'—'
 return `<section><h2>Sono e hipnóticos</h2><small>Compare a noite anterior e a disposição ao acordar ou durante o dia seguinte.</small><div class="compare"><span></span><b>Com uso</b><b>Sem uso</b><span>Noites avaliadas¹</span>${groups.map(g=>'<b>'+g.n+'</b>').join('')}<span>Sono bom ou ótimo</span>${groups.map(g=>'<b>'+fraction(g.sleep.good,g.sleep.n)+'</b>').join('')}<span>Tempo médio de sono</span>${groups.map(g=>'<b>'+(g.minutes.n?duration(g.minutes.avg)+'<small> ('+g.minutes.n+' noites)</small>':'—')+'</b>').join('')}<span>Disposição baixa ou nula no dia seguinte</span>${groups.map(g=>'<b>'+fraction(g.energy.low,g.energy.n)+'</b>').join('')}</div><p>¹ Dias com ao menos um dado de sono ou disposição e resposta explícita sobre uso de hipnótico. ${unknown} dia(s) sem essa resposta ficam fora da comparação.</p><small>Os dados descrevem associações, sem demonstrar efeito do medicamento. Cada linha usa somente os registros disponíveis.</small></section>`
}
// Build a local A4 document from the current report, including the selected comparison.
function reportPDF(root,period){
 const pages=[],ink='0.13 0.27 0.24',muted='0.29 0.38 0.36',green='0.15 0.39 0.32'
 let stream='',y=0
 const clean=s=>String(s).replace(/\s+/g,' ').trim().replace(/[−–—]/g,'-').replace(/●/g,'•')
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
  text('Brisa',42,48,21,true,green)
  text('Relatório mensal  /  '+period,133,47,12,true)
  line(42,63,553,63,green)
  line(42,792,553,792)
  text('Brisa   /   '+period,42,810,9,false,muted)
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
  const widths=cells.length===4?[197,104,104,106]:cells.length===3?[259,126,126]:cycle?[85,426]:[389,122]
  const cols=cells.map((v,i)=>wrap(v,widths[i]-12,10))
  const h=Math.max(...cols.map(c=>c.length))*13+7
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
    const r=Number(a('r'))
    stream+=`${color} rg ${X(a('cx'))-r} ${842-Y(a('cy'))-r} ${2*r} ${2*r} re f\n`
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
  if(['button','label','details','br','select'].includes(tag)||has('bar'))return
  if(tag==='section'){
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
 start()
 for(const e of root.children)if(['section','p'].includes(e.localName))visit(e)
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
  const blob=reportPDF($('main'),fmt(month+'-01',{month:'long',year:'numeric'}))
  const name='Brisa-'+month+'.pdf',url=URL.createObjectURL(blob)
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

function overview(){
let d=new Date(month+'-01T12:00'),n=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),days=Array.from({length:n},(_,i)=>month+'-'+pad(i+1)),med=db.med.filter(a=>a.date.startsWith(month)),rows=days.map(k=>db.days[k]||{}),used=days.filter(k=>db.days[k]||med.some(a=>a.date===k)),title=`<h1>${page===1?'Histórico':'Relatório mensal'}</h1><div class="line"><button onclick="shift(-1)">‹</button><b>${fmt(days[0],{month:'long',year:'numeric'})}</b><button onclick="shift(1)" ${month>=today().slice(0,7)?'disabled':''}>›</button></div><p>${used.length} de ${n} dias com algum registro</p>`
if(page===1)return title+`<section><div class="grid">${[...'DSTQQSS'].map(l=>'<small>'+l+'</small>').join('')}${'<span></span>'.repeat(d.getDay())}${days.map((k,i)=>`<button class="${db.days[k]?.pain?'pain':used.includes(k)?'past':''}" ${k>today()?'disabled':''} onclick="date='${k}';page=0;msg='';render();scrollTo(0,0)">${i+1}</button>`).join('')}</div><p>Verde · registro &nbsp; Pêssego · cefaleia</p>Toque no dia para consultar ou editar.</section><section><b>Tomadas</b>${med.sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)).map(a=>`<button class="wide row" onclick="date='${a.date}';page=0;render();edit(${db.med.indexOf(a)})">${a.date.slice(-2)} · ${a.time}　${esc(a.name||'Completar')} ${esc(a.dose)} ›</button>`).join('')||'<p>Nenhuma registrada</p>'}</section>`
let vals=k=>rows.map(r=>r[k]).filter(x=>x!=null),mins=vals('minutes'),stat=(t,a)=>`<div class="row"><span>${esc(t)}</span><b>${new Set(a.map(x=>x.date)).size} d · ${a.length}×</b></div>`
return title+`${together(days)}${patternsPanel(days)}<section><h2>Cefaleia</h2><b>Dias com dor · ${vals('pain').filter(Boolean).length} de ${vals('pain').length} com avaliação</b><p>${vals('mig').length} dias marcados como enxaqueca</p>${fields[0][2].map((l,j)=>bar(l,vals('pain'),j)).join('')}</section><section><h2>Medicamentos</h2><small>Dias de uso · número de tomadas</small>${cats.map((t,j)=>stat(t,med.filter(a=>a.tags.includes(j)))).join('')}${stat('A completar',med.filter(a=>!a.name))}${stat('Total',med)}<p>Uma tomada pode pertencer a duas categorias. O total conta cada tomada uma vez, pela data do horário registrado.</p>${[...new Set(med.map(a=>a.name).filter(Boolean))].map(t=>stat(t,med.filter(a=>a.name===t))).join('')}</section>${fields.slice(1).map(([k,t,ls])=>`<section><h2>${t}</h2>${k==='sleep'&&mins.length?'Média de '+duration(Math.round(mins.reduce((a,b)=>a+b)/mins.length))+' em '+mins.length+' noites<br>':''}<small>${vals(k).length} avaliações</small>${ls.map((l,j)=>bar(l,vals(k),j)).join('')}</section>`).join('')}${appetiteReport(days)}${comparisonPanel(rows)}${contextReport(days)}<p>Campos em branco ficam fora das avaliações. Os totais refletem apenas o que você registrou.</p><button class="primary" onclick="exportReport()">Exportar PDF</button><button class="wide plain" onclick="window.print()">Imprimir</button>`}
function bar(l,v,j){let n=v.filter(x=>x===j).length;return '<div class="line"><small>'+l+'</small>'+n+'</div><div class="bar"><div style="width:'+100*n/(v.length||1)+'%"></div></div>'}
function settings(){return `<h1>Ajustes</h1><details><summary>Como usar o Brisa no iPhone</summary><p>Abra o endereço do Brisa no Safari. Toque em Compartilhar e em Adicionar à Tela de Início. Caso apareça a opção Abrir como app web, deixe-a ativada. Use o novo ícone sempre que registrar algo.</p><p>Na aba Hoje, toque em qualquer opção para salvar automaticamente. Toque de novo para limpar. O sono corresponde à noite anterior. A pergunta sobre o hipnótico é independente do registro da tomada. Para registrar uma tomada, toque em Tomei um medicamento e complete quando tiver tempo.</p><p>Em Contexto do dia, registre fatores e sintomas de TPM se quiser. Para o ciclo, basta confirmar o primeiro dia de cada menstruação. Em Histórico você pode editar outros dias. Em Relatório, escolha o mês pelas setas.</p></details><section><h2>Favoritos</h2>${db.fav.map((a,i)=>`<button class="wide row" onclick="edit(${i},true)">${esc(a.name)} ${esc(a.dose)} ›</button>`).join('')}<button class="wide" onclick="edit(-1,true)">+ Adicionar medicamento</button></section><section><h2>Backup com senha</h2><p>Uma cópia leva todo o histórico e os favoritos. Faça uma quando quiser, de preferência semanalmente.</p><ol class="steps"><li>Toque em Criar cópia e escolha uma senha forte.</li><li>Use Salvar em Arquivos e escolha uma pasta em iCloud Drive.</li><li>Confira o arquivo .enc no app Arquivos. Retorne ao Brisa e verifique a cópia com a senha.</li></ol><p>Guarde a senha separadamente, por exemplo no app Senhas da Apple. Sem ela não há recuperação.</p><button class="primary" onclick="backup(false)">Criar cópia</button><button class="wide" onclick="backup(true)">Restaurar ou verificar cópia</button><p>${db.savedCopy?'Última cópia confirmada por você: '+new Date(db.savedCopy).toLocaleDateString('pt-BR'):'Nenhuma cópia confirmada ainda.'}</p><p>${db.verified?'Última leitura de arquivo bem-sucedida: '+new Date(db.verified).toLocaleString('pt-BR'):'Nenhuma leitura de backup verificada ainda.'}</p></section><section><h2>Privacidade</h2><p>O diário fica neste navegador, sem senha própria. Quem tiver acesso ao app aberto poderá vê-lo. Apenas o arquivo de backup é criptografado pelo Brisa. O PDF é legível.</p><p>Use sempre o mesmo ícone. Limpar dados, apagar o app ou trocar de aparelho pode apagar registros. Faça cópias regularmente.</p><small>${offline}</small><p>Brisa · versão 4</p></section>`}
let offline='Modo offline ainda não confirmado.'
function render(){
 const previous=$('#context')
 const keepOpen=previous?.open && previous.dataset.day===date && page===0
 const activeFactor=document.activeElement?.dataset?.factor
 $('main').innerHTML=page===0?day():page===3?settings():overview()
 if(keepOpen){
  $('#context').open=true
  if(activeFactor)document.querySelector('[data-factor="'+activeFactor+'"]')?.focus({preventScroll:true})
 }
 $('nav').innerHTML=['Hoje','Histórico','Relatório','Ajustes'].map((t,i)=>`<button class="${page===i?'active':''}" onclick="go(${i})">${icon(i)}${t}</button>`).join('')}
const enc=new TextEncoder(),rnd=n=>crypto.getRandomValues(new Uint8Array(n))
async function crypt(password,salt,iv,data,mode){let k=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']),aes=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},k,{name:'AES-GCM',length:256},false,[mode]);return crypto.subtle[mode]({name:'AES-GCM',iv},aes,data)}
function validBackup(obj){
 if(!obj||typeof obj!=='object'||!obj.days||typeof obj.days!=='object'||Array.isArray(obj.days)||!Array.isArray(obj.med)||!Array.isArray(obj.fav))return false
 const validDate=realDate
 const medOk=a=>a&&typeof a.name==='string'&&typeof a.dose==='string'&&Array.isArray(a.tags)&&a.tags.every(t=>Number.isInteger(t)&&t>=0&&t<cats.length)
 return Object.entries(obj.days).every(([d,r])=>validDate(d)&&r&&typeof r==='object'&&!Array.isArray(r)&&Object.entries(r).every(([k,v])=> k==='moodLog'?Array.isArray(v)&&v.length>0&&v.every(a=>a&&typeof a.time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time)&&Number.isInteger(a.value)&&a.value>=0&&a.value<=4):k==='appetite'?validAppetite(v):k==='period'?v===true:k==='context'?validFactors(v):k==='mig'?typeof v==='boolean':k==='minutes'?Number.isInteger(v)&&v>=0&&v<=1440:k==='hyp'?v===0||v===1:fields.some(([f,t,l])=>k===f&&Number.isInteger(v)&&v>=0&&v<l.length)))&&obj.fav.every(medOk)&&obj.med.every(a=>medOk(a)&&validDate(a.date)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time)&&(!('note'in a)||typeof a.note==='string'))
}
function backup(read){
 openBox(read?'Verificar ou restaurar':'Criar cópia',`<p>${read?'Escolha o arquivo .enc que salvou em Arquivos. Verificar não substitui seus registros.':'A cópia será criptografada antes de sair do aparelho. Guarde a senha em um local seguro.'}</p><form>${read?'<label>Arquivo de backup<input aria-label="Arquivo de backup" type="file" accept=".enc,application/octet-stream" required></label>':''}<label>Senha de pelo menos 10 caracteres<input type="password" minlength="10" required autocomplete="off"></label>${read?'':'<label>Repita a senha<input type="password" minlength="10" required autocomplete="off"></label>'}<button class="primary">${read?'Verificar arquivo':'Preparar cópia'}</button></form><div id="status" aria-live="polite"></div>`)
 $('form').onsubmit=async e=>{
  e.preventDefault();const form=e.target,pw=form.querySelector('input[type=password]').value,s=$('#status'),submit=form.querySelector('button');
  submit.disabled=true;s.textContent='Processando…'
  try{
   if(read){
    let f=form.querySelector('input[type=file]').files[0];if(!f||f.size<44||f.size>20*1024*1024)throw Error('Arquivo inválido')
    let b=new Uint8Array(await f.arrayBuffer()),obj=JSON.parse(new TextDecoder().decode(await crypt(pw,b.slice(0,16),b.slice(16,28),b.slice(28),'decrypt')))
    if(!validBackup(obj))throw Error('Formato inválido')
    // Only update the verification metadata. Current records stay untouched.
    db.verified=Date.now()
    save('Arquivo verificado')
    form.hidden=true
    s.innerHTML=`<p><b>✓ Arquivo íntegro e senha correta.</b></p><p>${Object.keys(obj.days).length} dias com avaliações · ${obj.med.length} tomadas · ${obj.fav.length} favoritos.</p><p>Nenhum registro foi substituído.</p><button class="primary" id="finishVerify">Concluir verificação</button><details><summary>Preciso restaurar o histórico</summary><p>A restauração substitui os dados deste aparelho. Antes, exporte o histórico atual se houver registros que queira manter.</p><button class="wide" id="restoreCopy">Substituir histórico pela cópia</button></details>`
    $('#finishVerify').onclick=()=>dlg.close()
    $('#restoreCopy').onclick=()=>{if(confirm('Substituir todos os dados deste aparelho pela cópia? Registros mais recentes serão perdidos.')){db=obj;db.verified=Date.now();dlg.close();save('Histórico restaurado')}}
   }else{
    if(pw!==form.querySelectorAll('input[type=password]')[1].value){s.textContent='As senhas são diferentes.';return}
    let salt=rnd(16),iv=rnd(12),buf=await crypt(pw,salt,iv,enc.encode(JSON.stringify(db)),'encrypt'),filename='Brisa-'+today()+'-'+clock().replace(':','')+'.enc',file=new File([salt,iv,buf],filename,{type:'application/octet-stream'}),url=URL.createObjectURL(file)
    form.reset();form.hidden=true
    const shareable=navigator.canShare&&navigator.canShare({files:[file]})
    s.innerHTML=`<p><b>✓ Cópia criptografada pronta.</b></p><p>${filename}</p>${shareable?'<button class="primary" id="shareCopy">Compartilhar / Salvar em Arquivos</button>':''}<a class="download" download="${filename}" href="${url}">${shareable?'Ou baixar arquivo':'Baixar arquivo'}</a><p>No iPhone, escolha Salvar em Arquivos e uma pasta do iCloud Drive. Se apenas baixou, localize o arquivo em Downloads e mova-o para o iCloud Drive.</p><button class="wide" id="confirmCopy">Já conferi o arquivo em Arquivos</button><p>Para verificar a senha e a integridade, abra a opção Restaurar ou verificar cópia.</p>`
    if(shareable)$('#shareCopy').onclick=async()=>{try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')alert('Não foi possível compartilhar. Use Baixar arquivo.')} }
    $('#confirmCopy').onclick=()=>{db.savedCopy=Date.now();dlg.close();save('Cópia confirmada por você')}
    dlg.addEventListener('close',()=>setTimeout(()=>URL.revokeObjectURL(url),30000),{once:true})
   }
  }catch(err){s.textContent='Não foi possível abrir ou criar a cópia. Confira o arquivo e a senha.'}
  finally{submit.disabled=false}
 }
}

render()
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>{offline='O aplicativo registrou o modo offline. Confirme no iPhone: feche, ative o modo avião e abra pelo ícone.';if(page===3)render()}).catch(()=>{})

let last=today()
function rollover(){if(last!==today()&&!dlg.open){if(date===last&&page===0)go(0);last=today()}}
document.addEventListener('visibilitychange',rollover)
setInterval(rollover,30000)

