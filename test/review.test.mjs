import test from 'node:test'
import assert from 'node:assert/strict'
import {Hindsight} from '../hindsight.mjs'
import {example,getInvoice,invoice,agreement,localReview,decide,allowance,ensureNew,addInvoice,draft,scope} from '../public/engine.js'

const data=example(), i=data.invoices[0], newer={...data.records[0],free:180,ref:'NEW',date:i.date,doc:'new',note:'180 minutes free from 16 December 2026.'}
test('baseline on the same bill',()=>{
  const r=localReview(data,i.id,false)
  assert.deepEqual([r.allowed,r.flag,r.hits.length],[600000,0,0])
})
test('newest recalled term wins and produces a grounded draft',()=>{
  const r=localReview(data,i.id,true)
  assert.deepEqual([r.free,r.flag,r.minutes,r.used.ref],[120,300000,60,'DF-ADD-07'])
  assert.match(draft(i,r),/DF-ADD-07/)
})
test('a dated correction changes two later invoices and preserves earlier ones',()=>{
  const d=example()
  d.records.push(newer)
  assert.deepEqual(d.invoices.map(x=>localReview(d,x.id,true).flag),[600000,600000,0,0,150000])
})
test('another carrier or hub cannot inherit an agreement',()=>{
  assert.equal(localReview(data,'SK-1182',true).used,null)
  assert.equal(localReview(data,'DF-2050',true).free,90)
  assert.equal(scope(i),scope({...i,vendor:'  DECCAN   FREIGHT '}))
  assert.notEqual(scope(i),scope({...i,vendor:'Deccan Freight Express'}))
})
test('conflicting same-date evidence stops the review',()=>{
  const r=localReview({...data,records:[...data.records,newer,{...newer,free:60,doc:'other'}]},i.id,true)
  assert.equal(r.blocked,true)
  assert.equal(r.flag,undefined)
  assert.throws(()=>draft(i,r))
})
test('no fallback to a stale source or missing retrieval',()=>{
  assert.equal(decide(i,data.records,[{doc:data.records[1].doc}]).blocked,true)
  assert.equal(decide(i,data.records,[]).blocked,true)
  assert.equal(decide(i,data.records,[{doc:'not-a-source'}]).blocked,true)
})
test('prorated rupees use integer paise, nonnegative flag and cap at amount billed',()=>{
  assert.equal(allowance({...i,wait:1,rate:10000},0).allowed,167)
  assert.equal(allowance({...i,wait:0},120).flag,i.billed)
  assert.equal(allowance({...i,billed:1},0).flag,0)
  assert.equal(allowance(i,245).minutes,0)
})
test('invalid input, missing references and duplicates rejected',()=>{
  assert.throws(()=>invoice({...i,date:'2026-02-30'}))
  assert.throws(()=>invoice({...i,wait:-1}))
  assert.throws(()=>invoice({...i,rate:0}))
  assert.throws(()=>invoice({...i,billed:2.1}))
  assert.throws(()=>agreement({...newer,free:-1}))
  assert.throws(()=>ensureNew(data,data.records[0]))
  assert.throws(()=>addInvoice(data,i))
  assert.throws(()=>getInvoice(data,'__proto__'))
})
test('Hindsight protocol, authorization, strict lookup, result linking and Reflect',async()=>{
  let calls=[]
  const h=new Hindsight({key:'test-only',transport:async(url,options)=>{
    const body=JSON.parse(options.body)
    calls.push({url,body})
    assert.equal(options.headers.Authorization,'Bearer test-only')
    if(url.endsWith('/memories'))return Response.json({success:true,async:false,items_count:3})
    if(url.endsWith('/recall'))return Response.json({results:[
      {id:'abc',document_id:data.records[0].doc,text:'Two hours free.'},
      {id:'zzz',document_id:data.records[2].doc,text:'Another hub.'}
    ]})
    if(url.endsWith('/reflect'))return Response.json({text:'Could you confirm the gate record and issue the appropriate correction?'})
    throw Error('Unexpected route')
  }})
  await h.retain(data.records)
  const r=await h.review(i,data.records,true)
  const text=await h.write(i,r)
  await h.review(i,data.records,false)
  assert.equal(calls.length,3)
  assert.equal(calls[0].body.async,false)
  assert.equal(calls[0].body.items[0].tags[0],calls[1].body.tags[0])
  assert.equal(calls[1].body.tags_match,'all_strict')
  assert.deepEqual(calls[2].body.tags,calls[1].body.tags)
  assert.equal(r.hits.length,1)
  assert.equal(r.flag,300000)
  assert.match(text,/Could you confirm/)
})
test('API errors, unexpected AI numbers and partial saves stay visible',async()=>{
  const h=new Hindsight({transport:async()=>new Response('',{status:401})})
  await assert.rejects(h.review(i,data.records,true),/401/)
  h.transport=async()=>Response.json({success:true,items_count:1})
  await assert.rejects(h.retain(data.records),/synchronous/)
  h.transport=async()=>Response.json({text:'Pay us 99999.'})
  await assert.rejects(h.write(i,localReview(data,i.id,true)),/wording/)
})


test('Reflect can propose a structured amendment but ambiguous terms require confirmation',async()=>{
  const h=new Hindsight({transport:async(url,options)=>{
    const body=JSON.parse(options.body)
    assert.ok(url.endsWith('/reflect'))
    assert.equal(body.response_schema.properties.free.type,'integer')
    return Response.json({structured_output:{clear:true,free:180,date:'2026-12-16',why:'The excerpt grants three hours.'}})
  }})
  assert.equal((await h.interpret(i.vendor,i.site,'From 16 December 2026, allow three hours.')).free,180)
  h.transport=async()=>Response.json({structured_output:{clear:false,free:90,date:'2026-12-16',why:'One off'}})
  await assert.rejects(h.interpret(i.vendor,i.site,'Just this once'),/manually/)
})

