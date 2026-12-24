import {randomBytes} from 'node:crypto'
import {readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {chain} from '../aggregator/src/chain.mjs'
import {settle} from '../aggregator/src/settle.mjs'

// SIMULATED holder records, genuine Groth16 proofs under the testnet demo VK.
const {proofs,inputs}=JSON.parse(readFileSync('contracts/sluice-verifier/tests/batch.json','utf8'))
const items=proofs.map((proof:any,i:number)=>({proof,public_inputs:inputs[i]}))
const submit=chain()
const csv='bench/results.csv'
const header='batch_size,trial,tx_hash,cpu_instructions,fee_stroops,cost_per_proof_stroops,source\n'
const baseline='1,baseline,e1e6b1ff078474fcb7a5f4f5cc3d98f75374744d0133b651b3d0cae72eb99786,27994364,10667,10667,phase3-envelope+charged\n'
writeFileSync(csv,header+baseline)
async function measure(group:any[],trial:string,path:string){
 const batch:any={id:randomBytes(32).toString('hex')}
 for(let attempt=0;;attempt++){
  try{
   const {ok,fee}=await submit(group,batch,(envelope:string,hash:string,cpu:number)=>Object.assign(batch,{envelope,hash,cpu}))
   const row=[group.length,trial,batch.hash,batch.cpu,fee,fee/group.length,'simulation+charged'].join(',')
   console.log(row,ok)
   appendFileSync(path,row+'\n')
   return ok
  }catch(e){
   if(attempt>=3)throw e
   console.warn(String(e).slice(0,180))
   await wait(1500*2**attempt)
  }
 }
}
for(const n of [16,8,4,2,1]){
 for(let i=1;i<=5;i++){
  if(!await measure(items.slice(0,n),String(i),csv))throw Error('Valid batch rejected')
 }
}
const bad=structuredClone(items)
bad[1].proof.c=bad[0].proof.c
let calls=0
writeFileSync('bench/isolation.csv',header)
const results=await settle(bad,(group:any[])=>measure(group,String(++calls),'bench/isolation.csv'))
if(results.some((r:any,i:number)=>r.status!==(i===1?'invalid':'valid')))throw Error('Isolation mismatch')
console.log('Isolation calls',calls)
