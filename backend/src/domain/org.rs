use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// Contexto de identidad inyectado tras autenticación.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UserContext {
    pub id: Uuid,
    pub email: String,
    pub full_name: String,
    pub role: crate::domain::UserRole,
    pub department_id: Option<Uuid>,
    pub secretariat_id: Option<Uuid>,
}

/// Recurso con dueño departamental (para chequeos de jerarquía).
#[derive(Debug, Clone)]
pub struct DepartmentScoped {
    pub department_id: Uuid,
    pub secretariat_id: Uuid,
}
