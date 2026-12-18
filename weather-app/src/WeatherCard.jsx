import { useState } from 'react'

export default function WeatherCard({ weather }) {
  
    const [showFahrenheit, setShowFahrenheit] = useState(false)
    const celsius = weather.main.temp
    const temperature = showFahrenheit ? celsius * 9 / 5 + 32 : celsius
  
    return (
    <section className="weather-card">
      <h2>{weather.name}</h2>
      <p className="weather-temperature">
        {Math.round(temperature)}{showFahrenheit ? '°F' : '°C'}
      </p>

      <button type="button" onClick={() => setShowFahrenheit(!showFahrenheit)}>
        {showFahrenheit ? 'Show °C' : 'Show °F'}
      </button>

      <dl className="weather-details">
        <div>
          <dt>Humidity</dt>
          <dd>{weather.main.humidity}%</dd>
        </div>
        <div>
          <dt>Wind</dt>
          <dd>{weather.wind.speed} m/s</dd>
        </div>
      </dl>
    </section>
  )
}
