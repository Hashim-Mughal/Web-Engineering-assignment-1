# Campus Safety Issue Reporter (26)

**Course:** CS-344 Web Engineering · **Assignment 2:** PHP and Fetch application · **Project number:** 26
**Author:** Muhammad Hashim Mughal
**Tech:** PHP 8.5 (PDO), SQLite, HTML5, CSS3, vanilla JavaScript (Fetch, async/await)
**Live demo:** https://web-engineering-assignment-2.onrender.com/  
**GitHub:** https://github.com/Hashim-Mughal/Web-Engineering-assignment-1 (branch `assign2`)

> Independent student project for educational purposes. All reports, people and accounts are fictional.

[![PHP](https://img.shields.io/badge/PHP-%23777BB4.svg?logo=php&logoColor=white)](#) [![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)](#) [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=000)](#) [![HTML](https://img.shields.io/badge/HTML-%23E34F26.svg?logo=html5&logoColor=white)](#) [![CSS](https://img.shields.io/badge/CSS-639?logo=css&logoColor=fff)](#)

*Assignment 1 (client-side version) is kept in the `assign1` branch of this repository. This branch, `assign2`, is the PHP and Fetch version.*

> **Free hosting note:** the live demo runs on Render's free plan. It sleeps after about 15 minutes without traffic, so the first load can take up to a minute. The demo database is rebuilt from the seed script on every restart, so reports added on the live site are not kept.

Assignment 2 extends the Assignment 1 app with a PHP back end, a SQLite database, JSON endpoints, sessions and CSRF protection. A student reports a hazard and tracks it, staff triage reports, and the public sees totals only.

## Assigned idea and rule

**Idea:** Campus Safety Issue Reporter (project 26).
**Rule:** No additional rule or data variant was communicated to me. The rules below are the ones I implemented.

Rules the app enforces:
- Reporters see only the status of their own reports, never staff notes.
- The public page shows counts only: no descriptions, locations or notes.
- A report can be edited or withdrawn by its owner only while its status is **New**.
- Status follows a fixed flow, and a report must be reviewed before it can be resolved.

## Documentation

- [Design note and business rules](docs/design-note.md): scenario, use cases, requirements, rules
- [ERD](docs/img/erd.png) and [status flow](docs/img/status-flow.png)
- [Wireframe](docs/wireframe.svg) and [Assignment 1 design note](docs/a1-design-note.md)
- [Web Development Life Cycle](docs/wdlc.md)
- [User flows](docs/userflow.md) and [responsive design](docs/responsive-design.md)
- [Tests](TESTS.md)

## Screenshots

| Login | Student dashboard (desktop) |
| :---: | :---: |
| ![Login](screenshots/01-login.png) | ![Student desktop](screenshots/03-student-desktop.png) |

| Validation errors | Report created |
| :---: | :---: |
| ![Validation](screenshots/04-validation-error.png) | ![Created](screenshots/05-report-created.png) |

| Edit mode | Not your report (404 handled) |
| :---: | :---: |
| ![Edit](screenshots/07-edit-mode.png) | ![Tracking](screenshots/06-tracking-not-yours.png) |

| Staff triage | Staff empty state |
| :---: | :---: |
| ![Staff](screenshots/14-staff-triage.png) | ![Empty](screenshots/13-staff-empty.png) |

| Error state | Public summary |
| :---: | :---: |
| ![Error](screenshots/11-error-state.png) | ![Public](screenshots/15-public-summary.png) |

| Mobile | Tablet |
| :---: | :---: |
| ![Mobile](screenshots/09-student-mobile.png) | ![Tablet](screenshots/10-student-tablet.png) |

## Setup and run

**Requirements:** PHP 8.5 with `pdo_sqlite`, `sqlite3` and `mbstring` enabled. No MySQL, Node or Composer. (The code also runs on PHP 8.3+.) Check with `php -v` and `php -m`.

If an extension is missing on Windows, run `php --ini`; copy `php.ini-development` to `php.ini` next to `php.exe` if none is loaded, then remove the `;` before `extension=pdo_sqlite`, `extension=sqlite3`, `extension=mbstring` (and `extension=curl` only to run the tests).

From the project root:

```
php database/seed.php
php -S localhost:8000 -t public
```

1. `seed.php` creates `database/app.db`, builds the tables and inserts 4 users, 8 reports and 4 notes (the Assignment 1 records). Run it again at any time to reset.
2. The second command serves `public/` as the web root. Keep it running.
3. Open `http://localhost:8000/login.php`.

### Demo accounts (fictional, created only by the seed script)

| Username | Password | Role |
| :--- | :--- | :--- |
| ayesha | ayesha123 | student |
| bilal | bilal123 | student |
| sara | sara123 | student |
| staff | staff123 | staff |

Only `password_hash()` hashes are stored.

### Demo walkthrough

1. Log in as `ayesha`. Submit a report and note the tracking ID. Try a blank form to see validation.
2. Click **Edit** on the new report, change it, save. Look up `CSR-1002` (Bilal's): it is not found.
3. Log out, log in as `staff`. Search the ID, set it to **In review**, add a note, check the audit trail.
4. Log in as `ayesha` again: the status shows In review and the report is locked. No staff note is visible.
5. Open **Public summary** (works without login): the counts changed.

## Features

- **Roles:** students create, read, update and withdraw their own reports. Staff read all reports, filter and search, change status, add notes and see the audit trail.
- **Fetch UI:** every list and form uses Fetch with `async/await` and shows **loading, success, empty and error** states with no page reloads.
- **Staff filters:** search by ID, location or text; filter by category, status and severity; sort by severity or newest. The sort choice is remembered in `localStorage` (the only browser storage, and it is not sensitive).
- **Accessibility and layout:** same responsive layout and visual identity as Assignment 1 (breakpoints at 600px and 960px).

## JSON API

All endpoints return JSON. Write requests need the header `X-CSRF-Token`.

| Method | Endpoint | Who | Purpose | Errors |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/api/reports.php` | student (own) / staff (all, filters `q`, `category`, `status`, `severity`, `sort`) | List reports | 401, 422 |
| GET | `/api/reports.php?id=CSR-1001` | owner / staff | Tracking lookup | 401, 404, 422 |
| POST | `/api/reports.php` | student | Create a report | 401, 403, 422 |
| PUT | `/api/reports.php` | student (owner) | Update a New report | 401, 403, 404, 409, 422 |
| DELETE | `/api/reports.php?id=N` | student (owner) | Withdraw a New report | 401, 403, 404, 409 |
| PUT | `/api/triage.php` | staff | Change status (allowed moves only) | 401, 403, 404, 409, 422 |
| POST | `/api/triage.php` | staff | Add a note | 401, 403, 404, 422 |
| GET | `/api/audit.php` | staff | Latest 50 audit entries | 401, 403 |
| GET | `/api/summary.php` | public | Counts by status and category | none |
| GET | `/api/health.php` | public | PHP and database health check | 503 |

## Security measures

- **Prepared statements** for every query containing user input. The only dynamic SQL is `ORDER BY` and filter column names, chosen from fixed whitelists.
- **Server-side validation** of category, location, date (real, not future), severity, description length, status, note length and IDs. Browser validation is only a convenience.
- **Output encoding:** `e()` (`htmlspecialchars`) in PHP and `textContent` in JavaScript. Raw values are never put into `innerHTML`.
- **Session ownership and roles:** report queries include `user_id` for students, and other users' reports return `404`. Staff-only endpoints return `403` to students.
- **CSRF:** a per-session token checked with `hash_equals()` on login, logout and every write request.
- **Sessions:** `HttpOnly`, `SameSite=Lax`, `Secure` over HTTPS, and the session ID is regenerated on login.
- **Private data:** staff notes are never sent to students. Only `public/` is web-accessible; the database, config and bootstrap code sit outside it.
- **Errors:** database errors are logged, not shown to users.

## Project structure

```
├── README.md  TESTS.md  Dockerfile  .gitignore
├── docs/                    design note, WDLC, user flow, responsive notes, ERD, status flow, wireframe
├── config/db.php            PDO connection
├── database/schema.sql      users, reports, notes, audit_log
├── database/seed.php        creates tables and sample data
├── src/bootstrap.php        session, CSRF, JSON, auth helpers
├── src/layout.php           shared header and footer
├── tests/run_tests.php      25 automated API tests (+ results.txt)
├── screenshots/
└── public/                  web root
    ├── index.php  login.php  logout.php  public.php
    ├── app.js  style.css
    └── api/  reports.php  triage.php  audit.php  summary.php  health.php
```

## Where to find things (for a live change)

| To change... | Look in |
| :--- | :--- |
| Sample reports and accounts | `database/seed.php`, then re-run it |
| Categories, statuses, severities | `src/bootstrap.php` and the constants at the top of `public/app.js` |
| Description or location length rule | `validated_report()` in `public/api/reports.php` and `validateReport()` in `app.js` |
| When a student may edit or withdraw | the `status !== 'New'` checks in `public/api/reports.php` |
| Allowed status moves | `TRANSITIONS` in `public/api/triage.php` and `public/app.js` |
| Status messages shown to reporters | `PUBLIC_MESSAGES` in `app.js` |
| Look and feel | `public/style.css` |

## Testing

25 test cases (invalid input, successful update, unauthorized access, ownership, CSRF, roles, SQL injection attempt) with expected and actual results are in [TESTS.md](TESTS.md). Run them with `php tests/run_tests.php http://localhost:8000`.


- Fonts: system fonts only. No third-party libraries or frameworks.
- Assignment 1 code and design are reused as the base for the front end.


## Deployment

The app is deployed on [Render](https://render.com) as a Docker web service (free plan) from the `assign2` branch, using the `Dockerfile` in this repository. On every start the container runs `php database/seed.php` to rebuild the demo database, then serves the `public/` folder with PHP's built-in server. If the live site is unavailable, run it locally with the steps in "Setup and run".

## Privacy

No credentials, API keys or private data are in this repository. The demo accounts are fake and exist only in the seed script. The generated database is excluded by `.gitignore`.