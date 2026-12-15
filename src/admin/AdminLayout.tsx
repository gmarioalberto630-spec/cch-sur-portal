import { useEffect } from 'react'
import { Link, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { clearSession, readSession } from '../lib/session'

const ROLE_LABEL: Record<string, string> = {
  DEPT_ADMIN: 'Administrador de departamento',
  SECRETARIAT_APPROVER: 'Revisor de secretaría',
  INFO_DEPT_SUPERVISOR: 'Departamento de Información',
  DIRECTOR: 'Dirección',
  SCHEDULE_ADMIN: 'Administrador de horarios',
}

export function AdminLayout() {
  const navigate = useNavigate()
  const session = readSession()
  const signedIn = Boolean(session)

  useEffect(() => {
    if (!signedIn) return
    document.body.classList.add('is-admin')
    document.body.classList.remove('is-landing')
    return () => document.body.classList.remove('is-admin')
  }, [signedIn])

  if (!session) return <Navigate to="/admin/login" replace />

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between gap-4 bg-unam px-6 py-4 text-white">
        <div>
          <p className="text-xs tracking-[0.16em]">CCH SUR</p>
          <p className="font-bold">Administración</p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span>{session.user.full_name}</span>
          <button
            className="rounded-full border border-white/40 px-3 py-1"
            type="button"
            onClick={() => {
              clearSession()
              navigate('/admin/login', { replace: true })
            }}
          >
            Salir
          </button>
        </div>
      </header>
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8">
        <p className="text-sm text-slate-600">
          {ROLE_LABEL[session.user.role] ?? session.user.role}
          {' · '}
          <Link to="/">Ver portal público</Link>
        </p>
        <Outlet />
      </div>
    </div>
  )
}
