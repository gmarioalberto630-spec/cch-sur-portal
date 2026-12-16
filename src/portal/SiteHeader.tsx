import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useMotion } from './motion'
import { navSections } from '../content/cchSurData'

const logo = '/assets/logo-cch-sur-oro.png'

export function SiteHeader({ inert }: { inert?: boolean }) {
  const { pathname } = useLocation()
  const landing = pathname === '/'
  const { reduced } = useMotion()
  const [menu, setMenu] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [query, setQuery] = useState('')
  const searchInput = useRef<HTMLInputElement>(null)

  const [routePath, setRoutePath] = useState(pathname)
  if (routePath !== pathname) {
    setRoutePath(pathname)
    setMenu(null)
    setSearchOpen(false)
    setNavOpen(false)
    setHidden(false)
  }

  const menuOpen = navOpen || searchOpen || menu !== null
  const headerHidden = reduced || landing ? false : hidden

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus()
  }, [searchOpen])

  useEffect(() => {
    let lastY = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 24 || menuOpen)
      if (landing || reduced || menuOpen) {
        setHidden(false)
      } else if (Math.abs(y - lastY) < 300) {
        if (y > lastY + 6 && y > 80) setHidden(true)
        else if (y < lastY - 6 || y < 40) setHidden(false)
      }
      lastY = y
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [landing, reduced, menuOpen])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenu(null)
        setSearchOpen(false)
        setNavOpen(false)
      }
    }
    const onClick = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (target.closest('.mega a')) {
        setMenu(null)
        setNavOpen(false)
        return
      }
      if (!target.closest('.drop')) setMenu(null)
      if (!target.closest('.search-split') && !target.closest('.search-panel')) setSearchOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('click', onClick)
    }
  }, [])

  const solid = scrolled || menuOpen
  const toggleMenu = (id: string) => {
    setSearchOpen(false)
    setMenu((current) => (current === id ? null : id))
  }

  return (
    <header
      className={['header', solid ? 'is-solid' : '', headerHidden ? 'is-hidden' : ''].filter(Boolean).join(' ')}
      inert={inert}
      onMouseEnter={() => setHidden(false)}
    >
      <div className="header-inner">
        <div className="header-start">
          <button
            className="burger"
            type="button"
            aria-expanded={navOpen}
            aria-controls="nav"
            onClick={() => {
              setNavOpen((open) => !open)
              setHidden(false)
            }}
          >
            <span className="burger-ico" aria-hidden="true" />
            <span className="sr-only">Menú</span>
          </button>
          <Link className="brand" to="/" aria-label="CCH Sur">
            <img src={logo} alt="" />
            CCH SUR
          </Link>
        </div>
        <ul className={navOpen ? 'nav open' : 'nav'} id="nav">
          {navSections.map((section) => (
            <li className="drop" key={section.seccion}>
              <button
                className="nav-btn"
                type="button"
                aria-expanded={menu === section.seccion}
                onClick={() => toggleMenu(section.seccion)}
              >
                {section.seccion}
              </button>
              <div className="mega mega-list" hidden={menu !== section.seccion}>
                <div>
                  <h2>{section.seccion}</h2>
                </div>
                <ul>
                  {section.sub_secciones.map((sub) => (
                    <li key={sub.sub_seccion}>
                      {sub.url ? (
                        <a href={sub.url} target="_blank" rel="noopener noreferrer">{sub.sub_seccion}</a>
                      ) : (
                        <span>{sub.sub_seccion}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
        <button
          className="search-split"
          type="button"
          aria-expanded={searchOpen}
          aria-controls="buscar"
          aria-label="Buscar"
          onClick={() => {
            setMenu(null)
            setSearchOpen((open) => !open)
          }}
        >
          <span className="search-label">Buscar</span>
          <span className="search-ico" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="6" />
              <path d="M16 16l5 5" />
            </svg>
          </span>
        </button>
      </div>
      <form
        className="search-panel"
        id="buscar"
        hidden={!searchOpen}
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          const needle = query.trim().toLowerCase()
          if (!needle) return
          const headings = document.querySelectorAll('main h2, main h3')
          for (const heading of headings) {
            if (heading.textContent?.toLowerCase().includes(needle)) {
              heading.scrollIntoView()
              setSearchOpen(false)
              return
            }
          }
        }}
      >
        <input
          type="search"
          name="q"
          aria-label="Buscar"
          placeholder="Buscar en el sitio…"
          value={query}
          ref={searchInput}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button className="go" type="submit" aria-label="Buscar">→</button>
      </form>
    </header>
  )
}