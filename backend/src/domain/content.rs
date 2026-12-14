use serde::{Deserialize, Serialize};
use sqlx::Type;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[sqlx(type_name = "content_status", rename_all = "SCREAMING_SNAKE_CASE")]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ContentStatus {
    Draft,
    PendingSecretariat,
    RejectedBySecretariat,
    Published,
    UnpublishedByInfo,
}

impl ContentStatus {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Draft => "DRAFT",
            Self::PendingSecretariat => "PENDING_SECRETARIAT",
            Self::RejectedBySecretariat => "REJECTED_BY_SECRETARIAT",
            Self::Published => "PUBLISHED",
            Self::UnpublishedByInfo => "UNPUBLISHED_BY_INFO",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Type)]
#[sqlx(type_name = "audit_action", rename_all = "SCREAMING_SNAKE_CASE")]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum AuditAction {
    Create,
    Update,
    Submit,
    SecretariatApprove,
    SecretariatReject,
    InfoUnpublish,
    DirectorAction,
    ScheduleChange,
    Login,
    Logout,
}

/// Acciones de la máquina de estados de contenido.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WorkflowAction {
    Submit,
    SecretariatApprove,
    SecretariatReject,
    InfoUnpublish,
    /// Dirección puede forzar approve/reject/unpublish; se audita como DIRECTOR_ACTION.
    DirectorApprove,
    DirectorReject,
    DirectorUnpublish,
}

impl WorkflowAction {
    pub fn requires_reason(self) -> bool {
        matches!(
            self,
            Self::SecretariatReject
                | Self::InfoUnpublish
                | Self::DirectorReject
                | Self::DirectorUnpublish
        )
    }

    pub fn audit_action(self) -> AuditAction {
        match self {
            Self::Submit => AuditAction::Submit,
            Self::SecretariatApprove => AuditAction::SecretariatApprove,
            Self::SecretariatReject => AuditAction::SecretariatReject,
            Self::InfoUnpublish => AuditAction::InfoUnpublish,
            Self::DirectorApprove | Self::DirectorReject | Self::DirectorUnpublish => {
                AuditAction::DirectorAction
            }
        }
    }
}
