import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Navigation, MoveUp } from 'lucide-react'
import Header from './components/Header'
import { CurrentWeather, Forecast } from './components/Weather'
import { getPosition, nearestSample, placeLabel, usePlaces } from './places'

export default function App() {
  const [unit, setUnit] = useState('C')
  const [weather, setWeather] = useState(null)
  const [examples, setExamples] = useState([])
  const [pending, setPending] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [favorites, setFavorites] = usePlaces('daybreak.favorites')
  const [recent, setRecent] = usePlaces('daybreak.recent')
  const active = useRef(null)

  async function search(place, source = 'search') {
    if (source !== 'location' && !place?.name?.trim()) {
      setError('Enter a city name to search.')
      return
    }
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    setError('')
    setNotice('')
    setPending(true)
    try {
      let coordinates
      if (source === 'location') {
        try {
          coordinates = await getPosition()
        } catch (err) {
          if (!controller.signal.aborted) setError(err.message)
          return
        }
        if (controller.signal.aborted) return
        if (examples.length) {
          place = nearestSample(coordinates, examples)
          coordinates = null
        }
      } else if (!examples.length && place.lat != null) {
        coordinates = { lat: place.lat, lon: place.lon }
      }

      const options = { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]) }
      let path = '/api/weather'
      if (coordinates) {
        options.method = 'POST'
        options.headers = { 'Content-Type': 'application/json' }
        options.body = JSON.stringify(coordinates)
      } else {
        path += '?' + new URLSearchParams({ city: [place.name, place.country].filter(Boolean).join(', ') })
      }

      const response = await fetch(path, options)
      if (!response.ok) throw Error()
      const result = await response.json()
      if (controller.signal.aborted) return
      setExamples(result.examples ?? [])
      if (result.error) return setError(result.error)
      if (!result.data) throw Error()

      // Keep the exact geocoding selection, but never persist a device position.
      const saved = source !== 'location' && coordinates
        ? place : { name: result.data.name, country: result.data.country }
      setWeather({ ...result.data, place: saved })
      if (source === 'location' && result.examples) {
        setNotice('Showing the nearest demo city, ' + saved.name + '. Weather readings are samples.')
      }
      if (source === 'search') {
        setRecent(list => [saved, ...list.filter(p => placeLabel(p) !== placeLabel(saved))].slice(0, 6))
      }
    } catch {
      if (!controller.signal.aborted) setError('Couldn’t reach the weather service. Check your connection and try again.')
    } finally {
      if (!controller.signal.aborted) setPending(false)
    }
  }

  useEffect(() => {
    search({ name: 'Vancouver' }, 'initial')
    return () => active.current?.abort()
  }, [])

  const isFavorite = place => favorites.some(item => placeLabel(item) === placeLabel(place))
  function toggleFavorite(place) {
    setFavorites(isFavorite(place)
      ? favorites.filter(item => placeLabel(item) !== placeLabel(place))
      : [place, ...favorites])
  }

  return (
    <>
      <Header onSearch={search} pending={pending} unit={unit} setUnit={setUnit} error={error}
        examples={examples} favorites={favorites} recent={recent} clearRecent={() => setRecent([])}
        toggleFavorite={toggleFavorite} />
      <main>
        {error && <div role="alert" className="notice" id="feedback"><AlertCircle aria-hidden="true" size={19} />{error}</div>}
        {notice && <p className="notice" role="status"><Navigation size={17} />{notice}</p>}
        <div className="sr-only" role="status">
          {pending ? 'Loading weather' : weather && `Showing ${weather.name}, ${unit === 'C' ? 'Celsius' : 'Fahrenheit'}`}
        </div>
        {weather ? (
          <div className="results" aria-busy={pending} key={placeLabel(weather.place)}>
            <CurrentWeather data={weather} unit={unit} favorite={isFavorite(weather.place)}
              onFavorite={() => toggleFavorite(weather.place)} />
            <Forecast days={weather.forecast} today={weather.localDate} examples={examples} unit={unit} />
          </div>
        ) : (
          <section className="current empty"><h1>{pending ? 'Loading weather…' : 'Search for a city'}</h1></section>
        )}
      </main>
      <footer>
        <div className="brand"><img src="/daybreak.svg" alt="" />Daybreak</div>
        <span>Weather data by <a href="https://openweathermap.org/" target="_blank" rel="noreferrer">OpenWeatherMap</a></span>
        <a className="back" href="#top">Back to top <MoveUp size={17} /></a>
      </footer>
    </>
  )
}
