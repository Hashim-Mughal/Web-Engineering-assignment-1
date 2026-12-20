# Campus Safety Issue Reporter (26)

**Course:** CS-344 Web Engineering · **Assignment 3:** Full-stack MERN application · **Project number:** 26
**Author:** Muhammad Hashim Mughal
**Tech:** React, Express, MongoDB (Mongoose), Node.js
**Live demo:** https://campus-safety-reporter.onrender.com  
**GitHub:** https://github.com/Hashim-Mughal/Web-Engineering-assignment-1 (branch `assign3`)

> Independent student project for educational purposes. All reports, people and accounts are fictional.

> **Free hosting note:** the live demo sleeps when nobody uses it, so the first load can take about a minute.

A student reports a hazard and tracks it, staff triage reports, and the public sees totals only. Assignment 3 moves the Assignment 2 app to React, Express and MongoDB, and adds notifications, an admin role and React tests.

## The three stages

| Stage | Branch | Tech |
| :--- | :--- | :--- |
| Assignment 1 | [`assign1`](https://github.com/Hashim-Mughal/Web-Engineering-assignment-1/tree/assign1) | HTML, CSS, JavaScript |
| Assignment 2 | [`assign2`](https://github.com/Hashim-Mughal/Web-Engineering-assignment-1/tree/assign2) | PHP, PDO, SQLite, Fetch |
| Assignment 3 | [`assign3`](https://github.com/Hashim-Mughal/Web-Engineering-assignment-1/tree/assign3) (this one) | React, Express, MongoDB |

## Assigned idea and rule

**Idea:** Campus Safety Issue Reporter (project 26).
**Rule:** No additional rule or data variant was communicated to me. The rules below are the ones I implemented.

- Reporters see only the status of their own reports, never staff notes.
- The public page shows counts only: no descriptions, locations or notes.
- A report can be edited or withdrawn by its owner only while its status is **New**.
- Status follows a fixed flow, and a report must be reviewed before it can be resolved.
- A report still New after 3 days is marked for staff.
- Admins create accounts but cannot open reports. There is no public sign-up.

## Features

- **Students** create, edit, withdraw and track their own reports.
- **Staff** search, filter and sort all reports, change status, add private notes and see the audit trail.
- **Public summary** with counts by status and category, no login needed.
- **New in Assignment 3: notifications.** When staff change a report's status, its owner gets a message and an unread count in the header, without refreshing the page.
- **Also new:** admins create student and staff accounts, and staff can see and filter reports that have waited more than 3 days.
- Loading, empty, success and error states on every page, and the same responsive design as before (breakpoints at 600px and 960px).

## Screenshots

| Student dashboard | Staff dashboard |
| :---: | :---: |
| ![Student](screenshots/02-student-desktop.png) | ![Staff](screenshots/10-staff-dashboard.png) |

| Notifications (new) | Public summary |
| :---: | :---: |
| ![Notifications](screenshots/12-notifications.png) | ![Public](screenshots/13-public-summary.png) |

| Validation errors | Report created |
| :---: | :---: |
| ![Validation](screenshots/03-validation.png) | ![Created](screenshots/04-report-created.png) |

| Edit mode | Another student's report |
| :---: | :---: |
| ![Edit](screenshots/05-edit-mode.png) | ![Not found](screenshots/06-not-your-report.png) |

| Error state | Empty state |
| :---: | :---: |
| ![Error](screenshots/09-error-state.png) | ![Empty](screenshots/11-staff-empty.png) |

| Admin accounts (new) | Login error |
| :---: | :---: |
| ![Admin](screenshots/14-admin-accounts.png) | ![Login](screenshots/01-login-error.png) |

| Tablet | Mobile |
| :---: | :---: |
| ![Tablet](screenshots/07-student-tablet.png) | ![Mobile](screenshots/08-student-mobile.png) |

## Setup and run

**You need:** [Node.js](https://nodejs.org) 22 or newer and [Docker Desktop](https://www.docker.com/products/docker-desktop/) (for MongoDB).

**1. Start MongoDB** from the project folder:

```
docker compose up -d --wait
```

**2. Set up and start the API** (first terminal):

```
cd server
npm install
copy .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

On macOS or Linux use `cp` instead of `copy`. Paste the printed text after `JWT_SECRET=` in `server/.env`, then:

```
npm run seed
npm run dev
```

**3. Start the React app** (second terminal):

```
cd client
npm install
npm run dev
```

Open http://localhost:5173. Run `npm run seed` again at any time to reset the demo data.

No Docker? Put the address of any MongoDB 7 or newer database in `MONGODB_URI`.

### Demo accounts (fictional, created only by the seed script)

| Username | Password | Role |
| :--- | :--- | :--- |
| ayesha | ayesha123 | student |
| bilal | bilal123 | student |
| sara | sara123 | student |
| staff | staff123 | staff |
| admin | admin123 | admin |

### Demo walkthrough

Use two browser windows, one of them private, to be both people at once.

1. Log in as `ayesha`. Submit a report and note the tracking ID. Try a blank form to see the errors.
2. Click **Edit**, change something and save. Look up `CSR-1002` (Bilal's report): it is not found.
3. In the other window log in as `staff`. Find the report, set it to **In review** and add a note.
4. Back as `ayesha`, wait up to 30 seconds: the unread count appears. The report is now locked and no staff note is visible.
5. Open **Public summary**: the counts changed.
6. Log in as `admin`, create an account, and log in with it.

## Documentation

- [REST API](docs/api.md): endpoints, status codes, examples
- [PHP to MongoDB data mapping](docs/data-mapping.md)
- [Design note](docs/design-note.md), with the [Assignment 2](docs/a2-design-note.md) and [Assignment 1](docs/a1-design-note.md) notes
- [Tests](docs/tests.md): 73 automated tests (53 for the API, 20 for React)
- [Web Development Life Cycle](docs/wdlc.md), [user flows](docs/userflow.md), [responsive design](docs/responsive-design.md)

## Tests

| Folder | Command | Checks |
| :--- | :--- | :--- |
| `server` | `npm test` | 53 API tests. MongoDB must be running. They use their own database, so the demo data is safe |
| `client` | `npm test` | 20 React tests. They need no server or database |
| `client` | `npm run lint` | Code style and common React mistakes |

## Security

- **Passwords** are stored only as bcrypt hashes. Failed logins are limited to 10 every 15 minutes.
- **Login** is a signed token in an `HttpOnly`, `SameSite=Strict` cookie, so page scripts cannot read it. It is `Secure` in production.
- **Roles and ownership** are checked on the server for every request. Another student's report answers 404.
- **CSRF:** every write needs a token in a header.
- **Validation** runs on the server for every field, and again in the Mongoose schemas. Only text or values from a fixed list reach a query, which blocks NoSQL injection.
- **Output:** React shows user text as text, never as HTML. Helmet adds security headers.
- **Secrets** are in `server/.env`, which is in `.gitignore`. Only `.env.example` without a secret is on GitHub.

## Project structure

```
├── docker-compose.yml       local MongoDB
├── Dockerfile               one image: API + built React app
├── docs/  screenshots/
├── server/
│   ├── .env.example
│   ├── src/
│   │   ├── index.js         connects to MongoDB and starts the server
│   │   ├── app.js           Express app, route list, error handler
│   │   ├── config.js        environment variables
│   │   ├── constants.js     categories, statuses, allowed status moves
│   │   ├── validation.js    report rules
│   │   ├── middleware/auth.js   login, role and CSRF checks
│   │   ├── models/          User, Report, Notification, AuditLog, Counter
│   │   ├── routes/          auth, users, reports, notifications, audit, summary
│   │   └── seed.js  seedDatabase.js  seedData.js
│   └── tests/
└── client/
    ├── src/
    │   ├── main.jsx  App.jsx    start, page list
    │   ├── api.js               every Fetch call goes through here
    │   ├── context/             logged-in user, notifications
    │   ├── hooks/useLoad.js     loading, error and data states
    │   ├── pages/               Login, Student, Staff, Admin, Notifications, Public
    │   └── components/          form, cards, filters, messages, header
    └── tests/
```

## Where to find things (for a live change)

| To change... | Look in |
| :--- | :--- |
| Sample reports and accounts | `server/src/seedData.js`, then `npm run seed` |
| Categories, severities, status moves | `server/src/constants.js` and `client/src/constants.js` |
| Description or location length | `server/src/validation.js`, `server/src/models/Report.js`, `client/src/validateReport.js` and `ReportForm.jsx` |
| When a student may edit or withdraw | `status: 'New'` in `server/src/routes/reports.js` |
| Days before a New report is marked | `WAITING_DAYS` in `server/src/constants.js`, and the label in `client/src/components/FilterBar.jsx` |
| Account rules | `validateAccount` in `server/src/validation.js` |
| Notification text | `Notification.create` in `server/src/routes/reports.js` |
| How often notifications are checked | `CHECK_EVERY` in `client/src/context/NotificationsContext.jsx` |
| Colours and layout | `client/src/styles.css` |

## Deployment

The `Dockerfile` builds one image that serves the API and the React app together. `render.yaml` describes the service for [Render](https://render.com):

1. Create a free MongoDB Atlas database and copy its connection string. Add the database name `campus_safety` before the `?`.
2. On Render choose **New > Blueprint**, pick this repository and the `assign3` branch, and paste the connection string as `MONGODB_URI`. Render creates `JWT_SECRET` itself.
3. Fill the database once: set the same address as `MONGODB_URI` in `server/.env` on your computer and run `npm run seed`. This deletes whatever is already in that database.

Every push to `assign3` deploys again. On the free plan the site sleeps when nobody uses it, so the first visit can take about a minute.

## Limitations

- The demo accounts and their passwords are public, so the live site is for demonstration only.
- Accounts cannot be deleted, and passwords cannot be changed or reset, inside the app.
- Notifications are checked every 30 seconds. They are not sent by email.
- Photos cannot be attached to a report.
- The audit trail shows the latest 50 actions, and report lists are not split into pages.

## Libraries

[React](https://react.dev), [React Router](https://reactrouter.com), [Vite](https://vite.dev), [Express](https://expressjs.com), [Mongoose](https://mongoosejs.com), [bcryptjs](https://github.com/dcodeIO/bcrypt.js), [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken), [Helmet](https://helmetjs.github.io), [express-rate-limit](https://github.com/express-rate-limit/express-rate-limit), [cookie-parser](https://github.com/expressjs/cookie-parser), [dotenv](https://github.com/motdotla/dotenv). For testing and linting: [Vitest](https://vitest.dev), [Testing Library](https://testing-library.com), [jsdom](https://github.com/jsdom/jsdom), [ESLint](https://eslint.org). Fonts are system fonts. The design is reused from my Assignments 1 and 2.
