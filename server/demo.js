import SunCalc from 'suncalc'
import { cityTime } from './forecast.js'

// Sample values only. Each entry holds country, time zone, °C, condition ID, humidity, km/h, latitude and longitude.
const cities = {
  Vancouver: ['CA', 'America/Vancouver', 22, 801, 64, 12, 49.28, -123.12],
  London: ['GB', 'Europe/London', 16, 500, 81, 18, 51.51, -0.13],
  Paris: ['FR', 'Europe/Paris', 24, 800, 53, 11, 48.86, 2.35],
  'New York': ['US', 'America/New_York', 26, 802, 62, 14, 40.71, -74.01],
  Tokyo: ['JP', 'Asia/Tokyo', 29, 501, 78, 10, 35.68, 139.69],
  Sydney: ['AU', 'Australia/Sydney', 19, 800, 58, 23, -33.87, 151.21],
  Toronto: ['CA', 'America/Toronto', 18, 804, 72, 16, 43.65, -79.38],
  Berlin: ['DE', 'Europe/Berlin', 20, 803, 66, 13, 52.52, 13.41],
  Rome: ['IT', 'Europe/Rome', 28, 800, 43, 9, 41.9, 12.5],
  Madrid: ['ES', 'Europe/Madrid', 31, 800, 32, 12, 40.42, -3.7],
  Amsterdam: ['NL', 'Europe/Amsterdam', 15, 500, 83, 21, 52.37, 4.9],
  Dubai: ['AE', 'Asia/Dubai', 37, 800, 33, 15, 25.2, 55.27],
  Mumbai: ['IN', 'Asia/Kolkata', 30, 211, 90, 25, 19.08, 72.88],
  Delhi: ['IN', 'Asia/Kolkata', 32, 721, 54, 9, 28.7, 77.1],
  'New Delhi': ['IN', 'Asia/Kolkata', 32, 721, 54, 9, 28.61, 77.21],
  Bengaluru: ['IN', 'Asia/Kolkata', 25, 802, 70, 11, 12.97, 77.59],
  Beijing: ['CN', 'Asia/Shanghai', 25, 721, 59, 10, 39.9, 116.41],
  Singapore: ['SG', 'Asia/Singapore', 30, 211, 84, 13, 1.35, 103.82],
  Seoul: ['KR', 'Asia/Seoul', 17, 802, 64, 15, 37.57, 126.98],
  'São Paulo': ['BR', 'America/Sao_Paulo', 23, 801, 61, 13, -23.55, -46.63],
  'Cape Town': ['ZA', 'Africa/Johannesburg', 21, 800, 55, 24, -33.92, 18.42],
  Lagos: ['NG', 'Africa/Lagos', 29, 802, 83, 16, 6.52, 3.38],
  Nairobi: ['KE', 'Africa/Nairobi', 23, 802, 58, 10, -1.29, 36.82],
  Cairo: ['EG', 'Africa/Cairo', 34, 800, 30, 17, 30.04, 31.24],
  'San Francisco': ['US', 'America/Los_Angeles', 17, 741, 82, 22, 37.77, -122.42],
  'Los Angeles': ['US', 'America/Los_Angeles', 28, 800, 46, 14, 34.05, -118.24],
  Seattle: ['US', 'America/Los_Angeles', 16, 501, 85, 15, 47.61, -122.33],
  Chicago: ['US', 'America/Chicago', 19, 803, 65, 24, 41.88, -87.63],
  Miami: ['US', 'America/New_York', 30, 211, 80, 19, 25.76, -80.19],
  Boston: ['US', 'America/New_York', 21, 801, 58, 12, 42.36, -71.06],
  Denver: ['US', 'America/Denver', 14, 802, 40, 15, 39.74, -104.99],
  Anchorage: ['US', 'America/Anchorage', -4, 601, 76, 10, 61.22, -149.9],
}

export const examples = Object.keys(cities)
export const samplePlaces = examples.map(name => {
  const [country, , , , , , lat, lon] = cities[name]
  return { name, country, lat, lon }
})

const normalize = name => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function sample(city, now = new Date()) {
  const [query, country] = city.split(',').map(part => part.trim())
  const name = examples.find(key => normalize(key) === normalize(query))
  if (!name || (country && cities[name][0] !== country.toUpperCase())) return null
  const [code, timeZone, temp, condition, humidity, wind, lat, lon] = cities[name]
  const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone }).format(now)
  const today = Date.parse(localDate) / 1000
  // Use local noon to select the right solar day on either side of the date line.
  const noon = new Date((today + 43200 - lon * 240) * 1000)
  const { sunrise, sunset } = SunCalc.getTimes(noon, lat, lon)
  const night = now < sunrise || now >= sunset
  const conditions = [800, 802, 500, 803, 800]
  const forecast = conditions.map((_, i) => {
    const low = temp + [-7, -8, -9, -9, -6][i]
    const high = temp + [2, 0, -3, -1, 3][i]
    const condition = conditions[(i + examples.indexOf(name)) % 5]
    const probability = { 800: 5, 802: 20, 500: 75, 803: 35 }[condition]
    const periods = [0.2, 0, 0.1, 0.5, 0.85, 1, 0.7, 0.45].map((factor, index) => ({
      time: String(index * 3).padStart(2, '0') + ':00',
      temp: low + (high - low) * factor,
      condition, night: index < 2 || index >= 6,
      probability: Math.round(probability * (0.5 + 0.5 * factor)),
    }))
    return { date: cityTime(today, (i + 1) * 86400).toISOString().slice(0, 10),
      low, high, condition, probability, periods }
  })
  return {
    name, country: code, temp, feels: temp - 1, humidity, wind,
    condition, localDate, night, forecast, timeZone,
    sunrise: sunrise.getTime() / 1000, sunset: sunset.getTime() / 1000,
  }
}
