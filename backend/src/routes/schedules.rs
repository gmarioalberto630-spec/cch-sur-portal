use axum::{routing::get, Json, Router};
use serde_json::{json, Value};

use crate::domain::UserRole;
use crate::error::AppResult;
use crate::extractors::{assert_roles, AuthUser};
use crate::state::AppState;

pub fn routes() -> Router<AppState> {
    Router::new().route("/schedules/entries", get(list_entries))
}

async fn list_entries(AuthUser(user): AuthUser) -> AppResult<Json<Value>> {
    assert_roles(
        &user,
        &[
            UserRole::ScheduleAdmin,
            UserRole::Director,
            UserRole::InfoDeptSupervisor,
        ],
    )?;
    Ok(Json(json!({ "items": [] })))
}
