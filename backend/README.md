# Attendly API

The backend is a small Express API for the attendance tracker. It persists seeded data to `data.json` (created on first start), so local changes survive restarts without requiring a database server.

## Run

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run dev
```

Default demo accounts (all use `attendly123`):

- `arjun.mehta@northstar.edu` — Arjun Mehta, administrator
- `rahul.sharma@northstar.edu` — Rahul Sharma, teacher
- `ananya.patel@northstar.edu` — Ananya Patel, student

For local development, set `VITE_USE_MOCK_DATA=false` and `VITE_API_URL=/api` in `frontend/.env`. Vite proxies `/api` to this backend, avoiding browser CORS issues.

The API accepts local frontend origins using `localhost`, `127.0.0.1`, or `[::1]` on any port. If you open the frontend through a LAN address or another hostname, add its exact origin (scheme, hostname, and port; no path) to `CLIENT_ORIGIN` in `backend/.env`. Multiple origins can be comma-separated. Restart the API after changing `.env`.

If you see a port-in-use message, the API may already be running. Verify it with `Invoke-RestMethod http://localhost:5000/api/health`; do not start a second copy. If port 5000 belongs to another application, set `PORT=5001` in `backend/.env` and update `VITE_API_URL` to match.
