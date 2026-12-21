import { useEffect, useRef } from 'react'
import { Droplet, X } from 'lucide-react'
import WeatherIcon from './WeatherIcon'
import { conditionName, formatDate, temperature } from '../format'

export function Chance({ value, peak = false }) {
  const label = peak ? 'Peak three-hour precipitation chance' : 'Precipitation chance'
  return (
    <span className="chance" title={label}>
      <Droplet size={16} aria-hidden="true" />
      <span className="sr-only">{label} </span>
      {value == null ? '—' : value + '%'}
    </span>
  )
}

export default function DayDetails({ day, unit, onClose }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog ref={dialog} aria-labelledby="detail-title" onClose={onClose}
      onClick={event => { if (event.target === dialog.current) dialog.current.close() }}>
      <article>
        <div className="detail-heading">
          <h2 id="detail-title">{formatDate(day.date, { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
          <button aria-label="Close forecast" onClick={() => dialog.current.close()}><X size={22} /></button>
        </div>
        <div className="day-summary">
          <WeatherIcon id={day.condition} />
          <div>
            <strong>{conditionName(day.condition)}</strong>
            <p>High {temperature(day.high, unit)}{unit} · Low {temperature(day.low, unit)}{unit}</p>
          </div>
        </div>
        <h3>Three-hour forecast</h3>
        <p className="detail-note">Local time · Peak precipitation chance {day.probability == null ? 'unavailable' : day.probability + '%'}</p>
        <table aria-label="Three-hour forecast">
          <thead className="sr-only">
            <tr><th>Local time</th><th>Conditions</th><th>Temperature</th><th>Precipitation</th></tr>
          </thead>
          <tbody>
            {day.periods.map(period => (
              <tr key={period.time}>
                <th scope="row">{period.time}</th>
                <td><div><WeatherIcon id={period.condition} night={period.night} />{conditionName(period.condition)}</div></td>
                <td>{temperature(period.temp, unit)}{unit}</td>
                <td><Chance value={period.probability} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {day.periods.length < 8 && <p className="detail-note">Only part of this day is available in the current forecast.</p>}
      </article>
    </dialog>
  )
}
