import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {Readable} from 'node:stream'
import {once} from 'node:events'

// Exercise the real HTTP handler in-process. Never call any cloud service during npm test.
test('HTTP handler persists a correction, protects local data and rechecks drafts',async t=>{
  const dir=mkdtempSync(path.join(tmpdir(),'dockproof-test-'))
  Object.assign(process.env,{PORT:'0',DOCKPROOF_DATA:dir,HINDSIGHT_API_KEY:'',HINDSIGHT_SELF_HOSTED:'0'})
  const {server}=await import('../server.mjs')
  t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
  if(!server.listening)await once(server,'listening')
  const handle=server.listeners('request')[0]
  async function request(url,body={},method='POST',origin='http://localhost:0'){
    const req=Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]),{
      url,method,headers:{host:'localhost:0',origin,'content-type':'application/json'}})
    let status,text
    await handle(req,{writeHead:s=>status=s,end:b=>text=String(b),setHeader:()=>{}})
    return {status,data:method==='POST'?JSON.parse(text):text}
  }
  const id='DF-2048'
  assert.equal((await request('/api/state',{},'POST','https://example.org')).status,403)
  assert.equal((await request('/.env',{},'GET')).status,404)
  assert.equal((await request('/.data/practice.json',{},'GET')).status,404)
  assert.match((await request('/',{},'GET')).data,/DockProof/)
  const first=(await request('/api/review',{id})).data
  assert.equal(first.mode,'Practice')
  assert.equal(first.review.flag,300000)
  const update={...first.review.used,date:'2026-12-16',free:180,ref:'NEXT',note:'Three hours included.'}
  assert.equal((await request('/api/learn',update)).status,200)
  assert.equal((await request('/api/learn',update)).status,400)
  assert.equal((await request('/api/draft',{id,doc:first.review.used.doc})).status,400)
  const next=(await request('/api/review',{id:'DF-2049'})).data
  assert.equal(next.review.flag,600000)
  assert.match((await request('/api/draft',{id,doc:next.review.used.doc})).data.text,/NEXT/)
  assert.equal(JSON.parse(readFileSync(path.join(dir,'practice.json'))).records[0].free,180)
  assert.equal((await request('/api/restart')).data.records.length,3)
})
