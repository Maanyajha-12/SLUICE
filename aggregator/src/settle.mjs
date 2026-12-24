// An RPC exception propagates. Only an explicit false splits a batch.
export async function settle(proofs, verify, parent = null, remaining = Infinity) {
  if (!proofs.length) return []
  const result = await verify(proofs, parent)
  if (result?.status === 'error' || result?.status === 'unresolved')
    return proofs.map(proof => ({proof, batch:result.batch, status:result.status}))
  const ok = typeof result === 'boolean' ? result : result?.ok
  if (typeof ok !== 'boolean') throw new TypeError('Missing verifier decision')
  const batch = result.batch ?? null
  if (ok || proofs.length === 1) {
    return proofs.map(proof => ({proof, batch, status:ok ? 'valid' : 'invalid'}))
  }
  // A rejected group says nothing about any one member until we split it.
  if (remaining === 0) return proofs.map(proof => ({proof, batch, status:'unresolved'}))
  const mid = Math.floor(proofs.length / 2)
  const left = await settle(proofs.slice(0,mid), verify, batch, remaining - 1)
  const right = await settle(proofs.slice(mid), verify, batch, remaining - 1)
  return left.concat(right)
}
