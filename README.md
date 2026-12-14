# Portal institucional CCH Sur

Monorepo del portal autoadministrable del plantel.

| Carpeta | Rol |
| --- | --- |
| `frontend/` | SPA Vite + React + TypeScript (portal público + acceso al panel) |
| `backend/` | API Axum + SQLx + PostgreSQL (esquema, rutas y autorización) |

El prototipo HTML estático vive en su propio repo: [cch-sur-portada](https://github.com/gmarioalberto630-spec/cch-sur-portada).

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Abre http://127.0.0.1:5173/ — reenvía `/api` a `http://127.0.0.1:8080`.

## Backend

Ver `backend/docs/API_DESIGN.md` y `backend/migrations/001_initial_schema.sql`.
