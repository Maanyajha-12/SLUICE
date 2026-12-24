import {buildPoseidonReference} from 'circomlibjs'
import {randomBytes} from 'node:crypto'
import {writeFileSync} from 'node:fs'

const hash = await buildPoseidonReference()
const vectors = []
for (const n of [2,3]) {
  for (let i=0;i<10;i++) {
    const inputs = Array.from({length:n},()=> '0x'+randomBytes(31).toString('hex').padStart(64,'0'))
    const out = hash.F.toObject(hash(inputs.map(BigInt)))
    vectors.push({inputs, expected:'0x'+out.toString(16).padStart(64,'0')})
  }
}
writeFileSync('docs/vectors/poseidon.json',JSON.stringify(vectors,null,2)+'\n')
