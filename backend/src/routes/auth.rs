use axum::{extract::State, routing::{get, post}, Json, Router};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

use crate::auth::{issue_token, verify_password};
use crate::domain::{UserContext, UserRole};
use crate::error::{AppError, AppResult};
use crate::extractors::AuthUser;
use crate::state::AppState;

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/auth/login", post(login))
        .route("/auth/me", get(me))
        .route("/auth/logout", post(logout))
}

#[derive(Debug, Deserialize)]
pub struct LoginRequest {
    pub email: String,
    pub password: String,
}

#[derive(Debug, Serialize)]
pub struct LoginResponse {
    pub token: String,
    pub user: UserContext,
}

async fn login(
    State(state): State<AppState>,
    Json(body): Json<LoginRequest>,
) -> AppResult<Json<LoginResponse>> {
    #[derive(sqlx::FromRow)]
    struct Row {
        id: uuid::Uuid,
        email: String,
        full_name: String,
        role: UserRole,
        department_id: Option<uuid::Uuid>,
        secretariat_id: Option<uuid::Uuid>,
        password_hash: String,
        is_active: bool,
    }

    let row = sqlx::query_as::<_, Row>(
        r#"
        SELECT id, email::text AS email, full_name, role, department_id, secretariat_id,
               password_hash, is_active
        FROM users
        WHERE email = $1
        "#,
    )
    .bind(body.email.trim())
    .fetch_optional(&state.pool)
    .await?
    .ok_or(AppError::Unauthorized)?;

    if !row.is_active || !verify_password(&body.password, &row.password_hash)? {
        return Err(AppError::Unauthorized);
    }

    let user = UserContext {
        id: row.id,
        email: row.email,
        full_name: row.full_name,
        role: row.role,
        department_id: row.department_id,
        secretariat_id: row.secretariat_id,
    };

    let token = issue_token(&user, &state.config.jwt_secret, 12)?;

    sqlx::query("UPDATE users SET last_login_at = now() WHERE id = $1")
        .bind(user.id)
        .execute(&state.pool)
        .await?;

    Ok(Json(LoginResponse { token, user }))
}

async fn me(AuthUser(user): AuthUser) -> Json<UserContext> {
    Json(user)
}

async fn logout(AuthUser(user): AuthUser, State(state): State<AppState>) -> AppResult<Json<Value>> {
    sqlx::query(
        r#"
        INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, metadata)
        VALUES ($1, $2::user_role, 'LOGOUT', 'user', $1, '{}'::jsonb)
        "#,
    )
    .bind(user.id)
    .bind(user.role.as_str())
    .execute(&state.pool)
    .await?;

    Ok(Json(json!({ "ok": true })))
}
