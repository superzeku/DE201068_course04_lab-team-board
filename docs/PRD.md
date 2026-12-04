# PRD: TeamBoard (v1)

## 1. Goal
TeamBoard is a lightweight Kanban task board for small project teams (4–5 members) to create, assign, track, and complete tasks across three columns (`To do`, `Doing`, `Done`) without account setup overhead.

## 2. Users & Roles
- **Team Member (default user, no login required in v1):** Can view the board, create tasks, edit task details, move tasks between columns, and delete tasks.

## 3. User Stories & Acceptance Criteria

### US-01 (Must) – Manage tasks (Create, Read, Edit, Delete)
As a team member, I want to create, view, edit, and delete tasks so that the board reflects our team's current work.

**Acceptance criteria:**
- **AC1:** Given I am on the board page, when I submit a valid title (1–80 characters), then the new task appears in the `To do` column and `GET /api/tasks` returns it with HTTP 200 after a page reload.
- **AC2:** Given a task exists on the board, when I edit its title and save, then the updated title is displayed immediately and persists after a page reload.
- **AC3:** Given a task exists on the board, when I click Delete and confirm, then it is removed from the board and `GET /api/tasks/:id` returns HTTP 404.
- **AC4:** Given the board has 50 tasks in the database, when I open the board page on `localhost`, then all 50 tasks render in under 1 second.

### US-02 (Must) – Move tasks across Kanban columns
As a team member, I want to move a task between `To do`, `Doing`, and `Done` so that teammates know the current status of each item.

**Acceptance criteria:**
- **AC1:** Given a task is in `To do`, when I click the move-right control (`→`), then its `status` updates to `doing` via `PUT /api/tasks/:id` and the card appears in the `Doing` column.
- **AC2:** Given a task is in `To do`, when I view the card, then the move-left control (`←`) is disabled; given a task is in `Done`, the move-right control (`→`) is disabled.
- **AC3:** Given I moved a task from `Doing` to `Done`, when I reload the page, then the task remains in the `Done` column.

### US-03 (Must) – Validate task input
As a team member, I want clear validation errors when submitting invalid task data so that blank or malformed tasks are never saved.

**Acceptance criteria:**
- **AC1:** Given the task title is empty or whitespace-only, when I submit the create or edit form, then I see `"Title is required"` on the page and no `POST`/`PUT` request is sent.
- **AC2:** Given a client sends `POST /api/tasks` or `PUT /api/tasks/:id` with `{ "title": "" }` or a title longer than 80 characters, then the server responds with HTTP 400 and JSON `{ "error": "<message>" }`.
- **AC3:** Given a client sends `PUT /api/tasks/:id` with an invalid status (not `todo`, `doing`, or `done`), then the server responds with HTTP 400 and JSON `{ "error": "<message>" }`.

### US-04 (Must) – Persist tasks in the database
As a team member, I want all tasks to be stored in a backend database so that my teammates and I see the same data across browsers and server restarts.

**Acceptance criteria:**
- **AC1:** Given I create or update a task, when the backend server is restarted, then `GET /api/tasks` still returns the saved task with the same `id`, `title`, `status`, and `assignee`.
- **AC2:** Given I request `GET /api/tasks/999999` (non-existent ID), then the server responds with HTTP 404 and `{ "error": "Task not found" }`.

### US-05 (Must) – Assign an optional owner to a task
As a team member, I want to optionally specify an assignee name when creating or editing a task so that everyone knows who owns it.

**Acceptance criteria:**
- **AC1:** Given I enter title `"Setup Prisma"` and assignee `"Lan"`, when I submit the form, then the task card displays `"Lan"` and `GET /api/tasks` returns `"assignee": "Lan"`.
- **AC2:** Given I leave the assignee field blank when creating a task, when I submit, then the task is created with `assignee: null` and displays `"Unassigned"`.

### US-06 (Should) – Filter tasks by search or assignee
As a team member, I want to filter tasks by title keyword or assignee so that I can quickly find my own tasks on a busy board.

**Acceptance criteria:**
- **AC1:** Given there are 3 tasks in the database, when I type `"API"` in the search box, then only tasks whose title contains `"API"` (case-insensitive) are shown.
- **AC2:** Given tasks are assigned to different members, when I select an assignee filter, then only matching tasks remain visible.

### US-07 (Could) – Display task count per column
As a team member, I want to see the number of tasks in each column header so that I can spot bottlenecks in `Doing` at a glance.

**Acceptance criteria:**
- **AC1:** Given `Doing` has 3 tasks, when I view the board, then the `Doing` header shows `(3)`.

### US-08 (Could) – Clear completed tasks
As a team member, I want to clear all tasks in the `Done` column with one action so that finished work does not clutter the board.

**Acceptance criteria:**
- **AC1:** Given there are tasks in `Done`, when I click `Clear Done`, then `DELETE /api/tasks/done` removes all `done` tasks, returns `{ deletedCount }`, and leaves `todo` and `doing` tasks untouched.
- **AC2:** Given `Done` has no tasks, when I view the `Done` column, then the `Clear Done` button is disabled.

### US-09 (Must – Sprint 2) – Set task priority and filter by priority
As a team member, I want to assign a priority (`low`, `medium`, `high`) to each task and filter the board by priority so that our team focuses on urgent work first.

**Acceptance criteria:**
- **AC1:** Given I create a task without specifying a priority, then its `priority` defaults to `medium`; given I select `High` (or edit a task's priority to `Low`), then the saved priority persists across reloads and renders a priority badge on the task card.
- **AC2:** Given a client sends `POST /api/tasks` or `PUT /api/tasks/:id` with an invalid priority (not `low`, `medium`, or `high`), then the server responds with HTTP 400 and JSON `{ "error": "<message>" }`.
- **AC3:** Given tasks exist with different priorities, when I select `High` in the Priority filter (or request `GET /api/tasks?priority=high`), then only high-priority tasks are returned; an empty `priority` query parameter means no filter.

## 4. Data Model
### `Task`
| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | Int | Primary key, auto-increment | Unique task identifier |
| `title` | String | Required, 1–80 chars | Short task summary |
| `status` | String | Enum: `todo` \| `doing` \| `done`, default `todo` | Kanban column |
| `priority` | String | Enum: `low` \| `medium` \| `high`, default `medium` | Task urgency level |
| `assignee` | String? | Optional, max 40 chars, nullable | Name of owner |
| `createdAt` | DateTime | Default `now()` | Creation timestamp |
| `updatedAt` | DateTime | Auto-updated | Last modification timestamp |

## 5. Out of Scope (Won't for v1)
- User authentication / login / role-based permissions (Session 7 at the earliest)
- Real-time WebSocket sync across browsers
- Email, Slack, or push notifications
- File attachments, comments, or activity logs
- Drag-and-drop (button-based column movement is sufficient for v1)
- Native mobile app

## 6. Constraints
- **Stack:** React + Vite + TypeScript (`client/`), Node.js + Express + TypeScript (`server/`), Prisma ORM + SQLite locally (`server/prisma/dev.db`), `zod` validation, npm workspaces.
- **Timeline:** 7 weeks part-time; v1 scaffold implements `US-01` (with `US-02`..`US-05` fields/validation supported in the schema and UI).

## 7. Open Questions
- Should completed tasks in `Done` be archived automatically after N days? (Deferred)
- Should `assignee` later become a foreign key to a `User` table when auth is added in Session 7? (Yes, planned for later)
