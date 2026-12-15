import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

type MotionValue = {
  reduced: boolean
  toggleReduced: () => void
  booted: boolean
  leaving: boolean
}

const MotionContext = createContext<MotionValue | null>(null)

function prefersReduced() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const [reduced, setReduced] = useState(prefersReduced)
  const [booted, setBooted] = useState(prefersReduced)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('reduce', reduced)
  }, [reduced])

  useEffect(() => {
    if (booted || reduced) return
    const leave = window.setTimeout(() => setLeaving(true), 1200)
    const done = window.setTimeout(() => setBooted(true), 1680)
    return () => {
      window.clearTimeout(leave)
      window.clearTimeout(done)
    }
  }, [booted, reduced])

  const toggleReduced = () => {
    setReduced((value) => !value)
  }

  return (
    <MotionContext.Provider value={{ reduced, toggleReduced, booted, leaving }}>
      {children}
    </MotionContext.Provider>
  )
}

export function useMotion() {
  const value = useContext(MotionContext)
  if (!value) throw new Error('useMotion debe usarse dentro de MotionProvider')
  return value
}
