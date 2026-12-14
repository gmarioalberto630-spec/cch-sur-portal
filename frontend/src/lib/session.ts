export type Role =
  | 'DEPT_ADMIN'
  | 'SECRETARIAT_APPROVER'
  | 'INFO_DEPT_SUPERVISOR'
  | 'DIRECTOR'
  | 'SCHEDULE_ADMIN'

export type SessionUser = {
  id: string
  email: string
  full_name: string
  role: Role
  department_id: string | null
  secretariat_id: string | null
}

export type Session = {
  token: string
  user: SessionUser
}

const KEY = 'cch.session'

export function readSession(): Session | null {
  const raw = sessionStorage.getItem(KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Session
    if (!parsed.token || !parsed.user?.role) return null
    return parsed
  } catch {
    return null
  }
}

export function writeSession(session: Session) {
  sessionStorage.setItem(KEY, JSON.stringify(session))
}

export function clearSession() {
  sessionStorage.removeItem(KEY)
}
