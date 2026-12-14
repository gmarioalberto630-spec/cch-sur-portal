use axum::{routing::get, Json, Router};
use serde_json::{json, Value};

use crate::error::AppResult;
use crate::extractors::AuthUser;
use crate::state::AppState;

pub fn routes() -> Router<AppState> {
    Router::new().route("/notifications", get(list_mine))
}

async fn list_mine(AuthUser(_user): AuthUser) -> AppResult<Json<Value>> {
    Ok(Json(json!({ "items": [] })))
}
