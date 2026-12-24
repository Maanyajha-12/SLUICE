import {api} from './http.mjs'
import {queue} from './queue.mjs'
import {chain} from './chain.mjs'
const env=process.env
const q=queue(chain(),{path:env.SLUICE_DB_PATH||'./sluice.db',size:Number(env.SLUICE_BATCH_SIZE??8),
  flush:Number(env.SLUICE_FLUSH_MS??5000),retries:Number(env.SLUICE_MAX_RETRIES??3)})
api(q).listen(Number(env.FOLDGATE_API_PORT||8787),'127.0.0.1',()=>console.log('Aggregator ready'))
