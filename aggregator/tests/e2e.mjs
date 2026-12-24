// SIMULATED holders, actual testnet proof verification.
import {readFileSync,writeFileSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {chain} from '../src/chain.mjs'
import {api} from '../src/http.mjs'
import {queue} from '../src/queue.mjs'
const {proofs,inputs}=JSON.parse(readFileSync('.tools/batch.json'))
const path=process.env.SLUICE_DB_PATH
const q=queue(chain(),{path,flush:1500})
const server=api(q)
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const base='http://127.0.0.1:'+server.address().port+'/v1/'
try{
  if(!q.get('SELECT count(*) n FROM proofs').n){
    for(let i=0;i<20;i++){
      const proof=proofs[i%16]
      const body={app_id:'membership',proof,public_inputs:inputs[i%16]}
      const r=await fetch(base+'proofs',{method:'POST',body:JSON.stringify(body)})
      if(!r.ok)throw Error(await r.text())
    }
  }
  for(;;){
    const proofs=await (await fetch(base+'proofs')).json()
    const batches=await (await fetch(base+'batches')).json()
    const report={proofs,batches,events:q.all('SELECT * FROM events ORDER BY id')}
    writeFileSync('bench/e2e.json',JSON.stringify(report,null,2)+'\n')
    if(proofs.some(x=>x.status==='error'))throw Error(proofs.find(x=>x.error).error)
    if(proofs.length===20 && proofs.every(x=>x.status==='valid') && batches.every(b=>b.tx_hash)){
      console.log(await (await fetch(base+'stats')).json())
      break
    }
    await wait(1000)
  }
}finally{server.close();q.close()}
