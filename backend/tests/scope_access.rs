use cch_portal_api::domain::{DepartmentScoped, UserContext, UserRole};
use cch_portal_api::extractors::{ensure_department_access, AccessKind};
use uuid::Uuid;

fn user(role: UserRole, department_id: Option<Uuid>, secretariat_id: Option<Uuid>) -> UserContext {
    UserContext {
        id: Uuid::new_v4(),
        email: "t@test.local".into(),
        full_name: "Test".into(),
        role,
        department_id,
        secretariat_id,
    }
}

#[test]
fn dept_admin_only_own_department() {
    let dept = Uuid::new_v4();
    let other = Uuid::new_v4();
    let sec = Uuid::new_v4();
    let u = user(UserRole::DeptAdmin, Some(dept), None);
    let ok = DepartmentScoped {
        department_id: dept,
        secretariat_id: sec,
    };
    let bad = DepartmentScoped {
        department_id: other,
        secretariat_id: sec,
    };
    assert!(ensure_department_access(&u, &ok, AccessKind::EditDraft).is_ok());
    assert!(ensure_department_access(&u, &bad, AccessKind::EditDraft).is_err());
    assert!(ensure_department_access(&u, &ok, AccessKind::Approve).is_err());
}

#[test]
fn secretariat_approver_scoped_to_secretariat() {
    let sec = Uuid::new_v4();
    let other_sec = Uuid::new_v4();
    let u = user(UserRole::SecretariatApprover, None, Some(sec));
    let ok = DepartmentScoped {
        department_id: Uuid::new_v4(),
        secretariat_id: sec,
    };
    let bad = DepartmentScoped {
        department_id: Uuid::new_v4(),
        secretariat_id: other_sec,
    };
    assert!(ensure_department_access(&u, &ok, AccessKind::Approve).is_ok());
    assert!(ensure_department_access(&u, &bad, AccessKind::Approve).is_err());
    assert!(ensure_department_access(&u, &ok, AccessKind::EditDraft).is_err());
}
