import assert from 'node:assert/strict'

export function limb(x) {
  assert.match(x,/^\d+$/)
  const n = BigInt(x)
  assert(n < 2n**256n)
  return n.toString(16).padStart(64,'0')
}
export function g1([x,y,z]) {
  assert.equal(z,'1')
  return limb(x)+limb(y)
}
export function g2([x,y,z]) {
  assert.deepEqual(z,['1','0'])
  return [x[1],x[0],y[1],y[0]].map(limb).join('')
}
