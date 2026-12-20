# Tests

There are 73 automated tests:

- **53 API tests** (`server/tests/`) send real HTTP requests to the API. They use a separate database, `campus_safety_test`, which is filled before each file and deleted afterwards. Demo data is not touched.
- **20 React tests** (`client/tests/`) open the app in a simulated browser with a fake API, so they need no server.

## How to run

```
docker compose up -d --wait
cd server
npm test
cd ../client
npm test
```

# API tests

## Normal operations

| Test | Expected |
| --- | --- |
| Login with correct details: role returned, `HttpOnly` cookie set, no hash sent | 200 |
| Logout clears the cookie | 204 |
| Student creates a report and gets the next tracking ID | 201 |
| Five reports sent at the same moment get five different IDs | 201 |
| Student updates their own New report | 200 |
| Student withdraws their own New report | 204 |
| Student list has only their own reports and no staff notes | 200 |
| Staff list has every report, High severity first | 200 |
| Staff filters and searches | 200 |
| Staff moves a report through New, In review and Resolved | 200 |
| Staff adds a note and the reporter never receives it | 201 |
| Audit trail records who did what, newest first | 200 |
| Status change notifies the owner and nobody else | 200 |
| Student marks one, then all notifications as read | 204 |
| Withdrawing a report removes its notifications | 204 |
| Reports still New after 3 days are marked and can be filtered | 200 |
| Admin lists accounts, with no password hashes | 200 |
| Admin creates an account, it can log in, and the audit trail records it | 201 |
| Public summary without login has counts only | 200 |
| Health check | 200 |

## Invalid input

| Test | Expected |
| --- | --- |
| Login with missing fields | 422 |
| Login with `{"$ne": null}` instead of text (NoSQL injection) | 422 |
| Report with bad values: every field is named in the answer | 422 |
| Future date | 422 |
| Status or owner sent by the browser is ignored | 201, status New |
| Invalid filter, sort or tracking ID | 422 |
| Search for `.*` is treated as plain text | 200, 0 results |
| Broken JSON | 400 |
| Invalid status | 422 |
| Unknown report | 404 |
| Note too short or too long | 422 |
| New account with bad values: every field is named in the answer | 422 |
| Username that is taken, also with capital letters | 409 |
| Skipping review (New to Resolved) | 409 |
| Refused or repeated status changes send no notification | 409, 200 |

## Unauthorized operations

| Test | Expected |
| --- | --- |
| Wrong password and unknown user get the same answer | 401 |
| 11th failed login in 15 minutes, even with a faked address header | 429 |
| One visitor's failed logins do not block another visitor | 401, not 429 |
| Changed login cookie | 401 |
| Reading or writing without login | 401 |
| Student reads, edits or withdraws another student's report | 404 |
| Student edits or withdraws a report that staff have started on | 409 |
| Staff create, edit or withdraw a report | 403 |
| Student changes a status, adds a note or reads the audit trail | 403 |
| Student marks another student's notification as read | 404 |
| Staff open notifications | 403 |
| Student, staff or visitor lists or creates accounts | 403, 401 |
| Creating another admin through the API | 422 |
| Admin opens, changes or withdraws a report | 403 |
| Any write without the correct CSRF token | 403 |

# React tests

| Area | Checked |
| --- | --- |
| Login | Visitors are sent to the login page. A wrong password shows a message. An expired login returns to the login page |
| Roles | Student, staff and admin each get only their own dashboard |
| States | Loading, empty, error with **Try again**, and success messages |
| Report form | A blank form shows four errors and sends nothing. A valid one sends the right values and the CSRF token |
| Student | A locked report has no Edit button. HTML is shown as text. The unread count appears |
| Staff | Only allowed status moves are offered. Filters reach the API. Waiting reports are marked |
| Admin | Creating an account updates the list. The server's message appears next to the wrong field |

# Browser checks

Checked in Chrome at 375, 768 and 1280 pixels wide:

- A description containing `<img src=x onerror=...>` is shown as text and does not run.
- A blank form shows its errors and moves focus to the first one.
- When the API cannot be reached, an error with **Try again** appears, and it recovers.
- The login survives a page refresh. Logging out returns to the login page.
- A status change by staff shows up for the student without a refresh, and a half-written form is kept.
- No page scrolls sideways on a phone.
