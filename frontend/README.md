# Portal CCH Sur

SPA del portal público y del acceso al panel. El diseño de la portada y de Alumnos viene del prototipo estático (`prototipo/portada-c`, commit de GitHub `cch-sur-portada`).

## Stack

Vite, React, TypeScript, Tailwind CSS, React Router, TanStack Query, React Hook Form y Zod.

La portada conserva la hoja de estilos del prototipo (`src/styles/portal.css`) para no alterar la maqueta. Tailwind se usa en el panel de administración.

Los avisos publicados salen de `GET /api/v1/public/content` y se dibujan con `COMPONENT_REGISTRY` (`banner_aviso`, `tarjeta_convocatoria`, `lista_enlaces`). Si la API no está, la portada muestra el contenido de relleno de la maqueta.

## Levantar en local

```bash
cd cch/frontend
npm install
npm run dev
```

Abre http://127.0.0.1:5173/

- `/` portada
- `/alumnos` vista de alumnos
- `/admin/login` acceso al panel

El dev server reenvía `/api` a `http://127.0.0.1:8080` (backend Rust).
