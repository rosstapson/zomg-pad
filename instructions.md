I want you to scaffold a full-stack online notepad app in a single repository with the following exact requirements.

## High-level goal

Build an online notepad application where a user can:

- log in
- create and manage multiple tabs
- type and edit text in each tab
- paste images into notes
- close the browser, come back later on any browser, log in, and continue where they left off

This should be a practical MVP, but with clean structure and good foundations.

---

## Non-negotiable technical requirements

Use the following stack:

- Monorepo-style single repository
- One root `package.json` only
- Use **yarn**, not pnpm
- Backend: **Node.js + Express**
- Frontend: **React + Vite**
- Database: **PostgreSQL**
- ORM: **Drizzle ORM** with **drizzle-kit**
- TypeScript throughout the project
- Keep the structure simple and easy to run locally

Do **not** create multiple package.json files for frontend/backend packages unless absolutely unavoidable. I want one package.json in the root controlling the whole project.

---

## Project structure

Use a structure along these lines:

- `backend/` for the Express API
- `frontend/` for the React/Vite app
- `shared/` for shared types/constants if needed
- root config files in the project root

Example target shape:

- `package.json`
- `tsconfig.json`
- `drizzle.config.ts`
- `backend/src/...`
- `frontend/src/...`
- `shared/...`

Keep it clean and conventional.

---

## Functional requirements

### Authentication

Implement basic authentication so users can log in and access only their own notes.

Requirements:

- registration with email + password
- login with email + password
- passwords must be hashed securely
- persistent login/session
- logged-in user can fetch their own data
- logout support

Prefer a cookie/session-based approach if that keeps the UX simpler, but JWT is acceptable if you think it is cleaner in this structure. Whichever you choose, keep it simple and production-sensible.

---

### Notes and tabs

The app should support multiple note tabs per user.

Each user should be able to:

- create a new tab
- rename a tab
- delete a tab
- switch between tabs
- see the content of each tab
- have tabs saved to the database
- have their last active tab restored when they come back

Each tab should have at least:

- id
- userId
- title
- position/order
- content
- createdAt
- updatedAt

Also persist the user's last active tab.

---

### Editor requirements

The editor must support:

- entering normal text
- editing saved content
- pasting images into the note

For the MVP, I want image paste support to work in a practical way. When an image is pasted:

- it should be uploaded/saved
- it should appear in the note content
- it should still be there when the user returns later

You may choose an editor library if it makes this easier. If you do, prefer a sensible React editor that supports structured rich content and pasted images well. If you think Tiptap is the best fit, use Tiptap.

I do **not** want an overcomplicated editor implementation from scratch if a good library is available.

---

### Persistence / resume where left off

This is important:

A user must be able to:

- log in from another browser or later session
- see their previously saved tabs and content
- automatically reopen the last tab they were working on

This means the backend and database design must support real persistence, not just browser local storage.

---

## Database design

Use Drizzle schema definitions for PostgreSQL.

At minimum, create tables for:

- users
- note_tabs
- user_preferences or equivalent for last active tab

If needed for images, add a table such as:

- note_assets

Decide on a reasonable approach for pasted images. For MVP simplicity, it is acceptable to store image metadata in the database and the actual file either:

- on local disk via uploads folder, or
- in the database if you think that is easier for the MVP

Choose the simpler practical MVP option, but structure it so it could later be swapped for object storage.

Include indexes and foreign keys where appropriate.

---

## API design

Create sensible Express routes for:

### Auth
- register
- login
- logout
- current user (`/me`)

### Tabs / notes
- list tabs
- create tab
- update tab title
- delete tab
- fetch a single tab if needed
- save tab content
- reorder tabs if easy to include
- store/update last active tab

### Uploads / assets
- upload pasted image
- retrieve image if required

Use proper validation for request bodies. If you use `zod`, that is fine.

---

## Frontend requirements

Use React with Vite.

Build a UI with:

- login/register screen
- main notes screen after login
- tabs sidebar or tabs bar
- main editor area
- autosave or save-on-change behavior
- visible saved/saving state if practical

Main UX expectations:

- create a new tab quickly
- switch tabs quickly
- edit without page reloads
- come back later and see everything still there

Keep the UI simple and clean. No need for a fancy design system unless you think one is necessary.

---

## Dev experience requirements

I want this to be easy to run locally.

Please set up root scripts such as:

- `yarn dev`
- `yarn dev:api`
- `yarn dev:web`
- `yarn build`
- `yarn db:generate`
- `yarn db:migrate`
- `yarn db:push`
- `yarn db:studio`

The root `yarn dev` should run both backend and frontend together.

Do not set this up with pnpm. Use yarn commands and yarn lockfile.

---

## Output expectations

I do not want just a high-level explanation. I want you to actually scaffold the project.

Please generate:

1. the folder structure
2. the root `package.json`
3. the main TypeScript config(s)
4. `drizzle.config.ts`
5. backend server bootstrap
6. backend DB client and schema
7. auth routes
8. notes/tab routes
9. upload/image handling
10. frontend Vite config
11. frontend React app structure
12. login/register page
13. notes page with tabs and editor
14. API helper layer
15. enough code that I can install dependencies, create a database, run migrations, and start building from a working base

---

## Coding preferences

Please follow these preferences carefully:

- TypeScript everywhere
- keep code readable and not overly abstract
- avoid unnecessary enterprise patterns
- avoid overengineering
- prefer straightforward file names and folder names
- keep comments helpful but not excessive
- use async/await
- use environment variables for secrets and DB connection
- keep the implementation realistic and maintainable

---

## Important architectural constraints

- One repository
- One root `package.json`
- Yarn only
- No pnpm
- No multi-package workspace complexity unless absolutely necessary
- Keep frontend and backend in separate folders but controlled from the root

---

## What I want from you first

Start by scaffolding the full codebase and showing the files one section at a time in a sensible order.

Begin with:

1. folder structure
2. root `package.json`
3. root `tsconfig.json`
4. `drizzle.config.ts`
5. backend entry point and DB schema
6. then continue through the rest of the app

When making choices that are not specified, choose the simplest sensible option and proceed without asking unnecessary questions.