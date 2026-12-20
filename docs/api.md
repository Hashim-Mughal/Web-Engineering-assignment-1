# REST API

Base path: `/api`. Requests and responses are JSON.

- **Login:** `POST /api/auth/login` sets an `HttpOnly` cookie named `csr_session` that lasts 2 hours. The browser sends it automatically.
- **CSRF:** login and `GET /api/auth/me` return a `csrfToken`. Every write after login must send it in the `X-CSRF-Token` header.
- **Errors:** always `{ "error": "message" }`. Validation errors also have `fields`, for example `{ "fields": { "location": "Location must be 3 to 80 characters." } }`.

## Endpoints

| Method | Path | Who | Purpose | Success | Errors |
| :--- | :--- | :--- | :--- | :--- | :--- |
| POST | `/auth/login` | anyone | Log in with `username`, `password` | 200 | 401, 422, 429 |
| GET | `/auth/me` | logged in | Current user and CSRF token | 200 | 401 |
| POST | `/auth/logout` | logged in | Clear the login cookie | 204 | 401, 403 |
| GET | `/reports` | student (own), staff (all) | List reports. Staff filters: `q`, `category`, `status`, `severity`, `waiting`, `sort` | 200 | 401, 422 |
| GET | `/reports/:trackingId` | owner, staff | One report | 200 | 401, 404, 422 |
| POST | `/reports` | student | Create a report | 201 | 401, 403, 422 |
| PUT | `/reports/:trackingId` | owner | Edit a New report | 200 | 401, 403, 404, 409, 422 |
| DELETE | `/reports/:trackingId` | owner | Withdraw a New report | 204 | 401, 403, 404, 409 |
| PATCH | `/reports/:trackingId/status` | staff | Change the status (allowed moves only) | 200 | 401, 403, 404, 409, 422 |
| POST | `/reports/:trackingId/notes` | staff | Add a staff note | 201 | 401, 403, 404, 422 |
| GET | `/notifications` | student | Own notifications and unread count | 200 | 401, 403 |
| PATCH | `/notifications/:id/read` | owner | Mark one as read | 204 | 401, 403, 404 |
| PATCH | `/notifications/read-all` | student | Mark all as read | 204 | 401, 403 |
| GET | `/users` | admin | List accounts (username and role only) | 200 | 401, 403 |
| POST | `/users` | admin | Create a student or staff account with `username`, `password`, `role` | 201 | 401, 403, 409, 422 |
| GET | `/audit` | staff, admin | Latest 50 actions | 200 | 401, 403 |
| GET | `/summary` | anyone | Counts by status and category | 200 | none |
| GET | `/health` | anyone | Is the database connected, and which commit is live? | 200 | 503 |

## Status codes

| Code | Meaning here |
| :--- | :--- |
| 400 | The body is not valid JSON |
| 401 | Not logged in, or wrong login details |
| 403 | Logged in but the role is not allowed, or the CSRF token is missing or wrong |
| 404 | Not found. Another student's report gives the same answer, so its existence is not revealed |
| 409 | The report is in the wrong state, for example editing one that staff have started on, or the username is taken |
| 422 | The values are not valid |
| 429 | More than 10 failed logins in 15 minutes |

## Examples

Create a report:

```
POST /api/reports
X-CSRF-Token: <token from login>

{
  "category": "Lighting",
  "location": "Block A corridor",
  "date": "2026-12-01",
  "severity": "Low",
  "description": "The ceiling light in this corridor keeps flickering."
}
```

```
201 Created
Location: /api/reports/CSR-1009

{
  "report": {
    "trackingId": "CSR-1009", "category": "Lighting", "location": "Block A corridor",
    "date": "2026-12-01", "severity": "Low",
    "description": "The ceiling light in this corridor keeps flickering.",
    "status": "New", "createdAt": "2026-12-20T13:21:00.000Z", "editable": true
  }
}
```

Staff also receive `reporter`, `notes` and `waitingDays` in each report. Students never do. `waitingDays` is a number when the report is still New after 3 days, otherwise `null`. `GET /api/reports?waiting=1` lists only those reports.

Admins get 403 from every `/reports` endpoint, because they manage accounts and not reports.

Change a status:

```
PATCH /api/reports/CSR-1009/status
{ "status": "In review" }

200 OK
{ "trackingId": "CSR-1009", "status": "In review" }
```
