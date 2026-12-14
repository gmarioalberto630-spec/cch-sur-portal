# Estructura del backend (`cch/backend`)

```
backend/
├── Cargo.toml
├── Dockerfile                      # Imagen para Fly / Railway / Render / plantel
├── docker-compose.yml              # Postgres + API en local
├── fly.toml                        # Config Fly.io
├── .env.example
├── migrations/
│   └── 001_initial_schema.sql      # Esquema completo PostgreSQL
├── docs/
│   ├── API_DESIGN.md               # Contratos REST + matriz de roles
│   ├── DEPLOY.md                   # Guía Fly.io (+ Railway / Render)
│   └── FOLDER_STRUCTURE.md
├── src/
│   ├── main.rs                     # Bootstrap: config, pool, migrate, serve
│   ├── config.rs
│   ├── state.rs                    # AppState (PgPool + Config)
│   ├── db/                         # Pool SQLx
│   ├── domain/                     # Tipos de dominio (roles, estados, org)
│   │   ├── roles.rs
│   │   ├── content.rs              # ContentStatus, WorkflowAction, AuditAction
│   │   ├── org.rs                  # UserContext, DepartmentScoped
│   │   └── schedule.rs
│   ├── auth/                       # JWT + Argon2
│   ├── extractors/                 # AuthUser, assert_roles, ensure_department_access
│   ├── services/
│   │   └── workflow.rs             # Máquina de estados + audit + notifications
│   ├── routes/                     # Handlers Axum por área
│   │   ├── auth.rs
│   │   ├── content.rs              # submit / approve / reject / unpublish
│   │   ├── public.rs               # Lectura portal (sin auth)
│   │   ├── audit.rs                # Incluye /audit/info-unpublishes (DIRECTOR)
│   │   ├── schedules.rs
│   │   └── ...
│   └── error/                      # AppError → JSON uniforme
└── tests/
```

## Principios

1. **Handlers delgados** — autorización de rol en el handler; jerarquía y transiciones en `services/` + `extractors/scope`.
2. **Una transacción por transición** — `apply_transition` no deja publicar sin audit/notify.
3. **Edición segura** — identidad en `content_blocks`; versiones en `content_revisions`; el portal lee `published_revision_id`.
4. **SQLx migraciones** — al arrancar: `sqlx::migrate!("./migrations")`.
