import { useState } from 'react'
import './App.css'

function App() {

  const [city, setCity] = useState('');
  const [weather, setWeather] = useState(null);
  const [error, setError] = useState('')
  
  async function handleSearch(event) {
    event.preventDefault()
    
    setError('')
    setWeather(null)

    if (!city.trim()) {
      setError('Enter a city name.')
      return
    }

    const params = new URLSearchParams({
      q: city.trim(),
      appid: import.meta.env.VITE_OPENWEATHER_API_KEY,
      units: 'metric',
    })

    try {
      const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?${params}`)

      if (!response.ok) {
        setError(response.status === 404 ? 'City not found.' : 'Weather lookup failed.')
        return
      }

      setWeather(await response.json())
    } catch {
      setError('Could not connect. Try again.')
    }

  }

  


  return (
    <main className="weather-app">

      <h1>Weather Forecast</h1>

      <form onSubmit={handleSearch}>
        <label>City
          <input 
          type="text"
          placeholder="Enter city name"
          value={city}
          onChange={(event) => setCity(event.target.value)}
          />
        </label>

        <button type="submit">Search</button>
      </form>
      {error && <p role="alert">{error}</p>}

      {weather && (
        <section className="weather-card">
          <h2>{weather.name}</h2>
          <p className="weather-temperature">{weather.main.temp}°C</p>
        </section>
      )}

    </main>
  )
}

export default App
