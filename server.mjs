import http from 'node:http'
import {readFileSync,writeFileSync,existsSync,renameSync,mkdirSync} from 'node:fs'
import {randomUUID,createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import {Hindsight} from './hindsight.mjs'
import {example,agreement,ensureNew,addInvoice,getInvoice,localReview,logReview,logEvent,draft} from './public/engine.js'

const root=path.dirname(fileURLToPath(import.meta.url))
const env=path.join(root,'.env')
if(existsSync(env))process.loadEnvFile(env)
const {HINDSIGHT_API_KEY:key,HINDSIGHT_BASE_URL:base,HINDSIGHT_BANK_ID:bank}=process.env
const live=key||process.env.HINDSIGHT_SELF_HOSTED==='1'
const hs=live?new Hindsight({key,base,bank}):null
if(hs&&!key&&!base)throw Error('Set the local Hindsight URL first.')
const port=Number(process.env.PORT||4173)
const store=path.resolve(process.env.DOCKPROOF_DATA||path.join(root,'.data'))
mkdirSync(store,{recursive:true})
const identity=hs?createHash('sha256').update(hs.base).digest('hex').slice(0,20):'practice'
const file=path.join(store,identity+'.json')
const read=()=>existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{...example(),ready:!hs}
const save=data=>{
  writeFileSync(file+'.tmp',JSON.stringify(data,null,2),{mode:0o600})
  renameSync(file+'.tmp',file)
}
const describe=d=>({...d,mode:hs?'Hindsight':'Practice',bank:hs?.bank})
async function api(route,args){
  const d=read()
  if(route==='state')return describe(d)
  if(route==='seed'&&hs&&!d.ready){
    await hs.retain(d.records)
    d.ready=true
    logEvent(d,'Retain confirmed','Hindsight accepted the three sample agreements.')
    save(d)
    return describe(d)
  }
  if(!d.ready)throw Error('Load the sample agreements into Hindsight first.')
  if(route==='interpret'&&hs){
    const v=agreement({...args,ref:'draft',kind:'Carrier email',free:0,date:'2026-01-01'})
    return hs.interpret(v.vendor,v.site,v.note)
  }
  let result={}
  if(route==='review'||route==='draft'){
    const i=getInvoice(d,args.id)
    const enabled=route==='draft'||args.enabled!==false
    const r=hs?await hs.review(i,d.records,enabled):localReview(d,args.id,enabled)
    if(route==='draft'){
      if(r.used?.doc!==args.doc)throw Error('Evidence changed. Run a fresh review first.')
      result.text=hs?await hs.write(i,r):draft(i,r)
      logEvent(d,hs?'Reflect draft':'Template draft',i.id+' · prepared for review only')
    }else{
      result.review=r
      logReview(d,i,r)
    }
  }else if(route==='invoice'){
    result.item=addInvoice(d,args)
    logEvent(d,'Invoice added',result.item.id)
  }else if(route==='learn'){
    const r=agreement(args)
    ensureNew(d,r)
    r.doc='dp-'+createHash('sha256').update(JSON.stringify(r)).digest('hex').slice(0,24)
    if(hs)await hs.retain([r])
    d.records.unshift(r)
    logEvent(d,hs?'Retain confirmed':'Agreement saved',r.ref+' · '+r.free+' min · '+r.vendor)
  }else if(route==='restart'&&!hs){
    // Keep practice work on disk, outside the repo, before starting a new exercise.
    if(existsSync(file))renameSync(file,path.join(store,'practice-'+randomUUID()+'.json'))
    return describe(read())
  }else throw Error('Unknown action.')
  save(d)
  return {...describe(d),...result}
}
const files={'/':'index.html','/index.html':'index.html','/app.js':'app.js','/engine.js':'engine.js',
  '/styles.css':'styles.css','/polish.css':'polish.css','/truck.svg':'truck.svg','/logo.svg':'logo.svg',
  '/imports.js':'imports.js','/olist.js':'olist.js',
  '/vendor/pdf.min.mjs':'vendor/pdf.min.mjs','/vendor/pdf.worker.min.mjs':'vendor/pdf.worker.min.mjs'}
const types={html:'text/html',css:'text/css',js:'text/javascript',mjs:'text/javascript',svg:'image/svg+xml'}
let chain=Promise.resolve()
export const server=http.createServer(async(req,res)=>{
  const host=req.headers.host
  const route=req.url.split('?')[0]
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
  const answer=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(body))}
  if(!['127.0.0.1:'+port,'localhost:'+port].includes(host)||
     (req.headers.origin&&req.headers.origin!=='http://'+host))return answer(403,{error:'Local access only.'})
  if(req.method==='GET'&&Object.hasOwn(files,route)){
    const name=files[route]
    try{
      const body=readFileSync(path.join(root,'public',name))
      res.writeHead(200,{'Content-Type':types[name.split('.').pop()]+'; charset=utf-8'})
      return res.end(body)
    }catch{return answer(404,{error:'File unavailable.'})}
  }
  if(req.method!=='POST'||!route.startsWith('/api/')||req.headers['content-type']!=='application/json')
    return answer(404,{error:'Unknown endpoint.'})
  try{
    let body=''
    req.setEncoding('utf8')
    for await(const chunk of req){body+=chunk;if(body.length>16000)throw Error('Request too large.')}
    const args=JSON.parse(body)
    if(!args || typeof args!=='object')throw Error('Expected JSON object.')
    const task=chain.then(()=>api(route.slice(5),args))
    chain=task.catch(()=>{})
    answer(200,await task)
  }catch(e){answer(400,{error:e.code?'Storage or input error. Check files and retry.':e.message})}
}).listen(port,'127.0.0.1',()=>console.log('DockProof · '+(hs?'Hindsight configured':'Practice mode')+' · http://127.0.0.1:'+port))
