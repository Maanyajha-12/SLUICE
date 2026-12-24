import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {settle} from '../src/settle.mjs'

// MOCK deterministic verifier. Counts include the failing parent.
const csv = ['size,case,bad_indices,calls,source']
for (const size of [2,8,16]) {
  const proofs = Array.from({length:size},(_,i)=>i)
  const mid = size/2
  const cases = {first:[0],middle:[mid],last:[size-1],two:[0,size-1],all:proofs,none:[]}
  for (const [name,bad] of Object.entries(cases)) {
    let calls = 0
    const result = await settle(proofs, async group => {
      calls++
      return !group.some(p=>bad.includes(p))
    })
    assert.deepEqual(result.map(r=>r.proof),proofs)
    assert.deepEqual(result.map(r=>r.status),proofs.map(p=>bad.includes(p)?'invalid':'valid'))
    const depth = Math.log2(size)
    assert.equal(calls,({none:1,all:2*size-1,two:4*depth-1})[name] ?? 2*depth+1)
    csv.push([size,name,bad.join('|'),calls,'MOCK'].join(','))
  }
}
assert.deepEqual(await settle([],()=>assert.fail()),[])
await assert.rejects(settle([0,1],async()=>{throw new Error('timeout')}),/timeout/)
await assert.rejects(settle([0],async()=>undefined),TypeError)
const path = 'bench/bisection.csv'
const output = csv.join('\n')+'\n'
if (process.argv.includes('--write')) writeFileSync(path,output)
assert.equal(readFileSync(path,'utf8'),output)
console.log('18 MOCK bisection scenarios passed, plus empty and error controls')
const partial=await settle([0,1,2,3], async group=>!group.includes(3),null,1)
assert.deepEqual(partial.map(p=>p.status),['valid','valid','unresolved','unresolved'])
assert.deepEqual((await settle([0], async()=>false,null,0)).map(p=>p.status),['invalid'])
console.log('Partial isolation preserves verified siblings and leaves the unsplit branch unresolved')
