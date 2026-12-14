import { useEffect, useState, type RefObject } from 'react'

export function useNewsTrack(trackRef: RefObject<HTMLDivElement | null>, reduced: boolean, count: number) {
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(false)

  useEffect(() => {
    const track = trackRef.current
    if (!track) return

    const update = () => {
      setAtStart(track.scrollLeft <= 4)
      setAtEnd(track.scrollLeft + track.clientWidth >= track.scrollWidth - 4)
    }

    update()
    track.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      track.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [trackRef, count])

  const step = (direction: -1 | 1) => {
    const track = trackRef.current
    if (!track) return
    const card = track.querySelector('.news')
    const amount = ((card?.getBoundingClientRect().width ?? 424) + 16) * direction
    track.scrollBy({ left: amount, behavior: reduced ? 'auto' : 'smooth' })
  }

  return { atStart, atEnd, step }
}
