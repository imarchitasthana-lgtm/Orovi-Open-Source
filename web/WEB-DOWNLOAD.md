# Orovi Web Download

This folder is the self-contained production web app. It does **not** include the source tree, test suite, or development dependencies.

## Start it

```bash
cp .env.example .env.local
# Set NEXT_PUBLIC_HUB_URL, NEXT_PUBLIC_SUPABASE_URL, and any required public values.
./start.sh
```

Open <http://localhost:3000>.

The package contains the Next standalone server, traced production dependencies, compiled static assets, public images/icons, and this launcher. Node.js 20+ is required. The hub and Supabase remain separate services; the web download is the browser UI, not the local AI model or backend.

## Create the download

From the repository's `web/` directory:

```bash
npm install
npm run package:web
```

The compressed files are written to `.release/orovi-web.tar.gz` and, when the `zip` utility is installed, `.release/orovi-web.zip`. Share one archive. A recipient extracts it and runs `./start.sh` on macOS/Linux or `start.cmd` on Windows.

## Configuration

The download never contains secrets. Copy `.env.example` to `.env.local` and provide the deployment's public hub/Supabase URLs. Do not put service-role keys, X API keys, database passwords, or model files in this package.
