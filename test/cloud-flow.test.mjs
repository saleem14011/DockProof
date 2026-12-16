import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Readable} from 'node:stream'
import {once} from 'node:events'

test('simulated cloud desk retains, recalls, proposes, confirms and drafts without exposing credentials',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'dockproof-cloud-'))
  Object.assign(process.env,{PORT:'0',HINDSIGHT_API_KEY:'test-auth-only',HINDSIGHT_BASE_URL:'https://example.invalid',HINDSIGHT_BANK_ID:'isolated',DOCKPROOF_DATA:dir})
  const sent=[],bank=new Map(),orig=globalThis.fetch
  let available=true
  globalThis.fetch=async (url,options)=>{
    const payload=JSON.parse(options.body)
    assert.equal(options.headers.Authorization,'Bearer test-auth-only')
    sent.push(url)
    if(!available)return new Response('',{status:503})
    if(url.endsWith('/memories')){
      for(const item of payload.items)bank.set(item.document_id,item)
      return Response.json({success:true,async:false,items_count:payload.items.length})
    }
    if(url.endsWith('/memories/recall')){
      const results=[...bank.values()].filter(x=>x.tags.includes(payload.tags[0]))
        .map(x=>({document_id:x.document_id,text:x.content,id:'test-fact-'+x.document_id}))
      return Response.json({results})
    }
    if(url.endsWith('/reflect')){
      return Response.json(payload.response_schema?{structured_output:{date:'2026-12-16',clear:true,free:180,why:'Three hours.'}}:
         {text:'Would you kindly verify the waiting fee and provide a corrected invoice?'})
    }
    throw Error('Unexpected endpoint')
  }
  const {server}=await import('../server.mjs')
  t.after(()=>{globalThis.fetch=orig;server.close();rmSync(dir,{recursive:true,force:true})})
  if(!server.listening)await once(server,'listening')
  const handle=server.listeners('request')[0]
  async function api(action,obj={},expected=200){
    const req=Object.assign(Readable.from([Buffer.from(JSON.stringify(obj))]),{
      url:'/api/'+action,method:'POST',headers:{host:'localhost:0','content-type':'application/json'}})
    let code,reply
    await handle(req,{setHeader(){},writeHead(n){code=n},end(v){reply=v}})
    assert.equal(code,expected)
    assert.equal(reply.includes('test-auth-only'),false)
    return JSON.parse(reply)
  }
  const id='DF-2048'
  assert.equal((await api('state')).ready,false)
  assert.equal((await api('seed')).ready,true)
  assert.equal(bank.size,3)
  assert.equal((await api('review',{id,enabled:false})).review.flag,0)
  assert.equal(sent.length,1)
  const r=(await api('review',{id})).review
  assert.equal(r.flag,300000)
  const note='From 16 December 2026,\nall deliveries get three hours free.'
  const s=await api('interpret',{...r.used,note})
  assert.equal(bank.size,3)
  await api('learn',{...r.used,...s,note,ref:'REV-004'})
  assert.equal(bank.size,4)
  const next=(await api('review',{id:'DF-2049'})).review
  assert.equal(next.flag,600000)
  assert.equal((await api('review',{id:'SK-1182'})).review.used,null)
  assert.match((await api('draft',{id:'DF-2049',doc:next.used.doc})).text,/kindly verify/)
  available=false
  assert.match((await api('review',{id},400)).error,/503/)
})
