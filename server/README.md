# RTL Admin API (Railway)

Backend for the website admin panel (`/admin`). It stores the content edited in the admin
panel (apps, web platforms, portfolio, company details, profile settings) and uploaded images
in PostgreSQL. The public website reads this content and falls back to the content built into
the code if the API is unavailable, so the site keeps working even if this service is down.

## Deploy on Railway

1. In your Railway project, click **New → GitHub Repo** and pick `shanu222/solution360`.
2. In the new service: **Settings → Source → Root Directory** = `server`.
3. Add a database: **New → Database → PostgreSQL** (same project).
4. In the API service, open **Variables** and add the variables below.
5. **Settings → Networking → Generate Domain**, then put that URL in `PUBLIC_API_URL`.
6. Deploy. The logs should show `Admin account created for …` and `listening on …`.

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (reference to the Railway Postgres) |
| `JWT_SECRET` | a random string of 64 characters (`openssl rand -hex 32`) |
| `ADMIN_EMAIL` | the admin login email |
| `ADMIN_PASSWORD` | the first admin password (change it later in Admin → Account) |
| `ALLOWED_ORIGINS` | `https://www.sustainablesolution360.com,https://sustainablesolution360.com` |
| `PUBLIC_API_URL` | the generated Railway URL, e.g. `https://rtl-admin-api-production.up.railway.app` |

The admin account is created on first start only. To force the password back to
`ADMIN_PASSWORD` (e.g. if it is forgotten), set `ADMIN_RESET_PASSWORD=true`, redeploy once,
then delete that variable.

## Connect the website

On the website deployment (Vercel), add the environment variable
`VITE_API_URL=https://<your-api>.up.railway.app` and redeploy. Then open
`https://www.sustainablesolution360.com/admin`.

## Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | – | Health check |
| GET | `/api/content` | – | Published content for the website |
| GET | `/api/media/:id` | – | Uploaded image |
| POST | `/api/admin/login` | – | Sign in (email, password) → token |
| GET | `/api/admin/me` | ✓ | Current admin |
| GET | `/api/admin/content` | ✓ | All edited sections |
| PUT | `/api/admin/content/:key` | ✓ | Save a section |
| DELETE | `/api/admin/content/:key` | ✓ | Reset a section to the built-in content |
| POST/GET/DELETE | `/api/admin/media` | ✓ | Upload, list, delete images (≤ 5 MB) |
| POST | `/api/admin/password` | ✓ | Change password |
| GET | `/api/admin/audit` | ✓ | Recent admin activity |
