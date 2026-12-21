import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getWeather, isNight, suggestCities } from '../server/weather.js'
import { cityTime, summarizeForecast } from '../server/forecast.js'
import { temperature, clockTime } from '../src/format.js'
import { examples, sample } from '../server/demo.js'

const start = Date.UTC(2026, 11, 31, 0) / 1000
const readings = Array.from({ length: 40 }, (_, i) => ({
  dt: start + 10800 * (i + 1), pop: i === 8 ? 0.789 : 0.08,
  main: { temp_min: i, temp_max: i + 3 },
  weather: [{ id: i === 11 ? 500 : 800 }],
}))
const current = {
  name: 'São Paulo', sys: { country: 'BR' }, coord: { lat: -23.55, lon: -46.63 },
  main: { temp: 16.5, feels_like: 15.9, humidity: 70 },
  weather: [{ id: 802 }], wind: { speed: 5 }, dt: start, timezone: -10800,
}

test('five local days, chronological across year boundary, with range and nearest-noon condition', () => {
  const days = summarizeForecast([...readings].reverse(), start, 0)
  assert.equal(days.length, 5)
  const { periods, ...summary } = days[0]
  assert.deepEqual(summary, { date: '2027-01-01', low: 7, high: 17, condition: 500, probability: 79 })
  assert.equal(periods.length, 8)
  assert.equal(periods[0].time, '00:00')
  assert.equal(periods[1].probability, 79)
  assert.equal(periods[7].time, '21:00')
  assert.equal(days[4].periods.length, 1)
  assert.equal(days.at(-1).date, '2027-01-05')
})

test('uses the location offset including partial hours, even when only five dates exist', () => {
  const offset = -12600
  assert.equal(cityTime(start, offset).getUTCHours(), 20)
  const days = summarizeForecast(readings, start, offset)
  assert.equal(days[0].date, '2026-12-31')
  assert.equal(days[0].low, 1)
  assert.equal(summarizeForecast(readings, start, -9000)[0].low, 0)
  assert.equal(days.length, 5)
  assert.equal(summarizeForecast(readings, start, 19800)[0].low, 6)
})

test('live-mode requests encode the city then use coordinates, convert wind, and keep secrets server-side', async () => {
  const key = crypto.randomUUID()
  const requests = []
  const result = await getWeather('  São Paulo, BR  ', key, async url => {
    requests.push(url)
    assert.equal(url.origin, 'https://api.openweathermap.org')
    assert.equal(url.searchParams.get('appid'), key)
    assert.equal(url.searchParams.get('units'), 'metric')
    return Response.json(requests.length === 1 ? current : { list: readings })
  })
  assert.equal(requests[0].pathname, '/data/2.5/weather')
  assert.equal(requests[0].searchParams.get('q'), 'São Paulo, BR')
  assert.equal(requests[1].pathname, '/data/2.5/forecast')
  assert.equal(requests[1].searchParams.get('lat'), '-23.55')
  assert.equal(requests[1].searchParams.get('lon'), '-46.63')
  assert.equal(result.data.wind, 18)
  assert.equal(result.data.forecast.length, 5)
  assert.equal(result.data.localDate, '2026-12-30')
  assert.ok(!JSON.stringify(result).includes(key))
  assert.ok(!result.examples)
})

test('blank input is rejected before calling the provider', async () => {
  let called = false
  assert.match((await getWeather('   ', crypto.randomUUID(), () => { called = true })).error, /Enter a city/)
  assert.equal(called, false)
})

for (const [status, message] of [[401, /key/], [404, /City not found/], [429, /limit/], [503, /try again/]]) {
  test('provider status ' + status + ' produces safe feedback, never sample values', async () => {
    const result = await getWeather('London', crypto.randomUUID(), () => new Response(null, { status }))
    assert.match(result.error, message)
    assert.ok(!result.data)
  })
}

test('network errors and incomplete forecasts are recoverable and redact request details', async () => {
  const key = crypto.randomUUID()
  const result = await getWeather('Rome', key, url => { throw Error(url.href) })
  assert.match(result.error, /try again/)
  assert.ok(!result.error.includes(key))
  const broken = await getWeather('Rome', key, url => Response.json(
    url.pathname.endsWith('/weather') ? current : { list: readings.slice(0, 5) }
  ))
  assert.match(broken.error, /try again/)
})

test('demo works without setup and covers all listed sample cities', async () => {
  for (const city of examples) assert.equal(sample(city).forecast.length, 5)
  assert.equal((await getWeather('london, gb')).data.name, 'London')
  assert.equal((await getWeather('Paris', 'your_api_key_here')).data.name, 'Paris')
  assert.match((await getWeather('Zzzzzz')).error, /demo/)
})

test('temperatures convert before rounding, including negative values', () => {
  assert.equal(temperature(-40, 'F'), '-40°')
  assert.equal(temperature(0, 'F'), '32°')
  assert.equal(temperature(16.4, 'F'), '62°')
  assert.equal(temperature(16.4, 'C'), '16°')
})

test('daylight follows the observation, including the exact sunrise and sunset boundaries', () => {
  const sys = { sunrise: start, sunset: start + 36000 }
  assert.equal(isNight({ ...current, sys, dt: start - 1 }), true)
  assert.equal(isNight({ ...current, sys }), false)
  assert.equal(isNight({ ...current, sys, dt: sys.sunset }), true)
  assert.equal(isNight({ ...current, sys, weather: [{ icon: '02n' }] }), true)
  assert.equal(isNight({ ...current, weather: [{ icon: '01d' }] }), false)
})

test('sample scenes use each city’s clock', () => {
  const at = new Date('2026-01-01T11:00:00Z')
  assert.equal(sample('Tokyo', at).night, true)
  assert.equal(sample('London', at).night, false)
})

test('no precipitation probability is different from zero', () => {
  const noData = readings.map(reading => ({ ...reading, pop: undefined }))
  assert.equal(summarizeForecast(noData, start, 0)[0].probability, null)
  noData[7].pop = 0
  assert.equal(summarizeForecast(noData, start, 0)[0].probability, 0)
})

test('geocoding suggestions preserve region and coordinates without exposing the key', async () => {
  const place = { name: 'Portland', state: 'Maine', country: 'US', lat: 43.65, lon: -70.25 }
  const key = crypto.randomUUID()
  const result = await suggestCities(' Portland ', key, url => {
    assert.equal(url.pathname, '/geo/1.0/direct')
    assert.equal(url.searchParams.get('q'), 'Portland')
    assert.equal(url.searchParams.get('limit'), '5')
    assert.equal(url.searchParams.get('appid'), key)
    return Response.json([{ ...place, extra: key }, { lat: 91, lon: 10 }])
  })
  assert.deepEqual(result.places, [place])
  assert.match((await suggestCities('Paris', key, () => { throw Error(key) })).error, /Press Enter/)
})

test('coordinates and solar timestamps pass through the current and forecast lookup', async () => {
  const query = { lat: 0, lon: 0 }
  const sys = { country: 'GH', sunrise: start + 21600, sunset: start + 64800 }
  const { data } = await getWeather(query, crypto.randomUUID(), url => {
    if (url.pathname.endsWith('forecast')) return Response.json({ list: readings })
    assert.equal(url.searchParams.get('lat'), '0')
    assert.equal(url.searchParams.get('lon'), '0')
    assert.ok(!url.searchParams.has('q'))
    return Response.json({ ...current, coord: query, timezone: 19800, sys })
  })
  assert.equal(data.offset, 19800)
  assert.equal(data.sunrise, sys.sunrise)
  assert.equal(data.sunset, sys.sunset)
  assert.equal(clockTime(data.sunrise, data), '11:30 AM')
  assert.equal(clockTime(undefined, data), '—')
  assert.match((await getWeather({ lat: 100, lon: 0 }, crypto.randomUUID())).error, /Location/)
})

test('sample city coordinates, solar times and periods are present', () => {
  for (const name of examples) {
    const data = sample(name, new Date('2026-06-11T12:00:00Z'))
    assert.ok(Number.isFinite(data.sunrise) && data.sunrise < data.sunset)
    assert.equal(data.forecast[0].periods.length, 8)
  }
})
