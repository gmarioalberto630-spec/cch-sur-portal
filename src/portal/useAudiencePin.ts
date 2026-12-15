import { useEffect, useRef } from 'react'

export function useAudiencePin(reduced: boolean) {
  const audienceRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const audience = audienceRef.current
    const track = trackRef.current
    if (!audience || !track) return

    const layout = () => {
      if (!audience.offsetParent) return
      if (reduced) {
        audience.style.height = ''
        audience.classList.remove('is-static')
        track.style.transform = ''
        return
      }
      const viewport = track.parentElement
      const travel = Math.max(0, track.scrollWidth - (viewport?.clientWidth ?? window.innerWidth))
      audience.classList.toggle('is-static', travel === 0)
      audience.style.height = travel ? `${window.innerHeight + travel}px` : ''
    }

    const pin = () => {
      if (!audience.offsetParent || reduced || audience.classList.contains('is-static')) return
      const rect = audience.getBoundingClientRect()
      const travel = Math.max(1, audience.offsetHeight - window.innerHeight)
      const scrolled = Math.min(Math.max(-rect.top, 0), travel)
      const viewport = track.parentElement
      const maxX = Math.max(0, track.scrollWidth - (viewport?.clientWidth ?? window.innerWidth))
      track.style.transform = `translate3d(${(-(scrolled / travel) * maxX).toFixed(2)}px,0,0)`
    }

    const onResize = () => {
      layout()
      pin()
    }

    layout()
    pin()
    window.addEventListener('scroll', pin, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('scroll', pin)
      window.removeEventListener('resize', onResize)
    }
  }, [reduced])

  return { audienceRef, trackRef }
}
