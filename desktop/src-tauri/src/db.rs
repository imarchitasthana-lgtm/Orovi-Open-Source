//! App data directory + SQLite location.
//!
//! The desktop shell owns the *location* of the database; the hub
//! process owns the *schema*. [`data_dir`] guarantees the directory
//! exists and [`database_path`] gives the SQLite file the hub should
//! open (`DATABASE_URL=sqlite:///<path>`).

use std::path::PathBuf;

use tauri::Manager;

/// Resolve the per-user app data directory and create it if missing:
/// `~/.local/share/orovi` on Linux, `~/Library/Application Support/Orovi`
/// on macOS, `%APPDATA%\Orovi` on Windows.
pub fn data_dir(app: &tauri::AppHandle) -> Result<PathBuf, std::io::Error> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|error| std::io::Error::other(error.to_string()))?;
    std::fs::create_dir_all(&dir)?;
    Ok(dir)
}

/// Absolute path of the Orovi SQLite database (may not exist yet — the
/// hub initialises it on first launch).
pub fn database_path(app: &tauri::AppHandle) -> Result<PathBuf, std::io::Error> {
    Ok(data_dir(app)?.join("orovi.db"))
}
