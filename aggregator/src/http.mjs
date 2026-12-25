import {createServer} from 'node:http'

export function api(q,checkRpc=async()=>false){
  return createServer(async(req,res)=>{
    const send=(code,value)=>{
      res.writeHead(code,{'Content-Type':'application/json'})
      res.end(JSON.stringify(value))
    }
    const path=req.url
    if(req.method==='POST'&&path==='/v1/proofs'){
      let raw=''
      try{
        for await(const chunk of req){
          raw+=chunk
          if(raw.length>8192)return send(413,{error:'Payload too large'})
        }
        return send(202,q.add(JSON.parse(raw)))
      }catch{return send(400,{error:'Invalid proof payload or unsupported app_id'})}
    }
    if(req.method!=='GET')return send(405,{error:'Method not allowed'})
    if(path==='/health'){
      let rpcReachable=false
      try{ rpcReachable=await checkRpc() }catch{ /* Report an unavailable RPC without leaking connection details. */ }
      return send(200,{status:rpcReachable?'healthy':'degraded',rpcReachable})
    }
    if(path==='/v1/events'){
      res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'})
      res.write(': connected\n\n')
      q.clients.add(res)
      res.on('close',()=>q.clients.delete(res))
      return
    }
    if(path==='/v1/stats')return send(200,{app_ids:q.appIds,...q.get(`SELECT count(*) total_proofs,
      count(*) FILTER(WHERE status='valid') valid_count,count(*) FILTER(WHERE status='invalid') invalid_count,
      count(*) FILTER(WHERE status='unresolved') unresolved_count,count(*) FILTER(WHERE status='error') error_count,
      (SELECT count(*) FROM batches WHERE tx_hash IS NOT NULL) batches_submitted,
      (SELECT coalesce(sum(fee_stroops),0) FROM batches) total_fees FROM proofs`)})
    const proofFields='id,app_id,status,batch_id,error,created_at,updated_at'
    const batchFields='id,parent,status,tx_hash,size,cpu_instructions,fee_stroops,created_at,updated_at'
    if(path==='/v1/proofs')return send(200,q.all('SELECT '+proofFields+' FROM proofs ORDER BY rowid DESC LIMIT 100'))
    if(path==='/v1/batches')return send(200,q.all('SELECT '+batchFields+' FROM batches ORDER BY rowid DESC LIMIT 100'))
    const [,v,kind,id]=path.split('/')
    if(v==='v1'&&['proofs','batches'].includes(kind)&&id){
      const fields=kind==='proofs'?proofFields:batchFields
      const row=q.get('SELECT '+fields+' FROM '+kind+' WHERE id=?',id)
      if(row)return send(200,row)
    }
    send(404,{error:'Not found'})
  })
}
