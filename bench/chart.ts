import {readFileSync,copyFileSync} from 'node:fs'
import {chromium} from '../web/node_modules/playwright-core/index.mjs'
import assert from 'node:assert/strict'

const lines=readFileSync('bench/results.csv','utf8').trim().split('\n').slice(1).map(r=>r.split(','))
assert.equal(lines.length,26)
assert.equal(new Set(lines.map(r=>r[2])).size,26)
const labels=['Single','1','2','4','8','16']
const series=labels.map((label,i)=>{
 const values=lines.filter(r=>i?r[0]===label&&r[1]!=='baseline':r[1]==='baseline').map(r=>{
   assert.match(r[2],/^[0-9a-f]{64}$/)
   assert.equal(+r[4]/+r[0],+r[5])
   return +r[5]
 })
 assert.equal(values.length,i?5:1)
 return {label,mean:values.reduce((a,b)=>a+b)/values.length,min:Math.min(...values),max:Math.max(...values)}
})
console.table(series)
const max=Math.max(...series.map(s=>s.mean))
const browser=await chromium.launch({channel:'chrome'})
try {
 const page=await browser.newPage({viewport:{width:1100,height:560}})
 const bars=series.map(({label,mean},i)=>'<div><strong>'+mean.toFixed(1)+'</strong><b style="height:'+Math.round(260*mean/max)+'px;background:'+(i?'#11795e':'#a1afa9')+'"></b>'+label+'</div>').join('')
 await page.setContent('<style>body{font:18px sans-serif;padding:26px 50px;color:#163a31}h1{margin:8px 0}p{color:#50625b}section{display:flex;height:350px;align-items:end;justify-content:space-around}div{text-align:center}b{display:block;width:110px;margin:12px auto;border-radius:6px 6px 0 0}footer{text-align:center;margin-top:20px;color:#456156}</style><h1>Testnet fee per proof</h1><p>Stroops · Single-proof baseline and mean of five trials per batch size</p><section>'+bars+'</section><footer>Proofs per batch</footer>')
 await page.screenshot({path:'bench/chart.png'})
}finally{await browser.close()}
copyFileSync('bench/results.csv','web/public/results.csv')
copyFileSync('bench/isolation.csv','web/public/isolation.csv')
