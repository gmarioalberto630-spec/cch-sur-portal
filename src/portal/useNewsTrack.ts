import { useCallback, useEffect, useState, type RefObject } from 'react'

export function useNewsTrack(trackRef: RefObject<HTMLDivElement | null>, reduced: boolean, count: number) {
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(false)

  const update = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    setAtStart(track.scrollLeft <= 4)
    setAtEnd(track.scrollLeft + track.clientWidth >= track.scrollWidth - 4)
  }, [trackRef])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    update()
    track.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      track.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [trackRef, count, update])

  const step = useCallback((direction: -1 | 1) => {
    const track = trackRef.current
    if (!track) return
    const max = track.scrollWidth - track.clientWidth
    if (max <= 4) return
    if (direction === 1 && track.scrollLeft >= max - 4) {
      track.scrollTo({ left: 0, behavior: reduced ? 'auto' : 'smooth' })
      return
    }
    if (direction === -1 && track.scrollLeft <= 4) {
      track.scrollTo({ left: max, behavior: reduced ? 'auto' : 'smooth' })
      return
    }
    const card = track.querySelector('.news')
    const amount = ((card?.getBoundingClientRect().width ?? 424) + 16) * direction
    track.scrollBy({ left: amount, behavior: reduced ? 'auto' : 'smooth' })
  }, [trackRef, reduced])

  useEffect(() => {
    const track = trackRef.current
    if (!track || reduced || count <= 1) return

    let paused = false
    const pause = () => { paused = true }
    const resume = () => { paused = false }
    const id = window.setInterval(() => {
      if (paused || document.hidden) return
      step(1)
    }, 4000)

    track.addEventListener('mouseenter', pause)
    track.addEventListener('mouseleave', resume)
    track.addEventListener('focusin', pause)
    track.addEventListener('focusout', resume)
    track.addEventListener('touchstart', pause, { passive: true })
    track.addEventListener('touchend', resume, { passive: true })

    return () => {
      window.clearInterval(id)
      track.removeEventListener('mouseenter', pause)
      track.removeEventListener('mouseleave', resume)
      track.removeEventListener('focusin', pause)
      track.removeEventListener('focusout', resume)
      track.removeEventListener('touchstart', pause)
      track.removeEventListener('touchend', resume)
    }
  }, [trackRef, reduced, count, step])

  return { atStart, atEnd, step }
}