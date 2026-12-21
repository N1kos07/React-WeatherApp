// A small two-ink symbol set, shared by current, daily and three-hour conditions.
export default function WeatherIcon({ id, night = false }) {
  const sunny = id === 800
  const partly = id === 801 || id === 802
  const fog = id >= 700 && id < 800
  return (
    <svg className="weather-icon" viewBox="0 0 64 56" fill="none" stroke="currentColor"
      strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {(sunny || partly) && (
        <g className="sun" transform={sunny ? 'translate(32 28)' : 'translate(39 20) scale(.74)'}>
          {night ? <path fill="currentColor" d="M5-19a20 20 0 1 0 14 26A18 18 0 0 1 5-19Z" /> : (
            <>
              <circle r="12" fill="currentColor" />
              {Array.from({ length: 12 }, (_, i) => (
                <path key={i} d="M0 -18v-6" transform={`rotate(${i*30})`} />
              ))}
            </>
          )}
        </g>
      )}
      {!sunny && (
        <g transform={id < 800 ? 'translate(5 5)' : 'translate(2 13)'}>
          {id > 802 && <path d="M21 15a14 14 0 0 1 26-2 9 9 0 0 1 0 18h-5" />}
          <path className="cloud" d="M14 34a9 9 0 0 1-1-18 13 13 0 0 1 25-1 9.5 9.5 0 1 1 2 19z" />
        </g>
      )}
      {id < 300 && <path fill="currentColor" className="sun" d="M32 33h7l-6 9h5L26 54l4-10h-5z" />}
      {id >= 300 && id < 600 && <path d="M22 45l-2 5m13-5-3 8m13-8-2 5" />}
      {id >= 600 && id < 700 && <path strokeWidth="4" d="M21 47h0m11 4h0m11-4h0" />}
      {fog && <path d="M12 45h38M22 51h30" />}
    </svg>
  )
}
