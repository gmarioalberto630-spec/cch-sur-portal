# Diseño API REST — Portal CCH UNAM

Base: `/api/v1`  
Auth: `Authorization: Bearer <JWT>` (salvo endpoints públicos).  
Errores: `{ "error": { "code": "...", "message": "..." } }`

## Matriz de autorización (resumen)

| Acción | DEPT_ADMIN | SECRETARIAT_APPROVER | INFO_DEPT_SUPERVISOR | DIRECTOR | SCHEDULE_ADMIN |
|--------|:----------:|:--------------------:|:--------------------:|:--------:|:--------------:|
| CRUD borrador propio depto | ✓ | | | ✓ | |
| SUBMIT | ✓ (propio) | | | ✓ | |
| APPROVE / REJECT | | ✓ (sus deptos) | | ✓ | |
| INFO_UNPUBLISH (+ reason) | | | ✓ | ✓ | |
| Auditar retiros Info | | | lectura propia | ✓ | |
| Horarios | | | | ✓ | ✓ |
| Lectura portal público | — sin auth — | | | | |

Jerarquía: un `SECRETARIAT_APPROVER` solo actúa sobre bloques cuyo `department.secretariat_id` coincide con su `secretariat_id`. Un `DEPT_ADMIN` solo sobre su `department_id`.

## Transiciones de estado

```
DRAFT ──SUBMIT──► PENDING_SECRETARIAT ──APPROVE──► PUBLISHED
                         │                            │
                         └──REJECT(+reason)──► REJECTED_BY_SECRETARIAT
                                              (vuelve a editarse → DRAFT)
PUBLISHED ──INFO_UNPUBLISH(+reason)──► UNPUBLISHED_BY_INFO
PUBLISHED + edit ──► nueva revisión DRAFT (published_revision_id intacto)
```

Toda transición escribe `audit_logs`. Publicar notifica a usuarios `INFO_DEPT_SUPERVISOR`. Retirar notifica al depto dueño + aprobadores de su secretaría, y genera rastro `INFO_ACTION_FOR_DIRECTOR`.

---

## Endpoints

### Auth
| Método | Ruta | Roles | Notas |
|--------|------|-------|-------|
| POST | `/auth/login` | público | `{ email, password }` → `{ token, user }` |
| GET | `/auth/me` | autenticado | Perfil + alcance org |
| POST | `/auth/logout` | autenticado | Auditoría LOGOUT (JWT stateless) |

### Organización (lectura admin; escritura DIRECTOR)
| Método | Ruta | Roles |
|--------|------|-------|
| GET | `/secretariats` | autenticado |
| GET | `/secretariats/{id}/departments` | autenticado (filtrado por alcance) |
| POST/PATCH | `/secretariats`, `/departments` | DIRECTOR |

### Catálogo de componentes
| Método | Ruta | Roles |
|--------|------|-------|
| GET | `/component-types` | autenticado |
| GET | `/component-types/{key}` | autenticado |
| POST/PATCH | `/component-types` | DIRECTOR |

### Contenido (panel)
| Método | Ruta | Roles | Notas |
|--------|------|-------|-------|
| GET | `/content/blocks` | admin* | Filtros: status, department_id, placement |
| POST | `/content/blocks` | DEPT_ADMIN, DIRECTOR | Crea bloque + revisión DRAFT |
| GET | `/content/blocks/{id}` | admin* | Incluye revisión publicada + borradores |
| PATCH | `/content/blocks/{id}` | DEPT_ADMIN (dueño), DIRECTOR | Metadatos del bloque (no payload) |
| POST | `/content/blocks/{id}/revisions` | DEPT_ADMIN (dueño), DIRECTOR | Nueva revisión DRAFT (edición segura) |
| PATCH | `/content/revisions/{id}` | DEPT_ADMIN (dueño), DIRECTOR | Solo si DRAFT o REJECTED |
| POST | `/content/revisions/{id}/submit` | DEPT_ADMIN (dueño), DIRECTOR | → PENDING |
| POST | `/content/revisions/{id}/approve` | SECRETARIAT_APPROVER, DIRECTOR | → PUBLISHED + notify Info |
| POST | `/content/revisions/{id}/reject` | SECRETARIAT_APPROVER, DIRECTOR | body `{ reason }` obligatorio |
| POST | `/content/revisions/{id}/unpublish` | INFO_DEPT_SUPERVISOR, DIRECTOR | body `{ reason }` obligatorio |

\*admin = cualquier rol autenticado con filtro de alcance en el servicio.

### Portal público (sin auth, solo publicado)
| Método | Ruta | Notas |
|--------|------|-------|
| GET | `/public/content` | Query: `placement_key`, `secretariat_slug` |
| GET | `/public/content/{slug}` | Por slug + depto/secretaria |
| GET | `/public/schedules` | Visor lectura |

### Notificaciones
| Método | Ruta | Roles |
|--------|------|-------|
| GET | `/notifications` | autenticado (propias) |
| POST | `/notifications/{id}/read` | destinatario |

### Auditoría (Dirección)
| Método | Ruta | Roles |
|--------|------|-------|
| GET | `/audit/logs` | DIRECTOR (filtros amplios); INFO ve propios retiros |
| GET | `/audit/info-unpublishes` | DIRECTOR → vista `v_info_unpublish_audit` |

### Horarios (SCHEDULE_ADMIN / DIRECTOR)
| Método | Ruta |
|--------|------|
| CRUD | `/schedules/terms`, `/rooms`, `/subjects`, `/teachers`, `/groups` |
| CRUD | `/schedules/entries` (validación de cruces en DB + API) |
| GET | `/schedules/entries?term_id&group_id` |

---

## Extractores / middlewares Axum

1. `AuthUser` — valida JWT, carga `UserContext { id, role, department_id, secretariat_id }`.
2. `RequireRole(roles: &[UserRole])` — 403 si el rol no está permitido.
3. `RequireDepartmentAccess` — para recursos con `department_id`:  
   - DEPT_ADMIN: igual a su depto  
   - SECRETARIAT_APPROVER: depto.secretariat_id == su secretariat_id  
   - INFO / DIRECTOR: acceso global (Info solo unpublish; lectura según endpoint)
4. Capas globales: `TraceLayer`, CORS, request-id.

La **máquina de estados** vive en `services/workflow.rs` (no en handlers): valida transición, exige `reason`, actualiza revisión + `published_revision_id`, inserta `audit_logs` y `notifications` en una transacción SQLx.
