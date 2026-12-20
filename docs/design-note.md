# Design note: Assignment 3

Project 26, Campus Safety Issue Reporter. The problem, the users and the business rules are the same as in the [Assignment 2 design note](a2-design-note.md). The first layout and wireframe are in the [Assignment 1 design note](a1-design-note.md). This note covers what Assignment 3 changes.

## The three stages

| | Assignment 1 | Assignment 2 | Assignment 3 |
| --- | --- | --- | --- |
| Browser | HTML, CSS, JavaScript | HTML from PHP, Fetch | React components |
| Server | none | PHP 8.5 | Express (Node.js) |
| Data | Array and `localStorage` | SQLite through PDO | MongoDB through Mongoose |
| Login | Role picker | PHP session | Signed token in an `HttpOnly` cookie |
| New | Report, track, triage, summary | Accounts, audit trail, edit and withdraw | Notifications, admin role, waiting reports |

## New feature: notifications

The original problem was that a student "reports a broken light and never learns whether anyone looked at it". Until now the student had to come back and check. Now, when staff change the status of a report, its owner gets a message and sees an unread count in the header. The page checks for new messages every 30 seconds.

- Only the owner gets the message. It contains the tracking ID, category and the status change.
- Staff notes never appear in a notification, because they are private.
- Withdrawing a report removes its notifications.

## Smaller additions

- **Admin role.** Before, new accounts needed a change in the seed script. Now an admin creates student and staff accounts in the app. Admins cannot open reports, because reports can contain sensitive details that they do not need. Admin accounts come only from the seed script, so a stolen admin login cannot quietly make another admin.
- **Waiting reports.** A report still New after 3 days is marked, and staff can list only those. This stops low severity reports from being forgotten at the bottom of the list. The days are counted from when the report was submitted.

## Parts

```
Browser (React)  --- JSON over /api --->  Express  --- Mongoose --->  MongoDB
pages, components, context                routes, middleware, models
```

- **React** shows pages and checks forms for quick feedback. It holds no secrets.
- **Express** decides everything that matters: who is logged in, what each role may do, and whether values are valid.
- **MongoDB** stores the data. The Mongoose schemas check types, lengths and allowed values a second time.

## Status flow

Unchanged from Assignment 2. A report must be reviewed before it can be resolved.

![Status flow](img/status-flow.png)
