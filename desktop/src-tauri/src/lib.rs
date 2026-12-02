//! Orovi desktop — Tauri v2 shell.
//!
//! The shell is deliberately small. It owns three things and nothing
//! else:
//!
//! 1. The **window** (see `tauri.conf.json`) that hosts the product UI.
//! 2. The **per-user data directory** + SQLite location the hub opens
//!    (`db.rs`).
//! The product UI (Next.js web app) and the hub (FastAPI backend)
//! remain separate processes; this crate is the launcher + bootstrap
//! layer around them. `runtime.rs` defines the environment contract the
//! launcher will hand to the hub process.

mod db;
mod runtime;

use std::process::{Child, Command, Stdio};
use std::sync::Mutex;

use serde::Serialize;
use tauri::State;


#[derive(Default)]
struct HubProcessState(Mutex<Option<Child>>);

/// Absolute path to the per-user data directory (guaranteed to exist).
#[tauri::command]
fn data_dir(app: tauri::AppHandle) -> Result<String, String> {
    db::data_dir(&app)
        .map(|path| path.to_string_lossy().into_owned())
        .map_err(|error| error.to_string())
}

/// Absolute path of the SQLite database the hub should open.
#[tauri::command]
fn database_path(app: tauri::AppHandle) -> Result<String, String> {
    db::database_path(&app)
        .map(|path| path.to_string_lossy().into_owned())
        .map_err(|error| error.to_string())
}

/// The environment contract for the hub process (see `runtime.rs`).
#[tauri::command]
fn runtime_config(app: tauri::AppHandle) -> Result<runtime::RuntimeConfig, String> {
    let dir = db::data_dir(&app).map_err(|error| error.to_string())?;
    Ok(runtime::RuntimeConfig::for_data_dir(&dir))
}

/// Read-only readiness probe for the local hub.
#[derive(Debug, Serialize)]
struct HubStatus {
    reachable: bool,
    url: String,
    error: Option<String>,
}

#[tauri::command]
async fn hub_status() -> HubStatus {
    let url = "http://127.0.0.1:8000/health".to_string();
    match reqwest::Client::new()
        .get(&url)
        .timeout(std::time::Duration::from_secs(2))
        .send()
        .await
    {
        Ok(response) if response.status().is_success() => HubStatus {
            reachable: true,
            url,
            error: None,
        },
        Ok(response) => HubStatus {
            reachable: false,
            url,
            error: Some(format!("hub returned HTTP {}", response.status())),
        },
        Err(error) => HubStatus {
            reachable: false,
            url,
            error: Some(error.to_string()),
        },
    }
}

/// Start the local FastAPI hub in development and desktop builds.
///
/// Cloud AI credentials are loaded by the hub from its environment.
/// The desktop shell never downloads or starts an inference model.
#[tauri::command]
fn start_hub(
    app: tauri::AppHandle,
    state: State<'_, HubProcessState>,
) -> Result<String, String> {
    let mut process = state
        .0
        .lock()
        .map_err(|_| "hub process state is poisoned".to_string())?;
    if let Some(child) = process.as_mut() {
        match child.try_wait().map_err(|error| error.to_string())? {
            None => return Ok("already_running".to_string()),
            Some(_) => *process = None,
        }
    }

    let hub_dir = std::env::var_os("OROVI_HUB_DIR")
        .map(std::path::PathBuf::from)
        .unwrap_or_else(|| {
            std::path::PathBuf::from(env!("CARGO_MANIFEST_DIR"))
                .join("..")
                .join("..")
                .join("hub")
        });
    if !hub_dir.is_dir() {
        return Err(format!("Orovi hub directory does not exist: {}", hub_dir.display()));
    }

    let python = if cfg!(windows) {
        hub_dir.join(".venv").join("Scripts").join("python.exe")
    } else {
        hub_dir.join(".venv").join("bin").join("python")
    };
    let python = if python.is_file() {
        python
    } else {
        std::path::PathBuf::from(if cfg!(windows) { "python" } else { "python3" })
    };
    let config = runtime_config(app.clone())?;
    // Capture hub stdout/stderr to a log file for debugging
    let data_dir = db::data_dir(&app).map_err(|e| format!("failed to get data dir: {e}"))?;
    let log_file = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(data_dir.join("hub.log"))
        .map_err(|e| format!("failed to open hub log: {e}"))?;
    let child = Command::new(python)
        .current_dir(&hub_dir)
        .args([
            "-m",
            "uvicorn",
            "orovi.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            "8000",
        ])
        .env("DATABASE_URL", &config.database_url)
        .env("OROVI_ENV", &config.orovi_env)
        .env("PRIMARY_STORAGE", "local")
        .env("CORS_ALLOWED_ORIGINS", "tauri://localhost,http://localhost:3000")
        .stdout(Stdio::from(log_file.try_clone().map_err(|e| format!("failed to clone log handle: {e}"))?))
        .stderr(Stdio::from(log_file))
        .spawn()
        .map_err(|error| format!("could not start Orovi hub: {error}"))?;
    *process = Some(child);
    Ok("started".to_string())
}

/// Stop only the hub child process owned by this desktop shell.
#[tauri::command]
fn stop_hub(state: State<'_, HubProcessState>) -> Result<String, String> {
    let mut process = state
        .0
        .lock()
        .map_err(|_| "hub process state is poisoned".to_string())?;
    let Some(mut child) = process.take() else {
        return Ok("not_running".to_string());
    };
    // Use terminate() (SIGTERM) for graceful shutdown instead of kill() (SIGKILL)
    // This gives the hub a chance to close DB connections and flush writes.
    #[cfg(unix)]
    {
        // Send SIGTERM
        unsafe { libc::kill(child.id() as i32, libc::SIGTERM) };
    }
    #[cfg(windows)]
    {
        // On Windows, use taskkill /PID /T for graceful termination
        let _ = Command::new("taskkill")
            .args(["/PID", &child.id().to_string(), "/T"])
            .status();
    }
    // Fallback: if terminate doesn't work, use kill after a short wait
    let _ = child.wait();
    Ok("stopped".to_string())
}

pub fn run() {
    tauri::Builder::default()
        .manage(HubProcessState::default())
        .invoke_handler(tauri::generate_handler![
            data_dir,
            database_path,
            runtime_config,
            hub_status,
            start_hub,
            stop_hub
        ])
        .setup(|app| {
            // Guarantee the data directory exists before anything else.
            if let Err(error) = db::data_dir(app.handle()) {
                eprintln!("[orovi-desktop] failed to prepare data dir: {error}");
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running the Orovi desktop shell");
}
