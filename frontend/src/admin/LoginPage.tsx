import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { api, ApiError } from '../lib/api'
import { readSession, writeSession, type SessionUser } from '../lib/session'

const schema = z.object({
  email: z.email('Escribe un correo válido'),
  password: z.string().min(1, 'Escribe tu contraseña'),
})

type LoginValues = z.infer<typeof schema>

type LoginResponse = {
  token: string
  user: SessionUser
}

export function LoginPage() {
  const navigate = useNavigate()
  const form = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })

  if (readSession()) return <Navigate to="/admin" replace />

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const session = await api<LoginResponse>('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      })
      writeSession(session)
      navigate('/admin', { replace: true })
    } catch (error) {
      const offline = error instanceof TypeError
      const message = offline
        ? 'La API no responde. Arranca el backend en el puerto 8080.'
        : error instanceof ApiError && error.status === 401
          ? 'Correo o contraseña incorrectos.'
          : 'No se pudo iniciar sesión.'
      form.setError('root', { message })
    }
  })

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-lg">
        <div className="bg-unam px-6 py-5 text-white">
          <p className="text-xs tracking-[0.18em]">CCH SUR</p>
          <h1 className="mt-1 text-2xl font-bold">Panel de administración</h1>
        </div>
        <form className="grid gap-4 px-6 py-6" onSubmit={onSubmit} noValidate>
          <label className="grid gap-1 text-sm font-semibold">
            Correo
            <input
              className="rounded-lg border border-slate-300 px-3 py-2 font-normal"
              type="email"
              autoComplete="username"
              {...form.register('email')}
            />
            {form.formState.errors.email && (
              <span className="font-normal text-red-700">{form.formState.errors.email.message}</span>
            )}
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            Contraseña
            <input
              className="rounded-lg border border-slate-300 px-3 py-2 font-normal"
              type="password"
              autoComplete="current-password"
              {...form.register('password')}
            />
            {form.formState.errors.password && (
              <span className="font-normal text-red-700">{form.formState.errors.password.message}</span>
            )}
          </label>
          {form.formState.errors.root && (
            <p className="text-sm text-red-700" role="alert">{form.formState.errors.root.message}</p>
          )}
          <button
            className="rounded-full bg-unam px-4 py-2 font-bold text-white disabled:opacity-60"
            type="submit"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting ? 'Entrando…' : 'Entrar'}
          </button>
          <Link to="/" className="text-sm">Volver al portal</Link>
        </form>
      </div>
    </main>
  )
}
