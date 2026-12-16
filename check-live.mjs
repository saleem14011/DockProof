/** Explicit smoke test. Real Hindsight usage consumes credits. */
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {example} from './public/engine.js'
import {Hindsight} from './hindsight.mjs'
if(existsSync('.env')) process.loadEnvFile()
const {HINDSIGHT_API_KEY:key,HINDSIGHT_BASE_URL:base,HINDSIGHT_BANK_ID:bank}=process.env
if(!key&&!(base&&process.env.HINDSIGHT_SELF_HOSTED==='1'))throw Error('Set a Hindsight API key in .env or configure self-hosted mode first.')
const h=new Hindsight({key,base,bank:(bank||'dockproof-demo-v1')+'-test'})
const d=example(), i=d.invoices[0]
await h.retain(d.records)
console.log('Retain OK · test bank '+h.bank)
const r=await h.review(i,d.records,true)
assert.equal(r.flag,300000,'Expected to recall DF-ADD-07 and flag 3000 rupees')
console.log('Recall OK ·',r.used.ref,'· fact IDs',r.hits.map(x=>x.id))
const text=await h.write(i,r)
assert.match(text,/DF-ADD-07/)
console.log('Reflect OK · draft ready, no message sent.')
