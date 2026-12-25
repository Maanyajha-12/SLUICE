import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

import {limb,g1,g2} from './encoding.mjs'
const load = name => JSON.parse(readFileSync('circuits/primary/build/'+name+'.json'))
const vk = load('local-vk')
const {proof:p,public_inputs} = load('proof-0')
for(const obj of [p,vk]){
  assert.equal(obj.protocol,'groth16')
  assert.equal(obj.curve,'bn128')
}
const key = {alpha:g1(vk.vk_alpha_1),beta:g2(vk.vk_beta_2),gamma:g2(vk.vk_gamma_2),
             delta:g2(vk.vk_delta_2),ic:vk.IC.map(g1)}
const proof = {a:g1(p.pi_a),b:g2(p.pi_b),c:g1(p.pi_c)}
// SIMULATED test records. Replace C with another valid curve point.
const bad = {...proof,c:g1(load('proof-1').proof.pi_c)}
writeFileSync('.tools/encoded.json',JSON.stringify({key,proof,bad,inputs:public_inputs.map(limb)}))
const proofs = Array.from({length:16},(_,i)=>{
  const {proof,public_inputs:xs} = load('proof-'+i)
  assert.deepEqual(xs,public_inputs)
  return {a:g1(proof.pi_a),b:g2(proof.pi_b),c:g1(proof.pi_c)}
})
writeFileSync('.tools/batch.json',JSON.stringify({proofs,inputs:proofs.map(()=>public_inputs.map(limb))}))
