import { useEffect, useRef, useState } from 'react'
import { LoaderCircle, MapPin, Search } from 'lucide-react'
import { placeLabel } from '../places'

const normalize = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export default function CitySearch({ onSearch, examples, error, pending }) {
  const input = useRef(null)
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState(-1)
  const [places, setPlaces] = useState([])
  const [message, setMessage] = useState('')
  const query = value.trim()

  useEffect(() => {
    setSelected(-1)
    setPlaces([])
    setMessage('')
    if (!open || query.length < 2) return
    if (examples.length) {
      setPlaces(examples.filter(place => normalize(placeLabel(place)).startsWith(normalize(query))).slice(0, 5))
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const response = await fetch('/api/suggest?' + new URLSearchParams({ city: query }), {
          signal: controller.signal,
        })
        const result = await response.json()
        if (controller.signal.aborted) return
        setPlaces(result.places ?? [])
        setMessage(result.error ?? '')
      } catch {
        if (!controller.signal.aborted) setMessage('Suggestions unavailable. Press Enter to search.')
      }
    }, 300)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, examples, open])

  function choose(place) {
    setOpen(false)
    onSearch(place)
    if (place.name) {
      setValue('')
      input.current.blur()
    } else input.current.focus()
  }

  function navigate(event) {
    if (event.key === 'Escape') {
      setOpen(false)
      event.preventDefault()
    }
    if (!places.length || !['ArrowDown', 'ArrowUp'].includes(event.key)) return
    event.preventDefault()
    const next = event.key === 'ArrowDown' ? selected + 1 : selected <= 0 ? places.length - 1 : selected - 1
    setSelected(next % places.length)
  }

  const visible = open && places.length > 0
  return (
    <form role="search" onSubmit={event => {
      event.preventDefault()
      choose(places[selected] ?? { name: query })
    }}>
      <Search aria-hidden="true" size={19} />
      <input type="search" role="combobox" aria-label="City name" ref={input} maxLength={100}
        aria-describedby={error ? 'feedback' : undefined} aria-autocomplete="list" aria-expanded={visible}
        aria-controls={visible ? 'suggestions' : undefined}
        aria-activedescendant={visible && selected >= 0 ? 'city-' + selected : undefined}
        placeholder="Search city" autoComplete="off" value={value}
        onChange={event => { setValue(event.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={navigate} />
      <button type="submit" disabled={pending}>
        {pending ? <><LoaderCircle className="spinner" aria-hidden="true" size={18} /> Loading</> : 'Search'}
      </button>
      {visible && (
        <div id="suggestions" className="popover" role="listbox" aria-label="City suggestions">
          {places.map((place, i) => (
            <div key={i} id={'city-' + i} role="option" aria-selected={selected === i}
              onPointerDown={event => event.preventDefault()} onClick={() => choose(place)}>
              <MapPin size={18} />{placeLabel(place)}
            </div>
          ))}
        </div>
      )}
      {open && message && <div className="popover" role="status">{message}</div>}
    </form>
  )
}
