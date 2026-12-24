// SIMULATED holder records for local tests only.
import {randomBytes} from 'node:crypto'
import {readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {buildPoseidonReference} from 'circomlibjs'
import {groth16} from 'snarkjs'

process.chdir('circuits/primary')
const rand = n => BigInt('0x'+randomBytes(n).toString('hex')).toString()
const save = (file,data) => writeFileSync(file+'.json',JSON.stringify(data,null,2)+'\n',{mode:0o600})
const poseidon = await buildPoseidonReference()
const hash = (a,b) => poseidon.F.toObject(poseidon([a,b])).toString()
const holders = Array.from({length:16},()=>({leafKey:rand(31),balance:rand(8)}))
function tree(records){
  const leaves = records.map(({leafKey,balance})=>hash(leafKey,balance))
  const levels = [leaves.concat(Array(256-leaves.length).fill('0'))]
  for(let d=0;d<8;d++){
    const row = levels[d]
    levels.push(Array.from({length:row.length/2},(_,i)=>hash(row[2*i],row[2*i+1])))
  }
  return records.map((record,i)=>({
    ...record,root:levels[8][0],
    pathElements:levels.slice(0,8).map((row,d)=>row[(i>>d)^1]),
    pathIndices:levels.slice(0,8).map((_,d)=>(i>>d)&1)
  }))
}
const inputs = tree(holders)
const invalid = {
  range: tree([{...holders[0],balance:(1n<<64n).toString()},...holders.slice(1)])[0],
  path: {...inputs[0],pathElements:['0',...inputs[0].pathElements.slice(1)]}
}
const vk = JSON.parse(readFileSync('build/local-vk.json'))
const prove = input => groth16.fullProve(input,'build/membership_js/membership.wasm','build/final.zkey')
for(const [i,input] of inputs.entries()){
  save('inputs/'+i,input)
  const {proof,publicSignals} = await prove(input)
  assert.deepEqual(publicSignals,[input.root])
  assert(await groth16.verify(vk,publicSignals,proof))
  save('build/proof-'+i,{app_id:'membership',proof,public_inputs:publicSignals})
  console.log('verified',i)
}
for(const [name,input] of Object.entries(invalid)){
  save('inputs/'+name,input)
  await assert.rejects(prove(input), /Assert Failed/i)
  console.log('rejected',name)
}
process.exit(0)
