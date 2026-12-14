use crate::domain::{DepartmentScoped, UserContext, UserRole};
use crate::error::{AppError, AppResult};

#[derive(Debug, Clone, Copy)]
pub enum AccessKind {
    /// Lectura de contenido en panel.
    Read,
    /// Crear/editar/enviar borradores del departamento.
    EditDraft,
    /// Aprobar/rechazar envíos de la secretaría.
    Approve,
    /// Retirar contenido publicado.
    Unpublish,
}

/// Valida jerarquía Secretaría → Departamento según rol y tipo de acceso.
pub fn ensure_department_access(
    user: &UserContext,
    resource: &DepartmentScoped,
    kind: AccessKind,
) -> AppResult<()> {
    match (user.role, kind) {
        (UserRole::Director, _) => Ok(()),

        (UserRole::DeptAdmin, AccessKind::Read | AccessKind::EditDraft) => {
            if user.department_id == Some(resource.department_id) {
                Ok(())
            } else {
                Err(AppError::Forbidden(
                    "DEPT_ADMIN can only access own department".into(),
                ))
            }
        }
        (UserRole::DeptAdmin, _) => Err(AppError::Forbidden(
            "DEPT_ADMIN cannot approve or unpublish".into(),
        )),

        (UserRole::SecretariatApprover, AccessKind::Read | AccessKind::Approve) => {
            if user.secretariat_id == Some(resource.secretariat_id) {
                Ok(())
            } else {
                Err(AppError::Forbidden(
                    "SECRETARIAT_APPROVER can only act on assigned secretariat departments".into(),
                ))
            }
        }
        (UserRole::SecretariatApprover, _) => Err(AppError::Forbidden(
            "SECRETARIAT_APPROVER cannot edit drafts or unpublish".into(),
        )),

        (UserRole::InfoDeptSupervisor, AccessKind::Read | AccessKind::Unpublish) => Ok(()),
        (UserRole::InfoDeptSupervisor, _) => Err(AppError::Forbidden(
            "INFO_DEPT_SUPERVISOR cannot edit or approve departmental content".into(),
        )),

        (UserRole::ScheduleAdmin, _) => Err(AppError::Forbidden(
            "SCHEDULE_ADMIN has no content permissions".into(),
        )),
    }
}

pub fn ensure_can_edit_department(user: &UserContext, resource: &DepartmentScoped) -> AppResult<()> {
    ensure_department_access(user, resource, AccessKind::EditDraft)
}
