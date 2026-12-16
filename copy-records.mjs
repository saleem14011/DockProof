import {existsSync,mkdirSync,readdirSync,copyFileSync,constants} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
const prev=join(homedir(),'Downloads','DockProof-Project','DockProof','.data')
if(!existsSync(prev))throw Error('Previous workspace not found. See README.md to transfer records manually.')
if(existsSync('.data'))throw Error('Current workspace exists. Use Connect-Hindsight.cmd to return to it.')
const files=readdirSync(prev,{withFileTypes:true}).filter(e=>e.isFile()&&/^(practice|[a-f0-9]{20})\.json$/.test(e.name))
if(!files.length)throw Error('No prior records found. Start with Connect-Hindsight.cmd.')
mkdirSync('.data')
for(const file of files)copyFileSync(join(prev,file.name),join('.data',file.name),constants.COPYFILE_EXCL)
console.log('Prior records copied. Use the same Hindsight account as before.')
