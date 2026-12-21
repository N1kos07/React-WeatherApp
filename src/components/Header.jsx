import { useEffect, useRef, useState } from 'react'
import { Bookmark, History, Navigation, Star, X } from 'lucide-react'
import CitySearch from './CitySearch'
import { placeLabel } from '../places'

function Library({ favorites, recent, clearRecent, onSearch, toggleFavorite }) {
  const [open, setOpen] = useState(false)
  const panel = useRef(null)
  const trigger = useRef(null)

  useEffect(() => {
    if (!open) return
    function closeOutside(event) {
      if (!panel.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
    }
  }, [open])

  function select(place) {
    setOpen(false)
    trigger.current.focus()
    onSearch(place)
  }

  return (
    <div ref={panel} className="library" onKeyDown={event => {
      if (event.key === 'Escape') { setOpen(false); trigger.current.focus() }
    }}>
      <button className="tool" ref={trigger} aria-label="Favorites and recent searches"
        title="Favorites and recent searches" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Bookmark size={18} fill={favorites.length ? 'currentColor' : 'none'} /><span>Saved</span>
      </button>
      {open && (
        <section className="popover" aria-label="Saved cities">
          <h3><Star size={17} />Favorites</h3>
          {favorites.length === 0 && <p>Tap the star next to a city to save it here.</p>}
          {favorites.map(place => (
            <div className="library-row" key={placeLabel(place)}>
              <button onClick={() => select(place)}>{placeLabel(place)}</button>
              <button aria-label={'Remove ' + place.name + ' from favorites'} onClick={() => toggleFavorite(place)}>
                <X size={17} />
              </button>
            </div>
          ))}
          <h3><History size={17} />Recent searches
            {recent.length > 0 && <button onClick={clearRecent}>Clear</button>}
          </h3>
          {recent.length === 0 && <p>Your last six city searches will appear here.</p>}
          {recent.map(place => (
            <div className="library-row" key={placeLabel(place)}>
              <button onClick={() => select(place)}>{placeLabel(place)}</button>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}

export default function Header({ onSearch, pending, unit, setUnit, error, examples, ...library }) {
  return (
    <header id="top">
      <div className="brand"><img src="/daybreak.svg" alt="" />Daybreak</div>
      <CitySearch onSearch={onSearch} pending={pending} examples={examples} error={error} />
      <div className="tools">
        <button className="tool locate" title="My location" aria-label="My location" disabled={pending}
          onClick={() => onSearch(null, 'location')}>
          <Navigation size={18} /><span>My location</span>
        </button>
        <Library {...library} onSearch={onSearch} />
        <div className="units" role="group" aria-label="Temperature units">
          {['C', 'F'].map(value => (
            <button key={value} type="button" aria-pressed={unit === value} onClick={() => setUnit(value)}>
              °{value}
            </button>
          ))}
        </div>
      </div>
    </header>
  )
}
