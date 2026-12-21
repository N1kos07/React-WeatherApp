export function cityTime(seconds, offset) {
  return new Date((seconds + offset) * 1000)
}

// Work in the city's fixed UTC offset supplied by OpenWeatherMap.
export function summarizeForecast(list, now, offset) {
  const groups = new Map()
  for (const { dt, main, weather, pop } of list) {
    const local = cityTime(dt, offset)
    const date = local.toISOString().slice(0, 10)
    const distance = Math.abs(local.getUTCHours() + local.getUTCMinutes() / 60 - 12)
    const low = main.temp_min ?? main.temp
    const high = main.temp_max ?? main.temp
    if (![low, high, weather[0].id].every(Number.isFinite)) throw Error('Incomplete reading')

    const day = groups.get(date) ?? { date, low, high, distance: Infinity, periods: [], probability: null }
    const probability = Number.isFinite(pop) && pop >= 0 && pop <= 1 ? Math.round(pop * 100) : null
    // Peak interval probability is not the probability of rain at any time in a day.
    if (probability !== null) day.probability = Math.max(day.probability ?? 0, probability)
    day.periods.push({
      time: local.toISOString().slice(11, 16), temp: main.temp ?? (low + high) / 2,
      condition: weather[0].id, night: weather[0].icon?.endsWith('n') ?? false, probability,
    })
    day.low = Math.min(day.low, low)
    day.high = Math.max(day.high, high)
    if (distance < day.distance) {
      day.distance = distance
      day.condition = weather[0].id
    }
    groups.set(date, day)
  }

  const today = cityTime(now, offset).toISOString().slice(0, 10)
  const days = [...groups.values()].filter(day => day.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
  if (days.length < 5) throw Error('Incomplete forecast')
  // Near midnight the feed may cover only five dates including today.
  return days.slice(-5).map(({ distance, ...day }) => {
    day.periods.sort((a, b) => a.time.localeCompare(b.time))
    return day
  })
}
