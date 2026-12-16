/* No remote calls or probabilistic arithmetic in this module. All money is paise. */
export const money = value => '₹' + (value / 100).toLocaleString('en-IN', {
  maximumFractionDigits: 2, minimumFractionDigits: value % 100 ? 2 : 0
})
export const day = value => new Date(value+'T00:00:00Z').toLocaleDateString('en-GB',
  {year:'numeric',month:'short',day:'numeric',timeZone:'UTC'})
export const norm = s => s.trim().toLowerCase().replace(/\s+/g,' ')
export const scope = o => JSON.stringify([norm(o.vendor),norm(o.site)])
const same = (a,b) => scope(a)===scope(b)
const refs = new Set(['Agreement','Carrier email','Contract addendum','Settlement'])
function checked(value, label, max=70) {
  if(typeof value!=='string'||!value.trim()||value.length>max||/[\u0000-\u001f]/.test(value))
    throw Error('Check '+label+' (1–'+max+' characters, one line).')
  return value.trim().replace(/\s+/g,' ')
}
function integer(v,max,min=0) {
  if(!Number.isSafeInteger(v)||v<min||v>max) throw Error('Use valid minutes and amounts within the form limits.')
  return v
}
function date(d) {
  if(typeof d!=='string'||!/^20\d\d-\d\d-\d\d$/.test(d)||!Number.isFinite(Date.parse(d))||
     new Date(d).toISOString().slice(0,10)!==d) throw Error('Choose a real date between 2000 and 2099.')
  return d
}
function fields(r) {
  return {vendor:checked(r.vendor,'carrier'),site:checked(r.site,'receiving hub'),date:date(r.date)}
}
export function invoice(r) {
  return {...fields(r),id:checked(r.id,'invoice reference',32),origin:checked(r.origin,'origin'),
    wait:integer(r.wait,4320),rate:integer(r.rate,100000000,1),billed:integer(r.billed,10000000000),
    standard:integer(r.standard,4320)}
}
export function agreement(r) {
  if(!refs.has(r.kind)) throw Error('Choose an evidence type.')
  return {...fields(r),ref:checked(r.ref,'source reference',46),kind:r.kind,
    free:integer(r.free,4320),note:checked(typeof r.note==='string'?r.note.replace(/[\r\n\t]+/g,' '):r.note,'source excerpt',500)}
}
export function example(){
  const base={vendor:'Deccan Freight',site:'Hyderabad DC',origin:'Chennai',wait:180,
    standard:60,rate:300000,billed:600000}
  return { invoices:[
    invoice({...base,id:'DF-2048',date:'2026-12-16'}),
    invoice({...base,id:'DF-2049',date:'2026-12-17',origin:'Pune'}),
    invoice({...base,id:'SK-1182',vendor:'Skyline Cargo',date:'2026-12-16'}),
    invoice({...base,id:'DF-1980',date:'2026-11-19'}),
    invoice({...base,id:'DF-2050',site:'Bengaluru DC',date:'2026-12-16'})
  ], records:[
    {...agreement({...base,ref:'DF-ADD-07',kind:'Carrier email',date:'2026-12-01',free:120,
      note:'From 1 December, the first two hours at Hyderabad DC are free on every Deccan Freight delivery.'}),doc:'dp-deccan-120-v1'},
    {...agreement({...base,ref:'DF-ADD-04',kind:'Agreement',date:'2026-11-01',free:60,
      note:'Deccan Freight includes one free hour at Hyderabad DC for deliveries from 1 November.'}),doc:'dp-deccan-60-v1'},
    {...agreement({...base,ref:'BLR-22',kind:'Contract addendum',site:'Bengaluru DC',date:'2026-12-01',free:90,
      note:'Bengaluru DC receives 90 minutes free per Deccan Freight delivery starting on 1 December.'}),doc:'dp-bengaluru-90-v1'}
  ],history:[]}
}
export function ensureNew(data,record){
  if(data.records.some(r=>norm(r.ref)===norm(record.ref)))throw Error('This source reference already exists. Use a new reference for a new agreement.')
}
export function addInvoice(data,r){
  const item=invoice(r)
  if(data.invoices.some(i=>norm(i.id)===norm(item.id)))throw Error('That invoice reference is in use.')
  data.invoices.unshift(item)
  return item
}
export function getInvoice(data,id){
  const i=data.invoices.find(i=>i.id===id)
  if(!i) throw Error('Invoice not found. Reload the desk.')
  return i
}
export function allowance(i,free){
  const minutes=Math.max(0,i.wait-free)
  const allowed=Math.round(minutes*i.rate/60)
  const flag=Math.max(0,i.billed-allowed)
  return {minutes,allowed,flag,free,uncontested:i.billed-flag}
}
// The local register is an evidence allow-list. A live result must also be retrieved.
// Missing the newest effective document is a reason to abstain, never to use a stale one.
export function decide(i,records,hits,enabled=true){
  const standard=allowance(i,i.standard)
  const out={standard,enabled,hits:enabled?hits:[],used:null,reason:'',blocked:false}
  if(!enabled) return {...out,...standard,reason:'Using only the standard allowance printed on the invoice.'}
  const applicable=records.filter(r=>same(i,r)&&r.date<=i.date).sort((a,b)=>b.date.localeCompare(a.date))
  if(!applicable.length) return {...out,...standard,reason:'No confirmed agreement for this carrier, hub and date. Standard terms only. Verify before approval.'}
  const newest=applicable.filter(r=>r.date===applicable[0].date)
  if(new Set(newest.map(r=>r.free)).size>1) return {...out,blocked:true,reason:'Two sources disagree on the same effective date. Ask the carrier for a dated amendment before proceeding.'}
  const used=newest.find(r=>hits.some(h=>h.doc===r.doc))
  if(!used)return {...out,blocked:true,reason:'The latest confirmed source was not recalled. Retry retrieval or verify the agreement manually.'}
  return {...out,...allowance(i,used.free),used,reason:'The latest matching agreement grants '+used.free+' free minutes at '+i.site+'.'}
}
export function localReview(data,id,enabled){
  const i=getInvoice(data,id)
  const hits=data.records.filter(r=>same(i,r)).map(r=>({doc:r.doc,text:r.note}))
  return decide(i,data.records,hits,enabled)
}
export function logEvent(data,action,detail){
  data.history.unshift({at:new Date().toISOString(),action,detail})
  data.history=data.history.slice(0,100)
}
export function logReview(data,i,r){
  logEvent(data,r.enabled?'Memory review':'Standard review',i.id+' · '+(r.blocked?'Manual check':money(r.flag)+' flagged')+' · '+(r.used?.ref||'No source applied'))
}
export function draft(i,r,request='Could you check the gate log and share a revised invoice or a credit note?'){
  if(!r.used||!r.flag||r.blocked) throw Error('A matching source and a positive difference are required.')
  return ['Subject: Waiting fee review for '+i.id,'Hello '+i.vendor+' team,',
    'We reviewed the '+money(i.billed)+' waiting fee for the '+day(i.date)+' delivery to '+i.site+'. Under '+r.used.ref+' (effective '+day(r.used.date)+'), the first '+r.free+' minutes are free.',
    'The recorded wait was '+i.wait+' minutes. That leaves '+r.minutes+' billable minutes at '+money(i.rate)+' per hour, or '+money(r.allowed)+'. The difference is '+money(r.flag)+'.',
    request,'Thank you,\nFreight accounts team'].join('\n\n')
}
