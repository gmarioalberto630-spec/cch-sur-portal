import { useEffect, useRef } from 'react'
import { placeholder } from './placeholders'
import { useMotion } from './motion'
import { useAudiencePin } from './useAudiencePin'
import { useNewsTrack } from './useNewsTrack'
import {
  infoGeneral,
  recursosAlumno,
  publicaciones,
  gacetas,
  cardLabel,
  type ScrapedCard,
} from '../content/cchSurData'

const TOPIC_STYLES = [
  { dot: '#d59f0f', photo: 'linear-gradient(135deg,#003d79,#d59f0f)' },
  { dot: '#3d8fd8', photo: 'linear-gradient(135deg,#3f5f82,#3d8fd8)' },
  { dot: '#2f9e6b', photo: 'linear-gradient(135deg,#2f9e6b,#003d79)' },
  { dot: '#b10025', photo: 'linear-gradient(135deg,#b10025,#003d79)' },
  { dot: '#5b7a9d', photo: 'linear-gradient(135deg,#5b7a9d,#002b5c)' },
  { dot: '#003d79', photo: 'linear-gradient(135deg,#002b5c,#3f5f82)' },
]

function externalProps(href: string) {
  if (/^https?:\/\//i.test(href)) return { target: '_blank' as const, rel: 'noopener noreferrer' }
  return {}
}

function NewsCard({ card }: { card: ScrapedCard }) {
  return (
    <a className="news" href={card.enlace} {...externalProps(card.enlace)}>
      <span className="news-copy">
        <time>{cardLabel(card)}</time>
        <h3>{card.titulo}</h3>
        <span className="news-go" aria-hidden="true">→</span>
      </span>
      <img
        className="ph"
        src={card.imagen || placeholder('#c5d0dc')}
        alt={card.imagen_alt || ''}
        loading="lazy"
        decoding="async"
        onError={(e) => { e.currentTarget.src = placeholder('#c5d0dc') }}
      />
    </a>
  )
}

export function HomePage() {
  const { reduced, booted } = useMotion()
  const { audienceRef, trackRef } = useAudiencePin(reduced)

  const pubsRef = useRef<HTMLDivElement>(null)
  const gacetasRef = useRef<HTMLDivElement>(null)
  const pubs = useNewsTrack(pubsRef, reduced, publicaciones.length)
  const gac = useNewsTrack(gacetasRef, reduced, gacetas.length)

  const infoCards = infoGeneral.slice(0, 6)
  const recursoCards = recursosAlumno.slice(0, 6)

  useEffect(() => {
    const mosaic = document.querySelector('#vista-inicio .mosaic')
    const topics = document.querySelectorAll('#vista-inicio .mosaic .topic')
    if (!mosaic || !topics.length) return

    if (reduced || !('IntersectionObserver' in window)) {
      topics.forEach((card) => card.classList.add('is-visible'))
      return
    }

    mosaic.classList.add('animate-ready')
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        })
      },
      { threshold: 0.18, rootMargin: '0px 0px -8% 0px' },
    )
    topics.forEach((card) => observer.observe(card))
    return () => observer.disconnect()
  }, [reduced])

  return (
    <div id="vista-inicio">
      <section className={booted ? 'hero is-ready' : 'hero'} aria-labelledby="hero-title">
        <div className="hero-media" aria-hidden="true">
          <img className="hero-photo ph" src="/assets/hero-fi-poster.jpg" alt="" fetchPriority="high" decoding="async" />
          <div className="hero-scrim" />
        </div>
        <div className="hero-copy">
          <p className="hero-kicker">Colegio de Ciencias y Humanidades</p>
          <h1 id="hero-title">
            CCH Sur, <em>comunidad</em> que transforma
          </h1>
          <p className="hero-deck">
            Un espacio para aprender, crear y participar. Consulta avisos, trámites y la vida del plantel en un solo lugar.
          </p>
          <p className="hero-cta">
            <a className="who" href="#informacion-general">
              Ver información <i aria-hidden="true">→</i>
            </a>
          </p>
        </div>
      </section>

      <section className="section" aria-labelledby="audience-title">
        <div className="audience" id="audience" ref={audienceRef}>
          <div className="audience-pin">
            <h2 className="block-title" id="audience-title">¿Qué buscas hoy?</h2>
            <p className="section-intro">Accesos directos a las secciones principales del plantel.</p>
            <div className="audience-viewport">
              <div className="audience-track" ref={trackRef}>
                <a className="clip" href="#informacion-general">
                  <strong>Información General</strong>
                  <span>Avisos, convocatorias y comunicados del plantel.</span>
                </a>
                <a className="clip paper" href="#recursos-alumno">
                  <strong>Recursos para el Alumno</strong>
                  <span>Materiales, guías y apoyos para tu formación.</span>
                </a>
                <a className="clip deep" href="#publicaciones">
                  <strong>Publicaciones</strong>
                  <span>Revistas y materiales editoriales del plantel.</span>
                </a>
                <a className="clip slate" href="#gacetas">
                  <strong>Gacetas UNAM</strong>
                  <span>Medios y gacetas de la comunidad universitaria.</span>
                </a>
              </div>
            </div>
          </div>
        </div>
        <p className="who-wrap">
          <a className="who" href="#informacion-general">
            Ver información <i aria-hidden="true">→</i>
          </a>
        </p>
      </section>

      <section className="section topics" id="informacion-general" aria-labelledby="topics-title">
        <h2 className="block-title" id="topics-title">Información general</h2>
        <p className="section-intro">Comunicados y avisos destacados del plantel.</p>
        <div className="mosaic">
          {infoCards.map((card, index) => {
            const style = TOPIC_STYLES[index % TOPIC_STYLES.length]
            return (
              <a
                className="topic"
                key={`${card.tarjeta_num}-${card.titulo}`}
                style={{
                  ['--dot' as string]: style.dot,
                  ['--photo' as string]: card.imagen ? `url(${card.imagen})` : style.photo,
                }}
                href={card.enlace}
                {...externalProps(card.enlace)}
              >
                <strong>{card.titulo}</strong>
                <small>{cardLabel(card)}</small>
              </a>
            )
          })}
        </div>
      </section>

      <section className="section topics" id="recursos-alumno" aria-labelledby="recursos-title">
        <h2 className="block-title" id="recursos-title">Recursos para el Alumno</h2>
        <p className="section-intro">Materiales, plataformas y apoyos para tu formación en el CCH Sur.</p>
        <div className="mosaic">
          {recursoCards.map((card, index) => {
            const style = TOPIC_STYLES[index % TOPIC_STYLES.length]
            return (
              <a
                className="topic"
                key={`${card.tarjeta_num}-${card.titulo}`}
                style={{
                  ['--dot' as string]: style.dot,
                  ['--photo' as string]: card.imagen ? `url(${card.imagen})` : style.photo,
                }}
                href={card.enlace}
                {...externalProps(card.enlace)}
              >
                <strong>{card.titulo}</strong>
                <small>{cardLabel(card)}</small>
              </a>
            )
          })}
        </div>
      </section>

      <section className="section carousel-section" id="publicaciones" aria-labelledby="pubs-title">
        <div className="head-row">
          <h2 className="block-title" id="pubs-title">Publicaciones</h2>
          <p className="section-intro">Revistas, boletines y materiales editoriales del plantel.</p>
        </div>
        <div className="track track-compact" tabIndex={0} ref={pubsRef}>
          {publicaciones.map((card) => (
            <NewsCard key={`${card.tarjeta_num}-${card.titulo}`} card={card} />
          ))}
        </div>
        <div className="controls">
          <button type="button" aria-label="Anterior" disabled={pubs.atStart} onClick={() => pubs.step(-1)}>←</button>
          <button type="button" aria-label="Siguiente" disabled={pubs.atEnd} onClick={() => pubs.step(1)}>→</button>
        </div>
      </section>

      <section className="section carousel-section" id="gacetas" aria-labelledby="gacetas-title">
        <div className="head-row">
          <h2 className="block-title" id="gacetas-title">Gacetas UNAM</h2>
          <p className="section-intro">Medios y gacetas de la comunidad universitaria.</p>
        </div>
        <div className="track track-compact" tabIndex={0} ref={gacetasRef}>
          {gacetas.map((card) => (
            <NewsCard key={`${card.tarjeta_num}-${card.titulo}`} card={card} />
          ))}
        </div>
        <div className="controls">
          <button type="button" aria-label="Anterior" disabled={gac.atStart} onClick={() => gac.step(-1)}>←</button>
          <button type="button" aria-label="Siguiente" disabled={gac.atEnd} onClick={() => gac.step(1)}>→</button>
        </div>
      </section>

                              <section className="section experience-section" id="experiencia" aria-labelledby="experience-title">
        <h2 className="block-title" id="experience-title">Recorrido virtual CCH Sur</h2>
        <p className="section-intro">Un plantel con historia, arte y comunidad. Descubre los espacios que lo hacen único.</p>
        <div className="experience experience-solid">
          <div className="experience-preview">
            <a
              className="experience-preview-link"
              href="https://www.cch-sur.unam.mx/marzipano/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Abrir recorrido virtual 360 del CCH Sur"
            >
              <iframe
                className="experience-preview-frame"
                src="https://www.cch-sur.unam.mx/marzipano/"
                title="Vista previa del recorrido virtual CCH Sur"
                loading="lazy"
                tabIndex={-1}
              />
              <span className="experience-preview-overlay">
                <span className="experience-preview-badge">Recorrido 360°</span>
              </span>
            </a>
          </div>
          <a className="who" href="https://www.cch-sur.unam.mx/recorrido-cch-sur.html" target="_blank" rel="noopener noreferrer">
            Ver recorrido virtual <i aria-hidden="true">→</i>
          </a>
        </div>
      </section>
    </div>
  )
}
