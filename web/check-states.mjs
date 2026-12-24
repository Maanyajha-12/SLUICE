// MOCK transport only. Empty and failed responses must not imply verification.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
const server = await createServer({
  server: { port: 0, host: '127.0.0.1' },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const url = server.resolvedUrls.local[0] + 'console'
  const pages = [
    'Proof intake',
    'Batch builder',
    'Failure isolation',
    'Cost per proof',
    'Holder check',
    'Registry',
  ]
  const empty = [
    'No matching proofs.',
    'No batches yet.',
    'No bisection steps yet.',
    'No benchmark rows available.',
    'No holder leaves available.',
    'No matching transactions in recent batches.',
  ]
  for (const mode of ['loading', 'empty', 'failed']) {
    const p = await browser.newPage({ reducedMotion: 'reduce' })
    p.setDefaultTimeout(6000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    let release
    const barrier = new Promise((resolve) => {
      release = resolve
    })
    await p.route('**/*', async (r) => {
      const u = new URL(r.request().url())
      const path = u.pathname
      if (path === '/v1/events') return r.fulfill({ status: 204 })
      if (u.hostname === 'soroban-testnet.stellar.org') return r.abort()
      if (
        !path.startsWith('/v1/') &&
        !path.endsWith('.csv') &&
        path !== '/tree.json'
      )
        return r.continue()
      if (mode === 'loading') await barrier
      if (mode === 'failed') return r.fulfill({ status: 503 })
      if (path.endsWith('.csv')) return r.fulfill({ body: '' })
      return r.fulfill({
        json:
          path === '/tree.json'
            ? { root: '0', leaves: [] }
            : path === '/v1/stats'
              ? { total_proofs: 0 }
              : [],
      })
    })
    try {
      await p.goto(url, { waitUntil: 'domcontentloaded' })
      for (const [i, name] of pages.entries()) {
        await p.locator('nav button').nth(i).click()
        const check = (t) => p.getByText(t, { exact: false }).first().waitFor()
        if (mode === 'empty') await check(empty[i])
        else
          await check(
            (mode === 'loading'
              ? 'Loading aggregator data for '
              : 'Aggregator unavailable for ') + name,
          )
        if (i === 3 && mode !== 'empty') {
          await check(
            mode === 'failed'
              ? 'Benchmark CSV unavailable'
              : 'Loading benchmark fees',
          )
          await check(
            mode === 'failed'
              ? 'Isolation CSV unavailable'
              : 'Loading isolation fees',
          )
        }
        if (i === 4 && mode !== 'empty')
          await check(
            mode === 'failed'
              ? 'Unable to load the holder tree'
              : 'Loading holder tree',
          )
        if (i === 5) await check('Testnet unavailable')
        console.log(name, mode, 'passed')
      }
      assert.deepEqual(errors, [])
    } finally {
      release()
      await p.close()
    }
  }
} finally {
  await browser.close()
  await server.close()
}
