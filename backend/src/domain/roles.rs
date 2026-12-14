use serde::{Deserialize, Serialize};
use sqlx::Type;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[sqlx(type_name = "user_role", rename_all = "SCREAMING_SNAKE_CASE")]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum UserRole {
    DeptAdmin,
    SecretariatApprover,
    InfoDeptSupervisor,
    Director,
    ScheduleAdmin,
}

impl UserRole {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::DeptAdmin => "DEPT_ADMIN",
            Self::SecretariatApprover => "SECRETARIAT_APPROVER",
            Self::InfoDeptSupervisor => "INFO_DEPT_SUPERVISOR",
            Self::Director => "DIRECTOR",
            Self::ScheduleAdmin => "SCHEDULE_ADMIN",
        }
    }

    pub fn is_global_content_reader(self) -> bool {
        matches!(
            self,
            Self::InfoDeptSupervisor | Self::Director
        )
    }

    pub fn can_unpublish(self) -> bool {
        matches!(self, Self::InfoDeptSupervisor | Self::Director)
    }

    pub fn can_approve_secretariat(self) -> bool {
        matches!(self, Self::SecretariatApprover | Self::Director)
    }

    pub fn can_manage_schedules(self) -> bool {
        matches!(self, Self::ScheduleAdmin | Self::Director)
    }
}
