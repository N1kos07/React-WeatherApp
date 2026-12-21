import { gsap } from 'gsap'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, ChevronDown, Info, Droplets, Plus, Star, Sunrise, Sunset, Wind } from 'lucide-react'
import Landscape, { sceneFor } from './Landscape'
import WeatherIcon from './WeatherIcon'
import DayDetails, { Chance } from './DayDetails'
import { clockTime, conditionName, formatDate, temperature } from '../format'

function LocalTime({ data }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000)
    return () => clearInterval(timer)
  }, [])
  return (
    <span className="local-time" title="Local time">
      {clockTime(now / 1000, data)} <span>local</span>
    </span>
  )
}

export function CurrentWeather({ data, unit, favorite, onFavorite }) {
  const { name, country, localDate, condition, temp, feels, humidity, wind, night } = data
  const scene = sceneFor(condition)
  const favoriteLabel = favorite ? 'Remove from favorites' : 'Add to favorites'
  const cityLabel = [name, country].filter(Boolean).join(', ')
  return (
    <section className="current" data-scene={scene} data-time={night ? 'night' : 'day'} aria-label="Current weather">
      <Landscape scene={scene} night={night} />
      <div className="observation">
        <div className="date-line micro">
          <time dateTime={localDate}>{formatDate(localDate, { weekday: 'long', month: 'long', day: 'numeric' })}</time>
          <LocalTime data={data} />
        </div>
        <div className="city-heading">
          <h1 aria-label={cityLabel} className={name.length > 12 ? 'long-city' : ''}>{name}</h1>
          <div className="city-meta">
            <span className="micro">{country}</span>
            <button className="star" onClick={onFavorite} title={favoriteLabel} aria-label={favoriteLabel} aria-pressed={favorite}>
              <Star size={24} fill={favorite ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>
        <div className="reading">
          <strong key={unit}>{temperature(temp, unit)}<span className="sr-only">{unit}</span></strong>
          <WeatherIcon id={condition} night={night} />
          <div className="summary">
            {conditionName(condition)}
            <p>Feels like {temperature(feels, unit)}{unit}</p>
          </div>
        </div>
      </div>
      <div className="measurements">
        <dl className="metrics">
          <div><dt><Droplets aria-hidden="true" />Humidity</dt><dd>{humidity}%</dd></div>
          <div><dt><Wind aria-hidden="true" />Wind</dt><dd>{Math.round(wind)} km/h</dd></div>
          <div><dt><Sunrise aria-hidden="true" />Sunrise</dt><dd>{clockTime(data.sunrise, data)}</dd></div>
          <div><dt><Sunset aria-hidden="true" />Sunset</dt><dd>{clockTime(data.sunset, data)}</dd></div>
        </dl>
        <a className="jump micro" href="#forecast">Forecast <ArrowDown size={18} /></a>
      </div>
    </section>
  )
}

function DemoInfo({ examples }) {
  return (
    <details>
      <summary><Info size={16} />Demo data<ChevronDown size={15} /></summary>
      <div className="examples popover">
        <strong>Sample weather only</strong>
        <p>Live data requires an OpenWeatherMap API key. Try one of these cities in the search bar.</p>
        {examples.map(place => place.name).join(' · ')}
      </div>
    </details>
  )
}

export function Forecast({ days, today, examples, unit }) {
  const [selected, setSelected] = useState(null)
  const list = useRef(null)
  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      // Keep data visible immediately. Trace the five ranges as the reader scrolls.
      for (const row of list.current.children) {
        gsap.fromTo(row.querySelector('.range i'), { '--progress': 0 }, {
          '--progress': 1, duration: .65, ease: 'power2.out',
          scrollTrigger: { trigger: row, start: 'top 100%', once: true },
        })
      }
    })
    return () => media.revert()
  }, [])
  const min = Math.min(...days.map(day => day.low))
  const max = Math.max(...days.map(day => day.high))
  const span = max - min || 1

  return (
    <section id="forecast" className="forecast" aria-labelledby="forecast-title">
      <div className="forecast-heading">
        <h2 id="forecast-title">Five-day <em>forecast</em></h2>
        {examples.length > 0 && <DemoInfo examples={examples} />}
      </div>
      <ol ref={list}>
        {days.map(day => (
          <li key={day.date}>
            <button className="day" aria-haspopup="dialog" onClick={() => setSelected(day)}>
              <time dateTime={day.date}>
                <strong>{day.date === today ? 'Today' : formatDate(day.date, { weekday: 'long' })}</strong>
                <span>{formatDate(day.date, { month: 'short', day: 'numeric' })}</span>
              </time>
              <WeatherIcon id={day.condition} />
              <span className="description">{conditionName(day.condition)}</span>
              <Chance value={day.probability} peak />
              <span className="range">
                <span><span className="sr-only">Low </span>{temperature(day.low, unit)}</span>
                <i aria-hidden="true" style={{ '--start': (day.low - min) / span, '--end': (max - day.high) / span }} />
                <strong><span className="sr-only">High </span>{temperature(day.high, unit)}</strong>
              </span>
              <Plus aria-hidden="true" className="plus" size={22} />
            </button>
          </li>
        ))}
      </ol>
      {selected && <DayDetails day={selected} unit={unit} onClose={() => setSelected(null)} />}
    </section>
  )
}
