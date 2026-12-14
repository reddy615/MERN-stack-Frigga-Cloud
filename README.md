# DevTrack – Developer Task & Issue Management Platform

DevTrack is a full-stack MERN application for organizing development work.
It provides authenticated project management, task tracking, dashboard
analytics, and responsive React interfaces.

- **GitHub Repository:** [reddy615/MERN-stack-Frigga-Cloud](https://github.com/reddy615/MERN-stack-Frigga-Cloud)
- **Live Demo:** [https://mern-stack-frigga-cloud.onrender.com](https://mern-stack-frigga-cloud.onrender.com)

The application is deployed on Render.

## 1. Project Overview

DevTrack helps a signed-in user:

- Create and manage projects.
- Create, update, search, filter, and delete tasks.
- Track task statuses, priorities, and due dates.
- Monitor project and task statistics through a dashboard.
- Keep project/task data isolated to the authenticated user.

The repository contains independent frontend and backend npm projects.

## 2. Problem Statement

Development work can become difficult to organize when projects and tasks are
tracked across disconnected tools. DevTrack provides one authenticated
workspace for project organization, task progress, deadlines, and workload
overview.

## 3. Features and Functionality

### Authentication

- User registration and login.
- bcrypt password hashing.
- JWT bearer-token authentication.
- Authenticated user retrieval through `/api/auth/me`.
- Protected frontend routes.
- Public-only login and registration routes.
- Logout with local token removal.

### Project Management

- Create projects.
- List projects belonging to the authenticated user.
- Get, update, and delete an owned project.
- Search project name and description.
- Filter projects by status.
- Prevent project ownership changes through request bodies.

### Task Management

- Create tasks inside an owned project.
- List tasks for a selected project.
- Get, update, and delete accessible tasks.
- Search task title and description.
- Filter by status and priority.
- Track due dates.
- Prevent task ownership or project reassignment through request bodies.

### Dashboard

- Project totals by status.
- Task totals by status.
- Task totals by priority.
- Overdue task count.
- Tasks due within the next seven days.
- Task status, task priority, and project status charts.
- Loading, empty, error, and retry states.

### Additional Features

- Responsive desktop, tablet, and mobile layouts.
- Accessible form labels and dialogs.
- Dialog Escape handling and focus restoration.
- Centralized backend error handling.
- Helmet security headers.
- JSON request body size limit.
- MongoDB transaction-based project deletion.

## 4. Technologies Used

| Category | Technologies |
|---|---|
| Frontend | React 19, Vite 8, React Router 7 |
| Styling | Tailwind CSS 4 |
| API client | Axios |
| Charts | Recharts |
| Backend | Node.js ES modules, Express 5 |
| Database | MongoDB, Mongoose 9 |
| Authentication | JWT, bcrypt |
| Security | Helmet, CORS, environment variables |
| Backend tests | Node.js `node:test`, Supertest |
| Frontend tests | Vitest, React Testing Library, user-event, jsdom |
| Version control | Git, GitHub |

## 5. Application Architecture

```mermaid
flowchart LR
    frontend["React frontend"] -->|"Axios REST requests"| api["Express REST API"]
    api --> auth["Authentication middleware"]
    auth --> controllers["Controllers"]
    controllers --> services["Token and API services"]
    controllers --> models["Mongoose models"]
    services --> models
    models --> mongo[("MongoDB")]

    subgraph frontend_group["Frontend"]
        frontend
    end

    subgraph backend_group["Backend"]
        api
        auth
        controllers
        services
        models
    end
```

### Backend Architecture

- `server/src/models/`: Mongoose schemas.
- `server/src/controllers/`: Request and business logic.
- `server/src/routes/`: Express route definitions.
- `server/src/middleware/`: Authentication and error handling.
- `server/src/services/`: JWT creation and verification.
- `server/src/config/`: MongoDB connection.

### Frontend Architecture

- `client/src/pages/`: Route-level screens.
- `client/src/components/`: Reusable UI and domain components.
- `client/src/context/`: Authentication context.
- `client/src/hooks/`: Reusable hooks.
- `client/src/services/`: Axios API client and API helpers.
- `client/src/test/`: Vitest/Testing Library tests.

## 6. Project Structure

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
│       ├── screenshots/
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

The root package is a command wrapper for the independent frontend and backend
npm projects.

## 7. API Endpoints

All endpoints are relative to the backend API base URL, normally
`http://localhost:5000/api`.

### Health

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/health` | Not required | Return API health status |

Response:

```json
{
  "status": "ok",
  "service": "DevTrack API"
}
```

### Authentication

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Not required | Register a user |
| POST | `/api/auth/login` | Not required | Login and return a JWT |
| GET | `/api/auth/me` | Bearer JWT | Return current safe user |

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
- Trims and lowercases email.
- Rejects duplicate email with `409`.
- Ignores a requested `admin` role and creates `user`.
- Returns a safe user object without password.

Login body:

```json
{
  "email": "user@example.com",
  "password": "minimum-8-characters"
}
```

Login response:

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

Incorrect email/password returns the generic `401` error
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

Allowed statuses:

- `active`
- `completed`
- `archived`

List query parameters:

- `search`: searches project name and description.
- `status`: filters by project status.

Response shapes:

```json
{ "project": { ... } }
```

```json
{ "projects": [{ ... }] }
```

```json
{ "message": "Project deleted successfully" }
```

The owner comes from the authenticated user. A client-supplied owner is ignored.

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

Allowed statuses:

- `todo`
- `in-progress`
- `completed`

Allowed priorities:

- `low`
- `medium`
- `high`

Task-list query parameters:

- `search`: searches task title and description.
- `status`: filters task status.
- `priority`: filters task priority.

Response shapes:

```json
{ "task": { ... } }
```

```json
{ "tasks": [{ ... }] }
```

```json
{ "message": "Task deleted successfully" }
```

Task owner/project fields supplied in request bodies are ignored. Task updates
cannot move a task to another project.

### Dashboard

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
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
completed. Due-soon tasks have a due date from now through seven days and are
not completed.

## 8. Database Models and Relationships

### User

- `name`: required, trimmed string.
- `email`: required, unique, lowercase, trimmed string.
- `password`: required string, excluded from normal queries.
- `role`: `user` or `admin`, default `user`.
- Mongoose timestamps.

The password is hashed with bcrypt before save. `comparePassword()` verifies
login passwords.

### Project

- `name`: required, trimmed string.
- `description`: optional, trimmed string.
- `owner`: required `User` ObjectId reference.
- `status`: `active`, `completed`, or `archived`; default `active`.
- Mongoose timestamps.

### Task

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

## 9. Authentication and Authorization

- JWTs are signed with `JWT_SECRET`.
- JWT lifetime comes from `JWT_EXPIRES_IN`.
- Protected routes require `Authorization: Bearer <jwt>`.
- Authentication middleware verifies the JWT and loads the current User.
- Missing, malformed, invalid, and expired tokens return `401`.
- Project and task queries include authenticated ownership.
- Cross-user project/task access returns `404`.
- Registration cannot assign `admin`.
- Password hashes are excluded from normal queries and serialized responses.

## 10. Validation, Security and Error Handling

### Validation

- Registration validates name, email, password type, and minimum password length.
- Login validates email/password types and normalizes email.
- Projects require a non-empty name and valid status.
- Tasks require a non-empty title and valid status/priority/due date.
- MongoDB ObjectIds are validated before queries.
- Empty update bodies are rejected.

### Error Handling

- Duplicate email: `409`.
- Validation errors: `400`.
- Missing resources: `404`.
- Authentication failures: `401`.
- Unexpected server errors: generic `500`.
- The centralized error handler returns JSON and hides internal stack details.

### Security

- bcrypt password hashing.
- Password field uses `select: false`.
- JWT secret and expiration are environment-driven.
- Helmet security headers.
- CORS restricted to `CLIENT_ORIGIN`.
- 10 KB JSON request body limit.
- Owner-scoped project/task queries.
- Transactional project deletion and task cleanup.

## 11. Frontend Pages and Functionality

### Public Pages

- `/login`: login form, validation, password visibility, API errors.
- `/register`: registration form, password confirmation, validation.

### Protected Pages

- `/dashboard`: live statistics, charts, loading, empty, error, retry, and
  overdue warning.
- `/projects`: project CRUD, search, status filter, loading, empty, and error
  states.
- `/tasks`: project selector, task CRUD, search, status/priority filters,
  loading, empty, and error states.

The frontend uses:

- `AuthProvider` for current user, authentication status, loading, login,
  registration, and logout.
- `ProtectedRoute` and `PublicOnlyRoute`.
- `MainLayout` with desktop sidebar/mobile navigation.
- Axios Bearer-token request interceptor.
- Axios response handling for authentication failures.

## 12. Installation and Setup

### Prerequisites

- Node.js 20.19 or newer.
- npm.
- MongoDB for database-backed features.
- Git.

### Clone

```bash
git clone https://github.com/reddy615/MERN-stack-Frigga-Cloud.git
cd MERN-stack-Frigga-Cloud
```

### Install

From the repository root:

```bash
npm run install:all
```

This installs the independent frontend and backend dependencies.

### Configure Environment

Create the root `.env`:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Replace safe placeholders with your own local/test configuration. Never commit
the actual `.env` file or real credentials.

## 13. Environment Variables

Root `.env`:

| Variable | Safe example | Purpose |
|---|---|---|
| `PORT` | `5000` | Express server port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/devtrack` | Development database |
| `TEST_MONGO_URI` | `mongodb://127.0.0.1:27017/devtrack_test` | Dedicated test database |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed frontend origin |
| `JWT_SECRET` | `replace-with-a-strong-random-secret` | JWT signing secret |
| `JWT_EXPIRES_IN` | `1h` | JWT lifetime |

Frontend `client/.env.example`:

| Variable | Safe example | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` | Frontend API base URL |

The backend loads the root `.env` using an ES-module-relative path, so startup
does not depend on the terminal working directory.

## 14. Running the Application

Run frontend and backend in separate terminals:

```bash
npm run dev:client
npm run dev:server
```

Frontend:

- `http://localhost:5173`

Backend:

- `http://localhost:5000`
- Health: `http://localhost:5000/api/health`

Frontend production build:

```bash
npm run build:client
```

Backend production-style start:

```bash
npm run start:server
```

Frontend preview:

```bash
npm --prefix client run preview
```

### Deploying to Render

Update the existing Render Web Service in its dashboard; do not create a new
Blueprint or Web Service for this repository.

In **Settings**, leave **Root Directory** blank to use the repository root. Do
not set it to `server`; the build and start commands use the root `package.json`.

**Build Command**

```bash
npm run install:all && npm run build:client
```

**Start Command**

```bash
npm run start:server
```

The build command installs from the checked-in client and server lockfiles,
including client development dependencies because Vite is a build tool, builds
the React frontend, and verifies that `client/dist/index.html` and its bundled
assets exist. Build failure stops deployment before the server starts.

In the existing service's **Environment** settings, set `VITE_API_URL` to
`/api` so the production frontend calls the same-origin Express API. This
variable is read at build time. Ensure `MONGO_URI`, `JWT_SECRET`, and
`JWT_EXPIRES_IN` are also configured for the backend; the latter is required
by token creation (for example, `1h`). Preserve the existing secret values and
do not copy them into the repository.

Render supplies `PORT`. `CLIENT_ORIGIN` is optional when the frontend and API
are served from the same origin.

## 15. Testing

### Backend Tests

The backend suite uses Node's built-in `node:test` runner and Supertest.

```bash
npm --prefix server test
```

Watch mode:

```bash
npm --prefix server run test:watch
```

The test setup:

- Requires `TEST_MONGO_URI`.
- Requires a database name containing `test`.
- Refuses to use the same URI as `MONGO_URI`.
- Drops only the dedicated test database after tests.
- Runs tests serially.

Backend coverage includes:

- Registration, duplicate email, validation, password hashing, and role restriction.
- Login, wrong password, unknown email, JWT, and password response exclusion.
- Project CRUD, search/filtering, validation, and user isolation.
- Task CRUD, search/filtering, validation, and user isolation.
- Dashboard empty state, counts, deadline statistics, and user isolation.
- Successful project/task deletion transaction.
- Transaction rollback when task deletion fails.

### Frontend Tests

The frontend suite uses Vitest, React Testing Library, user-event, and jsdom.
API calls are mocked, so no live backend is required.

```bash
npm --prefix client test
```

Watch mode:

```bash
npm --prefix client run test:watch
```

Frontend coverage includes:

- Login and registration rendering and validation.
- Successful/failed login and successful registration.
- Protected/public-only route behavior.
- Invalid stored-token handling.
- Dashboard loading, statistics, empty, error, and retry states.
- Project create/edit/delete/search/filter/error behavior.
- Task create/edit/delete/search/status/priority/error behavior.
- No-project and no-task states.

### Testing and Build Results

The application was tested using automated frontend and backend test suites.

| Test / Build | Result | Status |
|---|---|---|
| Frontend Tests | 29 passed, 0 failed, 0 skipped | Passed |
| Backend Tests | 42 passed, 0 failed, 0 skipped | Passed |
| Production Build | 706 modules transformed | Passed |

**Total automated tests passed:** 71.

## 16. Screenshots and Demonstration

**Live Demo:** [Open DevTrack](https://mern-stack-frigga-cloud.onrender.com) (deployed on Render)

### Application Screenshots

Seven screenshots are stored under `client/src/screenshots/`. Four captures
without visible account details are embedded below. The logged-in dashboard
and project captures are not embedded because account details remain visible
in those files; the screenshot assets were not modified.

#### Login

![Login Page](client/src/screenshots/01-login.png)

#### Registration

![Registration Page](client/src/screenshots/02-register.png)

#### Dashboard

A dashboard screenshot exists, but is not embedded because visible account
details have not been redacted.

#### Projects

A projects-page screenshot exists, but is not embedded because visible account
details have not been redacted.

#### Tasks

![Tasks Page](client/src/screenshots/05-tasks.png)

#### Task Creation

No task-creation screenshot is available. The existing
`06-create-form.png` shows project creation, not task creation, and is not
embedded because visible account details have not been redacted.

#### Form Validation

![Validation and Error Handling](client/src/screenshots/07-validation.png)

## 17. AI Development Experience – Code0

Code0 helped with the three development activities below. No Code0
conversation logs or screenshots are included in this repository, so no such
evidence is claimed here.

### Activity 1: Project Setup and MERN Architecture

**Task given to Code0:** Assist with creating an independent React/Vite
frontend and Express/Mongoose backend structure.

**How Code0 helped:** Code0 assisted with organizing the frontend/backend
folders, initial configuration, package scripts, environment examples, and
project setup guidance.

**What I independently verified:** I checked the folder structure and the
root, client, and server package scripts against this repository. I also
verified the frontend build, backend startup, health endpoint, and environment
file safety.

**Outcome:** Independent frontend/backend projects with ES-module structure
and documented setup.

### Activity 2: Backend Development and API Implementation

**Task given to Code0:** Assist with implementing authentication, models,
project/task APIs, ownership checks, dashboard statistics, and database
operations.

**How Code0 helped:** Code0 assisted with JWT/authentication structure,
Mongoose model and controller organization, project/task route implementation,
ownership checks, dashboard aggregation logic, and database operation
handling.

**What I independently verified:** I checked JWT behavior, password hashing,
safe API responses, cross-user isolation, validation, dashboard scoping,
database operations, and project-deletion transaction behavior in the current
source.

**Outcome:** Authenticated project/task/dashboard APIs are implemented.

### Activity 3: Automated Testing and Documentation

**Task given to Code0:** Assist with adding backend/frontend test suites and
preparing project documentation.

**How Code0 helped:** Code0 assisted with test setup, test-case structure,
test cleanup, test command configuration, and README documentation.

**What I independently verified:** I re-ran the backend and frontend test
commands, confirmed the documented test counts, reviewed the API
documentation, checked the environment examples, and inspected the final
README.

**Outcome:** Automated backend/frontend test suites and project documentation
are present.

Code0 is the AI development tool described here. GitHub Copilot should not be
substituted for Code0 without separate evidence.

## 18. Known Limitations

- No project/task collaboration or team membership.
- No refresh-token rotation or account recovery.
- No task comments, attachments, labels, or assignees.
- No pagination or server-side sorting.
- No committed browser automation suite.
- Unit tests mock API responses and do not prove visual layout.
- Responsive behavior requires manual/browser verification across viewports.
- The test setup uses a live dedicated MongoDB database.
- Project deletion transactions require replica-set-capable MongoDB.

## 19. Future Improvements

- Add project/task collaboration and team permissions.
- Add task assignments, comments, attachments, and notifications.
- Add refresh tokens and account recovery.
- Add pagination and server-side sorting.
- Add Playwright end-to-end tests.
- Add CI/CD for tests and builds.
- Add API rate limiting and request tracing.
- Add OpenAPI documentation.
- Add committed deployment configuration and further deployment automation.

## 20. Conclusion

DevTrack demonstrates a full-stack MERN application with authentication,
owner-scoped project/task management, dashboard analytics, responsive React
interfaces, security controls, and automated backend/frontend tests.

I reviewed the README against the actual repository. Code0 conversation logs
or screenshots should be added only if they exist.
