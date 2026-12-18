const $=s=>document.querySelector(s),dlg=$('dialog'),key='brisa1',pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),today=()=>iso(new Date()),clock=()=>new Date().toTimeString().slice(0,5),fmt=(d,o)=>new Date(d+'T12:00').toLocaleDateString('pt-BR',o),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),cats=['Analgésico','Hipnótico','Benzodiazepínico','Outro'],paths=['M3 11L12 3L21 11V21H15V14H9V21H3Z','M3 6H21V21H3ZM3 10H21M8 3V7M16 3V7','M4 20V12M12 20V4M20 20V8','M3 7H21M3 17H21M8 4V10M16 14V20','M5 18V16A9 9 0 1 1 21 12V20H11V16H5M13 6L10 10H14L11 14','M20 15A9 9 0 0 1 9 3A9 9 0 1 0 20 15Z','M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M8 14Q12 19 16 14M9 9V10M15 9V10','M13 2L4 14H11L10 22L20 9H13Z','M5 12L12 5A5 5 0 0 1 19 12L12 19A5 5 0 0 1 5 12M8 9L15 16'],icon=i=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" style="vertical-align:middle"><path d="'+paths[i]+'"/></svg>'
let db={days:{},med:[],fav:[]},date=today(),month=date.slice(0,7),page=0,msg='',raw=null,blocked=false
try{raw=localStorage.getItem(key);if(raw)db=JSON.parse(raw);localStorage.setItem('brisaCheck','1')}catch{blocked=true;$('#warn').textContent='Armazenamento indisponível. Não feche sem exportar uma cópia.'}
function save(m='Salvo neste aparelho'){db.first??=Date.now();try{if(blocked||localStorage.getItem(key)!==raw)throw Error();let t=JSON.stringify(db);localStorage.setItem(key,t);raw=t;msg=m}catch{$('#warn').textContent='Alterações sem salvar. Exporte uma cópia antes de recarregar.';msg=''}render()}
function go(i){page=i;if(!i)date=today();month=date.slice(0,7);msg='';render();scrollTo(0,0)}
function openBox(t,h){dlg.innerHTML='<div class="line"><h2>'+t+'</h2><button class="plain" onclick="dlg.close()">Fechar</button></div>'+h;if(!dlg.open)dlg.showModal()}
const art=`<svg viewBox="0 0 160 110" aria-hidden="true"><circle cx="91" cy="51" r="37" fill="#f6cc8d"/><path d="M9 76Q36 34 85 66T155 72Q129 112 49 96Z" fill="#acc8ac"/><path d="M20 84Q70 89 106 63Q147 36 157 71Q123 118 20 84" fill="#6a9982"/><path d="M13 38Q22 28 31 37Q39 14 55 35Q64 30 70 40Z" fill="#fff" stroke="#e9e0cd"/>${[[40,65],[23,76],[121,50],[143,68],[63,82]].map(([x,y])=>'<g transform="translate('+x+' '+y+')"><path d="M0 0L-3 19" stroke="#365d49"/>'+Array.from({length:6},(_,i)=>'<ellipse cy="-5" rx="3" ry="5" fill="#fff8e6" transform="rotate('+60*i+')"/>').join('')+'<circle r="3.4" fill="#d98652"/></g>').join('')}</svg>`
const sleepUseLabels=['Não','Sim']
const fields=[['pain','Cefaleia',['Sem dor','Leve','Moderada','Intensa']],['sleep','Sono',['Péssimo','Ruim','Regular','Bom','Ótimo']],['mood','Humor',['Péssimo','Ruim','Regular','Bom','Ótimo']],['energy','Disposição',['Nula','Baixa','Média','Boa','Ótima']]]
function set(k,v){let d=db.days[date]??={};if(d[k]===v||v==='')delete d[k];else d[k]=v;if(!d.pain)delete d.mig;if(!Object.keys(d).length)delete db.days[date];save()}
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
${fields.map(([k,t,labels],i)=>`<section><b><span class="dot" style="background:${['#fae2d6','#e8e4f6','#f8e9c2','#dfede0'][i]};color:#445c52">${icon(i+4)}</span>${t}</b>${i===1?'<small> · última noite</small>':''}<div class="options">${labels.map((l,j)=>`<button aria-pressed="${d[k]===j}" onclick="set('${k}',${j})">${l}</button>`).join('')}</div>${i===1?`<label class="line" style="margin-bottom:0">Tempo dormido<input aria-label="Tempo dormido em horas e minutos" style="width:115px" placeholder="7h 30" value="${d.minutes==null?'':duration(d.minutes)}" onchange="hours(this)"></label><div style="margin-top:14px"><small>Usou hipnótico para dormir na última noite?</small><div class="options">${sleepUseLabels.map((l,j)=>`<button aria-pressed="${d.hyp===j}" onclick="set('hyp',${j})">${l}</button>`).join('')}<button aria-pressed="${d.hyp==null}" onclick="set('hyp','')">Não informar</button></div><small>Vale tanto antes quanto depois da meia-noite.</small></div>`:i===0&&d.pain?'<label><input type="checkbox" '+(d.mig?'checked':'')+' onchange="set(\'mig\',true)"> Foi enxaqueca</label>':''}</section>`).join('')}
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
function overview(){
let d=new Date(month+'-01T12:00'),n=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),days=Array.from({length:n},(_,i)=>month+'-'+pad(i+1)),med=db.med.filter(a=>a.date.startsWith(month)),rows=days.map(k=>db.days[k]||{}),used=days.filter(k=>db.days[k]||med.some(a=>a.date===k)),title=`<h1>${page===1?'Histórico':'Relatório mensal'}</h1><div class="line"><button onclick="shift(-1)">‹</button><b>${fmt(days[0],{month:'long',year:'numeric'})}</b><button onclick="shift(1)" ${month>=today().slice(0,7)?'disabled':''}>›</button></div><p>${used.length} de ${n} dias com algum registro</p>`
if(page===1)return title+`<section><div class="grid">${[...'DSTQQSS'].map(l=>'<small>'+l+'</small>').join('')}${'<span></span>'.repeat(d.getDay())}${days.map((k,i)=>`<button class="${db.days[k]?.pain?'pain':used.includes(k)?'past':''}" ${k>today()?'disabled':''} onclick="date='${k}';page=0;msg='';render();scrollTo(0,0)">${i+1}</button>`).join('')}</div><p>Verde · registro &nbsp; Pêssego · cefaleia</p>Toque no dia para consultar ou editar.</section><section><b>Tomadas</b>${med.sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)).map(a=>`<button class="wide row" onclick="date='${a.date}';page=0;render();edit(${db.med.indexOf(a)})">${a.date.slice(-2)} · ${a.time}　${esc(a.name||'Completar')} ${esc(a.dose)} ›</button>`).join('')||'<p>Nenhuma registrada</p>'}</section>`
let vals=k=>rows.map(r=>r[k]).filter(x=>x!=null),mins=vals('minutes'),stat=(t,a)=>`<div class="row"><span>${esc(t)}</span><b>${new Set(a.map(x=>x.date)).size} d · ${a.length}×</b></div>`
return title+`<section><h2>Cefaleia</h2><b>Dias com dor · ${vals('pain').filter(Boolean).length} de ${vals('pain').length} com avaliação</b><p>${vals('mig').length} dias marcados como enxaqueca</p>${fields[0][2].map((l,j)=>bar(l,vals('pain'),j)).join('')}</section><section><h2>Medicamentos</h2><small>Dias de uso · número de tomadas</small>${cats.map((t,j)=>stat(t,med.filter(a=>a.tags.includes(j)))).join('')}${stat('A completar',med.filter(a=>!a.name))}${stat('Total',med)}<p>Uma tomada pode pertencer a duas categorias. O total conta cada tomada uma vez, pela data do horário registrado.</p>${[...new Set(med.map(a=>a.name).filter(Boolean))].map(t=>stat(t,med.filter(a=>a.name===t))).join('')}</section>${fields.slice(1).map(([k,t,ls])=>`<section><h2>${t}</h2>${k==='sleep'&&mins.length?'Média de '+duration(Math.round(mins.reduce((a,b)=>a+b)/mins.length))+' em '+mins.length+' noites<br>':''}<small>${vals(k).length} avaliações</small>${ls.map((l,j)=>bar(l,vals(k),j)).join('')}</section>`).join('')}${appetiteReport(days)}${comparisonPanel(rows)}${contextReport(days)}<p>Campos em branco ficam fora das avaliações. Os totais refletem apenas o que você registrou.</p><button class="primary" onclick="print()">Imprimir ou salvar em PDF</button>`}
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
 return Object.entries(obj.days).every(([d,r])=>validDate(d)&&r&&typeof r==='object'&&!Array.isArray(r)&&Object.entries(r).every(([k,v])=> k==='appetite'?validAppetite(v):k==='period'?v===true:k==='context'?validFactors(v):k==='mig'?typeof v==='boolean':k==='minutes'?Number.isInteger(v)&&v>=0&&v<=1440:k==='hyp'?v===0||v===1:fields.some(([f,t,l])=>k===f&&Number.isInteger(v)&&v>=0&&v<l.length)))&&obj.fav.every(medOk)&&obj.med.every(a=>medOk(a)&&validDate(a.date)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time)&&(!('note'in a)||typeof a.note==='string'))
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

