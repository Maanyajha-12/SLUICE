import { Address, rpc, scValToNative } from '@stellar/stellar-sdk'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
import { chain } from '../aggregator/src/chain.mjs'
import { settle } from '../aggregator/src/settle.mjs'

// SIMULATED holder records, genuine Groth16 proofs under the testnet demo VK.
const { proofs, inputs } = JSON.parse(readFileSync('contracts/sluice-verifier/tests/batch.json', 'utf8'))
const items = proofs.map((proof: any, i: number) => ({ proof, public_inputs: inputs[i] }))
const csv = 'bench/results.csv'
const header = 'batch_size,trial,tx_hash,cpu_instructions,fee_stroops,cost_per_proof_stroops,source\n'
// The historical transaction is the reference. Never infer its cost from a batch.
async function baselineRow() {
  const docs = readFileSync('docs/testnet.md', 'utf8')
  const hash = docs.match(
    /^\| \[Valid\]\(https:\/\/stellar\.expert\/explorer\/testnet\/tx\/([a-f0-9]{64})\)/m,
  )?.[1]
  const id = docs.match(/^Contract (C[A-Z0-9]{55})$/m)?.[1]
  assert(hash && id, 'Missing single-proof baseline in docs/testnet.md')
  const server = new rpc.Server(process.env.SLUICE_RPC_URL || 'https://soroban-testnet.stellar.org', {
    timeout: 20000,
  })
  const result = await server.getTransaction(hash)
  assert.equal(result.txHash, hash)
  assert.equal(result.status, 'SUCCESS')
  assert.equal(scValToNative(result.returnValue), true)
  const tx = result.envelopeXdr.v1.tx
  assert.equal(tx.operations.length, 1)
  const call = tx.operations[0].body.invokeHostFunctionOp.hostFunction.invokeContract
  assert.equal(Address.fromScAddress(call.contractAddress).toString(), id)
  assert.equal(Buffer.from(call.functionName.bytes).toString(), 'verify_one')
  const cpu = tx.ext.sorobanData.resources.instructions
  const fee = Number(result.resultXdr.feeCharged)
  assert(Number.isSafeInteger(cpu) && cpu > 0 && Number.isSafeInteger(fee) && fee > 0)
  return [1, 'baseline', hash, cpu, fee, fee, 'phase3-envelope+charged'].join(',') + '\n'
}
const baseline = await baselineRow()
if (process.argv.includes('--baseline-only')) {
  process.stdout.write(baseline)
} else {
  const submit = chain()
  writeFileSync(csv, header + baseline)
  async function measure(group: any[], trial: string, path: string) {
    const batch: any = { id: randomBytes(32).toString('hex') }
    for (let attempt = 0; ; attempt++) {
      try {
        const { ok, fee } = await submit(group, batch, (envelope: string, hash: string, cpu: number) =>
          Object.assign(batch, { envelope, hash, cpu }),
        )
        const row = [
          group.length,
          trial,
          batch.hash,
          batch.cpu,
          fee,
          fee / group.length,
          'simulation+charged',
        ].join(',')
        console.log(row, ok)
        appendFileSync(path, row + '\n')
        return ok
      } catch (e) {
        if (attempt >= 3) throw e
        console.warn(String(e).slice(0, 180))
        await wait(1500 * 2 ** attempt)
      }
    }
  }
  for (const n of [16, 8, 4, 2, 1]) {
    for (let i = 1; i <= 5; i++) {
      if (!(await measure(items.slice(0, n), String(i), csv))) throw Error('Valid batch rejected')
    }
  }
  const bad = structuredClone(items)
  bad[1].proof.c = bad[0].proof.c
  let calls = 0
  writeFileSync('bench/isolation.csv', header)
  const results = await settle(bad, (group: any[]) => measure(group, String(++calls), 'bench/isolation.csv'))
  if (results.some((r: any, i: number) => r.status !== (i === 1 ? 'invalid' : 'valid')))
    throw Error('Isolation mismatch')
  console.log('Isolation calls', calls)
}
