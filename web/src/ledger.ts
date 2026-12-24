import {Client as Registry} from '../bindings/registry/src'
import {Client as Verifier} from '../bindings/verifier/src'
const options={networkPassphrase:'Test SDF Network ; September 2015',rpcUrl:'https://soroban-testnet.stellar.org'}
const registry=new Registry({...options,contractId:'CCRIV5U7PDMGBYSVQQOE6YRFIIZZ4DN4PERMM6FDMDMOKZJ77QELUESW'})
const verifier=new Verifier({...options,contractId:'CAAYAWZJLBAPDC4Z6IZB5CXCKQSFR6GGOYA3MN4EUDGTXJOZ4PMAJ7ZA'})
export const record='1c7c3c9bf3e285081739cf2be29350646e11621b02fcffb5566901f82259a65f'
export const batch='b9f82893d7eb2264f3c5c3a7f755c3ec2538f88d0e65601c86f25119010fbccd'
function bytes(s:string){
  if(!/^[0-9a-f]{64}$/i.test(s))throw Error('Enter a 64-digit hexadecimal digest.')
  return Uint8Array.from(s.match(/../g)!,x=>parseInt(x,16))
}
export async function lookup(id:string){
  return (await registry.is_recorded({record_digest:bytes(id)})).result
}
export async function confirmed(id:string){
  return (await verifier.is_verified({batch_id:bytes(id)})).result
}
