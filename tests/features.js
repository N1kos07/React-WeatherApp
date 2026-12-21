import assert from 'node:assert/strict'

export async function checkFeatures(page, capture) {
  const city = page.getByRole('combobox')
  const library = page.getByRole('button', { name: 'Favorites and recent searches' })
  const locate = page.getByRole('button', { name: 'My location' })
  const saved = page.getByRole('region', { name: 'Saved cities' })
  const dialog = page.getByRole('dialog')
  const cards = page.locator('.day')
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('https://daybreak.test/')
  await page.getByRole('heading', { name: 'Vancouver, CA' }).waitFor()
  assert.match(await page.locator('.local-time').textContent(), /\d+:\d{2} (AM|PM)/)
  for (const i of [2, 3]) assert.match(await page.locator('dd').nth(i).textContent(), /\d+:\d{2} (AM|PM)/)
  await city.fill('Pa')
  await page.getByRole('option', { name: 'Paris, FR' }).waitFor()
  await capture('suggestions')
  await city.press('ArrowDown')
  await city.press('Enter')
  await page.getByRole('heading', { name: 'Paris, FR' }).waitFor()
  await page.getByRole('button', { name: 'Add to favorites' }).click()
  await city.fill('To')
  await page.getByRole('option', { name: 'Tokyo, JP' }).click()
  await page.getByRole('heading', { name: 'Tokyo, JP' }).waitFor()
  await page.reload()
  await page.getByRole('heading', { name: 'Vancouver, CA' }).waitFor()
  await library.click()
  await capture('library')
  assert.equal(await saved.getByText('Paris, FR').count(), 2)
  await saved.getByText('Paris, FR').first().click()
  await page.getByRole('heading', { name: 'Paris, FR' }).waitFor()
  await page.getByRole('button', { name: 'Remove from favorites' }).click()
  await library.click()
  await saved.getByText('Clear', { exact: true }).click()
  await saved.getByText(/Your last six/).waitFor()
  await page.keyboard.press('Escape')
  await page.context().grantPermissions([])
  await locate.click()
  await page.getByText(/Location access was denied/).waitFor()
  await page.context().grantPermissions(['geolocation'])
  await page.context().setGeolocation({ latitude: 47.60789, longitude: -122.33789 })
  await locate.click()
  await page.getByText(/nearest demo city, Seattle/).waitFor()
  assert.match(await page.locator('h1').textContent(), /Seattle/)
  await page.getByText('°F', { exact: true }).click()
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 844 })
    for (let i = 0; i < 5; i++) {
      const card = cards.nth(i)
      await card.click()
      await dialog.waitFor()
      assert.equal(await dialog.locator('tbody tr').count(), 8)
      assert.match(await dialog.locator('tbody').innerText(), /°F/)
      assert.ok((await dialog.innerText()).includes((await card.locator('.chance').innerText()).split(' ').at(-1)))
      assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth))
      if (i === 0) await capture('details-' + width)
      if (i % 2) await page.keyboard.press('Escape')
      else await dialog.getByRole('button', { name: 'Close forecast' }).click()
      await dialog.waitFor({ state: 'detached' })
      assert.ok(await card.evaluate(el => el === document.activeElement))
    }
  }
  console.log('Passed autocomplete, saved cities, reload, location allow/deny, solar times, clock and all detailed cards')
}

// Substitute the upstream network only. Exercise the same Worker routes as the published app.
export async function checkProvider(page, worker) {
  const restoreFetch = globalThis.fetch
  const key = crypto.randomUUID()
  const urls = []
  const start = Date.UTC(2026, 0, 1) / 1000
  globalThis.fetch = async url => {
    urls.push(url)
    assert.equal(url.searchParams.get('appid'), key)
    if (url.pathname.endsWith('direct')) {
      return Response.json([{ name: 'Kyoto', state: 'Kyoto', country: 'JP', lat: 35.01, lon: 135.76 }])
    }
    if (url.pathname.endsWith('weather')) {
      const lat = +url.searchParams.get('lat')
      const lon = +url.searchParams.get('lon')
      return Response.json({
        name: lat === 35.01 ? 'Kyoto' : lat === 47.61 ? 'Seattle' : 'Vancouver',
        sys: { country: lat === 35.01 ? 'JP' : 'CA', sunrise: start + 12345, sunset: start + 54321 },
        coord: { lat, lon }, main: { temp: 20, feels_like: 21, humidity: 65 },
        weather: [{ id: 800, icon: '01d' }], wind: { speed: 4 }, dt: start, timezone: 32400,
      })
    }
    return Response.json({ list: Array.from({ length: 40 }, (_, index) => ({
      dt: start + (index + 1) * 10800, pop: 0.56, main: { temp: 23 }, weather: [{ id: 801 }],
    })) })
  }
  try {
    await page.route('https://daybreak.test/api/**', async route => {
      const req = route.request()
      const response = await worker.fetch(new Request(req.url(), {
        method: req.method(), body: req.postData(),
      }), { OPENWEATHER_API_KEY: key })
      const body = await response.text()
      assert.ok(!body.includes(key))
      await route.fulfill({ body, contentType: 'application/json' })
    })
    await page.reload()
    await page.getByRole('heading', { name: 'Vancouver, CA' }).waitFor()
    assert.equal(await page.getByText('Demo data').count(), 0)
    await page.getByRole('combobox').fill('Kyo')
    await page.getByRole('option', { name: 'Kyoto, Kyoto, JP' }).click()
    await page.getByRole('heading', { name: 'Kyoto, JP' }).waitFor()
    assert.equal(urls.at(-2).searchParams.get('lon'), '135.76')
    assert.match(await page.locator('.day .chance').first().textContent(), /56%/)
    await page.getByRole('button', { name: 'My location' }).click()
    await page.locator('h1').getByText(/Seattle/).waitFor()
    assert.equal(urls.at(-2).searchParams.get('lon'), '-122.34')
    assert.ok(!await page.evaluate(() => JSON.stringify(localStorage).includes('-122.34')))
    console.log('Passed simulated provider geocoding, coordinate searches, precipitation and device privacy')
  } finally {
    globalThis.fetch = restoreFetch
  }
}
