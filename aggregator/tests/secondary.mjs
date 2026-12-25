// Live testnet test. Leave an interleaved membership submission unflushed.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
import { api } from '../src/http.mjs'
import { chain } from '../src/chain.mjs'
import { queue } from '../src/queue.mjs'

const read = file => JSON.parse(readFileSync(file))
const { samples: [first, second] } = read('adapters/secondary/samples.json')
const { proofs, inputs } = read('contracts/sluice-verifier/tests/batch.json')
const membership = { app_id: 'membership', proof: proofs[0], public_inputs: inputs[0] }
const id = process.env.SLUICE_MULTIPLIER_VERIFIER_ID
assert.ok(id && id !== process.env.SLUICE_VERIFIER_ID)
const submit = chain({ ...process.env, SLUICE_VERIFIER_ID: id })
const calls = []
const multiplier = async (items, batch, save) => {
  assert.ok(items.every(item => item.app_id === 'multiplier'))
  const result = await submit(items, batch, save)
  calls.push({size: items.length, ok: result.ok})
  return result
}
const q = queue(() => assert.fail('Unexpected membership batch'), {
  multiplier, size: 2, flush: 600000,
})
const server = api(q)
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const url = 'http://127.0.0.1:' + server.address().port + '/v1/proofs'
async function post(payload) {
  const response = await fetch(url, {method:'POST', body:JSON.stringify(payload)})
  assert.equal(response.status, 202)
  return (await response.json()).proof_id
}
async function check(ids, expected) {
  for (let i = 0; i < 240; i++) {
    const rows = await Promise.all(ids.map(async id => (await fetch(url+'/'+id)).json()))
    if (rows.every(r => ['valid','invalid','unresolved','error'].includes(r.status))) {
      assert.deepEqual(rows.map(r => r.status), expected)
      return
    }
    await wait(1000)
  }
  throw Error('Testnet settlement timed out')
}
try {
  const a = await post(first)
  const other = await post(membership)
  await check([a, await post(second)], ['valid','valid'])
  await check([await post(first),await post({...second,public_inputs:first.public_inputs})], ['valid','invalid'])
  assert.equal(q.get('SELECT status FROM proofs WHERE id=?',other).status, 'queued')
  assert.deepEqual(calls, [{size:2,ok:true},{size:2,ok:false},{size:1,ok:true},{size:1,ok:false}])
  const batches = q.all('SELECT id,parent,size,status,tx_hash FROM batches ORDER BY rowid')
  assert.equal(batches.length, calls.length)
  for (const [i, b] of batches.entries()) {
    assert.match(b.tx_hash,/^[a-f0-9]{64}$/)
    assert.equal(b.parent,i < 2 ? null : batches[1].id)
  }
  console.log(JSON.stringify({contract:id, membership:'queued separately, never submitted', batches}, null, 2))
} finally {
  server.close()
  q.close()
}
