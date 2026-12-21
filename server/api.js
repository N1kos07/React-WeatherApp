import { getWeather, suggestCities } from './weather.js'

// The local Vite middleware and production Worker use the same routes.
export async function handleApi(url, key, body) {
  const city = url.searchParams.get('city')
  if (url.pathname === '/api/suggest') return suggestCities(city, key)
  if (url.pathname !== '/api/weather') return { error: 'Unknown weather request.' }
  if (body === undefined) return getWeather(city, key)
  try {
    return await getWeather(JSON.parse(body), key)
  } catch {
    return { error: 'Invalid location. Search by city name instead.' }
  }
}
