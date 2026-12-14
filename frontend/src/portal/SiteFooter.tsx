import { Link } from 'react-router-dom'
import { useMotion } from './motion'

export function SiteFooter({ inert }: { inert?: boolean }) {
  const { reduced, toggleReduced } = useMotion()

  return (
    <footer className="footer" id="ubicacion" inert={inert}>
      <div className="footer-grid">
        <div>
          <img className="crest" src="/assets/logo-cch-sur-azul.png" alt="" />
          <p className="word">CCH SUR</p>
          <p className="sub">COMUNIDAD QUE TRANSFORMA</p>
          <h3>Ubicación</h3>
          <p>Campus Sur, Coyoacán, Ciudad de México.</p>
        </div>
        <div>
          <h3>Secciones</h3>
          <ul>
            <li><Link to="/#avisos">Avisos</Link></li>
            <li><Link to="/#avisos">Secciones del plantel</Link></li>
            <li><Link to="/#experiencia">Experiencia</Link></li>
            <li><Link to="/#correo">Recursos</Link></li>
            <li><Link to="/#ubicacion">Ubicación</Link></li>
          </ul>
        </div>
        <div>
          <h3>Accesos</h3>
          <ul>
            <li><Link to="/alumnos">Alumnos</Link></li>
            <li><Link to="/#avisos">Profesores</Link></li>
            <li><Link to="/#correo">Familias</Link></li>
            <li><Link to="/#ubicacion">Calendario</Link></li>
            <li><Link to="/admin">Administración</Link></li>
          </ul>
        </div>
        <div>
          <h3>Privacidad</h3>
          <ul>
            <li><Link to="/#ubicacion">Aviso integral</Link></li>
            <li><Link to="/#ubicacion">Aviso simplificado</Link></li>
            <li><Link to="/#ubicacion">Código de ética</Link></li>
          </ul>
        </div>
      </div>
      <div className="base">
        <p>©2026 CCH Sur</p>
        <button type="button" id="reduce" aria-pressed={reduced} onClick={toggleReduced}>
          Reducir animaciones
        </button>
      </div>
    </footer>
  )
}
