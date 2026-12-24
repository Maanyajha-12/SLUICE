import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {queue} from '../src/queue.mjs'
import {api} from '../src/http.mjs'

// MOCK verifier and SIMULATED coordinates for transport and queue tests.
const sample=i=>({app_id:'membership',proof:{a:'01'.repeat(64),b:'02'.repeat(128),c:'03'.repeat(64)},
  public_inputs:[i.toString(16).padStart(64,'0')]})
const ready=async(q,n)=>{
  for(let i=0;i<200;i++){
    if(q.get("SELECT count(*) n FROM proofs WHERE status IN ('valid','invalid','error','unresolved')").n===n)return
    await wait(10)
  }
  assert.fail('queue timeout')
}
let calls=0
const mock=async(items,batch,save)=>{
  calls++
  save('MOCK envelope',batch.id,123)
  return {ok:!items.some(x=>x.public_inputs[0].endsWith('3')),fee:100}
}
const q=queue(mock,{size:4,flush:60000})
let reachable=true
const server=api(q,async()=>{if(!reachable)throw Error('MOCK RPC offline');return true})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const url='http://127.0.0.1:'+server.address().port+'/v1/'
try{
  for(reachable of [true,false]){
    const health=await fetch(new URL('/health',url))
    assert.equal(health.status,200)
    assert.deepEqual(await health.json(),{status:reachable?'healthy':'degraded',rpcReachable:reachable})
  }
  const post=body=>fetch(url+'proofs',{method:'POST',body:JSON.stringify(body)})
  for(const bad of [null,{},sample(-1),{...sample(1),app_id:'unknown'},{...sample(1),proof:{}}])
    assert.equal((await post(bad)).status,400)
  const stream=await fetch(url+'events')
  const reader=stream.body.getReader()
  await reader.read()
  for(let i=1;i<=4;i++)assert.equal((await post(sample(i))).status,202)
  assert.match(new TextDecoder().decode((await reader.read()).value),/queued/)
  await reader.cancel()
  await ready(q,4)
  assert.equal(calls,5)
  assert.deepEqual(q.all('SELECT status FROM proofs ORDER BY rowid').map(x=>x.status),['valid','valid','invalid','valid'])
  assert.equal((await (await fetch(url+'stats')).json()).total_fees,500)
}finally{q.close();server.close()}
for(const failures of [1,10]){
  let attempts=0
  const timed=queue(async(...args)=>{
    if(++attempts<=failures)throw Error('MOCK timeout')
    return mock(...args)
  },{size:8,flush:25,retries:2,backoff:1})
  timed.add(sample(1))
  assert.equal(attempts,0)
  await ready(timed,1)
  assert.equal(timed.get('SELECT status FROM proofs').status,failures===1?'valid':'error')
  assert.equal(timed.get('SELECT count(*) n FROM attempts').n,Math.min(failures+1,3))
  timed.close()
}
// Simulate process loss after persisting a signed envelope, before confirmation.
const path='.tools/'+randomUUID()+'.db'
const first=queue(mock,{path})
const {proof_id}=first.add(sample(2))
first.close()
const db=new DatabaseSync(path)
const {createHash}=await import('node:crypto')
const id=createHash('sha256').update(proof_id).digest('hex')
db.prepare("UPDATE proofs SET root_id='root',status='submitted',batch_id=?").run(id)
db.prepare("INSERT INTO batches(id,status,envelope,tx_hash) VALUES(?,'submitted','signed','hash')").run(id)
db.close()
const resumed=queue(async(_,batch)=>{
  assert.equal(batch.envelope,'signed')
  assert.equal(batch.tx_hash,'hash')
  return {ok:true,fee:100}
},{path,retries:0})
await ready(resumed,1)
assert.equal(resumed.get('SELECT status FROM proofs').status,'valid')
assert.equal(resumed.get('SELECT count(*) n FROM batches').n,1)
resumed.close()
console.log('MOCK API, SSE, size, time, retries, bisection and restart tests passed')

const limited=queue(mock,{size:4,maxDepth:1})
const limitedApi=api(limited)
await new Promise(resolve=>limitedApi.listen(0,'127.0.0.1',resolve))
try{
  const base='http://127.0.0.1:'+limitedApi.address().port+'/v1/'
  const ids=[1,2,3,4].map(i=>limited.add(sample(i)).proof_id)
  await ready(limited,4)
  const rows=await Promise.all(ids.map(async id=>(await fetch(base+'proofs/'+id)).json()))
  assert.deepEqual(rows.map(p=>p.status),['valid','valid','unresolved','unresolved'])
  const stats=await (await fetch(base+'stats')).json()
  assert.equal(stats.unresolved_count,2)
  assert.equal(stats.invalid_count,0)
  assert.equal(stats.error_count,0)
  assert.equal(limited.get("SELECT count(*) n FROM events WHERE status='unresolved'").n,2)
  console.log('Unresolved API, counters and event history passed')
}finally{limitedApi.close();limited.close()}
