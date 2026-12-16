import {readFileSync,writeFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('public/'+name,import.meta.url),'utf8')
const asset=name=>'data:image/svg+xml;base64,'+Buffer.from(read(name)).toString('base64')
const blobExpr=name=>"URL.createObjectURL(new Blob([Uint8Array.from(atob('"+Buffer.from(read(name)).toString('base64')+"'),c=>c.charCodeAt(0))],{type:'text/javascript'}))"
const bundled=read('imports.js')
  .replace("import('./vendor/pdf.min.mjs')",()=>'import('+blobExpr('vendor/pdf.min.mjs')+')')
  .replace("new URL('./vendor/pdf.worker.min.mjs',document.baseURI).href",()=>blobExpr('vendor/pdf.worker.min.mjs'))
const code=[read('engine.js'),read('olist.js'),bundled,read('app.js')].map(src=>src.replace(/^export /gm,'').replace(/^import .*$/gm,'')).join('\n').replaceAll('truck.svg',asset('truck.svg'))
const html=read('index.html').replace('<html lang="en">','<html lang="en" data-standalone>')
  .replaceAll('logo.svg',asset('logo.svg'))
  .replace('<link rel="stylesheet" href="styles.css">',()=>'<style>'+read('styles.css')+'</style>')
  .replace('<link rel="stylesheet" href="polish.css">',()=>'<style>'+read('polish.css')+'</style>')
  .replace('<script type="module" src="app.js"></script>',()=>'<script type="module">\n'+code+'\n</script>')
writeFileSync(process.argv[2]||'DockProof.html',html+'\n<!-- Mozilla PDF.js 5.6.205\n'+read('vendor/LICENSE')+'\n-->')
