use crate::domain::{UserContext, UserRole};
use crate::error::AppError;

/// Comprueba que el rol del usuario esté en `allowed`.
pub fn assert_roles(user: &UserContext, allowed: &[UserRole]) -> Result<(), AppError> {
    if allowed.contains(&user.role) {
        Ok(())
    } else {
        Err(AppError::Forbidden(format!(
            "role {} cannot perform this action",
            user.role.as_str()
        )))
    }
}
