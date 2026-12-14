//! Endpoints de contenido del panel + transiciones de workflow.

use axum::{
    extract::{Path, State},
    routing::{get, post},
    Json, Router,
};
use serde::Deserialize;
use serde_json::{json, Value};
use uuid::Uuid;

use crate::domain::{UserRole, WorkflowAction};
use crate::error::{AppError, AppResult};
use crate::extractors::{assert_roles, AuthUser};
use crate::services::{apply_transition, TransitionInput};
use crate::state::AppState;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/content/blocks", get(list_blocks).post(create_block_stub))
        .route("/content/blocks/{id}", get(get_block_stub))
        .route("/content/revisions/{id}/submit", post(submit))
        .route("/content/revisions/{id}/approve", post(approve))
        .route("/content/revisions/{id}/reject", post(reject))
        .route("/content/revisions/{id}/unpublish", post(unpublish))
}

#[derive(Debug, Deserialize)]
pub struct ReasonBody {
    pub reason: Option<String>,
}

async fn list_blocks(AuthUser(_user): AuthUser) -> AppResult<Json<Value>> {
    // Paso siguiente: filtros por alcance organizacional
    Ok(Json(json!({ "items": [] })))
}

async fn create_block_stub(AuthUser(user): AuthUser) -> AppResult<Json<Value>> {
    assert_roles(&user, &[UserRole::DeptAdmin, UserRole::Director])?;
    Err(AppError::Validation(
        "create block: implementar en paso 2 (payload + validación JSON Schema)".into(),
    ))
}

async fn get_block_stub(
    AuthUser(_user): AuthUser,
    Path(_id): Path<Uuid>,
) -> AppResult<Json<Value>> {
    Err(AppError::NotFound("not implemented yet".into()))
}

async fn submit(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> AppResult<Json<Value>> {
    let action = if user.role == UserRole::Director {
        // Dirección también puede enviar; se audita como SUBMIT vía acción Submit
        WorkflowAction::Submit
    } else {
        WorkflowAction::Submit
    };

    apply_transition(
        &state.pool,
        TransitionInput {
            revision_id: id,
            actor: &user,
            action,
            reason: None,
        },
    )
    .await?;

    Ok(Json(json!({ "ok": true, "status": "PENDING_SECRETARIAT" })))
}

async fn approve(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> AppResult<Json<Value>> {
    let action = match user.role {
        UserRole::Director => WorkflowAction::DirectorApprove,
        UserRole::SecretariatApprover => WorkflowAction::SecretariatApprove,
        _ => {
            return Err(AppError::Forbidden(
                "only SECRETARIAT_APPROVER or DIRECTOR can approve".into(),
            ))
        }
    };

    apply_transition(
        &state.pool,
        TransitionInput {
            revision_id: id,
            actor: &user,
            action,
            reason: None,
        },
    )
    .await?;

    Ok(Json(json!({ "ok": true, "status": "PUBLISHED" })))
}

async fn reject(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(body): Json<ReasonBody>,
) -> AppResult<Json<Value>> {
    let action = match user.role {
        UserRole::Director => WorkflowAction::DirectorReject,
        UserRole::SecretariatApprover => WorkflowAction::SecretariatReject,
        _ => {
            return Err(AppError::Forbidden(
                "only SECRETARIAT_APPROVER or DIRECTOR can reject".into(),
            ))
        }
    };

    apply_transition(
        &state.pool,
        TransitionInput {
            revision_id: id,
            actor: &user,
            action,
            reason: body.reason.as_deref(),
        },
    )
    .await?;

    Ok(Json(json!({ "ok": true, "status": "REJECTED_BY_SECRETARIAT" })))
}

async fn unpublish(
    AuthUser(user): AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(body): Json<ReasonBody>,
) -> AppResult<Json<Value>> {
    let action = match user.role {
        UserRole::Director => WorkflowAction::DirectorUnpublish,
        UserRole::InfoDeptSupervisor => WorkflowAction::InfoUnpublish,
        _ => {
            return Err(AppError::Forbidden(
                "only INFO_DEPT_SUPERVISOR or DIRECTOR can unpublish".into(),
            ))
        }
    };

    apply_transition(
        &state.pool,
        TransitionInput {
            revision_id: id,
            actor: &user,
            action,
            reason: body.reason.as_deref(),
        },
    )
    .await?;

    Ok(Json(json!({ "ok": true, "status": "UNPUBLISHED_BY_INFO" })))
}
