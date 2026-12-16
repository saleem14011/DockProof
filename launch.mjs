import {spawn} from 'node:child_process'
import {server} from './server.mjs'
server.once('listening',()=>{
  const url='http://127.0.0.1:'+server.address().port
  // Start a browser without passing the key to the child process.
  const env={...process.env}
  delete env.HINDSIGHT_API_KEY
  const child=spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{env,detached:true,stdio:'ignore',windowsHide:true})
  child.on('error',()=>console.log('Open '+url))
  child.unref()
})
