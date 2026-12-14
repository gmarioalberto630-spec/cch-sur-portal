//! Máquina de estados de contenido.
//!
//! Toda transición válida ocurre en una transacción: revisión → audit_logs → notifications
//! → actualización de `content_blocks.published_revision_id` cuando aplica.

use serde_json::json;
use sqlx::{FromRow, PgPool, Postgres, Transaction};
use uuid::Uuid;

use crate::domain::{
    AuditAction, ContentStatus, DepartmentScoped, UserContext, UserRole, WorkflowAction,
};
use crate::error::{AppError, AppResult};
use crate::extractors::{ensure_department_access, AccessKind};

#[derive(Debug, Clone)]
pub struct TransitionInput<'a> {
    pub revision_id: Uuid,
    pub actor: &'a UserContext,
    pub action: WorkflowAction,
    pub reason: Option<&'a str>,
}

#[derive(Debug, Clone, FromRow)]
struct RevisionRow {
    id: Uuid,
    block_id: Uuid,
    status: ContentStatus,
    department_id: Uuid,
    secretariat_id: Uuid,
}

pub async fn apply_transition(pool: &PgPool, input: TransitionInput<'_>) -> AppResult<()> {
    if input.action.requires_reason() {
        let reason = input.reason.map(str::trim).filter(|r| !r.is_empty());
        if reason.is_none() {
            return Err(AppError::Validation(
                "reason is required for this transition".into(),
            ));
        }
    }

    let mut tx = pool.begin().await?;
    let rev = load_revision_for_update(&mut tx, input.revision_id).await?;

    let scope = DepartmentScoped {
        department_id: rev.department_id,
        secretariat_id: rev.secretariat_id,
    };

    authorize_action(input.actor, input.action, &scope)?;
    let next = next_status(rev.status, input.action)?;

    persist_status(&mut tx, &rev, next, input.actor, input.reason).await?;
    write_audit(&mut tx, &rev, input.actor, input.action, input.reason, next).await?;
    emit_notifications(&mut tx, &rev, input.actor, input.action, input.reason, next).await?;

    tx.commit().await?;
    Ok(())
}

fn authorize_action(
    actor: &UserContext,
    action: WorkflowAction,
    scope: &DepartmentScoped,
) -> AppResult<()> {
    let kind = match action {
        WorkflowAction::Submit => AccessKind::EditDraft,
        WorkflowAction::SecretariatApprove | WorkflowAction::SecretariatReject => {
            AccessKind::Approve
        }
        WorkflowAction::InfoUnpublish => AccessKind::Unpublish,
        WorkflowAction::DirectorApprove
        | WorkflowAction::DirectorReject
        | WorkflowAction::DirectorUnpublish => {
            if actor.role != UserRole::Director {
                return Err(AppError::Forbidden(
                    "only DIRECTOR can use director actions".into(),
                ));
            }
            return Ok(());
        }
    };
    ensure_department_access(actor, scope, kind)
}

pub(crate) fn next_status(from: ContentStatus, action: WorkflowAction) -> AppResult<ContentStatus> {
    let next = match (from, action) {
        (ContentStatus::Draft | ContentStatus::RejectedBySecretariat, WorkflowAction::Submit) => {
            ContentStatus::PendingSecretariat
        }
        (
            ContentStatus::PendingSecretariat,
            WorkflowAction::SecretariatApprove | WorkflowAction::DirectorApprove,
        ) => ContentStatus::Published,
        (
            ContentStatus::PendingSecretariat,
            WorkflowAction::SecretariatReject | WorkflowAction::DirectorReject,
        ) => ContentStatus::RejectedBySecretariat,
        (
            ContentStatus::Published,
            WorkflowAction::InfoUnpublish | WorkflowAction::DirectorUnpublish,
        ) => ContentStatus::UnpublishedByInfo,
        _ => {
            return Err(AppError::InvalidTransition {
                from: from.as_str().into(),
                action: format!("{action:?}"),
            })
        }
    };
    Ok(next)
}

async fn load_revision_for_update(
    tx: &mut Transaction<'_, Postgres>,
    revision_id: Uuid,
) -> AppResult<RevisionRow> {
    let row = sqlx::query_as::<_, RevisionRow>(
        r#"
        SELECT
            r.id,
            r.block_id,
            r.status,
            b.department_id,
            d.secretariat_id
        FROM content_revisions r
        JOIN content_blocks b ON b.id = r.block_id
        JOIN departments d ON d.id = b.department_id
        WHERE r.id = $1
        FOR UPDATE OF r
        "#,
    )
    .bind(revision_id)
    .fetch_optional(&mut **tx)
    .await?
    .ok_or_else(|| AppError::NotFound("content revision not found".into()))?;

    Ok(row)
}

async fn persist_status(
    tx: &mut Transaction<'_, Postgres>,
    rev: &RevisionRow,
    next: ContentStatus,
    actor: &UserContext,
    reason: Option<&str>,
) -> AppResult<()> {
    match next {
        ContentStatus::PendingSecretariat => {
            sqlx::query(
                r#"
                UPDATE content_revisions
                SET status = 'PENDING_SECRETARIAT',
                    submitted_at = now(),
                    submitted_by = $2,
                    reason = NULL
                WHERE id = $1
                "#,
            )
            .bind(rev.id)
            .bind(actor.id)
            .execute(&mut **tx)
            .await?;
        }
        ContentStatus::Published => {
            sqlx::query(
                r#"
                UPDATE content_revisions
                SET status = 'PUBLISHED',
                    reviewed_at = now(),
                    reviewed_by = $2,
                    published_at = now(),
                    reason = NULL
                WHERE id = $1
                "#,
            )
            .bind(rev.id)
            .bind(actor.id)
            .execute(&mut **tx)
            .await?;

            sqlx::query(
                r#"
                UPDATE content_blocks
                SET published_revision_id = $2
                WHERE id = $1
                "#,
            )
            .bind(rev.block_id)
            .bind(rev.id)
            .execute(&mut **tx)
            .await?;
        }
        ContentStatus::RejectedBySecretariat => {
            sqlx::query(
                r#"
                UPDATE content_revisions
                SET status = 'REJECTED_BY_SECRETARIAT',
                    reviewed_at = now(),
                    reviewed_by = $2,
                    reason = $3
                WHERE id = $1
                "#,
            )
            .bind(rev.id)
            .bind(actor.id)
            .bind(reason)
            .execute(&mut **tx)
            .await?;
        }
        ContentStatus::UnpublishedByInfo => {
            sqlx::query(
                r#"
                UPDATE content_revisions
                SET status = 'UNPUBLISHED_BY_INFO',
                    unpublished_at = now(),
                    unpublished_by = $2,
                    reason = $3
                WHERE id = $1
                "#,
            )
            .bind(rev.id)
            .bind(actor.id)
            .bind(reason)
            .execute(&mut **tx)
            .await?;

            sqlx::query(
                r#"
                UPDATE content_blocks
                SET published_revision_id = NULL
                WHERE id = $1 AND published_revision_id = $2
                "#,
            )
            .bind(rev.block_id)
            .bind(rev.id)
            .execute(&mut **tx)
            .await?;
        }
        ContentStatus::Draft => {
            return Err(AppError::Validation(
                "workflow cannot transition into DRAFT; create/edit a revision instead".into(),
            ));
        }
    }
    Ok(())
}

async fn write_audit(
    tx: &mut Transaction<'_, Postgres>,
    rev: &RevisionRow,
    actor: &UserContext,
    action: WorkflowAction,
    reason: Option<&str>,
    next: ContentStatus,
) -> AppResult<()> {
    let audit = action.audit_action();
    let metadata = json!({
        "status_from": rev.status.as_str(),
        "status_to": next.as_str(),
        "workflow_action": format!("{action:?}"),
        "block_id": rev.block_id,
        "sub_action": match action {
            WorkflowAction::DirectorApprove => Some("APPROVE"),
            WorkflowAction::DirectorReject => Some("REJECT"),
            WorkflowAction::DirectorUnpublish => Some("UNPUBLISH"),
            _ => None,
        }
    });

    sqlx::query(
        r#"
        INSERT INTO audit_logs (
            actor_id, actor_role, action, entity_type, entity_id,
            department_id, secretariat_id, reason, metadata
        )
        VALUES ($1, $2::user_role, $3::audit_action, 'content_revision', $4, $5, $6, $7, $8)
        "#,
    )
    .bind(actor.id)
    .bind(actor.role.as_str())
    .bind(audit.as_db_str())
    .bind(rev.id)
    .bind(rev.department_id)
    .bind(rev.secretariat_id)
    .bind(reason)
    .bind(metadata)
    .execute(&mut **tx)
    .await?;

    Ok(())
}

async fn emit_notifications(
    tx: &mut Transaction<'_, Postgres>,
    rev: &RevisionRow,
    actor: &UserContext,
    action: WorkflowAction,
    reason: Option<&str>,
    next: ContentStatus,
) -> AppResult<()> {
    match next {
        ContentStatus::Published => {
            sqlx::query(
                r#"
                INSERT INTO notifications (
                    recipient_id, type, title, body, entity_type, entity_id,
                    department_id, secretariat_id, payload
                )
                SELECT
                    u.id,
                    'CONTENT_PUBLISHED',
                    'Nuevo contenido publicado',
                    'Una secretaría publicó contenido. Revisión recomendada.',
                    'content_revision',
                    $1,
                    $2,
                    $3,
                    $4
                FROM users u
                WHERE u.role = 'INFO_DEPT_SUPERVISOR' AND u.is_active = TRUE
                "#,
            )
            .bind(rev.id)
            .bind(rev.department_id)
            .bind(rev.secretariat_id)
            .bind(json!({ "actor_id": actor.id, "action": format!("{action:?}") }))
            .execute(&mut **tx)
            .await?;
        }
        ContentStatus::RejectedBySecretariat => {
            sqlx::query(
                r#"
                INSERT INTO notifications (
                    recipient_id, type, title, body, entity_type, entity_id,
                    department_id, secretariat_id, payload
                )
                SELECT
                    u.id,
                    'CONTENT_REJECTED',
                    'Contenido rechazado',
                    COALESCE($4, 'Tu envío fue rechazado por la secretaría.'),
                    'content_revision',
                    $1,
                    $2,
                    $3,
                    jsonb_build_object('reason', $4::text)
                FROM users u
                WHERE u.role = 'DEPT_ADMIN'
                  AND u.department_id = $2
                  AND u.is_active = TRUE
                "#,
            )
            .bind(rev.id)
            .bind(rev.department_id)
            .bind(rev.secretariat_id)
            .bind(reason)
            .execute(&mut **tx)
            .await?;
        }
        ContentStatus::UnpublishedByInfo => {
            sqlx::query(
                r#"
                INSERT INTO notifications (
                    recipient_id, type, title, body, entity_type, entity_id,
                    department_id, secretariat_id, payload
                )
                SELECT
                    u.id,
                    'CONTENT_UNPUBLISHED',
                    'Contenido retirado',
                    COALESCE($4, 'Tu contenido publicado fue retirado.'),
                    'content_revision',
                    $1,
                    $2,
                    $3,
                    jsonb_build_object('reason', $4::text)
                FROM users u
                WHERE u.role = 'DEPT_ADMIN'
                  AND u.department_id = $2
                  AND u.is_active = TRUE
                "#,
            )
            .bind(rev.id)
            .bind(rev.department_id)
            .bind(rev.secretariat_id)
            .bind(reason)
            .execute(&mut **tx)
            .await?;

            sqlx::query(
                r#"
                INSERT INTO notifications (
                    recipient_id, type, title, body, entity_type, entity_id,
                    department_id, secretariat_id, payload
                )
                SELECT
                    u.id,
                    'CONTENT_UNPUBLISHED',
                    'Contenido de tu secretaría retirado',
                    COALESCE($4, 'Se retiró contenido de un departamento a tu cargo.'),
                    'content_revision',
                    $1,
                    $2,
                    $3,
                    jsonb_build_object('reason', $4::text)
                FROM users u
                WHERE u.role = 'SECRETARIAT_APPROVER'
                  AND u.secretariat_id = $3
                  AND u.is_active = TRUE
                "#,
            )
            .bind(rev.id)
            .bind(rev.department_id)
            .bind(rev.secretariat_id)
            .bind(reason)
            .execute(&mut **tx)
            .await?;

            sqlx::query(
                r#"
                INSERT INTO notifications (
                    recipient_id, type, title, body, entity_type, entity_id,
                    department_id, secretariat_id, payload
                )
                SELECT
                    u.id,
                    'INFO_ACTION_FOR_DIRECTOR',
                    'Retiro de contenido por Información',
                    COALESCE($4, 'El Departamento de Información retiró contenido.'),
                    'content_revision',
                    $1,
                    $2,
                    $3,
                    jsonb_build_object('reason', $4::text, 'actor_id', $5::uuid)
                FROM users u
                WHERE u.role = 'DIRECTOR' AND u.is_active = TRUE
                "#,
            )
            .bind(rev.id)
            .bind(rev.department_id)
            .bind(rev.secretariat_id)
            .bind(reason)
            .bind(actor.id)
            .execute(&mut **tx)
            .await?;
        }
        ContentStatus::PendingSecretariat => {
            sqlx::query(
                r#"
                INSERT INTO notifications (
                    recipient_id, type, title, body, entity_type, entity_id,
                    department_id, secretariat_id, payload
                )
                SELECT
                    u.id,
                    'CONTENT_SUBMITTED',
                    'Contenido pendiente de revisión',
                    'Un departamento envió contenido a revisión.',
                    'content_revision',
                    $1,
                    $2,
                    $3,
                    '{}'::jsonb
                FROM users u
                WHERE u.role = 'SECRETARIAT_APPROVER'
                  AND u.secretariat_id = $3
                  AND u.is_active = TRUE
                "#,
            )
            .bind(rev.id)
            .bind(rev.department_id)
            .bind(rev.secretariat_id)
            .execute(&mut **tx)
            .await?;
        }
        ContentStatus::Draft => {}
    }
    Ok(())
}

impl AuditAction {
    fn as_db_str(self) -> &'static str {
        match self {
            Self::Create => "CREATE",
            Self::Update => "UPDATE",
            Self::Submit => "SUBMIT",
            Self::SecretariatApprove => "SECRETARIAT_APPROVE",
            Self::SecretariatReject => "SECRETARIAT_REJECT",
            Self::InfoUnpublish => "INFO_UNPUBLISH",
            Self::DirectorAction => "DIRECTOR_ACTION",
            Self::ScheduleChange => "SCHEDULE_CHANGE",
            Self::Login => "LOGIN",
            Self::Logout => "LOGOUT",
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn happy_path_publish_and_unpublish() {
        assert_eq!(
            next_status(ContentStatus::Draft, WorkflowAction::Submit).unwrap(),
            ContentStatus::PendingSecretariat
        );
        assert_eq!(
            next_status(
                ContentStatus::PendingSecretariat,
                WorkflowAction::SecretariatApprove
            )
            .unwrap(),
            ContentStatus::Published
        );
        assert_eq!(
            next_status(ContentStatus::Published, WorkflowAction::InfoUnpublish).unwrap(),
            ContentStatus::UnpublishedByInfo
        );
    }

    #[test]
    fn reject_requires_pending() {
        assert!(next_status(ContentStatus::Draft, WorkflowAction::SecretariatReject).is_err());
    }

    #[test]
    fn resubmit_after_reject() {
        assert_eq!(
            next_status(ContentStatus::RejectedBySecretariat, WorkflowAction::Submit).unwrap(),
            ContentStatus::PendingSecretariat
        );
    }
}
