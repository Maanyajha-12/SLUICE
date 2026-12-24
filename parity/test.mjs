import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const vectors = JSON.parse(readFileSync('docs/vectors/poseidon.json'))
assert.equal(vectors.length,20)
for(const n of [2,3]) {
  const dir = '../.tools/check'+n+'_js/'
  const {default:build} = await import(dir+'witness_calculator.js')
  const circuit = await build(readFileSync(new URL(dir+'check'+n+'.wasm',import.meta.url)))
  const rows = vectors.filter(v=>v.inputs.length===n)
  assert.equal(rows.length,10)
  for(const row of rows) await circuit.calculateWitness(row,true)
  await assert.rejects(circuit.calculateWitness({...rows[0],expected:'0'},true), /Assert Failed/i)
  console.log('Poseidon('+n+') passed 10 vectors and rejected corruption')
}
