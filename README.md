# Notes App

A full-stack notes application built for the Cohort 10 MERN (Node.js + React) assignment.
Users can sign up, log in and log out, and create, edit and delete their own notes with a rich text editor.
Each user can only see and change their own notes.

## Tech stack

| Part | Tools |
| --- | --- |
| Backend | Node.js, Express 5, TypeScript, PostgreSQL (`pg`), JSON Web Tokens, Pino logger, express-rate-limit |
| Frontend | React, Vite, TypeScript, React Router, Tiptap (rich text editor) |
| Backend tests | Mocha, Chai, Sinon, c8 (coverage) |
| Frontend tests | Jest, React Testing Library, user-event |
| Code quality | SonarQube, ESLint, CodeRabbit (pull request reviews) |

## Folder structure

```
backend/
  src/
    config/        environment variables, database pool, logger
    controllers/   request handlers
    db/            init.ts creates the tables
    errors/        AppError (safe error messages)
    middleware/    auth, error handler, not found, rate limits, HTTPS check
    repositories/  SQL queries (parameterized)
    routes/        /api/health, /api/auth, /api/notes
    services/      business logic (auth, notes)
    validators/    input validation
  test/            Mocha unit tests
frontend/
  src/
    components/    small UI parts (header, note card, editor, toolbar, ...)
    context/       auth context and provider (token and user)
    hooks/         useAuth, useNotes, useNoteEditor
    pages/         sign up, log in, dashboard, note editor
    services/      API calls (auth and notes)
    styles/        editor styles
    utils/         validation and note preview helpers
    test/          shared test helpers
sonar-project.properties   SonarQube settings
```

## Prerequisites

- Node.js 22 or newer
- PostgreSQL (running locally)
- Docker Desktop (only for running SonarQube)

## Setup

1. Clone the repository:
   ```
   git clone https://github.com/10pshine-cohort-10/cohort-10-mern-18236-shifa.git
   cd cohort-10-mern-18236-shifa
   ```
2. Create the database in PostgreSQL (for example in psql or pgAdmin):
   ```sql
   CREATE DATABASE notes_app;
   ```
3. Create the backend environment file:
   ```
   cd backend
   copy .env.example .env
   ```
   On macOS or Linux, use `cp .env.example .env` instead of `copy`.
   Open `backend/.env` and fill in your PostgreSQL user and password.
4. Generate a JWT secret and paste it after `JWT_SECRET=` in `backend/.env`:
   ```
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
5. Install the backend packages and create the tables:
   ```
   npm install
   npm run db:init
   ```
6. Install the frontend packages:
   ```
   cd ../frontend
   npm install
   ```

### Environment variables (backend/.env)

| Variable | Meaning |
| --- | --- |
| `NODE_ENV` | `development` for local work. Plain HTTP is allowed only for `development` or `test`; any other value (or no value) requires HTTPS. |
| `PORT` | Backend port (default 5000) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | PostgreSQL connection |
| `JWT_SECRET` | Secret for signing tokens, at least 32 characters |
| `TRUST_PROXY` | `false` by default. Behind a reverse proxy, use the number of proxy hops (for example `1`) or the proxy IPs. `true` is not allowed. |

Never commit `.env`. Only `.env.example` (with empty placeholders) is in the repository.

## Run the app

Open two terminals.

Backend (http://localhost:5000):
```
cd backend
npm run dev
```

Frontend (http://localhost:5173):
```
cd frontend
npm run dev
```

Open http://localhost:5173/login in the browser.

In development, the Vite dev server forwards every `/api` request to the backend on port 5000 (see `frontend/vite.config.ts`), so no CORS setup is needed. The frontend uses `/api` by default; it can be changed with `VITE_API_URL`.

## API

All `/api/notes` routes need the header `Authorization: Bearer <token>`. Errors return `{ "message": "..." }`.

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | Server and database status |
| POST | `/api/auth/signup` | Create an account `{ name, email, password }`, returns `{ user, token }` |
| POST | `/api/auth/login` | Log in `{ email, password }`, returns `{ user, token }` |
| POST | `/api/auth/logout` | Log out (needs the token); old tokens stop working |
| POST | `/api/notes` | Create a note `{ title, content }` |
| GET | `/api/notes` | List the user's notes, newest updated first |
| PUT | `/api/notes/:id` | Update a note `{ title, content }` |
| DELETE | `/api/notes/:id` | Delete a note |

Rules: title 1-255 characters, content up to 50,000 characters, a note that is missing or belongs to another user returns 404.
Signup and login are limited to 20 requests per 15 minutes, logout to 30, and the notes routes to 300 per user.

## Tests and coverage

Run each block from the repository root.

Backend (Mocha, Chai, Sinon; no real database is used):
```
cd backend
npm test
npm run test:coverage
```

Frontend (Jest, React Testing Library; no real network is used):
```
cd frontend
npm test
npm run test:coverage
```

Each `test:coverage` command writes `coverage/lcov.info` in its folder. SonarQube reads both files.

## SonarQube

1. Start SonarQube with Docker (first time):
   ```
   docker run -d --name sonarqube -p 9000:9000 sonarqube:community
   ```
   Later, start it again with `docker start sonarqube` and stop it with `docker stop sonarqube`.
2. Open http://localhost:9000, log in with `admin` / `admin` and set a new password.
3. Create a local project with the key `cohort-10-mern-18236-shifa`, choose "Locally" and generate a token.
4. Run both test coverage commands (see above), then run the scan from the repository root in PowerShell:
   ```
   $env:SONAR_HOST_URL = "http://localhost:9000"
   $env:SONAR_TOKEN = "<your-token>"
   npx --yes @sonar/scan
   ```
   The token is only kept in this terminal session. Never write it in a file or commit it.

The settings are in `sonar-project.properties`. The project uses SonarQube's built-in "Sonar way" quality profile for JavaScript and TypeScript, which contains the recommended rules for bugs, vulnerabilities, security hotspots and code smells. Rules can be changed in SonarQube under Quality Profiles (copy "Sonar way", then turn rules on or off).

## Git workflow

- Work happens on a fork of the original repository.
- Every feature has its own branch (for example `feature/backend/notes-api` or `feature/frontend/note-editor`).
- Each branch is opened as a pull request to `main` of the original repository and reviewed by CodeRabbit and the mentor before it is merged.
- Commit messages follow the Conventional Commits style (`feat:`, `fix:`, `test:`, `chore:`).
