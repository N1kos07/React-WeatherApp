import { useEffect, useState } from 'react'

export function placeLabel(place) {
  return [place.name, place.state, place.country].filter(Boolean).join(', ')
}

export function usePlaces(key) {
  const [places, setPlaces] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key))
      if (Array.isArray(saved)) return saved.filter(p => typeof p?.name === 'string')
    } catch { /* Private browsing can disable storage. */ }
    return []
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(places))
    } catch { /* The in-memory list is still usable. */ }
  }, [key, places])
  return [places, setPlaces]
}

export function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Location is unavailable in this browser.'))
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({
        lat: Number(coords.latitude.toFixed(2)), lon: Number(coords.longitude.toFixed(2)),
      }),
      error => reject(new Error(error.code === 1
        ? 'Location access was denied. Allow it in browser settings or search by city.'
        : 'Couldn’t find your location. Try again or search by city.')),
      { timeout: 10000, maximumAge: 300000, enableHighAccuracy: false },
    )
  })
}

// The haversine term increases with distance around the globe, even across the date line.
export function nearestSample(coords, examples) {
  const radians = Math.PI / 180
  const distance = place =>
    Math.sin((place.lat - coords.lat) * radians / 2) ** 2 +
    Math.cos(coords.lat * radians) * Math.cos(place.lat * radians) *
    Math.sin((place.lon - coords.lon) * radians / 2) ** 2
  return examples.reduce((best, place) => distance(place) < distance(best) ? place : best)
}
