use chrono::{Duration, Utc};
use jsonwebtoken::{decode, encode, DecodingKey, EncodingKey, Header, Validation};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::domain::{UserContext, UserRole};
use crate::error::{AppError, AppResult};

#[derive(Debug, Serialize, Deserialize)]
pub struct Claims {
    pub sub: Uuid,
    pub email: String,
    pub full_name: String,
    pub role: UserRole,
    pub department_id: Option<Uuid>,
    pub secretariat_id: Option<Uuid>,
    pub exp: i64,
    pub iat: i64,
}

impl From<&Claims> for UserContext {
    fn from(c: &Claims) -> Self {
        Self {
            id: c.sub,
            email: c.email.clone(),
            full_name: c.full_name.clone(),
            role: c.role,
            department_id: c.department_id,
            secretariat_id: c.secretariat_id,
        }
    }
}

pub fn issue_token(user: &UserContext, secret: &str, ttl_hours: i64) -> AppResult<String> {
    let now = Utc::now();
    let claims = Claims {
        sub: user.id,
        email: user.email.clone(),
        full_name: user.full_name.clone(),
        role: user.role,
        department_id: user.department_id,
        secretariat_id: user.secretariat_id,
        iat: now.timestamp(),
        exp: (now + Duration::hours(ttl_hours)).timestamp(),
    };
    encode(
        &Header::default(),
        &claims,
        &EncodingKey::from_secret(secret.as_bytes()),
    )
    .map_err(|e| AppError::Anyhow(anyhow::anyhow!("jwt encode: {e}")))
}

pub fn decode_token(token: &str, secret: &str) -> AppResult<Claims> {
    decode::<Claims>(
        token,
        &DecodingKey::from_secret(secret.as_bytes()),
        &Validation::default(),
    )
    .map(|d| d.claims)
    .map_err(|_| AppError::Unauthorized)
}
