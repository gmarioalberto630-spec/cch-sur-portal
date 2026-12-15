import { useQuery } from '@tanstack/react-query'
import { Navigate } from 'react-router-dom'
import { api, ApiError } from '../lib/api'
import { clearSession, readSession, type SessionUser } from '../lib/session'

const FACULTIES: Record<string, string[]> = {
  DEPT_ADMIN: [
    'Crear y editar borradores solo de su departamento.',
    'Enviar a revisión de su secretaría. No publica directo.',
    'Una edición de contenido publicado queda como borrador nuevo.',
  ],
  SECRETARIAT_APPROVER: [
    'Aprobar o rechazar envíos de los departamentos de su secretaría.',
    'El rechazo exige un motivo visible para el departamento.',
  ],
  INFO_DEPT_SUPERVISOR: [
    'Crear y publicar contenido de la landing (depto Info).',
    'Ver lo publicado en todo el plantel.',
    'Retirar contenido con un motivo obligatorio.',
  ],
  DIRECTOR: [
    'Gestión, aprobación y retiro en todo el sistema.',
    'Auditar los retiros del Departamento de Información.',
  ],
  SCHEDULE_ADMIN: [
    'Administrar el visor de horarios, grupos, turnos y salones.',
  ],
}

export function AdminHome() {
  const session = readSession()
  const me = useQuery({
    queryKey: ['auth-me'],
    queryFn: () => api<SessionUser>('/api/v1/auth/me'),
    retry: false,
    enabled: Boolean(session),
  })

  if (!session) return <Navigate to="/admin/login" replace />

  if (me.error instanceof ApiError && (me.error.status === 401 || me.error.status === 403)) {
    clearSession()
    return <Navigate to="/admin/login" replace />
  }

  const duties = FACULTIES[session.user.role] ?? []

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold text-unam-deep">Tu alcance</h1>
      <ul className="mt-4 grid gap-2 text-sm leading-6">
        {duties.map((duty) => (
          <li key={duty}>{duty}</li>
        ))}
      </ul>
      {me.isError && !(me.error instanceof ApiError && me.error.status === 401) && (
        <p className="mt-4 text-sm text-red-700" role="alert">
          No se pudo confirmar la sesión con la API.
        </p>
      )}
      {me.isSuccess && (
        <p className="mt-4 text-sm text-slate-600">Sesión confirmada para {me.data.email}.</p>
      )}
    </section>
  )
}
