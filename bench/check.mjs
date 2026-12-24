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

// Compare the last two measured doublings without projecting beyond them.
const sizes=[...new Set(rows.filter(r=>r.trial!=='baseline').map(r=>r.size))].sort((a,b)=>a-b)
const [a,b,c]=sizes.slice(-3)
function mean(n){
  const values=rows.filter(r=>r.size===n&&r.trial!=='baseline')
  return values.reduce((s,r)=>s+r.cost,0)/values.length
}
const drop=(x,y)=>(mean(x)-mean(y)).toLocaleString('en-US',{maximumFractionDigits:8})
console.log(`Incremental savings ${mean(a)-mean(b)>mean(b)-mean(c)?'shrank':'did not shrink'} in the last measured doubling. Moving from ${a} to ${b} proofs saved ${drop(a,b)} stroops per proof on average. Moving from ${b} to ${c} saved ${drop(b,c)}. This is consistent with spreading fixed transaction costs across more proofs while each proof still requires verification work. We measured no sizes above ${c}.`)
