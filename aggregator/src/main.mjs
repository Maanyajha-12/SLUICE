import {api} from './http.mjs'
import {queue} from './queue.mjs'
import {rpc} from '@stellar/stellar-sdk'
import {chain} from './chain.mjs'
const env=process.env
const secondary=env.SLUICE_MULTIPLIER_VERIFIER_ID
if(secondary && secondary===env.SLUICE_VERIFIER_ID) throw Error('Verifier groups require distinct contracts')
const multiplier=secondary ? chain({...env,SLUICE_VERIFIER_ID:secondary}) : undefined
const q=queue(chain(),{multiplier,path:env.SLUICE_DB_PATH||'./sluice.db',size:Number(env.SLUICE_BATCH_SIZE??8),
  maxDepth:env.SLUICE_MAX_ISOLATION_DEPTH ? Number(env.SLUICE_MAX_ISOLATION_DEPTH) : Infinity,
  flush:Number(env.SLUICE_FLUSH_MS??5000),retries:Number(env.SLUICE_MAX_RETRIES??3)})
const probe=new rpc.Server(env.SLUICE_RPC_URL||'https://soroban-testnet.stellar.org',{timeout:5000})
api(q,async()=> (await probe.getHealth()).status==='healthy').listen(Number(env.SLUICE_API_PORT||8787),'127.0.0.1',()=>console.log('Aggregator ready'))
