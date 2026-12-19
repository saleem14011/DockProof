import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {invoiceHeader,parseInvoices,parseLabels,pdfFields,freightRows} from '../public/imports.js'
import {olistCSV} from '../public/olist.js'
import {example,localReview,addInvoice} from '../public/engine.js'
function check(r){
  const d=example()
  const i=addInvoice(d,{...r,rate:Math.round(Number(r.rate)*100),billed:Math.round(Number(r.billed)*100),wait:+r.wait,standard:+r.standard})
  return localReview(d,i.id,true).flag
}
test('CSV samples yield the expected rupees after conversion to paise',()=>{
  const rows=parseInvoices(readFileSync('samples/invoices.csv','utf8'))
  assert.deepEqual(rows.map(check),[300000,150000,0])
})
test('quoted commas, escaped quotes and CRLF survive, malformed input fails',()=>{
  const row=parseInvoices('\uFEFF'+invoiceHeader+'\r\nTEST,"Ship ""A"", Ltd",A,B,2026-12-01,100,30,3000,3000\r\n')[0]
  assert.equal(row.vendor,'Ship "A", Ltd')
  assert.throws(()=>parseInvoices(invoiceHeader+'\na,b'))
  assert.throws(()=>parseInvoices(invoiceHeader+'\n"a,b'))
  assert.throws(()=>parseInvoices(olistCSV))
})
test('PDF.js extracts all fields from the sample and flags INR 3000',async()=>{
  // Node shims for browser-only globals used by the PDF.js build.
  globalThis.DOMMatrix??=class{}
  Uint8Array.prototype.toHex??=function(){return Buffer.from(this).toString('hex')}
  const pdf=await import('../public/vendor/pdf.min.mjs')
  pdf.GlobalWorkerOptions.workerSrc='./pdf.worker.min.mjs'
  const r=await pdfFields(new Uint8Array(readFileSync('samples/DF-3088.pdf')),pdf)
  assert.equal(r.id,'DF-3088')
  assert.equal(Object.keys(r).length,9)
  assert.equal(check(r),300000)
})
test('conflicts, non-INR amounts and unclear time units stay blank',()=>{
  assert.deepEqual(parseLabels(['Carrier: A','Carrier: B','Waiting fee billed: USD 800','Gate wait: 2 hours','Origin: Pune']),{origin:'Pune'})
})
test('Kaggle preview totals in centavos match the source',()=>{
  assert.equal(olistCSV.trimEnd(),readFileSync('samples/olist-freight.csv','utf8').replace(/\r\n/g,'\n').trimEnd())
  const rows=freightRows(olistCSV)
  assert.equal(rows.length,50)
  assert.equal(new Set(rows.map(r=>r.ref)).size,44)
  assert.equal(rows.reduce((s,r)=>s+r.freight,0),88185)
  assert.equal(rows.reduce((s,r)=>s+r.price,0),606717)
  assert.equal(rows.filter(r=>r.freight*2>=r.price).length,13)
  assert.equal(rows.filter(r=>r.freight>=r.price).length,0)
  assert.equal(rows[0].ref,'00024acb')
})
test('the original Olist schema is accepted, duplicate item keys rejected',()=>{
  const h='order_id,order_item_id,product_id,seller_id,shipping_limit_date,price,freight_value'
  const row='\n00010242fe8c5a6d1ba2dd792cb16214,1,p,s,2017-09-19 09:45:35,58.9,13.29'
  assert.equal(freightRows(h+row)[0].freight,1329)
  assert.throws(()=>freightRows(h+row+row))
})
test('freight rows reject impossible dates and accept leap days',()=>{
  const h='order_id,order_item_id,shipping_limit_date,price,freight_value'
  const row=date=>`${h}\n00010242fe8c5a6d1ba2dd792cb16214,1,${date},10.00,1.00`
  assert.throws(()=>freightRows(row('2026-02-30')))
  assert.equal(freightRows(row('2024-02-29'))[0].date,'2024-02-29')
})
