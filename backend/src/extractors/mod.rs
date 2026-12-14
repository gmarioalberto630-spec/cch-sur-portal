mod auth_user;
mod require_role;
mod scope;

pub use auth_user::AuthUser;
pub use require_role::assert_roles;
pub use scope::{ensure_can_edit_department, ensure_department_access, AccessKind};
