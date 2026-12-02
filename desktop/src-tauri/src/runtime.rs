//! Environment contract between the desktop shell and the FastAPI backend.
//! AI uses server-side cloud configuration; the launcher holds no model files.

use std::path::Path;
use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
pub struct RuntimeConfig {
    pub data_dir: String,
    pub database_url: String,
    pub ai_mode: String,
    pub orovi_env: String,
}

impl RuntimeConfig {
    pub fn for_data_dir(dir: &Path) -> Self {
        let database = dir.join("orovi.db");
        // Normalize path for SQLite URL: use forward slashes on all platforms.
        // Windows paths like "C:\Users\..." become "sqlite:///C:/Users/..."
        let db_path = database.to_string_lossy().replace('\\', "/");
        Self {
            data_dir: dir.to_string_lossy().into_owned(),
            database_url: format!("sqlite:///{}", db_path),
            ai_mode: "cloud".to_string(),
            orovi_env: "desktop".to_string(),
        }
    }
}
