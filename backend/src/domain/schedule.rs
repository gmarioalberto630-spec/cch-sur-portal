//! Tipos del visor de horarios (expansión en pasos siguientes).

use serde::{Deserialize, Serialize};

/// 1 = Lunes … 6 = Sábado (alineado con CHECK en PostgreSQL).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(transparent)]
pub struct Weekday(pub i16);

impl Weekday {
    pub fn is_valid(self) -> bool {
        (1..=6).contains(&self.0)
    }
}
