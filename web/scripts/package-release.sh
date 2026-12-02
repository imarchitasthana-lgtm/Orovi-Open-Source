#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

npm run build

RELEASE_ROOT="$ROOT_DIR/.release"
PACKAGE_DIR="$RELEASE_ROOT/orovi-web"
ARCHIVE="$RELEASE_ROOT/orovi-web.tar.gz"
ZIP_ARCHIVE="$RELEASE_ROOT/orovi-web.zip"

rm -rf "$PACKAGE_DIR" "$ARCHIVE" "$ZIP_ARCHIVE"
mkdir -p "$PACKAGE_DIR/.next/static"

# Next's standalone output contains only the traced production server and
# runtime dependencies. Static assets are copied separately as required by
# the standalone deployment contract.
cp -a .next/standalone/. "$PACKAGE_DIR/"
cp -a .next/static/. "$PACKAGE_DIR/.next/static/"
cp -a public "$PACKAGE_DIR/public"
cp .env.example "$PACKAGE_DIR/.env.example"
cp WEB-DOWNLOAD.md "$PACKAGE_DIR/README.md"

# A small launcher keeps the download usable without a global Next install.
cat > "$PACKAGE_DIR/start.sh" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

if [[ ! -f .env.local && -f .env.example ]]; then
  cp .env.example .env.local
  printf 'Created .env.local from .env.example. Add your hub/Supabase values before starting.\n'
fi

set -a
[[ -f .env.local ]] && source .env.local
set +a

export HOSTNAME="${HOSTNAME:-0.0.0.0}"
export PORT="${PORT:-3000}"
printf 'Orovi web is starting at http://localhost:%s\n' "$PORT"
exec node server.js
EOF
chmod +x "$PACKAGE_DIR/start.sh"

cat > "$PACKAGE_DIR/start.cmd" <<'EOF'
@echo off
cd /d "%~dp0"
if not exist .env.local copy .env.example .env.local
if "%PORT%"=="" set PORT=3000
if "%HOSTNAME%"=="" set HOSTNAME=0.0.0.0
node server.js
EOF

tar -czf "$ARCHIVE" -C "$RELEASE_ROOT" orovi-web
if command -v zip >/dev/null 2>&1; then
  (cd "$RELEASE_ROOT" && zip -qr "$ZIP_ARCHIVE" orovi-web)
fi

printf '\nCreated: %s\n' "$ARCHIVE"
printf 'Size:    '
du -h "$ARCHIVE" | cut -f1
if [[ -f "$ZIP_ARCHIVE" ]]; then
  printf 'Created: %s\n' "$ZIP_ARCHIVE"
  printf 'Size:    '
  du -h "$ZIP_ARCHIVE" | cut -f1
fi
printf 'Run:     extract the archive, then run ./start.sh (macOS/Linux) or start.cmd (Windows)\n'
