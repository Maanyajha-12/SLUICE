// Offline import from an upstream checkout. No proving or upstream code execution.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { limb, g1, g2 } from '../../scripts/encoding.mjs'

const manifest = JSON.parse(readFileSync(new URL('./manifest.json', import.meta.url)))
function load(name) {
  const bytes = readFileSync(join(process.argv[2], 'fixtures', name))
  assert.equal(createHash('sha256').update(bytes).digest('hex'), manifest.files[name])
  return JSON.parse(bytes)
}
const vk = load('verification_key.json')
assert.equal(vk.nPublic, 1)
assert.equal(vk.IC.length, 2)
const key = {
  alpha: g1(vk.vk_alpha_1), beta: g2(vk.vk_beta_2), gamma: g2(vk.vk_gamma_2),
  delta: g2(vk.vk_delta_2), ic: vk.IC.map(g1),
}
const samples = ['valid', 'second'].map(name => {
  const p = load(name + '.proof.json')
  for (const obj of [p, vk]) {
    assert.equal(obj.protocol, 'groth16')
    assert.equal(obj.curve, 'bn128')
  }
  const proof = {a:g1(p.pi_a), b:g2(p.pi_b), c:g1(p.pi_c)}
  assert.deepEqual(proof, load(name + '.encoded.json'))
  const {a,b,c} = load(name + '.input.json')
  assert.equal(BigInt(a)*BigInt(b), BigInt(c))
  console.log(name, 'encoding PASS, public input c =', c)
  return {app_id:manifest.app_id, proof, public_inputs:[limb(c)]}
})
writeFileSync(new URL('./samples.json', import.meta.url), JSON.stringify({key,samples},null,2)+'\n')
