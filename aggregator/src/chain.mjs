import {rpc,Contract,Keypair,Networks,TransactionBuilder,nativeToScVal,scValToNative} from '@stellar/stellar-sdk'
import {setTimeout as wait} from 'node:timers/promises'

const bytes = hex => Buffer.from(hex,'hex')
const symbols = {a:['symbol'],b:['symbol'],c:['symbol']}
export function chain(config=process.env) {
  const networkPassphrase=config.SLUICE_NETWORK_PASSPHRASE || Networks.TESTNET
  if(networkPassphrase!==Networks.TESTNET) throw Error('Testnet only')
  const server=new rpc.Server(config.SLUICE_RPC_URL || 'https://soroban-testnet.stellar.org',{timeout:20000})
  const key=Keypair.fromSecret(config.SLUICE_SUBMITTER_SECRET)
  const contract=new Contract(config.SLUICE_VERIFIER_ID)
  return async (items,batch,save) => {
    let tx
    if(batch.envelope){
      tx=TransactionBuilder.fromXDR(batch.envelope,networkPassphrase)
    }else{
      const proofs=items.map(({proof:{a,b,c}})=>({a:bytes(a),b:bytes(b),c:bytes(c)}))
      const inputs=items.map(x=>x.public_inputs.map(bytes))
      const op=contract.call('verify_batch',nativeToScVal(proofs,{type:symbols}),
        nativeToScVal(inputs),nativeToScVal(bytes(batch.id)))
      const account=await server.getAccount(key.publicKey())
      const raw=new TransactionBuilder(account,{fee:'100',networkPassphrase})
        .addOperation(op).setTimeout(180).build()
      const simulation=await server.simulateTransaction(raw)
      if(!rpc.Api.isSimulationSuccess(simulation)) throw Error(simulation.error || 'Simulation failed')
      tx=rpc.assembleTransaction(raw,simulation).build()
      tx.sign(key)
      save(tx.toXDR(),Buffer.from(tx.hash()).toString('hex'),simulation.transactionData.build().resources.instructions)
    }
    const hash=Buffer.from(tx.hash()).toString('hex')
    let result=await server.getTransaction(hash)
    if(result.status==='NOT_FOUND'){
      const sent=await server.sendTransaction(tx)
      if(!['PENDING','DUPLICATE'].includes(sent.status)) throw Error('Submission '+sent.status)
      for(let i=0;i<25 && result.status==='NOT_FOUND';i++){
        await wait(2000)
        result=await server.getTransaction(hash)
      }
    }
    if(result.status!=='SUCCESS') throw Error('Transaction '+result.status)
    const ok=scValToNative(result.returnValue)
    if(typeof ok!=='boolean') throw Error('Unexpected verifier response')
    return {ok,fee:Number(result.resultXdr.feeCharged)}
  }
}
