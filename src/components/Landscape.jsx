import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './landscape.css'

gsap.registerPlugin(ScrollTrigger)

export function sceneFor(id) {
  if (id < 300) return 'storm'
  if (id < 600) return 'rain'
  if (id < 700) return 'snow'
  if (id < 800) return 'mist'
  if (id === 800) return 'clear'
  if (id <= 802) return 'partly'
  return 'cloudy'
}

function scenePhoto(scene, night) {
  if (scene === 'snow') return 'snow'
  if (['storm', 'mist', 'rain', 'cloudy'].includes(scene)) return 'rain'
  return night ? 'twilight' : 'dawn'
}

export default function Landscape({ scene, night }) {
  const layer = useRef(null)
  const photo = scenePhoto(scene, night)
  const precipitation = ['storm', 'rain', 'snow'].includes(scene)

  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const panel = layer.current.parentElement
      gsap.to(layer.current, {
        yPercent: 16, ease: 'none',
        scrollTrigger: { trigger: panel, start: 'top top', end: 'bottom top', scrub: true },
      })
      gsap.to(panel.querySelector('.observation'), {
        yPercent: -12, opacity: 0.15, ease: 'none',
        scrollTrigger: { trigger: panel, start: '20% top', end: '75% top', scrub: true },
      })
    })
    return () => media.revert()
  }, [])

  return (
    <div className="landscape" ref={layer} aria-hidden="true">
      <img key={photo} alt="" src={'/' + photo + '.webp'} fetchPriority="high" />
      {precipitation && <div className="fall" />}
    </div>
  )
}
