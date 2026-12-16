import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import vm from 'node:vm'

test('portable HTML boots, uses the toggle, selects other carriers and builds a draft without network', async t=>{
  const dir=mkdtempSync(join(tmpdir(),'dockproof-portable-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const name=join(dir,'offline.html')
  execFileSync(process.execPath,['build.mjs',name])
  const html=readFileSync(name,'utf8')
  const js=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]
  assert.ok(!html.includes('src="truck.svg"'))
  const nodes=new Map()
  const dom=key=>{
    if(!nodes.has(key))nodes.set(key,{addEventListener(){},querySelector(){return null},
      showModal(){this.open=true},close(){this.open=false}})
    return nodes.get(key)
  }
  const store=new Map()
  const sandbox={document:{querySelector:dom,querySelectorAll:()=>[],addEventListener(){}},
    location:{protocol:'file:',hash:''},window:{addEventListener(){}},
    localStorage:{getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)},console,setTimeout,clearTimeout}
  vm.createContext(sandbox)
  vm.runInContext(js,sandbox)
  const evaluate=exp=>vm.runInContext(exp,sandbox)
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(dom('#highCount').textContent,'13')
  assert.doesNotMatch(dom('#main').innerHTML.replace(/<[^>]*>/g,''),/kaggle/i)
  await evaluate('location.hash="#review";review()')
  assert.match(dom('#main').innerHTML,/₹3,000/)
  assert.equal(evaluate('result.flag'),300000)
  await evaluate('review(id,false)')
  assert.equal(evaluate('result.flag'),0)
  await evaluate('review("DF-2048",true)')
  evaluate('actions.template()')
  assert.match(dom('#modal').innerHTML,/DF-ADD-07/)
  evaluate('actions.close()')
  await evaluate('review("SK-1182",true)')
  assert.match(dom('#main').innerHTML,/No matching term/)
  assert.ok(store.size>0)
  evaluate('location.hash="#freight";render()')
  assert.equal(dom('#highCount').textContent,'13')
  evaluate('document.querySelector("#threshold").oninput({target:{value:"100"}})')
  assert.equal(dom('#highCount').textContent,'0')
  evaluate('actions.upload()')
  assert.match(dom('#modal').innerHTML,/Import invoice/)
})
