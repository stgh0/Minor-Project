# SalesVision deployment

The React frontend deploys from `web` on Vercel. Its `/api/*` routes proxy to the Python service on Render, keeping cookies on the frontend's origin. All other application routes return the SPA entry point.

Render builds the root Dockerfile with Python 3.12 and Node 24. The container also serves the built frontend as a fallback. Run locally with `docker build -t salesvision .` and `docker run --rm -p 10000:10000 salesvision`.

Production settings: `HOST=0.0.0.0`, `PORT=10000`, `SALESVISION_COOKIE_SECURE=1`. The Render external hostname is allowed automatically. For other domains, supply a comma-separated `SALESVISION_ALLOWED_HOSTS`. Model concurrency is one, uploads are limited to 20 MB, and eight temporary browser workspaces are retained on this small instance. An idle workspace expires after one hour. Saved history is scoped to an opaque, HTTP-only browser cookie lasting 30 days; clearing cookies makes that history inaccessible.

No Gemini key is required: explanations use local analytics when `GEMINI_API_KEY` is unset. Configure any optional key only in the hosting environment, never in the frontend.

Render's free service sleeps when idle and can take about a minute to wake. Its filesystem is ephemeral: saved SQLite history and active workspaces can be lost on restarts, sleep, and redeploys. Download reports you need to keep. Durable storage requires a later hosting/storage change.

Both services deploy from `codex/salesvision-deploy`. Render auto-deploy is disabled initially; trigger a deploy explicitly after backend updates. Vercel production deployments must use the same branch and the committed API destination in `web/vercel.json`.
