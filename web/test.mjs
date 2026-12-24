import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {poseidon2} from 'poseidon-lite'
const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)))
const demo=load('../contracts/sluice-verifier/tests/batch.json')
const tree=load('public/tree.json')
const example=load('src/example.json')
assert.equal(example.source,'SIMULATED')
assert.equal(poseidon2([BigInt(example.leafKey),BigInt(example.balance)]),BigInt(tree.leaves[0]))
let hashes=tree.leaves.map(BigInt).concat(Array(240).fill(0n))
while(hashes.length>1)hashes=Array.from({length:hashes.length/2},(_,i)=>poseidon2(hashes.slice(2*i,2*i+2)))
assert.equal(hashes[0],BigInt(tree.root))
for(const [root] of demo.inputs)assert.equal(BigInt('0x'+root),hashes[0])
console.log('SIMULATED browser tree matches all fixture roots')
