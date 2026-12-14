use axum::{extract::State, routing::get, Json, Router};
use serde_json::{json, Value};

use crate::error::AppResult;
use crate::state::AppState;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/public/content", get(public_content))
        .route("/public/schedules", get(public_schedules))
}

/// Portal público: solo revisiones con `published_revision_id` (vista `v_public_content`).
async fn public_content(State(state): State<AppState>) -> AppResult<Json<Value>> {
    let rows = sqlx::query_as::<_, PublicRow>(
        r#"
        SELECT block_id, slug, title, placement_key, sort_order,
               component_type_key, revision_id, payload, schema_version,
               secretariat_slug, department_slug
        FROM v_public_content
        ORDER BY placement_key, sort_order, title
        "#,
    )
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(json!({ "items": rows })))
}

#[derive(Debug, serde::Serialize, sqlx::FromRow)]
struct PublicRow {
    block_id: uuid::Uuid,
    slug: String,
    title: String,
    placement_key: String,
    sort_order: i32,
    component_type_key: String,
    revision_id: uuid::Uuid,
    payload: serde_json::Value,
    schema_version: i32,
    secretariat_slug: String,
    department_slug: String,
}

async fn public_schedules() -> Json<Value> {
    Json(json!({ "items": [], "note": "visor público: paso posterior" }))
}
