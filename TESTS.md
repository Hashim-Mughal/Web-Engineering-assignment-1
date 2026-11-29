# Tests (Assignment 2)

All 25 cases below are run by `tests/run_tests.php`, which logs in as `ayesha`, `bilal` and `staff` with real sessions and CSRF tokens and sends requests to the running server. The output of the last run is saved in `tests/results.txt`.

## How to repeat

```
php database/seed.php
php -S localhost:8000 -t public      # keep running, open a second terminal
php tests/run_tests.php http://localhost:8000
```

Needs the PHP `curl` extension for the test runner only. Re-run `seed.php` before each run for a clean database.

## Results (last run: 25 passed, 0 failed)

| # | Test | Type | Expected | Actual |
|---|------|------|----------|--------|
| 1 | Create report with empty location | Invalid/missing input | 422 | 422 |
| 2 | Create report with a future date | Invalid input | 422 | 422 |
| 3 | Create a valid report | Successful create | 201 | 201 |
| 4 | Update own New report (severity and location change) | **Successful update** | 200 | 200 |
| 5 | List reports with no session | **Unauthorized** | 401 | 401 |
| 6 | Bilal edits Ayesha's report | Invalid operation (ownership) | 404 | 404 |
| 7 | Bilal deletes Ayesha's report | Invalid operation (ownership) | 404 | 404 |
| 8 | Bilal looks up Ayesha's tracking ID | Invalid operation (ownership) | 404 | 404 |
| 9 | Create report without CSRF token | CSRF protection | 403 | 403 |
| 10 | Student calls the staff triage endpoint | Role check | 403 | 403 |
| 11 | Student reads the audit trail | Role check | 403 | 403 |
| 12 | Staff tries to create a report | Role check | 403 | 403 |
| 13 | Staff moves the report to In review | Successful update | 200 | 200 |
| 14 | Staff status change with an invalid status | Invalid input | 422 | 422 |
| 15 | Staff adds a note | Successful create | 201 | 201 |
| 16 | Student edits a report already In review | Invalid operation | 409 | 409 |
| 17 | Student withdraws a report already In review | Invalid operation | 409 | 409 |
| 18 | Student list never contains staff notes | Data protection | 200, no notes | 200, no notes |
| 19 | Staff skips review (New to Resolved) | Invalid operation (state machine) | 409 | 409 |
| 20 | Student withdraws own New report | Successful delete | 200 | 200 |
| 21 | Staff search `' OR 1=1 --` | Prepared statements (SQL injection) | 200, 0 results | 200, 0 results |
| 22 | Staff filter with invalid status | Invalid input | 422 | 422 |
| 23 | Sort value outside the whitelist | Invalid input | 422 | 422 |
| 24 | Public summary without login (counts only) | Public data | 200 | 200 |
| 25 | Staff reads the audit trail | Successful read | 200 | 200 |

## Partition strategy

Each endpoint is tested by partitioning its inputs: input value (valid, empty, out of range, wrong type), session (none, student, staff), ownership (own report, someone else's), CSRF token (present, missing) and status move (each allowed and disallowed transition in [docs/img/status-flow.png](docs/img/status-flow.png)). One representative case is taken from each partition.

## Manual browser checks (Playwright run, screenshots in `screenshots/`)

| Check | Result |
|---|---|
| Submit a report containing `<img src=x onerror=...>` and `<script>` | Shown as plain text, nothing executed (output encoding) |
| Blank form submit | Field errors appear, focus moves to the first bad field (`04-validation-error.png`) |
| Student looks up another student's tracking ID | "No report found" (`06-tracking-not-yours.png`) |
| API blocked (simulated network failure) | Error state is shown (`11-error-state.png`) |
| Staff search with no match | Empty state is shown (`13-staff-empty.png`) |
| Open `index.php` with no session | Redirected to `login.php` |
