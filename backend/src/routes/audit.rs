use axum::{routing::get, Json, Router};
use serde_json::{json, Value};

use crate::domain::UserRole;
use crate::error::{AppError, AppResult};
use crate::extractors::AuthUser;
use crate::state::AppState;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/audit/logs", get(list_logs))
        .route("/audit/info-unpublishes", get(info_unpublishes))
}

async fn list_logs(AuthUser(user): AuthUser) -> AppResult<Json<Value>> {
    if user.role != UserRole::Director && user.role != UserRole::InfoDeptSupervisor {
        return Err(AppError::Forbidden("audit access denied".into()));
    }
    Ok(Json(json!({ "items": [] })))
}

/// Auditoría de Dirección sobre retiros del Departamento de Información.
async fn info_unpublishes(AuthUser(user): AuthUser) -> AppResult<Json<Value>> {
    if user.role != UserRole::Director {
        return Err(AppError::Forbidden("only DIRECTOR can audit Info unpublishes".into()));
    }
    Ok(Json(json!({ "items": [], "source": "v_info_unpublish_audit" })))
}
