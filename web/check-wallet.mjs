// MOCK extension only. This exercises the actual kit picker and application disconnect.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { Keypair } from '@stellar/stellar-sdk'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
await server.listen()
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage()
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const address = Keypair.random().publicKey()
  await page.addInitScript(publicKey => {
    window.rabet = { connect: async () => ({ publicKey }) }
  }, address)
  await page.route('**/v1/**', route => route.fulfill({ status: 503 }))
  await page.goto(server.resolvedUrls.local[0] + 'console')
  const button = page.locator('header button')
  const idle = 'Wallet not yet verified.'
  await page.getByRole('button', { name: idle }).click()
  for (const name of ['Freighter', 'xBull', 'LOBSTR', 'Rabet']) {
    await page.getByText(name, { exact: true }).first().waitFor()
    console.log(name, 'listed')
  }
  await page.getByText('Rabet', { exact: true }).first().click()
  const short = address.slice(0, 8) + '…' + address.slice(-5)
  await page.getByRole('button', { name: 'Disconnect wallet ' + short }).waitFor()
  assert.equal((await button.innerText()).trim(), short)
  await button.click()
  await page.getByRole('button', { name: idle }).waitFor()
  assert.equal((await button.innerText()).trim(), idle)
  assert.equal(await button.getAttribute('aria-label'), null)
  await button.click()
  await page.getByText('Freighter', { exact: true }).first().waitFor()
  assert.deepEqual(errors, [])
  console.log('Test extension address cleared and picker reopened')
} finally {
  await browser?.close()
  await server.close()
}
