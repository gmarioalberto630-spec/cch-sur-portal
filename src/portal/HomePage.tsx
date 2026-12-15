import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ContentBlock, blockHref, blockImage } from '../content/registry'
import { usePublicContent } from '../content/usePublicContent'
import { useMotion } from './motion'
import { placeholder } from './placeholders'
import { useAudiencePin } from './useAudiencePin'
import { useNewsTrack } from './useNewsTrack'

const CARD_PLACEMENTS = new Set([
  'home.landing',
  'home.avisos',
  'home.convocatorias',
  'avisos',
  'landing',
])

const FALLBACK_NOTICES = [
  { date: '2026-01-01', title: 'Jornada de bienestar estudiantil', fill: '#c5d0dc' },
  { date: '2026-01-02', title: 'Convocatoria de becas 2026', fill: '#b7c4d4' },
  { date: '2026-01-03', title: 'Talleres culturales del semestre', fill: '#a9b8c9' },
]

const TOPICS = [
  { title: 'Sección uno', text: 'Avisos y noticias del plantel.', href: '/#avisos', dot: '#d59f0f', photo: 'linear-gradient(135deg,#003d79,#d59f0f)' },
  { title: 'Sección dos', text: 'Áreas académicas y coordinaciones.', href: '/#avisos', dot: '#3d8fd8', photo: 'linear-gradient(135deg,#3f5f82,#3d8fd8)' },
  { title: 'Sección tres', text: 'Deportes, cultura y recreación.', href: '/#avisos', dot: '#2f9e6b', photo: 'linear-gradient(135deg,#2f9e6b,#003d79)' },
  { title: 'Sección cuatro', text: 'Actividades y experiencias del plantel.', href: '/#experiencia', dot: '#b10025', photo: 'linear-gradient(135deg,#b10025,#003d79)' },
  { title: 'Sección cinco', text: 'Contacto y trámites escolares.', href: '/#correo', dot: '#5b7a9d', photo: 'linear-gradient(135deg,#5b7a9d,#002b5c)' },
  { title: 'Sección seis', text: 'Cómo llegar y datos del plantel.', href: '/#ubicacion', dot: '#003d79', photo: 'linear-gradient(135deg,#002b5c,#3f5f82)' },
]

export function HomePage() {
  const { reduced, booted } = useMotion()
  const { audienceRef, trackRef } = useAudiencePin(reduced)
  const newsRef = useRef<HTMLDivElement>(null)
  const content = usePublicContent()
  const published = content.data?.items ?? []
  const cards = published.filter(
    (item) =>
      CARD_PLACEMENTS.has(item.placement_key) && item.component_type_key !== 'lista_enlaces',
  )
  const lists = published.filter((item) => item.component_type_key === 'lista_enlaces')
  const { atStart, atEnd, step } = useNewsTrack(newsRef, reduced, cards.length || FALLBACK_NOTICES.length)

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
            <a className="who" href="#avisos">
              Ver avisos <i aria-hidden="true">→</i>
            </a>
          </p>
        </div>
      </section>

      <section className="section" aria-labelledby="audience-title">
        <div className="audience" id="audience" ref={audienceRef}>
          <div className="audience-pin">
            <h2 className="block-title" id="audience-title">¿Qué buscas hoy?</h2>
            <p className="section-intro">Encuentra la información que necesitas según tu perfil.</p>
            <div className="audience-viewport">
              <div className="audience-track" ref={trackRef}>
                <Link className="clip" to="/alumnos">
                  <strong>Soy alumno</strong>
                  <span>Servicios escolares, bienestar y recursos del plantel.</span>
                </Link>
                <a className="clip paper" href="#avisos">
                  <strong>Soy aspirante</strong>
                  <span>Requisitos, fechas y todo sobre el ingreso.</span>
                </a>
                <a className="clip deep" href="#experiencia">
                  <strong>Soy familia</strong>
                  <span>Acompañamiento y servicios para las familias.</span>
                </a>
                <a className="clip slate" href="#correo">
                  <strong>Soy personal</strong>
                  <span>Herramientas y recursos para la labor docente.</span>
                </a>
              </div>
            </div>
          </div>
        </div>
        <p className="who-wrap">
          <a className="who" href="#avisos">
            Ver avisos <i aria-hidden="true">→</i>
          </a>
        </p>
      </section>

      <section className="section topics" aria-labelledby="topics-title">
        <h2 className="block-title" id="topics-title">Secciones del plantel</h2>
        <p className="section-intro">Espacios, servicios y áreas que hacen vida en el plantel.</p>
        <div className="mosaic">
          {TOPICS.map((topic) => (
            <a
              className="topic"
              key={topic.title}
              style={{ ['--dot' as string]: topic.dot, ['--photo' as string]: topic.photo }}
              href={topic.href}
            >
              <strong>{topic.title}</strong>
              <small>{topic.text}</small>
            </a>
          ))}
        </div>
      </section>

      <section className="section" id="avisos" aria-labelledby="news-title">
        <div className="head-row">
          <h2 className="block-title" id="news-title">Avisos vigentes</h2>
          <p className="section-intro">Convocatorias, fechas y novedades de la comunidad.</p>
        </div>
        <div className="track" tabIndex={0} ref={newsRef}>
          {cards.length > 0
            ? cards.map((item, index) => (
                <a className="news" key={item.block_id} href={blockHref(item)}>
                  <span className="news-copy">
                    <ContentBlock item={item} />
                  </span>
                  <img
                    className="ph"
                    src={
                      blockImage(item) ??
                      placeholder(['#c5d0dc', '#b7c4d4', '#a9b8c9'][index % 3] ?? '#c5d0dc')
                    }
                    alt=""
                  />
                </a>
              ))
            : FALLBACK_NOTICES.map((notice) => (
                <a className="news" key={notice.title} href="#avisos">
                  <span className="news-copy">
                    <time dateTime={notice.date}>Categoría</time>
                    <h3>{notice.title}</h3>
                    <span className="news-go" aria-hidden="true">→</span>
                  </span>
                  <img className="ph" src={placeholder(notice.fill)} alt="" />
                </a>
              ))}
        </div>
        <div className="controls">
          <button type="button" aria-label="Anterior" disabled={atStart} onClick={() => step(-1)}>←</button>
          <button type="button" aria-label="Siguiente" disabled={atEnd} onClick={() => step(1)}>→</button>
        </div>
        {lists.map((item) => (
          <ContentBlock key={item.block_id} item={item} />
        ))}
      </section>

      <section className="experience" id="experiencia" aria-labelledby="experience-title">
        <img className="ph" src={placeholder('#003d79', 1600, 900)} alt="" />
        <div className="experience-copy">
          <h2 className="block-title" id="experience-title">Vive la experiencia CCH</h2>
          <p>Un plantel con historia, arte y comunidad. Descubre los espacios que lo hacen único.</p>
        </div>
        <a className="who" href="#experiencia">
          Ver más <i aria-hidden="true">→</i>
        </a>
      </section>

      <section className="band" id="correo" aria-labelledby="correo-title">
        <div className="band-copy">
          <h2 className="block-title" id="correo-title">Recursos para tu día a día</h2>
          <p>Consulta guías, trámites y materiales de apoyo en un solo lugar.</p>
          <a className="who" href="#correo">
            Ir al recurso <i aria-hidden="true">→</i>
          </a>
        </div>
        <div className="band-media">
          <img className="ph" src={placeholder('#c5d0dc')} alt="" />
          <img className="ph" src={placeholder('#b7c4d4')} alt="" />
        </div>
      </section>
    </div>
  )
}
