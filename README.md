# Attendly — Smart Attendance Tracker

Attendly is a role-based attendance platform for college administrators, teachers, and students. The repository contains a responsive React/Vite frontend and an Express API with persistent local data.

## Run the full application

Start the API in one terminal:

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run dev
```

Start the web app in a second terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

In `frontend/.env`, use:

```env
VITE_API_URL=/api
VITE_USE_MOCK_DATA=false
```

The Vite development server proxies `/api` to the backend on port 5000. Restart Vite after changing `.env` or `vite.config.js`.

The API seeds three Indian demo accounts, all with password `attendly123`: `arjun.mehta@northstar.edu` (Arjun Mehta, admin), `rahul.sharma@northstar.edu` (Rahul Sharma, teacher), and `ananya.patel@northstar.edu` (Ananya Patel, student).

For a frontend-only walkthrough, set `VITE_USE_MOCK_DATA=true`; the UI will use its built-in demo records.
