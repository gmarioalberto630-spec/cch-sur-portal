# cch-sur-portal

SPA del portal institucional CCH Sur (Vite + React + TypeScript).

API (repo aparte): [cch-sur-api](https://github.com/gmarioalberto630-spec/cch-sur-api).

## Stack

Vite, React, TypeScript, Tailwind CSS, React Router, TanStack Query, React Hook Form y Zod.

La portada usa `src/styles/portal.css`. Los avisos publicados salen de `GET /api/v1/public/content` (`banner_aviso`, `tarjeta_convocatoria`, `lista_enlaces`). Si la API no está, se muestra el relleno de la maqueta.

## Local

```bash
npm install
npm run dev
```

Abre http://127.0.0.1:5173/

- `/` portada
- `/alumnos` vista de alumnos
- `/admin/login` acceso al panel

El dev server reenvía `/api` a `http://127.0.0.1:8080`.
