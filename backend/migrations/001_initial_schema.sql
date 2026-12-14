-- =============================================================================
-- CCH UNAM — Portal Institucional (migración inicial)
-- PostgreSQL 14+
-- =============================================================================
-- Modelo:
--   Secretaría (1) ──< (N) Departamento
--   Departamento (1) ──< (N) Usuario (DEPT_ADMIN) / ContentBlock
--   ContentBlock (1) ──< (N) ContentRevision  (edición segura sin overwrite en caliente)
--   Toda transición de estado → audit_logs (+ notifications cuando aplique)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gist";
CREATE EXTENSION IF NOT EXISTS "citext";

-- -----------------------------------------------------------------------------
-- Enumeraciones
-- -----------------------------------------------------------------------------

CREATE TYPE user_role AS ENUM (
    'DEPT_ADMIN',
    'SECRETARIAT_APPROVER',
    'INFO_DEPT_SUPERVISOR',
    'DIRECTOR',
    'SCHEDULE_ADMIN'
);

CREATE TYPE content_status AS ENUM (
    'DRAFT',
    'PENDING_SECRETARIAT',
    'REJECTED_BY_SECRETARIAT',
    'PUBLISHED',
    'UNPUBLISHED_BY_INFO'
);

CREATE TYPE audit_action AS ENUM (
    'CREATE',
    'UPDATE',
    'SUBMIT',
    'SECRETARIAT_APPROVE',
    'SECRETARIAT_REJECT',
    'INFO_UNPUBLISH',
    'DIRECTOR_ACTION',
    'SCHEDULE_CHANGE',
    'LOGIN',
    'LOGOUT'
);

CREATE TYPE notification_type AS ENUM (
    'CONTENT_PUBLISHED',          -- Secretaría publica → Info Dept
    'CONTENT_REJECTED',           -- Secretaría rechaza → Departamento
    'CONTENT_UNPUBLISHED',        -- Info/Dirección retira → Depto + Secretaría
    'CONTENT_SUBMITTED',          -- Depto envía → Secretaría
    'INFO_ACTION_FOR_DIRECTOR',   -- Retiros de Info visibles para auditoría de Dirección
    'SYSTEM'
);

-- weekday se modela como SMALLINT (1=LUN … 6=SÁB) para soportar EXCLUDE/GiST

-- -----------------------------------------------------------------------------
-- Organización
-- -----------------------------------------------------------------------------

CREATE TABLE secretariats (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            TEXT NOT NULL UNIQUE,              -- ej. 'ACAD', 'EST'
    name            TEXT NOT NULL,
    slug            TEXT NOT NULL UNIQUE,              -- path público: /secretaria-academica
    description     TEXT,
    sort_order      INT  NOT NULL DEFAULT 0,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT secretariats_code_format CHECK (code ~ '^[A-Z0-9_]{2,32}$'),
    CONSTRAINT secretariats_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

CREATE TABLE departments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    secretariat_id  UUID NOT NULL REFERENCES secretariats(id) ON DELETE RESTRICT,
    code            TEXT NOT NULL,
    name            TEXT NOT NULL,
    slug            TEXT NOT NULL,
    description     TEXT,
    -- Marca el Departamento de Información (supervisión global / retiros)
    is_info_dept    BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order      INT  NOT NULL DEFAULT 0,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT departments_code_format CHECK (code ~ '^[A-Z0-9_]{2,32}$'),
    CONSTRAINT departments_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
    CONSTRAINT departments_code_unique_per_secretariat UNIQUE (secretariat_id, code),
    CONSTRAINT departments_slug_unique_per_secretariat UNIQUE (secretariat_id, slug)
);

-- Solo un departamento marcado como Info en todo el plantel
CREATE UNIQUE INDEX departments_single_info_dept
    ON departments (is_info_dept)
    WHERE is_info_dept = TRUE;

CREATE INDEX departments_secretariat_id_idx ON departments (secretariat_id);

-- -----------------------------------------------------------------------------
-- Usuarios y autenticación local (password_hash; LDAP/SSO puede añadirse después)
-- -----------------------------------------------------------------------------

CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           CITEXT NOT NULL,
    password_hash   TEXT NOT NULL,
    full_name       TEXT NOT NULL,
    role            user_role NOT NULL,

    -- Alcance organizacional según rol (validado también en CHECK y en la API):
    --   DEPT_ADMIN             → department_id NOT NULL
    --   SECRETARIAT_APPROVER   → secretariat_id NOT NULL
    --   INFO_DEPT_SUPERVISOR   → department_id apunta al dept Info (recomendado)
    --   DIRECTOR               → ambos NULL (alcance global)
    --   SCHEDULE_ADMIN         → ambos NULL (módulo horarios)
    department_id   UUID REFERENCES departments(id) ON DELETE RESTRICT,
    secretariat_id  UUID REFERENCES secretariats(id) ON DELETE RESTRICT,

    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT users_email_nonempty CHECK (length(trim(email::text)) > 0),
    CONSTRAINT users_role_scope_check CHECK (
        (role = 'DEPT_ADMIN' AND department_id IS NOT NULL AND secretariat_id IS NULL)
        OR (role = 'SECRETARIAT_APPROVER' AND secretariat_id IS NOT NULL AND department_id IS NULL)
        OR (role = 'INFO_DEPT_SUPERVISOR' AND department_id IS NOT NULL AND secretariat_id IS NULL)
        OR (role = 'DIRECTOR' AND department_id IS NULL AND secretariat_id IS NULL)
        OR (role = 'SCHEDULE_ADMIN' AND department_id IS NULL AND secretariat_id IS NULL)
    )
);

CREATE UNIQUE INDEX users_email_unique ON users (email);

CREATE INDEX users_role_idx ON users (role);
CREATE INDEX users_department_id_idx ON users (department_id);
CREATE INDEX users_secretariat_id_idx ON users (secretariat_id);

-- -----------------------------------------------------------------------------
-- Catálogo extensible de componentes
-- -----------------------------------------------------------------------------

CREATE TABLE component_types (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key             TEXT NOT NULL UNIQUE,             -- ej. banner_aviso, tarjeta_convocatoria
    name            TEXT NOT NULL,
    description     TEXT,
    -- JSON Schema (Draft 2020-12) que el panel usa para formularios dinámicos
    -- y que el backend valida antes de guardar payload
    json_schema     JSONB NOT NULL,
    -- Metadatos de UI (icono, categoría, preview hints) — no de negocio
    ui_meta         JSONB NOT NULL DEFAULT '{}'::jsonb,
    schema_version  INT  NOT NULL DEFAULT 1,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT component_types_key_format CHECK (key ~ '^[a-z][a-z0-9_]{1,63}$')
);

-- Semilla mínima del catálogo (ampliable sin migrar tablas)
INSERT INTO component_types (key, name, description, json_schema, ui_meta) VALUES
(
    'banner_aviso',
    'Banner de aviso',
    'Aviso destacado con título, texto corto y enlace opcional.',
    '{
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "type": "object",
      "required": ["title", "body"],
      "additionalProperties": false,
      "properties": {
        "title": { "type": "string", "minLength": 1, "maxLength": 120 },
        "body":  { "type": "string", "minLength": 1, "maxLength": 500 },
        "href":  { "type": ["string", "null"], "format": "uri" },
        "image_url": { "type": ["string", "null"] },
        "priority": { "type": "integer", "minimum": 0, "maximum": 100 }
      }
    }'::jsonb,
    '{"category":"avisos","icon":"megaphone"}'::jsonb
),
(
    'tarjeta_convocatoria',
    'Tarjeta de convocatoria',
    'Convocatoria con vigencia, resumen y documento/enlace.',
    '{
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "type": "object",
      "required": ["title", "summary", "opens_at"],
      "additionalProperties": false,
      "properties": {
        "title": { "type": "string", "minLength": 1, "maxLength": 160 },
        "summary": { "type": "string", "minLength": 1, "maxLength": 800 },
        "opens_at": { "type": "string", "format": "date" },
        "closes_at": { "type": ["string", "null"], "format": "date" },
        "document_url": { "type": ["string", "null"] },
        "external_url": { "type": ["string", "null"], "format": "uri" }
      }
    }'::jsonb,
    '{"category":"convocatorias","icon":"file-text"}'::jsonb
),
(
    'lista_enlaces',
    'Lista de enlaces',
    'Colección ordenada de enlaces institucionales.',
    '{
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "type": "object",
      "required": ["title", "links"],
      "additionalProperties": false,
      "properties": {
        "title": { "type": "string", "minLength": 1, "maxLength": 120 },
        "links": {
          "type": "array",
          "minItems": 1,
          "maxItems": 30,
          "items": {
            "type": "object",
            "required": ["label", "url"],
            "additionalProperties": false,
            "properties": {
              "label": { "type": "string", "minLength": 1, "maxLength": 80 },
              "url": { "type": "string", "minLength": 1 }
            }
          }
        }
      }
    }'::jsonb,
    '{"category":"navegacion","icon":"link"}'::jsonb
);

-- -----------------------------------------------------------------------------
-- Contenido: identidad del bloque + revisiones (edición segura)
-- -----------------------------------------------------------------------------
-- content_blocks: identidad estable (slug, ubicación, departamento dueño)
-- content_revisions: cada versión con estado y payload JSONB
-- published_revision_id: la revisión viva en el portal público (NULL = no visible)
-- -----------------------------------------------------------------------------

CREATE TABLE content_blocks (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    department_id           UUID NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    component_type_key      TEXT NOT NULL REFERENCES component_types(key) ON DELETE RESTRICT,
    title                   TEXT NOT NULL,
    slug                    TEXT NOT NULL,
    -- Ubicación de render en el portal (ej. home.hero, secretaria.academica.avisos)
    placement_key           TEXT NOT NULL DEFAULT 'general',
    sort_order              INT  NOT NULL DEFAULT 0,
    published_revision_id   UUID, -- FK diferida tras crear content_revisions
    created_by              UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT content_blocks_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
    CONSTRAINT content_blocks_slug_unique_per_dept UNIQUE (department_id, slug)
);

CREATE INDEX content_blocks_department_id_idx ON content_blocks (department_id);
CREATE INDEX content_blocks_placement_key_idx ON content_blocks (placement_key);
CREATE INDEX content_blocks_component_type_key_idx ON content_blocks (component_type_key);

CREATE TABLE content_revisions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    block_id            UUID NOT NULL REFERENCES content_blocks(id) ON DELETE CASCADE,
    status              content_status NOT NULL DEFAULT 'DRAFT',
    payload             JSONB NOT NULL,
    schema_version      INT  NOT NULL DEFAULT 1,

    -- Motivos obligatorios en rechazo / retiro (enforce en API + CHECK parcial)
    reason              TEXT,

    created_by          UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    submitted_at        TIMESTAMPTZ,
    submitted_by        UUID REFERENCES users(id) ON DELETE RESTRICT,
    reviewed_at         TIMESTAMPTZ,
    reviewed_by         UUID REFERENCES users(id) ON DELETE RESTRICT,
    published_at        TIMESTAMPTZ,
    unpublished_at      TIMESTAMPTZ,
    unpublished_by      UUID REFERENCES users(id) ON DELETE RESTRICT,

    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT content_revisions_reject_reason_check CHECK (
        status <> 'REJECTED_BY_SECRETARIAT'
        OR (reason IS NOT NULL AND length(trim(reason)) > 0)
    ),
    CONSTRAINT content_revisions_unpublish_reason_check CHECK (
        status <> 'UNPUBLISHED_BY_INFO'
        OR (reason IS NOT NULL AND length(trim(reason)) > 0)
    )
);

ALTER TABLE content_blocks
    ADD CONSTRAINT content_blocks_published_revision_fk
    FOREIGN KEY (published_revision_id)
    REFERENCES content_revisions(id)
    ON DELETE SET NULL;

CREATE INDEX content_revisions_block_id_idx ON content_revisions (block_id);
CREATE INDEX content_revisions_status_idx ON content_revisions (status);
CREATE INDEX content_revisions_block_status_idx ON content_revisions (block_id, status);

-- A lo sumo una revisión PENDING por bloque (evita doble envío concurrente)
CREATE UNIQUE INDEX content_revisions_one_pending_per_block
    ON content_revisions (block_id)
    WHERE status = 'PENDING_SECRETARIAT';

-- Portal público: lookup rápido de bloques publicados
CREATE INDEX content_blocks_published_idx
    ON content_blocks (placement_key, sort_order)
    WHERE published_revision_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- Auditoría (incluye auditoría de Dirección sobre retiros de Info)
-- -----------------------------------------------------------------------------

CREATE TABLE audit_logs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id            UUID REFERENCES users(id) ON DELETE SET NULL,
    actor_role          user_role NOT NULL,
    action              audit_action NOT NULL,
    entity_type         TEXT NOT NULL,          -- 'content_revision' | 'content_block' | 'schedule_entry' | ...
    entity_id           UUID,
    department_id       UUID REFERENCES departments(id) ON DELETE SET NULL,
    secretariat_id      UUID REFERENCES secretariats(id) ON DELETE SET NULL,
    reason              TEXT,                   -- obligatorio en REJECT / INFO_UNPUBLISH (API)
    metadata            JSONB NOT NULL DEFAULT '{}'::jsonb, -- diff, status_from/to, ip, etc.
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX audit_logs_created_at_idx ON audit_logs (created_at DESC);
CREATE INDEX audit_logs_actor_id_idx ON audit_logs (actor_id);
CREATE INDEX audit_logs_action_idx ON audit_logs (action);
CREATE INDEX audit_logs_entity_idx ON audit_logs (entity_type, entity_id);

-- Vista de auditoría para DIRECTOR: decisiones de retiro del Depto. de Información
CREATE VIEW v_info_unpublish_audit AS
SELECT
    a.id,
    a.created_at,
    a.actor_id,
    u.full_name AS actor_name,
    u.email AS actor_email,
    a.actor_role,
    a.action,
    a.entity_type,
    a.entity_id,
    a.department_id,
    d.name AS department_name,
    a.secretariat_id,
    s.name AS secretariat_name,
    a.reason,
    a.metadata
FROM audit_logs a
LEFT JOIN users u ON u.id = a.actor_id
LEFT JOIN departments d ON d.id = a.department_id
LEFT JOIN secretariats s ON s.id = a.secretariat_id
WHERE a.action = 'INFO_UNPUBLISH'
   OR (a.action = 'DIRECTOR_ACTION' AND a.metadata->>'sub_action' = 'UNPUBLISH');

-- -----------------------------------------------------------------------------
-- Notificaciones in-app
-- -----------------------------------------------------------------------------

CREATE TABLE notifications (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type                notification_type NOT NULL,
    title               TEXT NOT NULL,
    body                TEXT NOT NULL,
    -- Referencias opcionales para deep-link en el panel
    entity_type         TEXT,
    entity_id           UUID,
    department_id       UUID REFERENCES departments(id) ON DELETE SET NULL,
    secretariat_id      UUID REFERENCES secretariats(id) ON DELETE SET NULL,
    payload             JSONB NOT NULL DEFAULT '{}'::jsonb,
    read_at             TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX notifications_recipient_unread_idx
    ON notifications (recipient_id, created_at DESC)
    WHERE read_at IS NULL;

CREATE INDEX notifications_recipient_id_idx ON notifications (recipient_id);

-- -----------------------------------------------------------------------------
-- Visor interactivo de horarios (estructura base)
-- -----------------------------------------------------------------------------

CREATE TABLE academic_terms (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            TEXT NOT NULL UNIQUE,       -- ej. 2026-1
    name            TEXT NOT NULL,
    starts_on       DATE NOT NULL,
    ends_on         DATE NOT NULL,
    is_current      BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT academic_terms_range_check CHECK (ends_on >= starts_on)
);

CREATE UNIQUE INDEX academic_terms_one_current
    ON academic_terms (is_current)
    WHERE is_current = TRUE;

CREATE TABLE rooms (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            TEXT NOT NULL UNIQUE,
    name            TEXT NOT NULL,
    building        TEXT,
    capacity        INT CHECK (capacity IS NULL OR capacity > 0),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE subjects (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            TEXT NOT NULL UNIQUE,
    name            TEXT NOT NULL,
    area            TEXT,                       -- área académica CCH si aplica
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE teachers (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_code   TEXT UNIQUE,
    full_name       TEXT NOT NULL,
    email           CITEXT,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE student_groups (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    term_id         UUID NOT NULL REFERENCES academic_terms(id) ON DELETE RESTRICT,
    code            TEXT NOT NULL,              -- ej. 401-A
    shift           TEXT NOT NULL,              -- MATUTINO | VESPERTINO (texto libre controlado en API)
    semester        INT  CHECK (semester IS NULL OR (semester BETWEEN 1 AND 6)),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT student_groups_code_unique_per_term UNIQUE (term_id, code)
);

CREATE INDEX student_groups_term_id_idx ON student_groups (term_id);

-- Entrada de horario: un bloque horario en un día para grupo + materia + (opcional) salón/docente
CREATE TABLE schedule_entries (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    term_id         UUID NOT NULL REFERENCES academic_terms(id) ON DELETE RESTRICT,
    group_id        UUID NOT NULL REFERENCES student_groups(id) ON DELETE CASCADE,
    subject_id      UUID NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
    teacher_id      UUID REFERENCES teachers(id) ON DELETE SET NULL,
    room_id         UUID REFERENCES rooms(id) ON DELETE SET NULL,
    day_of_week     SMALLINT NOT NULL,          -- 1=LUN … 6=SÁB
    starts_at       TIME NOT NULL,
    ends_at         TIME NOT NULL,
    notes           TEXT,
    created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT schedule_entries_time_check CHECK (ends_at > starts_at),
    CONSTRAINT schedule_entries_day_check CHECK (day_of_week BETWEEN 1 AND 6)
);

CREATE INDEX schedule_entries_term_group_idx ON schedule_entries (term_id, group_id);
CREATE INDEX schedule_entries_room_day_idx ON schedule_entries (room_id, day_of_week);
CREATE INDEX schedule_entries_teacher_day_idx ON schedule_entries (teacher_id, day_of_week);

-- Prevención de cruces: mismo salón, mismo día, rangos solapados
ALTER TABLE schedule_entries
    ADD CONSTRAINT schedule_entries_no_room_overlap
    EXCLUDE USING gist (
        room_id WITH =,
        day_of_week WITH =,
        term_id WITH =,
        tsrange(
            '2000-01-01'::timestamp + starts_at,
            '2000-01-01'::timestamp + ends_at,
            '[)'
        ) WITH &&
    )
    WHERE (room_id IS NOT NULL);

-- Prevención de cruces: mismo grupo, mismo día, rangos solapados
ALTER TABLE schedule_entries
    ADD CONSTRAINT schedule_entries_no_group_overlap
    EXCLUDE USING gist (
        group_id WITH =,
        day_of_week WITH =,
        tsrange(
            '2000-01-01'::timestamp + starts_at,
            '2000-01-01'::timestamp + ends_at,
            '[)'
        ) WITH &&
    );

-- -----------------------------------------------------------------------------
-- updated_at automático
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_secretariats_updated_at
    BEFORE UPDATE ON secretariats
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER trg_departments_updated_at
    BEFORE UPDATE ON departments
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER trg_component_types_updated_at
    BEFORE UPDATE ON component_types
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER trg_content_blocks_updated_at
    BEFORE UPDATE ON content_blocks
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER trg_content_revisions_updated_at
    BEFORE UPDATE ON content_revisions
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER trg_academic_terms_updated_at
    BEFORE UPDATE ON academic_terms
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER trg_rooms_updated_at
    BEFORE UPDATE ON rooms
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER trg_subjects_updated_at
    BEFORE UPDATE ON subjects
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER trg_teachers_updated_at
    BEFORE UPDATE ON teachers
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER trg_student_groups_updated_at
    BEFORE UPDATE ON student_groups
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER trg_schedule_entries_updated_at
    BEFORE UPDATE ON schedule_entries
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

-- -----------------------------------------------------------------------------
-- Vista pública: bloques visibles en el portal (sin rebuild)
-- -----------------------------------------------------------------------------

CREATE VIEW v_public_content AS
SELECT
    b.id AS block_id,
    b.slug,
    b.title,
    b.placement_key,
    b.sort_order,
    b.component_type_key,
    r.id AS revision_id,
    r.payload,
    r.schema_version,
    r.published_at,
    d.id AS department_id,
    d.name AS department_name,
    d.slug AS department_slug,
    s.id AS secretariat_id,
    s.name AS secretariat_name,
    s.slug AS secretariat_slug
FROM content_blocks b
JOIN content_revisions r ON r.id = b.published_revision_id
JOIN departments d ON d.id = b.department_id AND d.is_active = TRUE
JOIN secretariats s ON s.id = d.secretariat_id AND s.is_active = TRUE
WHERE r.status = 'PUBLISHED';
