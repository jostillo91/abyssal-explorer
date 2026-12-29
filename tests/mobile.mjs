// Run against a local Vite production preview, never a player's real save.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  await mkdir('test-results', { recursive: true })
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1.25,
    isMobile: true,
    hasTouch: true,
  })
  page.setDefaultTimeout(30000)
  const errors = []
  // Verify the hosted build actually decodes and starts the new prompts.
  // Use the visible caption text to identify cues, even when captions are hidden.
  const narrated = new Set()
  page.on('console', (msg) => {
    if (msg.text().startsWith('Pip spoke: ')) narrated.add(msg.text().slice(11))
  })
  await page.addInitScript(() => {
    const proto = AudioBufferSourceNode.prototype
    const start = proto.start
    proto.start = function (...args) {
      const result = start.apply(this, args)
      if (args.length === 3 && this.buffer && this.context.state === 'running') {
        const output = document.querySelector('#little output')
        if (output?.textContent) console.log('Pip spoke: ' + output.textContent)
      }
      return result
    }
  })
  page.on('close', () => console.log('Page closed'))
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url())
  })
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('THREE')) errors.push(m.text())
  })
  const btn = (id) => page.locator('[data-pip="' + id + '"]')
  const click = async (id) => {
    if (id.startsWith('care')) {
      // Rescue bubbles bob in the water. Tap their current rendered center.
      await btn(id).waitFor()
      const rect = await btn(id).boundingBox()
      assert(rect)
      await page.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2)
    } else await btn(id).tap()
  }
  const snap = async (id) => {
    await page.screenshot({ type: 'jpeg', quality: 72, path: 'test-results/' + id + '.jpg' })
  }
  const layout = async (name) => {
    const result = await page.evaluate(() =>
      Array.from(document.querySelectorAll('#little button'))
        .filter((b) => b.offsetWidth && getComputedStyle(b).visibility === 'visible')
        .flatMap((b) => {
          const r = b.getBoundingClientRect()
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('button')
          return hit === b ? [] : [[b.dataset.pip, hit?.dataset.pip]]
        }),
    )
    console.log(name, 'covered centers', result)
    assert.deepEqual(result, [])
  }
  const fieldTap = async (name, shot) => {
    const el = page.getByRole('button', { name, exact: true }).first()
    await el.waitFor({ timeout: 90000 })
    if (shot) await snap(shot)
    const box = await el.boundingBox()
    assert(box)
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
    console.log('trail', name)
  }
  const mantaTrail = async () => {
    await fieldTap('Drifting plankton', 'cloud')
    await btn('trail3').waitFor({ timeout: 90000 })
    await snap('feeding')
    await layout('feeding')
    for (let i = 0; i < 3; i++) await fieldTap('Drifting plankton')
  }
  const started = Date.now()
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/?pip', { timeout: 90000 })
  await btn('pip').waitFor()
  console.log('Play button ready in', Date.now() - started, 'ms')
  await click('pip')
  await click('pip')
  await btn('journey').waitFor()
  await snap('swim')
  await layout('swim')
  await click('journey')
  const answer = (name) => page.getByRole('button', { name, exact: true }).tap()
  await page.getByRole('button', { name: 'Striped clownfish', exact: true }).waitFor({ timeout: 90000 })
  await click('pause')
  await click('play')
  await click('map')
  await click('back')
  await fieldTap('Striped clownfish', 'dot')
  await fieldTap('Pink tentacles', 'shelter')
  // Wait for the close-up. During the reward animation the swim HUD has a different deck button.
  await page.getByRole('button', { name: 'Sea anemone', exact: true }).waitFor({ timeout: 90000 })
  await click('deck')
  await btn('gearTab').waitFor()
  await click('back')
  await answer('Rock')
  await page.locator('.answer.reveal').waitFor()
  await snap('hint')
  await answer('Sea anemone')
  await click('continue')
  await click('pause')
  await click('play')
  await mantaTrail()
  await answer('Follow the manta ray')
  await page.touchscreen.tap(260, 325)
  await page.waitForTimeout(3300)
  await snap('passage')
  await page.waitForTimeout(6000)
  await snap('jellies')
  await click('deckReward')
  await snap('camera')
  await click('useTool')
  await page.locator('.instant').waitFor({ state: 'attached' })
  await click('deck')
  await click('gearTab')
  await click('gallery')
  await btn('shot0').waitFor()
  await snap('photos')
  assert(
    await btn('shot0')
      .locator('img')
      .evaluate((i) => i.naturalWidth > 0),
  )
  await click('shot0')
  await snap('exposure')
  await click('back')
  await click('back')
  await click('journey')
  await fieldTap('Hidden eyes', 'camouflage')
  await btn('trail2').waitFor({ timeout: 90000 })
  await fieldTap('Hidden eyes', 'grotto')
  await btn('continue').waitFor({ timeout: 90000 })
  await page.waitForTimeout(2000)
  await snap('octopus')
  await page.touchscreen.tap(195, 422)
  await page.waitForTimeout(1300)
  await snap('disguise')
  await click('continue')
  await fieldTap('Send a click', 'arch')
  await fieldTap('Fish behind bubbles', 'echo')
  await snap('dolphin')
  await answer('Send out clicks')
  await answer('School of fish')
  await click('continue')
  await btn('care0').waitFor({ timeout: 90000 })
  await snap('rescue')
  await click('care0')
  const swipe = await page.context().newCDPSession(page)
  for (const [type, x] of [
    ['touchStart', 189],
    ['touchMove', 224],
    ['touchEnd', 0],
  ]) {
    await swipe.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 229 }] : [] })
  }
  await btn('care1').waitFor()
  await click('pause')
  await click('play')
  await click('map')
  await click('back')
  for (let i = 1; i < 9; i++) {
    await click('care' + i)
    if (i === 6) await snap('shells')
  }
  await click('journey')
  await fieldTap('Whale flukes', 'calf')
  for (let i = 0; i < 2; i++) {
    await page.locator('.trailHit.reveal').waitFor({ timeout: 90000 })
    await snap('call' + i)
    await page.locator('.trailHit.reveal').tap()
    await page.locator('.trailHit.reveal:visible').waitFor({ state: 'hidden' })
  }
  await answer('Mother humpback')
  await click('continue')
  await page.locator('[data-pip="follow"][aria-pressed="false"]').waitFor({ timeout: 90000 })
  await snap('lookout')
  await page.locator('#little[data-parade="passing"]').waitFor({ timeout: 90000 })
  await snap('migration')
  console.log('Pip mission prompts played', Array.from(narrated))
  await click('deck')
  for (const [width, height] of [
    [320, 568],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await snap('deck-' + width)
    await layout('deck-' + width)
  }
  async function findHaven(tool) {
    await btn('haven').waitFor({ timeout: 90000 })
    await click('haven')
    await page.waitForFunction(
      (tool) => JSON.parse(localStorage.getItem('abyssal.pip.guardians.v1')).revealed.includes(tool),
      tool,
      { timeout: 90000 },
    )
    await snap('haven-' + tool)
    console.log('Found habitat with', tool)
  }
  await click('gearTab')
  await layout('gear')
  await click('sonar')
  await click('useTool')
  await findHaven('sonar')
  await click('deck')
  await click('gearTab')
  await click('sub')
  await btn('useTool').waitFor()
  await snap('sub')
  await findHaven('sub')
  await click('useTool')
  await page.reload({ timeout: 90000 })
  await click('pip')
  await click('pip')
  await btn('journey').waitFor()
  // A real touch in the water, without opening a map or a chapter menu.
  await page.touchscreen.tap(334, 280)
  const local = page.locator('[data-pip="journey"][data-garden="manta"]')
  await local.waitFor({ timeout: 90000 })
  await snap('pearl')
  await local.tap()
  await mantaTrail()
  await answer('Follow the manta ray')
  await click('continue')
  await local.waitFor({ timeout: 90000 })
  await snap('bloom')
  await click('deck')
  await btn('chapter5').waitFor()
  await click('gearTab')
  await click('gallery')
  await btn('shot0').waitFor()
  await click('photo-whale')
  await page.locator('[data-pip="useTool"].readyShot[data-subject="whale"]').waitFor({ timeout: 90000 })
  await click('useTool')
  await page.locator('.instant').waitFor({ state: 'attached' })
  await page.waitForFunction(
    () => !!JSON.parse(localStorage.getItem('abyssal.pip.wildlife.v1') || '{}').whale,
    undefined,
    { timeout: 10000 },
  )
  await findHaven('camera')
  await click('deck')
  await click('gearTab')
  await click('gallery')
  await click('photo-whale')
  await page.locator('.fullSnap img').waitFor()
  await snap('whale-portrait')
  console.log('Distinct recorded prompts started:', narrated.size)
  assert(
    [...narrated].some(
      (line) =>
        line.includes('striped clownfish') ||
        line.includes('golden specks') ||
        line.includes('bubbles are calling'),
    ),
  )
  assert(![...narrated].some((line) => line.includes('wave swept Dot')))
  assert.deepEqual(errors, [])
  console.log('All six missions, phone rotation, photo, sub, sonar, pause, map and reload passed')
} catch (error) {
  const page = browser.contexts()[0]?.pages()[0]
  if (page) {
    console.log('Stopped at', await page.locator('#little').getAttribute('data-scene'))
    await page.screenshot({ path: 'test-results/interrupted.jpg' })
  }
  throw error
} finally {
  await browser.close()
  server.httpServer.close()
}
