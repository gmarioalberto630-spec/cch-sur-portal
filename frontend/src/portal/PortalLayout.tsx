import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useMotion } from './motion'
import { SiteFooter } from './SiteFooter'
import { SiteHeader } from './SiteHeader'

export function PortalLayout({ landing }: { landing: boolean }) {
  const { booted, leaving } = useMotion()
  const { pathname, hash } = useLocation()
  const locked = !booted

  useEffect(() => {
    document.body.classList.toggle('is-landing', landing)
    document.body.classList.remove('is-admin')
    return () => document.body.classList.remove('is-landing')
  }, [landing])

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        target.scrollIntoView()
        return
      }
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <>
      {!booted && (
        <div className={leaving ? 'loader is-leaving' : 'loader'} aria-hidden="true">
          <div className="loader-mark">
            <img src="/assets/logo-cch-sur-oro.png" alt="" />
            <p className="loader-name">CCH SUR</p>
            <div className="loader-rule" aria-hidden="true" />
            <p className="loader-line">COMUNIDAD QUE TRANSFORMA</p>
          </div>
        </div>
      )}
      <a className="skip" href="#contenido" inert={locked || undefined}>
        Saltar al contenido principal
      </a>
      <SiteHeader inert={locked || undefined} />
      <main id="contenido" inert={locked || undefined}>
        <Outlet />
      </main>
      <SiteFooter inert={locked || undefined} />
    </>
  )
}
