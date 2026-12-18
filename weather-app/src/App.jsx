import { useState } from 'react'
import './App.css'

function App() {

  const [city, setCity] = useState('');
  const [weather, setWeather] = useState(null);
  
  async function handleSearch(event) {
    event.preventDefault()
    
    const params = new URLSearchParams({
      q: city.trim(),
      appid: import.meta.env.VITE_OPENWEATHER_API_KEY,
      units: 'metric',
    })

    const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?${params}`)
    const data = await response.json()
    if (response.ok) {
      setWeather(data)
    }

  }


  return (
    <div>

      <form onSubmit={handleSearch}>
        <input 
          type="text"
          placeholder="Enter city name"
          value={city}
          onChange={(event) => setCity(event.target.value)}
        />
        <button type="submit">Search</button>
      </form>

      {weather && (
        <section className="weather-card">
          <h2>{weather.name}</h2>
          <p className="weather-temperature">{weather.main.temp}°C</p>
        </section>
      )}

    </div>
  )
}

export default App
