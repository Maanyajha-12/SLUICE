import {useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowUpRight,Check,Inbox,Layers,GitFork,ChartColumn,ScanLine,BookOpen,Wallet,Upload,Plus,Activity} from 'lucide-react'
import {poseidon2} from 'poseidon-lite'
import {lookup,confirmed,record,batch} from './ledger'
import example from './example.json'
// SIMULATED holders. All pre-generated proofs use the deployed key.
import demo from '../../contracts/sluice-verifier/tests/batch.json'
import './style.css'

const pages=['Proof intake','Batch builder','Failure isolation','Cost per proof','Holder check','Registry']
const icons=[Inbox,Layers,GitFork,ChartColumn,ScanLine,BookOpen]
type Row={id:string,status:string,batch_id:string,parent:string,tx_hash:string,size:number,fee_stroops:number,created_at:number,error:string}
const short=(s:string)=>s?s.slice(0,8)+'…'+s.slice(-5):'—'
function Tx({hash}:{hash:string}){return hash?<a target="_blank" rel="noreferrer" href={'https://stellar.expert/explorer/testnet/tx/'+hash}>{short(hash)} <ArrowUpRight size={13}/></a>:<>—</>}
function Status({value}:{value:string}){return <span className={'status '+value}>{value}</span>}
async function get(path:string){
  const r=await fetch(path)
  if(!r.ok)throw Error('Could not load '+path)
  return r.json()
}
function Holder(){
 const [key,setKey]=useState(''),[amount,setAmount]=useState(''),[msg,set]=useState('')
 async function run(){
  try{
   set('Checking…')
   if(!/^\d{1,77}$/.test(key)||BigInt(key)>=21888242871839275222246405745257275088548364400416034343698204186575808495617n||!/^\d{1,20}$/.test(amount)||BigInt(amount)>=2n**64n)throw Error('Enter a field element and unsigned 64-bit balance.')
   const tree=await get('/tree.json')
   let leaf=poseidon2([BigInt(key),BigInt(amount)])
   let row:bigint[]=tree.leaves.map(BigInt)
   let i=row.indexOf(leaf)
   if(i<0)throw Error('No matching leaf.')
   row=row.concat(Array(256-row.length).fill(0n))
   while(row.length>1){
    const sibling=row[i^1]
    leaf=poseidon2(i%2?[sibling,leaf]:[leaf,sibling])
    row=Array.from({length:row.length/2},(_,j)=>poseidon2(row.slice(2*j,2*j+2)))
    i>>=1
   }
   set(leaf===BigInt(tree.root)&&leaf===BigInt('0x'+demo.inputs[0][0])?'Inclusion verified':'Root mismatch')
  }catch(e){set(String(e))}
 }
 return <section><h2>Check membership locally</h2><p>Only leaf hashes are downloaded. Your key and balance stay in this browser.</p>
 <label>Leaf key<input value={key} onChange={e=>{setKey(e.target.value);set('')}}/></label>
 <label>Balance<input value={amount} onChange={e=>{setAmount(e.target.value);set('')}}/></label>
 <button onClick={()=>{setKey(example.leafKey);setAmount(example.balance);set('')}}>Use demo holder</button> <button className="primary" onClick={run}>Check inclusion</button><p role="status">{msg}</p></section>
}
function Records(){
 const [id,setId]=useState(record),[msg,set]=useState(''),[verified,show]=useState('Checking testnet…')
 useEffect(()=>{Promise.all([lookup(record),confirmed(batch)]).then(([r,b])=>show(r&&b?'Recorded · batch verified':'Record unavailable')).catch(()=>show('Testnet unavailable'))},[])
 return <section><h2>Recorded entries</h2><p>{verified}</p><code>{record}</code>
 <p>Batch {short(batch)} · <Tx hash="de5e6184140b8f075b5f326178ee6cb07ef5daf8f70525c8bbe1e791657a400e"/></p>
 <label>Record digest<input value={id} onChange={e=>{setId(e.target.value);set('')}}/></label>
 <button className="primary" onClick={async()=>{set('Checking…');try{set(await lookup(id)?'Recorded':'No matching record')}catch(e){set(String(e))}}}>Look up digest</button><p>{msg}</p></section>
}
function Costs({rows}:{rows:Row[]}){
 const [csv,set]=useState(''),[split,read]=useState<number[]>([])
 useEffect(()=>{fetch('/isolation.csv').then(r=>r.ok?r.text():'').then(s=>{if(s.startsWith('batch_size,'))read(s.trim().split('\n').slice(1).map(line=>Number(line.split(',')[4]))) }).catch(()=>read([]));fetch('/results.csv').then(r=>r.ok?r.text():'').then(set).catch(()=>set(''))},[])
 const points=csv.startsWith('batch_size,')?csv.trim().split('\n').slice(1).map(line=>{const r=line.split(',');return [r[1]==='baseline'?0:Number(r[0]),Number(r[5])]}):
 rows.filter(r=>r.status==='valid').map(r=>[r.size,r.fee_stroops/r.size])
 const sizes=Array.from(new Set(points.map(r=>r[0]))).filter(Number.isFinite).sort((a,b)=>a-b)
 const means=sizes.map(n=>{const group=points.filter(r=>r[0]===n);return group.reduce((sum,r)=>sum+r[1],0)/group.length})
 return <><section><h2>Mean fee per proof</h2><p>{csv.startsWith('batch_size,')?'Testnet · One single-proof baseline and five trials per batch size':'Live testnet batches · awaiting benchmark CSV'}</p>
 {!sizes.length&&<p>No settled batches yet.</p>}
 {sizes.map((n,i)=><div className="bar" key={n}><code>{n?'× '+n:'Single'}</code><div><b style={{width:100*means[i]/Math.max(...means)+'%'}}/></div>{means[i].toFixed(1)} stroops</div>)}
 {sizes[0]===0&&<><p>At {sizes.at(-1)} proofs, the mean fee per proof was {((1-means.at(-1)!/means[0])*100).toFixed(1)}% below the single-proof baseline.</p><a href="/results.csv" download>Download transaction data ↓</a></>}</section>
 {split.length>0&&<section><h2>Isolation cost</h2><p>One bad proof in a batch of 16 took {split.length} transactions and cost {split.reduce((a,b)=>a+b).toLocaleString('en-US')} stroops in total.</p><a href="/isolation.csv" download>Download isolation data ↓</a></section>}</>
}
function Flow(){
 return <svg className="flow" viewBox="0 0 460 160" aria-hidden>{Array.from({length:12},(_,i)=><g key={i}><path d={'M5 '+(14+i*12)+' C190 '+(14+i*12)+' 200 80 335 80 H460'} fill="none" stroke="#9af7c4" opacity={.28+i*.045}/><circle cx="5" cy={14+i*12} r="3" fill="#97f3bd"/></g>)}<circle cx="345" cy="80" r="23" fill="#a4f8be"/><path d="m335 80 7 7 13-15" fill="none" stroke="#102e29" strokeWidth="3"/></svg>
}
function App(){
 const [page,go]=useState(0),[proofs,show]=useState<Row[]>([]),[batches,list]=useState<Row[]>([])
 const [stats,statsSet]=useState<Record<string,number>>({}),[wallet,account]=useState('')
 const [notice,say]=useState(''),[online,connected]=useState(false),[busy,lock]=useState(false)
 const [filter,choose]=useState('All statuses'),[lookupMsg,report]=useState('')
 useEffect(()=>{
  let timer:number
  async function refresh(){
   try{
    const [p,b,s]=await Promise.all(['proofs','batches','stats'].map(x=>get('/v1/'+x)))
    show(p);list(b);statsSet(s);connected(true)
   }catch{connected(false)}
  }
  const stream=new EventSource('/v1/events')
  stream.onmessage=()=>{clearTimeout(timer);timer=window.setTimeout(refresh,100)}
  stream.onerror=()=>connected(false)
  stream.onopen=refresh
  refresh()
  const interval=setInterval(refresh,5000)
  return ()=>{clearInterval(interval);clearTimeout(timer);stream.close()}
 },[])
 async function send(n:number,tampered=false,file?:File){
  lock(true);say('Submitting…')
  try{
   const rows=file?[JSON.parse(await file.text())]:demo.proofs.slice(0,n).map((p,i)=>({
    app_id:'membership',proof:tampered&&i===1?{...p,c:demo.proofs[0].c}:p,public_inputs:demo.inputs[i]
   }))
   for(const row of rows){
    const response=await fetch('/v1/proofs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(row)})
    if(!response.ok)throw Error('Upload a membership proof in contract hex format.')
   }
   say(rows.length+' queued for verification')
  }catch(e){say(String(e))}finally{lock(false)}
 }
 async function connect(){
  try{account(await (await import('./wallet')).toggle(wallet));say('')}catch(e){say(String(e))}
 }
 const active=proofs.filter(p=>['submitted','batching','queued'].includes(p.status))
 const bad=proofs.filter(p=>p.status==='invalid'||p.status==='error')
 const rows=page===0?proofs.filter(p=>filter==='All statuses'||p.status===filter):page===2?batches.filter(b=>b.parent||b.status==='invalid'||b.status==='error'):batches
 return <><aside><div className="brand"><svg width="31" height="32" viewBox="0 0 31 32"><path fill="#087858" d="M1 1h29l-6 7H1zm0 11h21l-6 7H1zm0 11h13l-8 8H1z"/></svg>Foldgate</div>
 <small>Workspace</small><nav>{pages.map((p,i)=>{const Icon=icons[i];return <button key={p} className={page===i?'current':''} onClick={()=>{go(i);say('');report('')}}><Icon size={18}/>{p}</button>})}</nav>
 <div className="node"><Activity size={17}/>{online?'API connected':'Connecting to API…'}</div></aside>
 <main><header><span>Console　 /　 <strong>Membership</strong></span><div><span className="network">Stellar Testnet</span><button onClick={connect}><Wallet size={16}/>{wallet?short(wallet):'Connect wallet'}</button></div></header>
 <article><div className="banner"><b>DEMO MODE</b> Simulated holder data · Pre-generated Groth16 proofs · Live testnet transactions</div>
 <div className="title"><h1>{pages[page]}</h1>{page===0&&<label className="upload"><Upload size={16}/>Upload JSON<input type="file" accept=".json" hidden onChange={e=>{const f=e.target.files?.[0];if(f)send(1,false,f);e.target.value=''}}/></label>}</div>
 {notice&&<p role="status">{notice}</p>}
 {!online&&<p>Waiting for the aggregator on port 8787. Retrying automatically.</p>}
 {page===0&&<><div className="hero"><Flow/><small>Groth16　 /　 BN254</small><h2>Many proofs, one batch.</h2>
 <div className="actions"><button disabled={busy||!online} onClick={()=>send(8)}><Plus size={16}/>Submit 8 proofs</button><button disabled={busy||!online} onClick={()=>send(8,true)}>Test a bad proof</button></div></div>
 <div className="stats">{[['Total proofs','total_proofs'],['Verified','valid_count'],['Invalid','invalid_count'],['Batches sent','batches_submitted']].map(([label,key])=><div key={key}><span>{label}</span><strong>{stats[key]??'—'}</strong></div>)}</div></>}
 {page===1&&<section><h2>Active batch</h2><p>{active.length} in progress · Target 8 proofs · Flush after 5 seconds</p><div className="slots">{Array.from({length:8},(_,i)=><b key={i} className={i<active.length?'filled':''}/>)}</div>{lookupMsg&&<p>{lookupMsg}</p>}</section>}
 {page===2&&<section><h2>Isolated proofs</h2>{!bad.length&&<p>No rejected proofs in recent intake. Use “Test a bad proof” to run isolation.</p>}{bad.map(p=><p key={p.id}><code>{short(p.id)}</code> · {p.error} · Batch {short(p.batch_id)}</p>)}</section>}
 {page<3&&<section className="table"><div className="tablehead"><h2>{['Recent proofs','Batch history','Bisection steps'][page]}</h2>
 {page===0&&<select value={filter} onChange={e=>choose(e.target.value)}>{['All statuses','queued','batching','submitted','valid','invalid','error'].map(s=><option key={s}>{s}</option>)}</select>}</div>
 <div className="scroll"><table><thead><tr>{(page===0?['Proof ID','Status','Batch ID','Received','Transaction']:['Batch ID','Status','Proofs',page===1?'Fee (stroops)':'Parent','Transaction']).map(t=><th key={t}>{t}</th>)}</tr></thead>
 <tbody>{rows.map(r=><tr key={r.id}><td><code title={r.id}>{short(r.id)}</code></td><td><Status value={r.status}/></td>
 {page===0?<><td><code>{short(r.batch_id)}</code></td><td>{new Date(r.created_at).toLocaleTimeString()}</td><td><Tx hash={batches.find(b=>b.id===r.batch_id)?.tx_hash||''}/></td></>:<>
 <td>{r.size}</td><td>{page===1?r.fee_stroops??'—':short(r.parent)}</td><td><Tx hash={r.tx_hash}/> {page===1&&r.status==='valid'&&<button className="check" aria-label="Check batch" onClick={()=>{report('Checking…');confirmed(r.id).then(v=>report(short(r.id)+(v?' verified on testnet':' not recorded'))).catch(e=>report(String(e)))}}><Check size={14}/></button>}</td></>}</tr>)}</tbody></table></div>
 {!rows.length&&<p>{online?'No matching entries.':'Loading…'}</p>}</section>}
 {page===3&&<Costs rows={batches}/>}{page===4&&<Holder/>}{page===5&&<Records/>}
 </article></main></>
}
createRoot(document.getElementById('root')!).render(<App/>)
