import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useMotion } from './motion'
import { placeholder } from './placeholders'

const AREAS = [
  { title: 'Matemáticas', text: 'Asesorías, laboratorios y material de apoyo.', dot: '#d59f0f', photo: 'linear-gradient(135deg,#003d79,#d59f0f)' },
  { title: 'Ciencias Experimentales', text: 'Física, química y biología.', dot: '#3d8fd8', photo: 'linear-gradient(135deg,#3f5f82,#3d8fd8)' },
  { title: 'Histórico-Sociales', text: 'Historia, filosofía y ciencias sociales.', dot: '#2f9e6b', photo: 'linear-gradient(135deg,#2f9e6b,#003d79)' },
  { title: 'Talleres de Lenguaje', text: 'Lengua, literatura y comunicación.', dot: '#b10025', photo: 'linear-gradient(135deg,#b10025,#003d79)' },
]

const RECURSOS = [
  { title: 'Bibliotecas', text: 'Acervo, préstamo y salas de estudio.', dot: '#5b7a9d', photo: 'linear-gradient(135deg,#5b7a9d,#002b5c)' },
  { title: 'Cursos intersemestrales', text: 'Inscripción y oferta por periodo.', dot: '#d59f0f', photo: 'linear-gradient(135deg,#002b5c,#3f5f82)' },
  { title: 'Actividades culturales', text: 'Talleres, cineclub y exposiciones.', dot: '#b10025', photo: 'linear-gradient(135deg,#b10025,#002b5c)' },
  { title: 'Centro de Transformación Educativa', text: 'Cursos en línea y acompañamiento.', dot: '#2f9e6b', photo: 'linear-gradient(135deg,#2f9e6b,#002b5c)' },
  { title: 'Manual de supervivencia', text: 'Guía de trámites y servicios del plantel.', dot: '#3d8fd8', photo: 'linear-gradient(135deg,#3f5f82,#003d79)' },
  { title: 'Desarrollo laboral', text: 'Prácticas profesionales y bolsa de trabajo.', dot: '#003d79', photo: 'linear-gradient(135deg,#003d79,#d59f0f)' },
]

const CONSEJEROS = [
  { role: 'Consejera Técnica Propietaria Alumna', fill: '#b7c4d4' },
  { role: 'Consejera Técnica Suplente Alumna', fill: '#c5d0dc' },
  { role: 'Consejero Técnico Propietario Alumno', fill: '#a9b8c9' },
  { role: 'Consejero Técnico Suplente Alumno', fill: '#98aabf' },
]

function Topic({ title, text, dot, photo }: { title: string; text: string; dot: string; photo: string }) {
  return (
    <a className="topic" href="#" style={{ ['--dot' as string]: dot, ['--photo' as string]: photo }} onClick={(event) => event.preventDefault()}>
      <strong>{title}</strong>
      <small>{text}</small>
    </a>
  )
}

export function AlumnosPage() {
  const { reduced } = useMotion()

  useEffect(() => {
    const view = document.getElementById('alumnos')
    if (!view) return
    const items = view.querySelectorAll(
      '.page-hero h1, .page-hero p, .block-title, .section-intro, .svc-links, .svc-media, .note-card, .topic, .person',
    )
    items.forEach((element, index) => {
      element.setAttribute('data-fad', '')
      ;(element as HTMLElement).style.setProperty('--fad-delay', `${(index % 4) * 70}ms`)
    })
    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach((element) => element.classList.add('is-in'))
      return
    }
    view.classList.add('fad-anim')
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-in')
          observer.unobserve(entry.target)
        })
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.12 },
    )
    items.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [reduced])

  return (
    <div id="alumnos">
      <section className="page-hero" aria-labelledby="page-title">
        <h1 id="page-title">Alumnos</h1>
        <p>Servicios escolares, áreas académicas, bienestar y recursos del plantel en un solo lugar.</p>
      </section>

      <div className="breadcrumb-bar">
        <ol className="crumbs">
          <li><Link to="/">Inicio</Link></li>
          <li aria-current="page">Alumnos</li>
        </ol>
      </div>

      <section className="section" id="servicios" aria-labelledby="servicios-title">
        <h2 className="block-title" id="servicios-title">Servicios escolares</h2>
        <p className="section-intro">
          Trámites, calendario y programas de apoyo. Aquí empieza todo lo que necesitas resolver en el semestre.
        </p>
        <div className="svc">
          <div className="svc-media">
            <img src="/assets/campus-cch-sur.jpg" width={720} height={900} alt="Edificio del plantel con murales iluminados al atardecer" />
          </div>
          <div className="svc-copy">
            <div className="svc-links">
              <a className="svc-link" href="#" onClick={(event) => event.preventDefault()}>Calendario escolar</a>
              <a className="svc-link" href="#" onClick={(event) => event.preventDefault()}>Becas y movilidad</a>
              <a className="svc-link" href="#" onClick={(event) => event.preventDefault()}>Servicio social</a>
              <a className="svc-link" href="#" onClick={(event) => event.preventDefault()}>Titulación</a>
            </div>
            <a className="svc-link is-primary" href="https://www.dgae-siae.unam.mx/www_gate.php">
              Sistema Integral de Administración Escolar (SIAE)
            </a>
          </div>
        </div>
      </section>

      <section className="section is-tint" id="areas" aria-labelledby="areas-title">
        <h2 className="block-title" id="areas-title">Áreas y coordinaciones</h2>
        <p className="section-intro">Cada área tiene su coordinación: dudas del programa, asesorías y trámites internos.</p>
        <div className="mosaic">
          {AREAS.map((area) => (
            <Topic key={area.title} {...area} />
          ))}
        </div>
      </section>

      <section className="section" id="bienestar" aria-labelledby="bienestar-title">
        <h2 className="block-title" id="bienestar-title">Servicios integrales para el bienestar</h2>
        <p className="section-intro">Atención gratuita para la comunidad estudiantil del plantel.</p>
        <div className="svc-links">
          <a className="svc-link" href="#" onClick={(event) => event.preventDefault()}>Asesoría psicológica</a>
          <a className="svc-link" href="#" onClick={(event) => event.preventDefault()}>Servicio médico</a>
          <a className="svc-link" href="#" onClick={(event) => event.preventDefault()}>Asesoría nutricional</a>
        </div>
        <div className="note-card">
          <h3>Defensoría de los Derechos Universitarios</h3>
          <p>
            Orientación sobre actos que afecten los derechos que otorga la normatividad universitaria, y la ruta de atención para quejas por violencia de género.
          </p>
          <div className="svc-links">
            <a className="svc-link" href="https://www.defensoria.unam.mx/">Realiza tu denuncia</a>
            <a className="svc-link" href="https://coordinaciongenero.unam.mx/ruta-atencion-violencia-genero/">Ruta de atención</a>
          </div>
          <p>
            Unidad Sur · Atención psicológica y jurídica · <a href="mailto:genero@defensoria.unam.mx">genero@defensoria.unam.mx</a>
          </p>
        </div>
      </section>

      <section className="section is-tint" id="recursos" aria-labelledby="recursos-title">
        <h2 className="block-title" id="recursos-title">Recursos y actividades</h2>
        <p className="section-intro">Espacios y programas que puedes usar durante el semestre.</p>
        <div className="mosaic">
          {RECURSOS.map((item) => (
            <Topic key={item.title} {...item} />
          ))}
        </div>
      </section>

      <section className="section" id="consejeros" aria-labelledby="consejeros-title">
        <h2 className="block-title" id="consejeros-title">Consejeros técnicos alumnos</h2>
        <p className="section-intro">Representación estudiantil ante el Consejo Técnico del plantel, periodo 2024-2026.</p>
        <div className="people">
          {CONSEJEROS.map((person) => (
            <article className="person" key={person.role}>
              <img className="ph" src={placeholder(person.fill, 400, 500)} alt="" />
              <div>
                <strong>Nombre Apellido</strong>
                <small>{person.role}</small>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
