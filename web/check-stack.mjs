// Run alongside make demo. No test fixtures, writes or proof submissions.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

function luminance(rgb) {
  const linear = rgb.match(/\d+/g).map(Number).map(value => {
    const v = value / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722
}

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const requests = []
  page.on('request', request => {
    if (/^https?:\/\/fonts\.(googleapis|gstatic)\.com/.test(request.url())) requests.push(request.url())
  })
  await page.goto('http://127.0.0.1:' + (process.env.SLUICE_WEB_PORT || 5173) + '/console')
  const cards = page.locator('.proof-steps li')
  await cards.first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  assert.deepEqual(await cards.locator('h3').allTextContents(), ['Submit', 'Batch', 'Isolate'])
  assert.deepEqual(await cards.locator('p').allTextContents(), [
    'Proofs enter the queue.',
    'One transaction verifies the set.',
    'A bad proof is found and rejected alone.',
  ])
  for (const selector of ['.spread p', '.steps-heading a', '.proof-steps h3', '.proof-steps li p', '.proof-steps li span']) {
    const [fg, bg, size] = await page.locator(selector).first().evaluate(el => {
      let box = el
      while (getComputedStyle(box).backgroundColor === 'rgba(0, 0, 0, 0)') box = box.parentElement
      return [getComputedStyle(el).color, getComputedStyle(box).backgroundColor, parseFloat(getComputedStyle(el).fontSize)]
    })
    const [dark, light] = [luminance(fg), luminance(bg)].sort((a, b) => a - b)
    const ratio = (light + 0.05) / (dark + 0.05)
    console.log(selector, fg, bg, ratio.toFixed(4))
    assert(ratio >= (size >= 24 ? 3 : 4.5))
  }

  for (const [width, height, motion] of [
    [1440, 900, 'no-preference'], [1100, 720, 'no-preference'], [760, 820, 'no-preference'],
    [759, 820, 'no-preference'], [390, 844, 'no-preference'], [1440, 900, 'reduce'],
  ]) {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: motion })
    await page.evaluate(() => window.scrollTo(0, 0))
    const sticky = width >= 760 && motion === 'no-preference'
    const positions = await cards.evaluateAll(steps => steps.map(step => getComputedStyle(step).position))
    assert(positions.every(value => value === (sticky ? 'sticky' : 'static')))
    const controls = page.locator('.intake-tools, .stats, #proof-controls')
    const offsets = () => controls.evaluateAll(items => items.map(el => el.getBoundingClientRect().top + scrollY))
    const before = await offsets()
    await cards.last().evaluate(el => scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight * 0.07))
    const rects = await cards.evaluateAll(items => items.map(el => el.getBoundingClientRect().toJSON()))
    for (let i = 1; i < rects.length; i++) {
      assert(rects[i].top > rects[i - 1].top)
      assert.equal(rects[i].top < rects[i - 1].bottom, sticky)
    }
    assert.deepEqual(await offsets(), before)
    const skip = page.getByRole('link', { name: 'Skip to controls' })
    await skip.focus()
    await page.keyboard.press('Enter')
    assert(await page.locator('#proof-controls').evaluate(el => {
      const r = el.getBoundingClientRect()
      return document.activeElement === el && document.elementFromPoint(r.x + 8, r.y + 8) === el
    }))
    console.log(width, motion, 'passed')
  }
  for (let i = 1; i < 6; i++) {
    await page.locator('nav button').nth(i).click()
    await page.locator('.scene' + i).waitFor()
    assert.equal(await cards.count(), 0)
  }
  assert.deepEqual(requests, [])
} finally {
  await browser.close()
}
