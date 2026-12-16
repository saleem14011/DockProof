import {money,day,example,agreement,ensureNew,addInvoice,getInvoice,localReview,logReview,logEvent,draft} from './engine.js'
import {invoiceHeader,invoiceKeys,parseInvoices,freightRows,pdfFields} from './imports.js'
import {olistCSV} from './olist.js'

const $=s=>document.querySelector(s)
const main=$('#main'),modal=$('#modal'),busy=$('#busy')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const paths={
  down:'M6 9l6 6 6-6',arrow:'M4 12h16m-6-6 6 6-6 6',plus:'M5 12h14M12 5v14',
  check:'M4 12l5 5L20 6',clock:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M12 7v5l3 2',
  paper:'M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6m-6 4h6m-6 4h3',
  mail:'M3 5h18v14H3zM3 6l9 7 9-7',calc:'M5 2h14v20H5zM9 6h6M9 11h.5m5 0h.5M9 15h.5m5 0h.5M9 18h.5m5 0h.5',
  edit:'M4 20l4-1L21 6l-4-4L4 15zM14 5l4 4',close:'M6 6l12 12M6 18 18 6',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  spark:'M12 4c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9ZM4 2v4M2 4h4',
  pin:'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',copy:'M8 8h12v13H8zM4 16V3h12',
  replay:'M3 11a9 9 0 1 1 2 7M3 4v7h7',trace:'M9 5H4v14h5m6 0h5V5h-5M8 12h8'
}
const ic=k=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const btn=(action,icon,label,cls='')=>`<button type="button" data-do="${action}" class="btn ${cls}">${icon?ic(icon):''}${label}</button>`
const link=(action,label,k='trace')=>`<button class="link" type="button" data-do="${action}">${label} ${ic(k)}</button>`
const head=(k,label)=>`<div class="row"><span class="mark">${ic(k)}</span><h2>${label}</h2></div>`
const standalone=location.protocol==='file:'||document.documentElement.hasAttribute('data-standalone')
const storeKey='dockproof-practice-v1'
let data,id,result,enabled=true,pending=false,noticeTimer,volatile,temporary=false
const current=()=>getInvoice(data,id)
const live=()=>data?.mode==='Hindsight'
const page=()=>['memory','activity','review'].includes(location.hash.slice(1))?location.hash.slice(1):'freight'
function offline(action,v) {
  let cached
  try{cached=localStorage.getItem(storeKey)}catch{temporary=true}
  const d=JSON.parse(volatile||cached||'null')||example()
  let extra={}
  if(action==='restart'){
    if(cached)try{localStorage.setItem(storeKey+'-'+Date.now(),cached)}catch{}
    Object.assign(d,example())
  }
  if(action==='invoice'){
    extra.item=addInvoice(d,v)
    logEvent(d,'Invoice added',extra.item.id)
  }
  if(action==='learn'){
    const r=agreement(v)
    ensureNew(d,r)
    r.doc='local-'+Date.now()
    d.records.unshift(r)
    logEvent(d,'Agreement saved',r.ref+' · '+r.free+' min · '+r.vendor)
  }
  if(action==='review'||action==='draft'){
    const i=getInvoice(d,v.id),r=localReview(d,i.id,action==='draft'||v.enabled)
    if(action==='draft'){
      if(r.used?.doc!==v.doc)throw Error('Agreement changed. Refresh the invoice.')
      extra.text=draft(i,r)
      logEvent(d,'Template draft',i.id+' · prepared for review only')
    }else{extra.review=r;logReview(d,i,r)}
  }
  volatile=JSON.stringify(d)
  try{localStorage.setItem(storeKey,volatile)}catch{temporary=true}
  return {...d,ready:true,mode:'Practice',...extra}
}
async function call(action,args={}){
  if(standalone)return offline(action,args)
  const response=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(args)})
  const body=await response.json()
  if(!response.ok)throw Error(body.error||'Request failed.')
  return body
}
function toast(s){
  clearTimeout(noticeTimer)
  $('#toast').textContent=s
  noticeTimer=setTimeout(()=>$('#toast').textContent='',4200)
}
function show(title,html){
  modal.innerHTML=`<div class="between"><h2 id="modalTitle">${esc(title)}</h2><button type="button" class="x" data-do="close" aria-label="Close">${ic('close')}</button></div>${html}<div id="error" role="alert"></div>`
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
function feedback(message){
  if(modal.open)$('#error').innerHTML=`<p class="notice">${esc(message)}</p>`
  else show('Review paused',`<p class="bodytext">${esc(message)}</p><div class="buttons">${btn('retry','replay','Try again','primary')}</div>`)
}
async function run(task,message='Checking agreements…'){
  if(pending)return
  pending=true
  busy.textContent=message
  busy.hidden=false
  $('#desk').inert=true
  const form=modal.querySelector('form')
  if(form){form.inert=true;$('#error').textContent=message}
  try {await task()}catch(e){feedback(e.message)}
  finally{pending=false;busy.hidden=true;$('#desk').inert=false;if(form)form.inert=false}
}
function render(){
  $('footer span').textContent=page()==='freight'?'DockProof · Freight analysis in BRL · Local calculations':'DockProof · Synthetic examples or imported invoices · No payments or emails sent'
  const mode=live()?(data.ready?'Hindsight':'Set up Hindsight'):(temporary?'Practice · temporary':'Practice mode')
  $('#status').innerHTML=`<span class="led ${live()&&data.ready?'on':''}"></span>${mode} ${ic('down')}`
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+page()))
  if(page()==='freight')renderFreight()
  else if(!data.ready){
    main.innerHTML=`<div class="heading"><h1>Set up Hindsight</h1></div><section class="card stack"><h2>Start with three sample agreements</h2><p>DockProof will retain synthetic terms in <b>${esc(data.bank)}</b>. This uses Hindsight credits. Only use sample data for this demo.</p><div class="buttons">${btn('seed','layers','Load agreements','primary')}</div></section>`
  }else if(page()==='memory')renderMemory()
  else if(page()==='activity')renderActivity()
  else if(result)renderReview()
  else main.innerHTML=`<div class="card stack"><h2>Invoice review</h2><p>There is no current result. Retry to check the latest terms.</p><div class="row">${btn('retry','replay','Run review','primary')}</div></div>`
}
async function review(next=id,withMemory=enabled){
  const updated=await call('review',{id:next,enabled:withMemory})
  data=updated;id=next;enabled=withMemory;result=data.review
  render()
}
async function start(){
  data=await call('state')
  id=data.invoices[0].id
  result=null
  render()
  if(data.ready&&page()==='review')await review()
}
function renderReview(){
  const i=current(),r=result,u=r.used
  const wait=Math.min(r.free??0,i.wait)
  const mainLabel=r.blocked?'Evidence needs review':r.flag?'Potential overcharge':enabled&&u?'No discrepancy found':'Standard rate check'
  const note=r.blocked?esc(r.reason):`Billed <b>${money(i.billed)}</b> in waiting fees. ${u?'The agreement allows':'Standard terms allow'} <b>${money(r.allowed)}</b>.`
  const options=data.invoices.map(x=>`<option value="${esc(x.id)}" ${x.id===id?'selected':''}>${esc(x.id)}</option>`).join('')
  main.innerHTML=`<div class="heading"><div><h1>Invoice review</h1><p class="sub">Check truck waiting fees against carrier agreements.</p></div>
   <div class="buttons headtools"><div class="selectbox">${ic('paper')}<select aria-label="Select invoice" id="picker">${options}</select></div>${btn('upload','paper','Import CSV / PDF')}${btn('new','plus','New invoice','primary')}</div></div>
  <section class="hero"><img class="truck" src="truck.svg" alt="">
    <div class="summary"><div class="eyebrow">${ic('spark')}${mainLabel}</div>
    <div class="amount" aria-live="polite"><strong>${r.blocked?'On hold':money(r.flag)}</strong>
    ${r.blocked?'':`<span class="tag">${r.flag?(100*r.flag/i.billed).toLocaleString('en-IN',{maximumFractionDigits:1})+'% of waiting fee':u?'Terms match':'Standard terms'}</span>`}</div>
    <p>${note}</p>
    <div class="buttons">${r.blocked?btn('trace','trace','Check sources','light'):r.flag&&u?btn('draft','mail','Draft dispute','light'):!enabled?btn('toggle','layers','Use memory','light'):btn('learn','plus','Add agreement','light')}
    ${r.blocked?btn('retry','replay','Retry','glass'):btn('calc','calc','View calculation','glass')}</div></div>
  </section>
  <div class="columns">
   <section class="card"><div class="between cardhead">${head('paper','Invoice details')}<span class="muted">${day(i.date)}</span></div>
    <div class="vendor">${esc(i.vendor)}</div>
    <div class="meta">${ic('pin')}${esc(i.origin)} ${ic('arrow')} ${esc(i.site)}</div>
    <dl class="grid"><div><dt>Gate wait</dt><dd>${i.wait} min</dd></div><div><dt>Hourly rate</dt><dd>${money(i.rate)}</dd></div><div><dt>Fee billed</dt><dd>${money(i.billed)}</dd></div></dl>
    ${r.blocked?'<p class="notice">Check the evidence before calculating a fee.</p>':`<div class="scale"><div class="rail"><span class="free" style="width:${i.wait?100*wait/i.wait:0}%"></span><span class="bill" style="width:${i.wait?100*(i.wait-wait)/i.wait:0}%"></span></div>
    <div class="between legend"><span><i class="key free"></i>${wait} min free</span><span><i class="key bill"></i>${r.minutes} min billable</span></div></div>`}
   </section>
   <section class="card memory">
    <div class="between cardhead">${head('layers','Agent memory')}<div class="row"><small>${enabled?'On':'Off'}</small><button class="switch" role="switch" aria-label="Use memory" aria-checked="${enabled}" data-do="toggle"></button></div></div>
    ${u?`<div class="evidence"><div class="between"><strong class="row">${ic('mail')}${esc(u.kind)}</strong><small>${day(u.date)}</small></div>
    <blockquote>“${esc(u.note)}”</blockquote><div class="meta">${ic('check')} ${esc(u.ref)} &nbsp; · &nbsp; ${u.free} min free</div></div>`:
      `<div class="evidence plain"><h3>${!enabled?'Memory is off':r.blocked?'No automatic decision':'No matching term'}</h3><p class="bodytext spaced">${esc(r.reason)}</p></div>`}
    <div class="between bottom">${link('learn','Add agreement','plus')}${enabled?link('trace','View evidence'):link('toggle','Use memory')}</div>
   </section>
  </div>`
  $('#picker').onchange=e=>{
    const v=e.target.value
    e.target.value=id
    run(()=>review(v))
  }
}
function renderMemory(){
  main.innerHTML=`<div class="heading"><div><h1>Memory bank</h1><p class="sub">${data.records.length} operator-confirmed sources · ${live()?'Local evidence register for '+esc(data.bank):'Local practice data'}</p></div>${btn('learn','plus','Add agreement','primary')}</div>
  <div class="stack">${[...data.records].sort((a,b)=>b.date.localeCompare(a.date)).map(x=>`<section class="card"><div class="between"><h2>${esc(x.vendor)} · ${esc(x.site)}</h2><span class="chip">${x.free} min free</span></div><blockquote>“${esc(x.note)}”</blockquote><div class="meta">${esc(x.kind)} · ${esc(x.ref)} · Effective ${day(x.date)}</div></section>`).join('')}</div>`
}
function renderActivity(){
  main.innerHTML=`<div class="heading"><div><h1>Activity</h1><p class="sub">Last 100 actions in this workspace · Local device time</p></div>${btn('export','download','Export JSON')}</div>
  <div class="stack">${data.history.map(h=>`<div class="card"><div class="between"><strong>${esc(h.action)}</strong><small>${esc(new Date(h.at).toLocaleString('en-IN'))}</small></div><p class="bodytext">${esc(h.detail)}</p></div>`).join('')||'<p>No recent reviews.</p>'}</div>`
}
function line(name,value,total=false){
  return `<div class="between ${total?'total':''}"><span>${esc(name)}</span><strong>${esc(value)}</strong></div>`
}
function calc(){
  const i=current(),r=result
  show('Waiting fee calculation',`<p class="bodytext">${esc(i.id)} · ${esc(i.vendor)} · ${day(i.date)}</p>
  <div class="calc">${line('Standard free time',i.standard+' min')}${line('Applied free time',r.free+' min')}${line('Billable wait',i.wait+' − '+Math.min(i.wait,r.free)+' = '+r.minutes+' min')}
  ${line('Allowed fee',r.minutes+' ÷ 60 × '+money(i.rate)+' = '+money(r.allowed))}${line('Billed fee',money(i.billed))}${line('Flagged under standard terms',money(r.standard.flag))}${line('Flagged now',money(r.flag),true)}</div>
  <p class="muted">${esc(r.reason)} Charges are prorated by the minute and rounded to the nearest paise. Only positive differences are flagged.</p>
  <div class="buttons">${btn('report','download','Save review')}${btn('toggle','layers',enabled?'Without memory':'Use memory','primary')}</div>`)
}
function trace(){
  const r=result
  show('Evidence trail',`<p class="bodytext">${esc(r.reason)}</p><div class="stack">
  ${r.hits.map(hit=>{
    const a=data.records.find(x=>x.doc===hit.doc)
    const active=a.doc===r.used?.doc
    return `<div class="evidence"><div class="between"><strong>${esc(a.ref)}</strong><span class="chip ${active?'green':''}">${active?'Applied':a.date>current().date?'Future term':r.blocked?'Check source':'Older term'}</span></div>
    <p class="bodytext">${esc(hit.text)}</p><div class="meta">${day(a.date)} · ${a.free} min free</div>${hit.id?`<small>Fact ID · ${esc(hit.id)}</small>`:''}</div>`
  }).join('')||'<div class="evidence">No matching facts returned.</div>'}
  <div class="trace">${live()?esc('Hindsight Recall · '+r.bank+'\n'+r.query+'\n'+r.count+' facts returned · '+r.hits.length+' linked sources'):'Practice mode · local carrier and hub lookup.\nNo Hindsight request was made.'}</div>
  <p class="muted">A source must match this carrier and destination and be effective by the delivery date. The latest confirmed terms take priority.</p></div>`)
}


function field(label,name,value,type='text',attrs='maxlength="70"'){
  return `<label>${label}<input name="${name}" value="${esc(value)}" type="${type}" ${attrs} required></label>`
}
const mins=(label,name,val)=>field(label,name,val,'number','min="0" max="4320" step="1"')
function entry(learn){
  const i=current()
  const ref='REV-'+String(data.records.length+1).padStart(3,'0')
  const sampleNote='From '+day(i.date)+', '+i.vendor+' grants 180 free minutes on every delivery to '+i.site+'.'
  show(learn?'Add agreement':'New invoice',`<p class="bodytext">${learn?'Confirm a dated carrier term. It applies to all deliveries at this hub until a newer agreement takes effect.':'Enter the waiting fee line only. The hourly rate is prorated to the minute.'} ${live()?'Use synthetic data only. Hindsight processes the review.':''}</p>
  <form id="entry" data-kind="${learn?'learn':'invoice'}"><div class="form">
  ${learn?'':field('Invoice number','id','','text','maxlength="32" placeholder="DF-2051"')+field('Origin','origin',i.origin)}
  ${field('Carrier','vendor',i.vendor)}${field('Receiving hub','site',i.site)}
  ${field(learn?'Effective from':'Delivery date','date',i.date,'date','min="2000-01-01" max="2099-12-31"')}
  ${learn?`${mins('Free minutes','free',180)}<label>Source type<select name="kind"><option>Contract addendum</option><option>Carrier email</option><option>Agreement</option><option>Settlement</option></select></label>
    ${field('Source reference','ref',ref,'text','maxlength="46"')}
    <label class="wide">Source excerpt<textarea name="note" rows="3" maxlength="500" required>${esc(sampleNote)}</textarea></label>
    ${live()?'<div class="wide"><button type="button" class="link" data-do="interpret">Read terms with Hindsight</button><div id="suggestion" class="muted" role="status"></div></div>':''}
    <label class="wide row"><input type="checkbox" required name="confirmed">I checked that the excerpt, date and minutes agree. This is a continuing term.</label>`:
    mins('Gate wait (min)','wait',i.wait)+mins('Standard free minutes','standard',i.standard)+field('Rate per hour (₹)','rate',i.rate/100,'number','min="0.01" max="1000000" step="0.01"')+
    field('Waiting fee billed (₹)','billed',i.billed/100,'number','min="0" max="100000000" step="0.01"')}
  </div><div class="buttons">${btn('close','','Cancel')}<button class="btn primary" type="submit">${learn?'Save & review':'Check invoice'}</button></div></form>`)
  if(learn){
    const f=$('#entry'),el=f.elements
    let changed=false
    el.note.oninput=()=>{changed=true}
    f.oninput=event=>{
      if(event.target.name!=='confirmed')el.confirmed.checked=false
      if(event.target.name!=='confirmed'&&$('#suggestion'))$('#suggestion').textContent=''
      if(!changed&&el.date.value)el.note.value='From '+day(el.date.value)+', '+el.vendor.value+' grants '+el.free.value+' free minutes on every delivery to '+el.site.value+'.'
    }
  }
}
modal.addEventListener('submit',e=>{
  e.preventDefault()
  const form=e.target,v=Object.fromEntries(new FormData(form)),kind=form.dataset.kind
  for(const key of ['free','wait','standard'])if(key in v)v[key]=Number(v[key])
  for(const key of ['billed','rate'])if(key in v)v[key]=Math.round(Number(v[key])*100)
  run(async()=>{
    data=await call(kind,v)
    if(data.item)id=data.item.id
    result=null;modal.close()
    if(page()!=='review')location.hash='review'
    render()
    await review(id,true)
    toast(kind==='learn'?'Agreement retained. Invoice rechecked.':'Invoice reviewed.')
  },kind==='learn'&&live()?'Retaining and recalling with Hindsight…':'Saving and checking terms…')
})
function openDraft(text,ai){
  show('Draft dispute',`<p class="bodytext">${ai?'Hindsight Reflect wrote the request. The amounts come from the calculator.':'Template from confirmed terms.'} Check the wording before use. No email will be sent.</p>
  <textarea rows="11" id="draft" aria-label="Dispute email">${esc(text)}</textarea>
  <div class="buttons">${live()?btn(ai?'template':'draft','spark',ai?'Template':'AI wording'):''}${btn('saveDraft','download','Save TXT')}${btn('copy','copy','Copy','primary')}</div>`)
}
function download(name,body){
  const url=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}))
  const a=document.createElement('a');a.href=url;a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function setup(){
  show(live()?'Hindsight connection':'Practice mode',live()?`<p class="bodytext">Bank <code>${esc(data.bank)}</code>. This workspace uses Hindsight Retain, Recall and Reflect. Use sample data only. Switching memory off skips retrieval for that review.</p>`:
   `<p class="bodytext">This is a local rehearsal. No Hindsight service or AI model is running here. ${temporary?'This tab cannot persist changes.':'Changes are saved locally.'}</p>
   <p class="bodytext">For the live demo, run <b>Connect-Hindsight.cmd</b> from the extracted project folder. Enter your private key there, then load the sample agreements in the new browser tab.</p>
   <p><a href="https://ui.hindsight.ai/" target="_blank" rel="noreferrer">Open Hindsight Cloud ↗</a></p><div class="buttons">${btn('reset','replay','New practice session')}</div>`)
}
function guide(){
  show('60-second walkthrough',`<ol class="bodytext"><li>Choose <b>DF-2048</b>. Turn agent memory off. A 180-minute wait less 60 free minutes matches the ₹6,000 bill.</li><li>Turn memory on. Open <b>View evidence</b> to see why a December agreement moves ₹3,000 into dispute.</li><li>Choose <b>Add agreement</b>. Confirm the sample 180-minute term and save. Now the full ₹6,000 is flagged.</li><li>Switch to <b>DF-2049</b> to see it remembered. Try <b>SK-1182</b> to show the carrier boundary.</li><li>Return to DF-2049 and draft the dispute for a person to review.</li></ol><p class="muted">Start with a fresh bank for the original numbers. ${live()?'The live bank retains your changes.':'The practice workspace is separate from Hindsight.'}</p><div class="buttons">${btn('setup','layers',live()?'Hindsight':'Practice settings')}${btn('close','check','Got it','primary')}</div>`)
}
const actions={
  close:()=>modal.close(),setup,guide,calc,trace,record:recordVideo,
  interpret:()=>run(async()=>{
    const f=$('#entry'),el=f.elements
    const s=await call('interpret',{vendor:el.vendor.value,site:el.site.value,note:el.note.value})
    if(!modal.open||f!==$('#entry'))return
    el.note.oninput()
    el.free.value=s.free
    el.date.value=s.date
    el.confirmed.checked=false
    $('#error').textContent=''
    $('#suggestion').textContent='Proposed '+s.free+' minutes from '+s.date+'. '+s.why+' Verify before saving.'
  },'Hindsight is reading the excerpt…'),
  new:()=>entry(false),learn:()=>entry(true),
  toggle:()=>{modal.close();run(()=>review(id,!enabled),enabled?'Checking standard terms…':'Recalling evidence…')},
  retry:()=>{modal.close();run(()=>data?.ready?review():start())},
  seed:()=>run(async()=>{data=await call('seed');render();await review()},'Retaining three agreements in Hindsight…'),
  template:()=>openDraft(draft(current(),result),false),
  draft:()=>run(async()=>{
    try{
      const d=await call('draft',{id,doc:result.used.doc})
      data.history=d.history
      openDraft(d.text,live())
    }catch(e){
      show('Draft unavailable',`<p class="bodytext">${esc(e.message)}</p><div class="buttons">${e.message.includes('Reflect')||e.message.includes('wording')||e.message.includes('/reflect')?btn('template','mail','Verified template'):''}${btn('retry','replay','Recheck invoice','primary')}</div>`)
    }
  },live()?'Checking evidence and drafting with Reflect…':'Preparing the dispute…'),
  copy:async()=>{
    const area=$('#draft')
    try{await navigator.clipboard.writeText(area.value);$('#error').textContent='Copied to clipboard.'}
    catch{area.focus();area.select();$('#error').textContent='Text selected. Press Ctrl+C to copy.'}
  },
  saveDraft:()=>download('DockProof-dispute.txt',$('#draft').value),
  report:()=>download('DockProof-review.json',JSON.stringify({mode:data.mode,invoice:current(),result,currency:'INR',moneyUnit:'paise'},null,2)),
  export:()=>download('DockProof-history.json',JSON.stringify(data.history,null,2)),
  reset:()=>show('Start a new practice session?',`<p>Start again with the sample invoices and original agreements. This replaces the current practice view.</p><div class="buttons">${btn('close','','Cancel')}${btn('restart','replay','Start again','primary')}</div>`),
  restart:()=>{modal.close();run(async()=>{await call('restart');enabled=true;location.hash='review';await start()})}
}
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-do]')?.dataset.do
  if(a&&(!pending||a==='close'))actions[a]?.()
})
window.addEventListener('hashchange',()=>{if(!data)return; if(page()==='review'&&data.ready&&!result&&!pending)run(()=>review());else render()})
run(start,'Loading freight data…')



// Capture only starts after the user selects a tab in the browser's own chooser.
let capture=null
async function recordVideo(){
  if(capture){if(capture.state==='recording')capture.stop();return}
  if(!navigator.mediaDevices?.getDisplayMedia||!window.MediaRecorder){
    feedback('Open the local app in desktop Chrome or Edge, or use an external screen recorder.')
    return
  }
  let source,voice
  const stop=()=>{for(const media of [source,voice])media?.getTracks().forEach(track=>track.stop())}
  try{
    const wantsVoice=$('#voice')?.checked
    source=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser'},audio:false,preferCurrentTab:true})
    if(wantsVoice)voice=await navigator.mediaDevices.getUserMedia({audio:true})
    const stream=new MediaStream([...source.getVideoTracks(),...(voice?.getAudioTracks()||[])])
    const mime=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
    const rec=new MediaRecorder(stream,mime?{mimeType:mime}:{}),chunks=[]
    capture=rec
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
    const button=document.createElement('button')
    button.className='recording'
    button.textContent='●  Stop & save video'
    button.dataset.do='record'
    rec.onstop=()=>{
      stop();capture=null;button.remove()
      if(!chunks.length){feedback('Recording was empty. Please retry.');return}
      const ext=rec.mimeType.includes('mp4')?'mp4':'webm'
      const url=URL.createObjectURL(new Blob(chunks,{type:rec.mimeType}))
      show('Your recording',`<p class="bodytext">Preview this recording before sharing. It stays on your device until you share it.</p><video controls src="${url}" style="width:100%"></video><div class="buttons"><a class="btn primary" href="${url}" download="DockProof-demo.${ext}">Save video</a></div>`)
      modal.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true})
    }
    source.getVideoTracks()[0].onended=()=>{if(rec.state==='recording')rec.stop()}
    rec.start(1000);modal.close();document.body.append(button)
  }catch{
    capture=null;stop()
    feedback('Recording did not start. Choose the DockProof tab and allow the microphone only if you need narration.')
  }
}
function recordSettings(){
  show('Record a demo',`<p class="bodytext">Choose only the <b>DockProof tab</b> in the browser prompt. Keep API keys, billing and private information out of the recording. Use synthetic data.</p>
  <p class="notice">${live()?'You are using Hindsight. Check that evidence appears before you record.':'This is a practice recording. Use the connected Hindsight version for the official demo.'}</p>
  <label class="row"><input type="checkbox" id="voice">Include microphone narration</label>
  <div class="buttons">${btn('close','','Cancel')}${btn('record','','Choose tab','primary')}</div>`)
}
actions.video=recordSettings



let imported=[],importLabel=''
function uploadPanel(){
  show('Import invoice',`<p class="bodytext">Choose an invoice CSV or a one-page PDF with selectable text. Check the fields before saving. Use INR amounts.</p>
  <label class="drop">Choose CSV or PDF · up to 5 MB
  <input id="invoiceFile" type="file" accept=".csv,.pdf,text/csv,application/pdf"></label>
  <p class="muted">Files are parsed locally. In connected mode the review sends carrier, receiving hub and date to Hindsight. Use desensitized test invoices.</p>
  ${imported.length?`<div class="evidence"><strong>${esc(importLabel)}</strong><p>${imported.length} invoice(s) available in this tab.</p>${link('rows','Choose invoice')}</div>`:''}
  <div class="buttons">${btn('csvTemplate','download','CSV template')}${btn('new','plus','Manual entry')}</div>`)
  $('#invoiceFile').onchange=async e=>{
    const file=e.target.files[0]
    if(!file)return
    const input=e.target
    input.disabled=true
    $('#error').textContent='Reading locally…'
    try{
      if(!file.size||file.size>5*1024*1024)throw Error('Use a non-empty file up to 5 MB.')
      let rows
      if(/\.csv$/i.test(file.name))rows=parseInvoices(await file.text())
      else if(/\.pdf$/i.test(file.name))rows=[await pdfFields(new Uint8Array(await file.arrayBuffer()))]
      else throw Error('Select a .pdf or .csv file.')
      if(!modal.open||!input.isConnected)return
      imported=rows;importLabel=file.name
      if(rows.length===1)previewInvoice(rows[0])
      else chooseRows()
    }catch(e){
      if(input.isConnected)feedback(e.name==='PasswordException'?'This PDF is locked. Use an unlocked copy.':e.message)
    }finally{input.disabled=false;input.value=''}
  }
}
function chooseRows(){
  show('Choose an invoice',`<p class="bodytext">${esc(importLabel)} · Review one invoice at a time. Reopen Import to choose the next row.</p>
  <div class="stack">${imported.map((r,n)=>`<button class="evidence between pick" type="button" data-row="${n}"><span><strong>${esc(r.id||'Missing ID')}</strong><br>${esc(r.vendor)} · ${esc(r.site)}</span><span>${data.invoices.some(i=>i.id.toLowerCase()===(r.id||'').toLowerCase())?'Already saved':esc('₹'+r.billed)}</span></button>`).join('')}</div>`)
  modal.querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>previewInvoice(imported[Number(b.dataset.row)]))
}
function previewInvoice(r){
  entry(false)
  const f=$('#entry')
  $('#modalTitle').textContent='Check imported invoice'
  let count=0
  for(const key of invoiceKeys){
    const field=f.elements[key]
    let value=r[key]??''
    if(key==='rate'||key==='billed'){
      if(/^(?:₹|INR)?\s*(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/i.test(value))value=value.replace(/[^\d.]/g,'')
      else value=''
    }
    if(['standard','wait'].includes(key)&&!/^\d+$/.test(value))value=''
    field.value=value
    if(field.value&&field.validity.valid)count++
  }
  modal.querySelector('p').textContent=importLabel+' · '+count+'/9 fields filled. Verify against the original and complete missing values. No record has been saved yet.'
  f.querySelector('.buttons').insertAdjacentHTML('beforebegin',`<label class="row spaced"><input type="checkbox" required>I verified these amounts, minutes and date. ${live()?'Review will use Hindsight.':''}</label>`)
}
actions.upload=uploadPanel
actions.rows=chooseRows
actions.csvTemplate=()=>download('DockProof-template.csv',invoiceHeader+'\nDF-4021,Deccan Freight,Pune,Hyderabad DC,2026-12-10,180,60,3000,6000\n')

const brl=v=>'R$ '+(v/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
let sampleRows,customRows,cutoff=50,onlyHigh=false
function renderFreight(){
  sampleRows??=freightRows(olistCSV)
  const rows=customRows||sampleRows
  const total=field=>rows.reduce((s,r)=>s+r[field],0)
  main.innerHTML=`<div class="heading"><div><h1>Freight analysis</h1><p class="sub">${customRows?'Imported order items · This tab only':'Historical freight charges · Brazil'} · Brazilian reais</p></div>
  <div class="buttons">${customRows?btn('restoreSample','replay','Original data'):btn('sample','download','Export CSV')}
  <label class="btn primary">Import freight CSV<input id="olistFile" type="file" accept=".csv" hidden></label></div></div>
  <section class="card">
    <div class="between cardhead">${head('layers','Freight as a share of item price')}<span class="chip">BRL</span></div>
    <dl class="grid kggrid"><div><dt>Items / orders</dt><dd>${rows.length} / ${new Set(rows.map(r=>r.ref)).size}</dd></div><div><dt>Item value</dt><dd>${brl(total('price'))}</dd></div><div><dt>Freight total</dt><dd>${brl(total('freight'))}</dd></div><div><dt>Items to review</dt><dd id="highCount"></dd></div></dl>
    <div class="between filters"><label>Review at <b id="pct"></b> or more<input type="range" min="0" max="100" step="5" value="${cutoff}" id="threshold"></label>
    <label class="row"><input type="checkbox" id="highOnly" ${onlyHigh?'checked':''}>Show review items only</label></div>
    <p class="bodytext">A high freight share is a reason to check the shipping cost. It does not prove overbilling. This dataset contains no gate times or waiting-fee agreements.</p>
  </section>
  <section class="card spaced">
  <div class="between"><h2>Order items</h2><small id="showing"></small></div>
  <div class="scrollTable"><table><thead><tr><th>Order / item</th><th>Shipping deadline</th><th>Item price</th><th>Freight</th><th>Freight share</th><th>Review</th></tr></thead><tbody id="items"></tbody></table></div>
  <details class="muted spaced"><summary>Data sources and license</summary><p>${customRows?'Your file is being analyzed locally. ':''}Sample from <a target="_blank" rel="noreferrer" href="https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce?select=olist_order_items_dataset.csv">Olist and contributors</a> · <a target="_blank" rel="noreferrer" href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>. First 50 preview rows. IDs shortened, fields selected, dates simplified and ratios calculated. Sorted by freight share.</p></details>
  </section>`
  const update=()=>{
    const high=r=>r.freight*100>=r.price*cutoff
    const flagged=rows.filter(high)
    $('#highCount').textContent=flagged.length.toLocaleString()
    $('#pct').textContent=cutoff+'%'
    const shown=onlyHigh?flagged:rows
    $('#showing').textContent='Showing '+Math.min(shown.length,100)+' of '+shown.length
    $('#items').innerHTML=shown.slice(0,100).map(r=>{
      const share=(100*r.freight/r.price)
      return `<tr><td>${esc(r.ref.slice(0,8))} / ${esc(r.item)}</td><td>${esc(r.date)}</td><td>${brl(r.price)}</td><td>${brl(r.freight)}</td><td><span class="micro"><i style="width:${Math.min(100,share)}%"></i></span>${share.toFixed(1)}%</td><td>${high(r)?'<span class="chip warning">Check</span>':'—'}</td></tr>`
    }).join('')||'<tr><td colspan="6">No rows meet this threshold.</td></tr>'
  }
  $('#threshold').oninput=e=>{cutoff=Number(e.target.value);update()}
  $('#highOnly').onchange=e=>{onlyHigh=e.target.checked;update()}
  $('#olistFile').onchange=async e=>{
    const f=e.target.files[0]
    if(!f)return
    try{
      if(f.size>28*1024*1024)throw Error('Choose a freight CSV under 28 MB.')
      customRows=freightRows(await f.text())
      if(page()==='freight')renderFreight()
    }catch(err){show('Check the freight CSV',`<p>${esc(err.message)}</p>`)}
  }
  update()
}
actions.sample=()=>download('freight-items.csv',olistCSV)
actions.restoreSample=()=>{customRows=null;renderFreight()}



// Theme choice stays on this device. Motion uses the OS accessibility preference.
function setTheme(mode){
  document.documentElement?.setAttribute('data-theme',mode)
  const toggle=document.querySelector('.theme-control')
  if(toggle)toggle.textContent=mode==='light'?'Night mode':'Day mode'
  try{localStorage.setItem('dockproof-theme',mode)}catch{}
}
actions.theme=()=>{
  const mode=document.documentElement?.getAttribute('data-theme')==='light'?'dark':'light'
  setTheme(mode)
}
try{setTheme(localStorage.getItem('dockproof-theme')||'dark')}catch{}
