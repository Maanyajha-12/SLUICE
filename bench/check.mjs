import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const hashes=new Set()
function check(path){
  const [header,...lines]=readFileSync(path,'utf8').trim().split('\n')
  assert.equal(header,'batch_size,trial,tx_hash,cpu_instructions,fee_stroops,cost_per_proof_stroops,source')
  return lines.map(line=>{
    const [size,trial,hash,cpu,fee,cost,source]=line.split(',')
    assert.match(hash,/^[0-9a-f]{64}$/)
    assert(!hashes.has(hash))
    hashes.add(hash)
    assert(Number.isSafeInteger(+cpu)&&+cpu>0)
    assert(Number.isSafeInteger(+fee)&&+fee>0)
    assert.equal(+fee/+size,+cost)
    assert.equal(source,trial==='baseline'?'phase3-envelope+charged':'simulation+charged')
    return {size:+size,trial,fee:+fee,cost:+cost}
  })
}
const rows=check('bench/results.csv')
assert.equal(rows.length,26)
assert.equal(rows[0].trial,'baseline')
for(const size of [1,2,4,8,16]){
  const series=rows.slice(1).filter(r=>r.size===size)
  assert.deepEqual(series.map(r=>r.trial),['1','2','3','4','5'])
  const costs=series.map(r=>r.cost)
  console.log(size,'mean',costs.reduce((a,b)=>a+b)/5,'range',Math.min(...costs),Math.max(...costs))
}
const split=check('bench/isolation.csv')
assert.deepEqual(split.map(r=>r.size),[16,8,4,2,1,1,2,4,8])
console.log('Isolation cost',split.reduce((sum,r)=>sum+r.fee,0),'stroops')
assert.equal(readFileSync('bench/results.csv','utf8'),readFileSync('web/public/results.csv','utf8'))
