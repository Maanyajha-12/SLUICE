// Read-only receipt check. Requires a testnet RPC retaining these transactions.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { rpc, Address, scValToNative } from '@stellar/stellar-sdk'

const read = name => JSON.parse(readFileSync(new URL(name,import.meta.url)))
const {contract, deployment, initialization, batches} = read('testnet.json')
const {key, samples: [a,b]} = read('samples.json')
const rpcServer = new rpc.Server(process.env.SLUICE_RPC_URL || 'https://soroban-testnet.stellar.org')
const bytes = value => typeof value === 'string' ? Uint8Array.from(Buffer.from(value,'hex')) :
  Array.isArray(value) ? value.map(bytes) :
  Object.fromEntries(Object.entries(value).map(([k,v]) => [k,bytes(v)]))

async function fetchTx(hash) {
  const tx = await rpcServer.getTransaction(hash)
  assert.equal(tx.status,'SUCCESS')
  assert.equal(tx.txHash,hash)
  return tx
}
async function invocation(hash, method) {
  const tx = await fetchTx(hash)
  const call = tx.envelopeXdr.v1.tx.operations[0].body.invokeHostFunctionOp.hostFunction.invokeContract
  assert.equal(Address.fromScAddress(call.contractAddress).toString(),contract)
  assert.equal(Buffer.from(call.functionName.bytes).toString(),method)
  return {args:call.args.map(x=>scValToNative(x)),result:scValToNative(tx.returnValue)}
}
assert.equal(scValToNative((await fetchTx(deployment)).returnValue),contract)
const init = await invocation(initialization,'initialize')
assert.deepEqual(init.args[1],bytes(key))
console.log('Deployment and initialization key match',contract)
const bad = {...b,public_inputs:a.public_inputs}
const groups = [[a,b],[a,bad],[a],[bad]]
assert.equal(batches.length,groups.length)
for (const [i,group] of groups.entries()) {
  const row = batches[i]
  const {args,result} = await invocation(row.tx_hash,'verify_batch')
  assert.deepEqual(args,bytes([group.map(x=>x.proof),group.map(x=>x.public_inputs),row.id]))
  assert.equal(result,[true,false,true,false][i])
  assert.equal(row.status,result?'valid':'invalid')
  assert.equal(row.size,group.length)
  assert.equal(row.parent,i<2?null:batches[1].id)
  console.log(row.tx_hash,group.length,result)
}
