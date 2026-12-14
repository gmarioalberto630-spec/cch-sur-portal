mod audit;
mod auth;
mod content;
mod health;
mod notifications;
mod org;
mod public;
mod schedules;

use axum::http::{header, HeaderValue, Method};
use axum::Router;
use tower_http::cors::{AllowOrigin, CorsLayer};
use tower_http::trace::TraceLayer;

use crate::state::AppState;

/// Árbol de rutas `/api/v1/...`
pub fn router(state: AppState) -> Router {
    let cors = build_cors(&state.config.frontend_origins);

    Router::new()
        .nest(
            "/api/v1",
            Router::new()
                .merge(health::routes())
                .merge(auth::routes())
                .merge(org::routes())
                .merge(content::routes())
                .merge(public::routes())
                .merge(notifications::routes())
                .merge(audit::routes())
                .merge(schedules::routes()),
        )
        .layer(TraceLayer::new_for_http())
        .layer(cors)
        .with_state(state)
}

fn build_cors(origins: &[String]) -> CorsLayer {
    let permissive = origins.is_empty() || origins.iter().any(|o| o == "*");
    if permissive {
        tracing::warn!("CORS permisivo activo (FRONTEND_ORIGINS vacío o *). Solo para desarrollo.");
        return CorsLayer::permissive();
    }

    let parsed: Vec<HeaderValue> = origins
        .iter()
        .filter_map(|o| match o.parse::<HeaderValue>() {
            Ok(v) => Some(v),
            Err(_) => {
                tracing::warn!(origin = %o, "origen CORS inválido, se omite");
                None
            }
        })
        .collect();

    CorsLayer::new()
        .allow_origin(AllowOrigin::list(parsed))
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PUT,
            Method::PATCH,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers([
            header::AUTHORIZATION,
            header::CONTENT_TYPE,
            header::ACCEPT,
            header::ORIGIN,
        ])
        .allow_credentials(true)
}
