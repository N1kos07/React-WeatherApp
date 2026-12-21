import { checkFeatures, checkProvider } from './features.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import worker from '../dist/server/index.js'

// Exercise the production Worker and client together without listening on a port or using a key.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(5000)
  const issues = []
  page.on('console', msg => {
    if (['warning', 'error'].includes(msg.type())) issues.push(msg.text())
  })
  page.on('pageerror', error => issues.push(error.message))

  let forceNight
  let resume
  await page.route('https://daybreak.test/**', async route => {
    const url = new URL(route.request().url())
    if (url.searchParams.get('city') === 'London' && forceNight === undefined) await new Promise(resolve => { resume = resolve })
    if (url.searchParams.get('city') === 'Failure') return route.fulfill({ json: { error: 'Couldn’t load the weather. Please try again in a moment.' } })
    const response = await worker.fetch(new Request(url), {})
    if (forceNight !== undefined && url.pathname === '/api/weather') {
      const result = await response.json()
      result.data.night = forceNight
      return route.fulfill({ json: result })
    }
    await route.fulfill({ body: Buffer.from(await response.arrayBuffer()), headers: Object.fromEntries(response.headers) })
  })

  const city = page.getByRole('combobox')
  const button = page.getByRole('button', { name: 'Search', exact: true })
  const alert = page.getByRole('alert')
  const rows = page.getByRole('listitem')
  const capture = async name => {
    if (process.env.CAPTURE_DIR) {
      await page.screenshot({ path: process.env.CAPTURE_DIR + '/' + name + '.png', fullPage: !name.startsWith('details-'), animations: 'disabled' })
    }
  }
  await page.goto('https://daybreak.test/')
  await page.getByRole('heading', { name: 'Vancouver, CA' }).waitFor()
  assert.equal(await rows.count(), 5)
  const landscape = page.locator('.landscape img')
  await landscape.evaluate(img => img.decode())
  await page.locator('.jump').click()
  await page.waitForFunction(() => document.querySelector('.forecast').getBoundingClientRect().top < innerHeight / 2)
  await page.waitForFunction(() => document.querySelector('.landscape').getBoundingClientRect().top > -scrollY + 20)
  await page.waitForFunction(() => getComputedStyle(document.querySelector('li:last-child .range i')).getPropertyValue('--progress') === '1')
  await capture('outlook')
  await page.locator('.back').click()
  await page.waitForFunction(() => scrollY === 0)
  await page.mouse.move(0, 0)
  await capture('desktop')
  console.log('Passed forecast navigation, scroll animation and return to top')
  await city.fill('   ')
  await button.click()
  assert.match(await alert.textContent(), /Enter a city/)
  await city.fill('Nowherezzz')
  await city.press('Enter')
  await page.getByText(/City not found/).waitFor()
  await city.fill('Failure')
  await button.click()
  await page.getByText(/Couldn’t load/).waitFor()
  assert.match(await page.locator('h1').textContent(), /Vancouver/)
  await city.fill('London')
  await button.click()
  await page.getByRole('button', { name: 'Loading', disabled: true }).waitFor()
  resume()
  await page.getByRole('heading', { name: 'London, GB' }).waitFor()
  assert.equal(await alert.count(), 0)
  const temps = () => page.locator('.reading strong, .range > :not(i)').allInnerTexts()
  const celsius = await temps()
  assert.equal(celsius.length, 11)
  await page.getByText('°F', { exact: true }).click()
  const number = text => Number(text.match(/-?\d+/)[0])
  assert.deepEqual((await temps()).map(number), celsius.map(text => Math.round(number(text) * 1.8 + 32)))
  await page.getByText('°C', { exact: true }).click()
  assert.deepEqual(await temps(), celsius)
  console.log('Passed desktop search, blank, unknown, server error, recovery, loading and all temperatures')

  await page.reload()
  await page.getByRole('heading', { name: 'Vancouver, CA' }).waitFor()
  for (const width of [1280, 1024, 960, 800, 640, 580, 430, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 844 })
    await capture('width-' + width)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Page overflow at ' + width)
    for (const row of await rows.all()) {
      const icon = await row.locator('.weather-icon').boundingBox()
      const range = await row.locator('.range').boundingBox()
      const date = await row.locator('time').boundingBox()
      assert.ok(icon.x + icon.width <= range.x && date.x + date.width <= icon.x, 'Overlapping forecast at ' + width)
    }
    if (width < 760) {
      const first = await rows.first().boundingBox()
      const last = await rows.last().boundingBox()
      assert.ok(first.y + first.height < last.y && first.width > width * .85)
    }
  }
  await city.fill(' tokyo ')
  await city.press('Enter')
  await page.getByRole('heading', { name: 'Tokyo, JP' }).waitFor()
  await page.getByText('°F', { exact: true }).click()
  assert.match(await page.locator('.reading strong').textContent(), /84°F/)
  await page.getByText('Demo data').click()
  await page.getByText('Sample weather only').waitFor()
  await page.getByText('Demo data').click()
  const scenes = { Paris: 'clear', Vancouver: 'partly', Berlin: 'cloudy', London: 'rain',
    Anchorage: 'snow', Mumbai: 'storm', Delhi: 'mist' }
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: width === 390 ? 'reduce' : 'no-preference' })
    for (const night of [false, true]) {
      forceNight = night
      for (const [name, scene] of Object.entries(scenes)) {
        await city.fill(name)
        await city.press('Enter')
        const panel = page.locator(`.current[data-scene="${scene}"][data-time="${night ? 'night' : 'day'}"]`)
        await panel.waitFor()
        assert.match(await panel.locator('h1').textContent(), new RegExp(name))
        await landscape.evaluate(img => img.decode())
        if (width === 390) assert.equal(await page.locator('.landscape').evaluate(el => el.style.transform), '')
        const rainOrSnow = ['rain', 'storm', 'snow'].includes(scene)
        assert.equal(await panel.locator('.fall').count(), rainOrSnow ? 1 : 0)
        if (rainOrSnow && width === 390) {
          assert.equal(await panel.locator('.fall').evaluate(el => getComputedStyle(el).animationName), 'none')
        }
        if (process.env.CAPTURE_DIR) {
          const file = [width, night ? 'night' : 'day', scene].join('-')
          await panel.screenshot({ path: process.env.CAPTURE_DIR + '/' + file + '.png', animations: 'disabled' })
        }
      }
    }
  }
  console.log('Passed all 14 scene and daylight combinations at desktop and mobile widths')
  forceNight = undefined
  await checkFeatures(page, capture)
  await checkProvider(page, worker)
  assert.deepEqual(issues, [])
  console.log('Passed layout sweep, mobile search, toggle and demo info. No browser errors or warnings.')
} finally {
  await browser.close()
}
