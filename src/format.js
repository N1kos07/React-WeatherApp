export function temperature(celsius, unit) {
  return Math.round(unit === 'F' ? celsius * 1.8 + 32 : celsius) + '°'
}

export function formatDate(date, options) {
  return new Date(date).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })
}

export function conditionName(id) {
  if (id < 300) return 'Thunderstorms'
  if (id < 400) return 'Drizzle'
  if (id === 500) return 'Light rain'
  if (id < 600) return 'Rain'
  if (id < 700) return 'Snow'
  if (id === 701) return 'Mist'
  if (id === 721) return 'Haze'
  if (id < 800) return 'Fog'
  if (id === 800) return 'Clear sky'
  if (id <= 802) return 'Partly cloudy'
  if (id === 803) return 'Cloudy'
  return 'Overcast'
}

export function clockTime(seconds, { timeZone, offset = 0 }) {
  if (!Number.isFinite(seconds)) return '—'
  const time = new Date((seconds + (timeZone ? 0 : offset)) * 1000)
  return time.toLocaleTimeString('en-US', {
    timeZone: timeZone ?? 'UTC', hour: 'numeric', minute: '2-digit',
  })
}
