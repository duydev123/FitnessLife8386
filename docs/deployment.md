# Deployment & Environment Guide

## 1. Prerequisites
- Node.js `>= 22` (verified on `v24.11.0`)
- npm `>= 10` (verified on `11.6.1`)
- PostgreSQL 16 (with `database/table.sql` and optimization scripts applied)

## 2. Environment Variables
### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env` and configure:
- `PORT` (default `4000`)
- `NODE_ENV` (`development` | `production`)
- `DATABASE_URL` or `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD` (`fitnesslife_app` runtime pool)
- `HQ_DATABASE_URL` or `HQ_PGHOST`, `HQ_PGPORT`, `HQ_PGDATABASE`, `HQ_PGUSER`, `HQ_PGPASSWORD` (`fitnesslife_hq` Headquarters pool; falls back to `PG*` when unset)
- `JWT_SECRET` (required in production; strong random string)
- `JWT_EXPIRES_IN` (default `8h`)
- `CORS_ORIGIN` (default `http://localhost:5173`)

### Frontend (`client/.env`)
Copy `client/.env.example` to `client/.env` and configure:
- `VITE_API_BASE_URL` (default `http://localhost:4000/api/v1`)

## 3. Local Development
```bash
# Terminal 1 — Backend
cd server
npm install
npm run dev

# Terminal 2 — Frontend
cd client
npm install
npm run dev
```

## 4. Production Build
```bash
cd server && npm run build
cd ../client && npm run build
```

