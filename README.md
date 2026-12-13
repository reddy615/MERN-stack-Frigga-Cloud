# DevTrack – Developer Task & Issue Management Platform

DevTrack is a full-stack MERN application for organizing developer work into
projects and tasks. It includes authenticated user access, project and task
CRUD, dashboard statistics, responsive React pages, backend security controls,
and automated backend/frontend tests.

## Problem Statement

Development teams need a simple, focused workspace to:

- Create and organize projects.
- Track tasks, statuses, priorities, and due dates.
- Keep project and task data isolated by authenticated user.
- View a quick summary of project and task workload.

DevTrack provides this initial Phase 2-4 backend and Phase 3 frontend
foundation without implementing authentication providers, project/task
collaboration, or dashboard-level task management beyond the documented
features.

## Key Features

- User registration and login with bcrypt password hashing.
- JWT authentication and protected API routes.
- Authenticated project CRUD with search and status filtering.
- Authenticated task CRUD under owned projects.
- Task search, status filtering, and priority filtering.
- Dashboard statistics for projects, task statuses, priorities, and deadlines.
- Responsive React pages for authentication, dashboard, projects, and tasks.
- Loading, empty, error, retry, and success states.
- Accessible form labels, dialogs, keyboard handling, and focus restoration.
- MongoDB transactions for project deletion and associated task deletion.
- Helmet security headers and a 10 KB JSON request body limit.
- Automated backend tests with Node's test runner and Supertest.
- Automated frontend tests with Vitest and React Testing Library.

## Technology Stack

### Frontend

- React 19
- Vite 8
- React Router 7
- Tailwind CSS 4
- Axios
- Recharts
- Vitest
- React Testing Library
- `@testing-library/user-event`
- jsdom

### Backend

- Node.js with ES modules
- Express 5
- Mongoose 9
- MongoDB
- bcrypt
- jsonwebtoken
- dotenv
- cors
- Helmet
- Supertest
- Node.js built-in test runner

## Application Architecture

```mermaid
flowchart LR
    A[React frontend] -->|Axios REST requests| B[Express REST API]
    B --> C[Authentication middleware]
    C --> D[Controllers]
    D --> E[Token and API services]
    D --> F[Mongoose models]
    E --> F
    F --> G[(MongoDB)]

    subgraph Frontend
        A
    end

    subgraph Backend
        B
        C
        D
        E
        F
    end
```

The frontend uses the authenticated Axios client for API calls. Express routes
apply authentication middleware before project, task, and dashboard
controllers. Controllers use Mongoose models for MongoDB access. JWT creation
and verification are isolated in `server/src/services/tokenService.js`.

## Project Folder Structure

```text
devtrack/
├── client/
│   ├── .env.example
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── components/
│       │   ├── dashboard/
│       │   ├── projects/
│       │   └── tasks/
│       ├── context/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       ├── services/
│       ├── test/
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
├── server/
│   ├── package.json
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── app.js
│   │   └── server.js
│   └── test/
│       ├── setup.js
│       ├── helpers.js
│       └── backend.test.js
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

The repository is not a monorepo package manager. The root scripts invoke the
independent `client` and `server` npm projects.

## Backend API Documentation

All API paths are relative to the configured backend base URL, normally
`http://localhost:5000/api`.

### Health

| Method | Endpoint | Auth | Purpose |
|---|---|---:|---|
| GET | `/api/health` | No | Returns API health status |

Response:

```json
{
  "status": "ok",
  "service": "DevTrack API"
}
```

### Authentication

| Method | Endpoint | Auth | Purpose |
|---|---|---:|---|
| POST | `/api/auth/register` | No | Register a user |
| POST | `/api/auth/login` | No | Login and receive a JWT |
| GET | `/api/auth/me` | Bearer JWT | Return the current safe user object |

Registration body:

```json
{
  "name": "Example User",
  "email": "user@example.com",
  "password": "minimum-8-characters"
}
```

Registration:

- Requires name, email, and password.
- Normalizes email to lowercase and trims it.
- Rejects duplicate email addresses with `409`.
- Ignores any requested admin role and creates a `user`.
- Returns `{ "user": ... }` without a password.

Login body:

```json
{
  "email": "user@example.com",
  "password": "minimum-8-characters"
}
```

Login returns:

```json
{
  "token": "<jwt>",
  "user": {
    "_id": "<user-id>",
    "name": "Example User",
    "email": "user@example.com",
    "role": "user"
  }
}
```

Incorrect email or password returns the generic `401` error
`Invalid email or password`.

### Projects

All project routes require `Authorization: Bearer <jwt>`.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/projects` | Create an owned project |
| GET | `/api/projects` | List owned projects |
| GET | `/api/projects/:id` | Get one owned project |
| PUT | `/api/projects/:id` | Update one owned project |
| DELETE | `/api/projects/:id` | Delete one owned project and associated tasks |

Create/update body:

```json
{
  "name": "Project name",
  "description": "Optional description",
  "status": "active"
}
```

Allowed project statuses:

- `active`
- `completed`
- `archived`

List query parameters:

- `search`: searches name and description.
- `status`: filters by project status.

The API response structures are:

```json
{ "project": { ... } }
```

```json
{ "projects": [{ ... }] }
```

```json
{ "message": "Project deleted successfully" }
```

The owner is always taken from the authenticated user. Client-supplied owner
IDs are ignored.

### Tasks

All task routes require authentication.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/projects/:projectId/tasks` | Create a task in an owned project |
| GET | `/api/projects/:projectId/tasks` | List tasks in an owned project |
| GET | `/api/tasks/:id` | Get one accessible task |
| PUT | `/api/tasks/:id` | Update one accessible task |
| DELETE | `/api/tasks/:id` | Delete one accessible task |

Create/update body:

```json
{
  "title": "Task title",
  "description": "Optional description",
  "status": "todo",
  "priority": "medium",
  "dueDate": "2030-01-01"
}
```

Allowed task statuses:

- `todo`
- `in-progress`
- `completed`

Allowed priorities:

- `low`
- `medium`
- `high`

Task-list query parameters:

- `search`: searches title and description.
- `status`: filters by task status.
- `priority`: filters by task priority.

Task responses use:

```json
{ "task": { ... } }
```

```json
{ "tasks": [{ ... }] }
```

```json
{ "message": "Task deleted successfully" }
```

Project and owner fields supplied in task request bodies are ignored. Task
updates cannot move a task to another project.

### Dashboard

| Method | Endpoint | Auth | Purpose |
|---|---|---:|---|
| GET | `/api/dashboard/stats` | Bearer JWT | Return authenticated-user statistics |

Response:

```json
{
  "stats": {
    "projects": {
      "totalProjects": 0,
      "activeProjects": 0,
      "completedProjects": 0,
      "archivedProjects": 0
    },
    "tasks": {
      "totalTasks": 0,
      "todoTasks": 0,
      "inProgressTasks": 0,
      "completedTasks": 0,
      "lowPriorityTasks": 0,
      "mediumPriorityTasks": 0,
      "highPriorityTasks": 0,
      "overdueTasks": 0,
      "dueSoonTasks": 0
    }
  }
}
```

Overdue tasks have a due date earlier than the current time and are not
completed. Due-soon tasks have a due date from now through the next seven days
and are not completed.

## Database Models and Relationships

### User

Fields:

- `name`: required, trimmed string.
- `email`: required, unique, lowercase, trimmed string.
- `password`: required string, excluded from normal queries.
- `role`: `user` or `admin`, default `user`.
- Mongoose timestamps.

Passwords are hashed with bcrypt before save. The model provides
`comparePassword()` for login.

### Project

Fields:

- `name`: required, trimmed string.
- `description`: optional, trimmed string.
- `owner`: required `User` ObjectId reference.
- `status`: `active`, `completed`, or `archived`; default `active`.
- Mongoose timestamps.

### Task

Fields:

- `title`: required, trimmed string.
- `description`: optional, trimmed string.
- `project`: required `Project` ObjectId reference.
- `owner`: required `User` ObjectId reference.
- `status`: `todo`, `in-progress`, or `completed`; default `todo`.
- `priority`: `low`, `medium`, or `high`; default `medium`.
- `dueDate`: optional date.
- Mongoose timestamps.

Relationships:

```text
User 1 ─── many Projects
User 1 ─── many Tasks
Project 1 ─── many Tasks
```

The Task model includes compound indexes for project/owner/status and
project/owner/createdAt.

## Authentication and Authorization

- JWTs are signed with `JWT_SECRET`.
- JWT lifetime is read from `JWT_EXPIRES_IN`.
- Protected routes require `Authorization: Bearer <jwt>`.
- Authentication middleware verifies the JWT and loads the current User.
- Missing, malformed, invalid, and expired tokens receive `401`.
- Project queries include the authenticated owner.
- Task access verifies task owner and associated project owner.
- Cross-user project/task access returns `404`.
- Registration cannot assign `admin`.
- Password hashes are excluded from normal queries and serialized responses.

## Input Validation and Error Handling

- Registration validates name, email, password type, and password length.
- Login validates email/password types and normalizes email.
- Project creation requires a non-empty name.
- Project updates reject empty updates and invalid status values.
- Task creation requires a non-empty title.
- Task updates reject empty updates, invalid status/priority, and invalid dates.
- MongoDB ObjectIds are validated before queries.
- Duplicate email registration returns `409`.
- Validation errors return `400`.
- Missing resources return `404`.
- Authentication failures return `401`.
- Unexpected server errors return a generic `500` response without stack traces.
- A centralized Express error handler produces JSON errors.
- JSON request bodies are limited to 10 KB.

## Security Implementations

- bcrypt password hashing with 12 salt rounds.
- Password field uses `select: false`.
- JWT secret and expiration are environment-driven.
- Bearer-token authentication.
- Owner-scoped project/task queries.
- Generic login failure response.
- Helmet security headers.
- CORS restricted to `CLIENT_ORIGIN`.
- JSON body size limit.
- MongoDB URI and JWT secrets remain in ignored environment files.
- Transactional project deletion on replica-set-capable MongoDB.
- Test database validation prevents test execution from falling back to the
  development database.

## Frontend Pages and Functionality

### Public Pages

- `/login`: login form, validation, password visibility, API error display.
- `/register`: registration form, password confirmation, validation.

### Protected Pages

- `/dashboard`: live statistics, charts, loading, empty, error, retry, and
  overdue warning.
- `/projects`: project list, create/edit/delete dialogs, search, status filter,
  loading, empty, and error states.
- `/tasks`: project selector, task list, create/edit/delete dialogs, search,
  status/priority filters, loading, empty, and error states.

The application uses:

- `AuthProvider` for current user, auth status, loading, login, registration,
  and logout.
- `ProtectedRoute` for authenticated routes.
- `PublicOnlyRoute` for login/registration.
- `MainLayout` with desktop sidebar/mobile navigation.
- Axios request interceptor for Bearer tokens.
- Axios response handling for authentication failures.

## Installation and Setup

Requirements:

- Node.js 20.19 or newer.
- npm.
- MongoDB for API/database-backed features.
- A dedicated MongoDB test database for backend tests.

From the repository root:

```bash
npm run install:all
```

Create a local root `.env`:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Replace safe placeholders with your own local or test configuration. Never
commit `.env` or place real credentials in `.env.example`.

## Environment Variables

Root `.env` variables:

| Variable | Safe example | Purpose |
|---|---|---|
| `PORT` | `5000` | Express server port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/devtrack` | Development database URI |
| `TEST_MONGO_URI` | `mongodb://127.0.0.1:27017/devtrack_test` | Dedicated test database URI |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed frontend CORS origin |
| `JWT_SECRET` | `replace-with-a-strong-random-secret` | JWT signing secret |
| `JWT_EXPIRES_IN` | `1h` | JWT lifetime |

Frontend `client/.env.example`:

| Variable | Safe example | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` | Frontend API base URL |

The backend loads the root `.env` using an ES-module-relative path, so it is
not dependent on the terminal working directory.

## Running the Application

Run frontend and backend in separate terminals from the repository root:

```bash
npm run dev:client
npm run dev:server
```

Frontend:

- `http://localhost:5173`

Backend:

- `http://localhost:5000`
- Health: `http://localhost:5000/api/health`

Production-style frontend build:

```bash
npm run build:client
```

Production-style backend start:

```bash
npm run start:server
```

Frontend preview:

```bash
npm --prefix client run preview
```

## Automated Backend Tests

The backend tests use:

- Node.js built-in `node:test`.
- Supertest.
- A dedicated MongoDB test database.

Run:

```bash
npm --prefix server test
```

Watch mode:

```bash
npm --prefix server run test:watch
```

The test setup:

- Requires `TEST_MONGO_URI`.
- Rejects a database name without `test`.
- Refuses to use the same URI as `MONGO_URI`.
- Drops only the dedicated test database after tests.
- Runs tests serially.

Backend test coverage includes:

- Registration, duplicate email, invalid email, required fields, password length,
  password hashing, role restriction.
- Login, wrong password, unknown email, password response exclusion.
- Valid, invalid, expired, and missing JWTs.
- Project CRUD, search, filtering, validation, and ownership isolation.
- Task CRUD, search, status/priority filtering, validation, and ownership
  isolation.
- Dashboard empty-state, counts, deadlines, and user isolation.
- Transactional project deletion and rollback on task deletion failure.

Verified backend test result from the last execution:

- 25 tests passed.
- 0 failed.
- 0 skipped.

## Automated Frontend Tests

The frontend tests use:

- Vitest.
- React Testing Library.
- `@testing-library/user-event`.
- jsdom.

API calls are mocked, so the suite does not require a live backend.

Run:

```bash
npm --prefix client test
```

Watch mode:

```bash
npm --prefix client run test:watch
```

Frontend test coverage includes:

- Login and registration rendering and validation.
- Successful/failed login and successful registration.
- Protected/public-only route behavior.
- Invalid stored-token handling.
- Dashboard loading, statistics, empty, error, and retry states.
- Project list/create/edit/delete/search/filter/error behavior.
- Task list/create/edit/delete/search/status/priority/error behavior.
- No-project and no-task states.

Verified frontend test result from the last execution:

- 22 tests passed.
- 0 failed.
- 0 skipped.

## Testing Coverage and Results

| Suite | Framework | Tests | Result |
|---|---|---:|---|
| Backend | Node `node:test` + Supertest | 25 | 25 passed |
| Frontend | Vitest + Testing Library | 22 | 22 passed |

The frontend production build was also verified:

- 709 modules transformed.
- Build completed successfully.

These counts reflect the actual test executions performed during this
development phase.

## Known Limitations

- No collaboration or team-membership features.
- No task comments, attachments, labels, or assignees.
- No user account recovery or email verification.
- No refresh-token rotation.
- No pagination for project/task lists.
- No committed browser automation suite.
- Responsive behavior was browser-verified during development, but unit tests
  do not prove visual layout across every viewport.
- Project deletion transactions require a replica-set-capable MongoDB
  deployment. The existing Atlas test/development topology supports this.
- The test setup uses a live dedicated MongoDB database rather than an
  ephemeral MongoDB memory server.
- Screenshots and a public demo link are not yet committed.

## Future Improvements

- Add pagination and server-side sorting.
- Add project/task collaboration and role-based team permissions.
- Add refresh tokens and stronger session revocation.
- Add account recovery and email verification.
- Add task comments, attachments, labels, and assignees.
- Add dashboard date-range filters and more chart detail.
- Add Playwright end-to-end tests for real browser workflows.
- Add CI/CD to run backend/frontend tests and builds.
- Add API rate limiting and request tracing.
- Add an OpenAPI specification.

## AI-Assisted Development Experience – Code0

The exact Code0 conversation records, screenshots, and prompt transcripts
were not available in the inspected workspace. The categories below are
evidence placeholders and must be completed using your actual Code0 history
before final submission. No Code0 activity is claimed as verified here.

### 1. MERN Project Architecture and Initial Scaffolding

- **Development task:** Create a clean React/Vite frontend and Express/Mongoose
  backend structure.
- **How Code0 assisted:** [PLACEHOLDER — exact Code0 history is unavailable.
  Add the actual Code0 prompts/responses or activity evidence that confirm
  which setup tasks Code0 assisted with.]
- **What I personally reviewed or verified:** [PLACEHOLDER — add exact
  Code0 history/verification evidence.] Verify folder structure, npm scripts,
  frontend build, backend startup, and environment safety.
- **Final outcome:** Independent `client` and `server` projects with ES-module
  structure and documented setup.

### 2. Backend Authentication and JWT Implementation

- **Development task:** Add registration, login, JWT generation, and protected
  authentication routes.
- **How Code0 assisted:** [PLACEHOLDER — exact Code0 history is unavailable.
  Add the actual Code0 evidence for authentication/JWT assistance.]
- **What I personally reviewed or verified:** [PLACEHOLDER — add exact
  Code0 history/verification evidence.] Verify password hashing, generic login
  errors, invalid/expired JWT handling, and protected-route behavior.
- **Final outcome:** Authentication APIs and reusable authentication middleware
  are implemented.

### 3. Projects and Tasks REST API Implementation

- **Development task:** Implement project/task models, ownership checks,
  CRUD APIs, search/filtering, validation, and project deletion cascade.
- **How Code0 assisted:** [PLACEHOLDER — exact Code0 history is unavailable.
  Add the actual Code0 evidence for Projects/Tasks API assistance.]
- **What I personally reviewed or verified:** [PLACEHOLDER — add exact
  Code0 history/verification evidence.] Verify cross-user isolation, request
  body ownership manipulation, task filters, and deletion rollback behavior.
- **Final outcome:** Authenticated Projects and Tasks APIs are implemented.

### 4. React Frontend and Dashboard Development

- **Development task:** Build authentication pages, dashboard, projects UI,
  tasks UI, routing, and responsive navigation.
- **How Code0 assisted:** [PLACEHOLDER — exact Code0 history is unavailable.
  Add the actual Code0 evidence for React/dashboard/UI assistance.]
- **What I personally reviewed or verified:** [PLACEHOLDER — add exact
  Code0 history/verification evidence.] Verify registration/login flows,
  protected-route redirects, project/task workflows, dashboard statistics,
  responsive behavior, and logout.
- **Final outcome:** Complete frontend management experience for authentication,
  dashboard, projects, and tasks.

### 5. Security Improvements and Automated Testing

- **Development task:** Improve backend security and add automated test suites.
- **How Code0 assisted:** [PLACEHOLDER — exact Code0 history is unavailable.
  Add the actual Code0 evidence for security/testing assistance.]
- **What I personally reviewed or verified:** [PLACEHOLDER — add exact
  Code0 history/verification evidence.] Verify test database isolation,
  test counts, production build, dependency audit, and no secret exposure.
- **Final outcome:** 25 backend tests and 22 frontend tests are committed in the
  workspace, and the frontend production build completes successfully.

## Screenshots and Demo

The repository currently contains no committed application screenshots or
demo link. Add your own evidence using relative paths.

### Application Screenshots

| Page | Placeholder |
|---|---|
| Login page | `docs/screenshots/login-page.png` |
| Registration page | `docs/screenshots/registration-page.png` |
| Dashboard | `docs/screenshots/dashboard-page.png` |
| Projects page | `docs/screenshots/projects-page.png` |
| Tasks page | `docs/screenshots/tasks-page.png` |

Example Markdown:

```markdown
![DevTrack Dashboard](docs/screenshots/dashboard-page.png)
```

### Code0 Development Activity Screenshots

| Evidence | Placeholder |
|---|---|
| Code0 architecture/scaffolding activity | `docs/screenshots/code0-project-setup.png` |
| Code0 backend/API activity | `docs/screenshots/code0-backend-development.png` |
| Code0 frontend/dashboard activity | `docs/screenshots/code0-frontend-development.png` |
| Code0 testing/security activity | `docs/screenshots/code0-testing-security.png` |

### Demo

Application demo link:

```text
[PLACEHOLDER — add your public demo URL]
```

Do not add a demo URL until it is publicly available and verified.
