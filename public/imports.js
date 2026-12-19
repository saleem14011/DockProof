export const invoiceHeader='invoice_id,carrier,origin,receiving_hub,delivery_date,gate_wait_min,standard_free_min,hourly_rate_inr,waiting_fee_inr'
export const invoiceKeys=['id','vendor','origin','site','date','wait','standard','rate','billed']
export function csvTable(text){
  const rows=[]
  let quoted=false,closed=false,row=[],value=''
  text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n'
  for(let p=0;p<text.length;p++){
    const c=text[p]
    if(quoted){
      if(c!=='"')value+=c
      else if(text[p+1]==='"'){value+='"';p++}
      else {quoted=false;closed=true}
    }else if(c===','||c==='\n'){
      row.push(value.trim());value='';closed=false
      if(row.length>80)throw Error('Too many CSV columns.')
      if(c==='\n'){
        if(row.some(Boolean))rows.push(row)
        if(rows.length>150001)throw Error('File exceeds 150,000 rows.')
        row=[]
      }
    }else if(c==='"'&&!value&&!closed)quoted=true
    else if(closed||c==='"')throw Error('Invalid CSV quoting. Use the supplied template.')
    else value+=c
  }
  if(quoted||rows.length<2||rows.some(r=>r.length!==rows[0].length))throw Error('Check the CSV header, row lengths and quotation marks.')
  return rows
}
export function parseInvoices(text){
  const [head,...rows]=csvTable(text)
  const keys=head.map(x=>x.toLowerCase().replace(/ +/g,'_'))
  const indexes=invoiceHeader.split(',').map(x=>keys.indexOf(x))
  if(indexes.includes(-1)||new Set(keys).size!==keys.length)throw Error('Use the invoice template headers. For order items, open Freight analysis.')
  if(rows.length>100)throw Error('Choose a file of up to 100 invoices.')
  return rows.map(row=>Object.fromEntries(invoiceKeys.map((k,n)=>[k,row[indexes[n]]])))
}
function calendarDay(value){
  if(!/^\d{4}-\d\d-\d\d$/.test(value))return false
  const date=new Date(value+'T00:00:00Z')
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value
}
export function freightRows(text){
  const [h,...rows]=csvTable(text)
  const cols=(h.includes('order_id')?['order_id','order_item_id','shipping_limit_date','price','freight_value']:
    ['order_prefix','item_number','shipping_limit_date','price_brl','freight_brl']).map(x=>h.indexOf(x))
  if(cols.includes(-1))throw Error('Choose an order items CSV with price and freight columns or use the exported format.')
  const seen=new Set()
  return rows.map((row,n)=>{
    const [ref,item,limit,price,freight]=cols.map(i=>row[i])
    const key=ref+'/'+item
    if(!/^(?:[0-9a-f]{8}|[0-9a-f]{32})$/i.test(ref)||!/^\d+$/.test(item)||seen.has(key)||
       !calendarDay(limit.slice(0,10))||![price,freight].every(a=>/^\d{1,9}(\.\d{1,2})?$/.test(a))||Number(price)<=0)
      throw Error('Invalid or duplicate order item on row '+(n+2)+'.')
    seen.add(key)
    return {ref,item,date:limit.slice(0,10),price:Math.round(Number(price)*100),freight:Math.round(Number(freight)*100)}
  }).sort((a,b)=>b.freight/b.price-a.freight/a.price)
}
export function parseLabels(lines){
  const specs=[
    /^(?:invoice (?:number|no\.?|id)|invoice #)\s*:?\s+(.+)$/i,
    /^(?:carrier|vendor)\s*:?\s+(.+)$/i,
    /^(?:origin|from)\s*:?\s+(.+)$/i,
    /^(?:receiving hub|destination|site)\s*:?\s+(.+)$/i,
    /^(?:delivery date|delivered on)\s*:?\s+(.+)$/i,
    /^(?:gate wait|waiting time|gate wait time)\s*:?\s+(.+)$/i,
    /^(?:standard free time|standard free minutes|free time)\s*:?\s+(.+)$/i,
    /^(?:hourly rate|rate per hour)\s*:?\s+(.+)$/i,
    /^(?:waiting fee billed|waiting fee|detention fee)\s*:?\s+(.+)$/i
  ]
  const record={}
  specs.forEach((re,k)=>{
    const values=lines.map(l=>l.trim().replace(/\s+/g,' ').match(re)?.[1]).filter(Boolean)
    if(new Set(values).size!==1)return
    let v=values[0]
    if(k===4&&!/^\d{4}-\d\d-\d\d$/.test(v))return
    if(k===5||k===6){
      if(!/^\d+\s*(?:minutes?|mins?)?$/i.test(v))return
      v=v.match(/^\d+/)[0]
    }
    if(k>=7){
      if(!/^(?:INR|₹)?\s*(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?(?:\s*\/\s*(?:hour|hr))?$/i.test(v))return
      v=v.replace(/[^\d.]/g,'')
    }
    record[invoiceKeys[k]]=v
  })
  return record
}
export async function pdfFields(bytes,lib){
  if(!lib){
    lib=await import('./vendor/pdf.min.mjs')
    lib.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',document.baseURI).href
  }
  const loading=lib.getDocument({data:bytes,isEvalSupported:false,disableFontFace:true,useWorkerFetch:false,enableXfa:false,useWasm:false})
  try{
    const doc=await loading.promise
    if(doc.numPages!==1)throw Error('Choose one invoice on a single PDF page.')
    const page=await doc.getPage(1)
    const {items}=await page.getTextContent()
    const byLine=new Map()
    for(const token of items){
      if(!token.str?.trim())continue
      const y=Math.round(token.transform[5])
      if(!byLine.has(y))byLine.set(y,[])
      byLine.get(y).push(token)
    }
    if(!byLine.size)throw Error('No selectable text found. Use a text PDF, CSV or New invoice for a scan.')
    return parseLabels([...byLine.values()].map(l=>l.sort((a,b)=>a.transform[4]-b.transform[4]).map(x=>x.str).join(' ')))
  }finally{await loading.destroy()}
}
