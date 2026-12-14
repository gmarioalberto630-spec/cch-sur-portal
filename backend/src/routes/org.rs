use axum::{routing::get, Json, Router};
use serde_json::{json, Value};

use crate::error::AppResult;
use crate::extractors::AuthUser;
use crate::state::AppState;

pub fn routes() -> Router<AppState> {
    Router::new().route("/secretariats", get(list_secretariats))
}

async fn list_secretariats(AuthUser(_user): AuthUser) -> AppResult<Json<Value>> {
    Ok(Json(json!({ "items": [], "note": "CRUD org: DIRECTOR en paso 2" })))
}
