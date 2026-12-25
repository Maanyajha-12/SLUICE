import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {createHash,randomUUID} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
import {settle} from './settle.mjs'

const hash = s=>createHash('sha256').update(s).digest('hex')
export function validate(data,secondary=false){
  const {app_id,proof,public_inputs}=data??{}
  const hex=(v,n)=>typeof v==='string' && v.length===n && /^[a-f0-9]+$/i.test(v)
  if((app_id!=='membership' && !(secondary && app_id==='multiplier')) || !hex(proof?.a,128)|| !hex(proof.b,256)|| !hex(proof.c,128)
      || !Array.isArray(public_inputs)||public_inputs.length!==1|| !hex(public_inputs[0],64)
      || BigInt('0x'+public_inputs[0])>=BigInt('0x30644e72e131a029b85045b68181585d2833e84879b9709143e1f593f0000001'))
    throw Error('Expected a configured app and a proof with hex a, b, c and one canonical public input')
  return {app_id,proof:{a:proof.a,b:proof.b,c:proof.c},public_inputs}
}

export function queue(verify,{multiplier,path=':memory:',size=8,flush=5000,retries=3,backoff=1000,maxDepth=Infinity}={}){
  if(![size,flush,retries].every(Number.isSafeInteger)||size<1||size>32||flush<1||retries<0)
    throw Error('Invalid queue configuration')
  if(maxDepth!==Infinity && (!Number.isSafeInteger(maxDepth)||maxDepth<0))throw Error('Invalid isolation depth')
  const routes=new Map([['membership',verify]])
  if(multiplier) routes.set('multiplier',multiplier)
  const db=new DatabaseSync(path)
  db.exec(readFileSync(new URL('../db/schema.sql',import.meta.url),'utf8'))
  const run=(q,...p)=>db.prepare(q).run(...p)
  const get=(q,...p)=>db.prepare(q).get(...p)
  const all=(q,...p)=>db.prepare(q).all(...p)
  const clients=new Set()
  function event(id,status,batch=null,error=null){
    const now=Date.now()
    run('UPDATE proofs SET status=?,batch_id=?,error=?,updated_at=? WHERE id=?',status,batch,error,now,id)
    run('INSERT INTO events(proof_id,status,batch_id,created_at) VALUES(?,?,?,?)',id,status,batch,now)
    for(const c of clients)c.write('data: '+JSON.stringify({proof_id:id,status,batch_id:batch,error})+'\n\n')
  }
  function add(body){
    const payload=JSON.stringify(validate(body,!!multiplier)), id=randomUUID(), now=Date.now()
    run('INSERT INTO proofs(id,app_id,payload_hash,payload,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?)',
      id,body.app_id,hash(payload),payload,'queued',now,now)
    event(id,'queued')
    schedule()
    return {proof_id:id,status:'queued'}
  }
  async function submit(items,parent){
    const id=hash(items.map(x=>x.id).join(','))
    const now=Date.now()
    run("INSERT OR IGNORE INTO batches(id,parent,status,size,created_at,updated_at) VALUES(?,?,'batching',?,?,?)",id,parent,items.length,now,now)
    const read=()=>get('SELECT * FROM batches WHERE id=?',id)
    if(['valid','invalid'].includes(read().status))return {ok:read().status==='valid',batch:id}
    for(const x of items) event(x.id,'batching',id)
    const save=(envelope,tx,cpu)=>{
      run("UPDATE batches SET status='submitted',envelope=?,tx_hash=?,cpu_instructions=?,updated_at=? WHERE id=?",envelope,tx,cpu,Date.now(),id)
      for(const x of items)event(x.id,'submitted',id)
    }
    const failures=get('SELECT count(*) n FROM attempts WHERE batch_id=? AND error IS NOT NULL',id).n
    for(let i=failures;i<=retries;i++){
      const attempt=run('INSERT INTO attempts(batch_id,attempt_no,created_at) VALUES(?,?,?)',id,i+1,Date.now()).lastInsertRowid
      try{
        const app=items[0].app_id
        const payloads=items.map(x=>JSON.parse(x.payload))
        if(!routes.has(app)||items.some((x,i)=>x.app_id!==app||payloads[i].app_id!==app))
          throw Error('Mixed or unconfigured verifier group')
        const {ok,fee}=await routes.get(app)(payloads,read(),save)
        if(typeof ok!=='boolean')throw Error('Missing decision')
        run('UPDATE batches SET status=?,fee_stroops=?,updated_at=? WHERE id=?',ok?'valid':'invalid',fee,Date.now(),id)
        return {ok,batch:id}
      }catch(err){
        const reason=String(err.message).slice(0,300)
        run('UPDATE attempts SET error=? WHERE id=?',reason,attempt)
        if(i===retries)break
        await wait(backoff*2**i)
      }
    }
    run("UPDATE batches SET status='error',updated_at=? WHERE id=?",Date.now(),id)
    // Keep successful siblings when a branch exhausts its retries.
    return {status:'error',batch:id}
  }
  let timer,busy=false,closed=false
  function schedule(){
    if(closed||busy)return
    clearTimeout(timer)
    // Each key has an independent flush deadline. Serialize submissions for the shared account.
    const row=get(`SELECT app_id,min(created_at) oldest,count(*) n FROM proofs
      WHERE status='queued' GROUP BY app_id
      ORDER BY CASE WHEN count(*)>=? THEN min(created_at) ELSE min(created_at)+? END,min(rowid)
      LIMIT 1`,size,flush)
    const resume=get("SELECT root_id FROM proofs WHERE status IN ('batching','submitted') LIMIT 1")
    if(!row&&!resume)return
    timer=setTimeout(()=>drain(resume?.root_id,row?.app_id),resume||row.n>=size?0:Math.max(0,row.oldest+flush-Date.now()))
  }
  async function drain(root,app){
    busy=true
    try{
      const rows=root?all('SELECT * FROM proofs WHERE root_id=? ORDER BY rowid',root):
        all("SELECT * FROM proofs WHERE status='queued' AND app_id=? ORDER BY rowid LIMIT ?",app,size)
      if(!root){
        root=randomUUID()
        db.exec('BEGIN IMMEDIATE')
        for(const x of rows)run("UPDATE proofs SET root_id=?,status='batching' WHERE id=?",root,x.id)
        db.exec('COMMIT')
      }
      const decisions=await settle(rows,submit,null,maxDepth)
      db.exec('BEGIN IMMEDIATE')
      for(const {proof,batch,status} of decisions){
        const failed=get('SELECT status FROM batches WHERE id=?',batch).status==='error'
        const reason=failed?get('SELECT error FROM attempts WHERE batch_id=? ORDER BY id DESC LIMIT 1',batch)?.error:
          status==='invalid'?'Verifier rejected proof':status==='unresolved'?'Isolation depth limit reached':null
        event(proof.id,failed?'error':status,batch,reason)
      }
      db.exec('COMMIT')
    } finally {busy=false;schedule()}
  }
  schedule()
  return {add,get,all,clients,appIds:[...routes.keys()],close(){closed=true;clearTimeout(timer);for(const c of clients)c.end();if(!busy)db.close()}}
}
