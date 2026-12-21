import { cityTime, summarizeForecast } from './forecast.js'
import { samplePlaces, sample } from './demo.js'

class WeatherError extends Error {}

async function requestWeather(endpoint, params, key, signal, fetcher) {
  const geocode = endpoint === 'direct'
  const path = geocode ? '/geo/1.0/direct' : '/data/2.5/' + endpoint
  const url = new URL(path, 'https://api.openweathermap.org')
  url.search = new URLSearchParams({ ...params, appid: key })
  if (!geocode) url.searchParams.set('units', 'metric')
  const response = await fetcher(url, { signal })
  if (response.status === 404 && endpoint === 'weather') {
    throw new WeatherError('City not found. Check the spelling or add a country code, like Paris, FR.')
  }
  if (response.status === 401) throw new WeatherError('The weather API key is invalid or inactive.')
  if (response.status === 429) throw new WeatherError('Weather request limit reached. Try again later.')
  if (!response.ok) throw Error('Weather service unavailable')
  return response.json()
}

// OpenWeather's icon suffix already accounts for sunrise, sunset and polar regions.
export function isNight(current) {
  const { dt, sys, weather, timezone } = current
  const icon = weather[0].icon
  if (icon?.endsWith('n')) return true
  if (icon?.endsWith('d')) return false
  if (Number.isFinite(sys.sunrise) && Number.isFinite(sys.sunset)) {
    return dt < sys.sunrise || dt >= sys.sunset
  }
  const hour = cityTime(dt, timezone).getUTCHours()
  return hour < 6 || hour >= 18
}

async function liveWeather(city, key, fetcher) {
  const signal = AbortSignal.timeout(10000)
  const params = typeof city === 'string' ? { q: city } : { lat: city.lat, lon: city.lon }
  const current = await requestWeather('weather', params, key, signal, fetcher)
  const { name, sys, coord, main, weather, wind, dt, timezone } = current
  if (!name || ![coord.lat, coord.lon, main.temp, main.feels_like, main.humidity,
    wind.speed, dt, timezone, weather[0].id].every(Number.isFinite)) throw Error('Invalid weather')
  const { list } = await requestWeather('forecast', { lat: coord.lat, lon: coord.lon }, key, signal, fetcher)
  return {
    name, country: sys.country, temp: main.temp, feels: main.feels_like,
    humidity: main.humidity, wind: wind.speed * 3.6, condition: weather[0].id,
    offset: timezone, sunrise: sys.sunrise, sunset: sys.sunset,
    night: isNight(current), localDate: cityTime(dt, timezone).toISOString().slice(0, 10),
    forecast: summarizeForecast(list, dt, timezone),
  }
}

function validCoordinates(place) {
  return Number.isFinite(place?.lat) && Math.abs(place.lat) <= 90 &&
    Number.isFinite(place.lon) && Math.abs(place.lon) <= 180
}

function inDemo(key) {
  return !key?.trim() || key.trim() === 'your_api_key_here'
}

export async function suggestCities(query, key, fetcher = fetch) {
  const q = query?.trim()
  if (!q || q.length < 2 || q.length > 100 || inDemo(key)) return { places: [] }
  try {
    const matches = await requestWeather('direct', { q, limit: 5 }, key.trim(), AbortSignal.timeout(5000), fetcher)
    return { places: matches.filter(validCoordinates).map(({ name, state, country, lat, lon }) =>
      ({ name, state, country, lat, lon })) }
  } catch {
    return { error: 'Suggestions unavailable. Press Enter to search.' }
  }
}

// Return a consistent result envelope. Never forward provider errors or URLs containing the key.
export async function getWeather(query, key, fetcher = fetch) {
  const city = typeof query === 'string' ? query.trim() : query
  const demo = inDemo(key)
  const result = demo ? { examples: samplePlaces } : {}
  if (typeof city !== 'string' && (demo || !validCoordinates(city))) {
    return { ...result, error: 'Location unavailable. Search by city name instead.' }
  }
  if (!city || city.length > 100) return { ...result, error: 'Enter a city name of up to 100 characters.' }
  try {
    const data = demo ? sample(city) : await liveWeather(city, key.trim(), fetcher)
    if (!data) return { ...result, error: 'City not found in demo data. Try London, Paris or Tokyo.' }
    return { ...result, data }
  } catch (error) {
    return { ...result, error: error instanceof WeatherError ? error.message :
      'Couldn’t load the weather. Please try again in a moment.' }
  }
}
