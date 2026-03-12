# ZOMG Pad

Practical MVP full-stack online notepad with user auth, multiple tabs, rich text editing, pasted image support, and persistent resume across sessions.

## Stack

- Monorepo-style single repository
- One root package.json (Yarn)
- Backend: Node.js + Express + TypeScript
- Frontend: React + Vite + TypeScript
- Database: PostgreSQL
- ORM: Drizzle ORM + drizzle-kit

## Project Structure

- backend/: Express API, auth, tabs, uploads, DB schema
- frontend/: React/Vite app
- shared/: shared contracts and types
- drizzle/: generated migrations
- Root: package.json, tsconfig.json, drizzle.config.ts

## Prerequisites

- Node.js 20+
- Yarn 1.x
- PostgreSQL 14+

## Environment Setup

1. Copy .env.example to .env
2. Set values:

- DATABASE_URL=postgres://postgres:postgres@localhost:5432/zomg_pad
- JWT_SECRET=use-a-long-random-secret
- PORT=4000
- FRONTEND_ORIGIN=http://localhost:5173

## Install

yarn install

## Database Commands

- Generate migration files: yarn db:generate
- Apply migrations: yarn db:migrate
- Push schema directly (quick local setup): yarn db:push
- Open Drizzle Studio: yarn db:studio

Recommended first local run:

1. yarn db:generate
2. yarn db:migrate

## Run in Development

- Start API + web together: yarn dev
- Start API only: yarn dev:api
- Start web only: yarn dev:web

Default local URLs:

- Web: http://localhost:5173
- API: http://localhost:4000

## Build

- Full build: yarn build
- Backend only: yarn build:api
- Frontend only: yarn build:web

## Auth Model

- Register/login with email + password
- Password hashing via bcryptjs
- Cookie-based JWT session (httpOnly cookie)
- Current user endpoint for session restore
- Logout clears auth cookie

## Persistence Model

- Tabs and content are stored in PostgreSQL
- Last active tab stored per user in user_preferences
- On login, tabs are loaded and last active tab is restored when available

## Image Paste Support

- Editor uses Tiptap
- Pasted images are uploaded to backend/uploads via API
- Asset metadata stored in note_assets
- Notes store image references in HTML content

## API Routes

Base prefix: /api

Auth:

- POST /auth/register
- POST /auth/login
- POST /auth/logout
- GET /auth/me

Tabs:

- GET /tabs
- POST /tabs
- GET /tabs/:id
- PATCH /tabs/:id
- PUT /tabs/:id/content
- DELETE /tabs/:id
- PUT /tabs/reorder
- PUT /tabs/active

Assets:

- POST /assets/upload (multipart form field: image, optional tabId)

Health:

- GET /health

## Notes

- Uploaded files are served from /uploads
- backend/uploads is git-ignored except .gitkeep
- This scaffold is intentionally simple and maintainable for MVP iteration

## Troubleshooting

### Database connection fails

Symptoms:

- API exits on startup with DATABASE_URL errors
- Drizzle commands fail to connect

Checks:

- Ensure PostgreSQL is running
- Verify database exists (example: zomg_pad)
- Verify credentials and host in .env DATABASE_URL
- Test with: `yarn db:push`

### Migrations not applying

Symptoms:

- Schema changes exist in code but tables/columns are missing

Checks:

- Run in order: `yarn db:generate` then `yarn db:migrate`
- If you only need a quick local sync, use `yarn db:push`
- Open `yarn db:studio` to confirm current table shape

### Auth/session not persisting

Symptoms:

- Login succeeds but user appears logged out on refresh

Checks:

- Use web app from http://localhost:5173
- Keep `FRONTEND_ORIGIN=http://localhost:5173` in .env
- Keep API on port 4000 unless you also update frontend proxy
- Confirm browser accepts cookies for localhost

### CORS errors in browser console

Symptoms:

- Requests blocked between frontend and backend

Checks:

- `FRONTEND_ORIGIN` must match actual frontend URL exactly
- Restart API after changing .env
- Ensure requests go through Vite dev server (proxy) during local development

### Port already in use

Symptoms:

- API or Vite fails to start due to EADDRINUSE

Checks:

- Change `PORT` for API in .env, or stop process on 4000
- Change Vite port in frontend/vite.config.ts if 5173 is occupied

### Image paste/upload issues

Symptoms:

- Pasted image does not appear in editor
- Upload returns error

Checks:

- Only image MIME types are accepted
- Current upload size limit is 8MB per image
- Ensure backend/uploads exists and is writable
- Verify API route `/api/assets/upload` is reachable from frontend