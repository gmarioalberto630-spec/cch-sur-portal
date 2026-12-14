# Desplegar el backend (API Rust)

Objetivo: API pública HTTPS que el frontend en Vercel consuma vía `VITE_API_URL`.

**Recomendado: Fly.io** (binario en Docker + Postgres gestionado). Abajo también Railway y Render.

---

## 0. Requisitos en tu PC

1. [Docker Desktop](https://www.docker.com/products/docker-desktop/) (para build local y Compose).
2. Cuenta en [Fly.io](https://fly.io) y CLI:

```powershell
powershell -Command "iwr https://fly.io/install.ps1 -useb | iex"
fly auth login
```

3. (Opcional) Probar en local antes de subir:

```powershell
cd cch\backend
docker compose up --build
# Health: http://localhost:8080/api/v1/health
```

---

## 1. Fly.io (recomendado)

### 1.1 Crear app y Postgres

Desde `cch/backend`:

```powershell
cd cch\backend

# Nombre único global (cámbialo si está tomado)
fly apps create cch-portal-api

# Postgres en la misma org/región (ajusta --name si quieres)
fly postgres create --name cch-portal-db --region dfw

# Adjuntar DB → inyecta DATABASE_URL como secreto
fly postgres attach cch-portal-db -a cch-portal-api
```

Si el nombre en `fly.toml` (`app = "cch-portal-api"`) no coincide con el que creaste, edítalo.

### 1.2 Secretos

```powershell
# Genera un secreto largo (PowerShell)
$jwt = -join ((48..57 + 65..90 + 97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ })

fly secrets set JWT_SECRET="$jwt" -a cch-portal-api

# Cuando tengas el front en Vercel, añade su URL (sin slash final):
# fly secrets set FRONTEND_ORIGINS="https://tu-app.vercel.app,http://localhost:5173" -a cch-portal-api
```

`DATABASE_URL` ya queda con `fly postgres attach`.

### 1.3 Deploy

```powershell
fly deploy -a cch-portal-api
```

Al arrancar, el binario corre `sqlx::migrate!` solo: crea tablas del `001_initial_schema.sql`.

### 1.4 Verificar

```powershell
fly status -a cch-portal-api
fly logs -a cch-portal-api
curl https://cch-portal-api.fly.dev/api/v1/health
```

URL típica: `https://<app>.fly.dev`  
En el front (Vercel): `VITE_API_URL=https://cch-portal-api.fly.dev`

### 1.5 CORS con Vercel

Cuando exista el proyecto de front:

```powershell
fly secrets set FRONTEND_ORIGINS="https://TU-PROYECTO.vercel.app,http://localhost:5173" -a cch-portal-api
```

---

## 2. Railway (alternativa rápida)

1. [railway.app](https://railway.app) → New Project → **Deploy from GitHub** (repo con `cch/backend`) o **Empty + Dockerfile**.
2. Root directory: `cch/backend` (si el monorepo es la raíz).
3. Add plugin **PostgreSQL** → Railway expone `DATABASE_URL`.
4. Variables:

| Variable | Valor |
|----------|--------|
| `JWT_SECRET` | string largo aleatorio |
| `FRONTEND_ORIGINS` | `https://tu-front.vercel.app` |
| `PORT` | Railway lo define solo |

5. Deploy. Health path: `/api/v1/health`.
6. Genera dominio público en Settings → Networking.

Mismo `Dockerfile`; no necesitas `fly.toml`.

---

## 3. Render (alternativa)

1. [render.com](https://render.com) → **New Web Service** → conecta el repo.
2. Root: `cch/backend`, Runtime: **Docker**.
3. **New PostgreSQL** y copia `Internal Database URL` a `DATABASE_URL` del web service.
4. Env: `JWT_SECRET`, `FRONTEND_ORIGINS`.
5. Health check path: `/api/v1/health`.

Nota: el free tier de Render puede dormir el servicio (cold start). Para demos frecuentes, Fly o Railway suelen responder mejor.

---

## Variables de entorno (resumen)

| Variable | Obligatoria | Notas |
|----------|-------------|--------|
| `DATABASE_URL` | sí | Postgres (con SSL en cloud) |
| `JWT_SECRET` | sí | Nunca lo subas al repo |
| `FRONTEND_ORIGINS` | recomendada en prod | URLs del front, separadas por coma |
| `BIND_ADDR` / `PORT` | no | Default `0.0.0.0:8080`; cloud usa `PORT` |
| `RUST_LOG` | no | Default en imagen: `info` |

---

## Relación con el servidor del plantel

| Cloud (ahora) | Plantel (después) |
|---------------|-------------------|
| `https://api.fly.dev` | `https://portal.cch…/api` (Caddy/Nginx) |
| Postgres Fly | Postgres en el servidor local |
| Mismo `Dockerfile` o mismo binario `cch-portal-api` | Igual |
| Front en Vercel → `VITE_API_URL` cloud | Front estático → mismo origen `/api` |

No cambias el código de negocio: solo la URL base del cliente.
