# Orovi desktop

A Tauri v2 connection shell for Orovi's productivity workspace. AI uses the backend's cloud provider. The app does not download models or run local inference.

The shell owns the window, a per-user app data directory, and optional startup of the FastAPI backend for desktop development. The Next.js UI and FastAPI backend remain separate processes.

## Run

Install the platform dependencies for Tauri v2 and a stable Rust toolchain, then:

```bash
cd desktop
npm ci
npm run dev
```

The connection screen starts the hub from `../hub/.venv` (falling back to system Python). Set `OROVI_HUB_DIR` to override the hub directory. The backend loads its cloud AI configuration from its own environment; credentials are never returned by desktop IPC.

`npm run build` packages the shell. The full web UI is not yet bundled or started by this connection shell; a packaged production workspace requires that integration before release.

## Files

- `src-tauri/src/db.rs`: per-user app data and SQLite path.
- `src-tauri/src/runtime.rs`: backend environment contract.
- `src-tauri/src/lib.rs`: connection checks and owned hub-process lifecycle.
- `index.html` and `src/main.js`: connection screen with startup and retry handling.

Existing model files on user devices are not automatically deleted. Removing app model-download code does not require deleting user data.
