# User flows

## Student (reporter)

1. Open `login.php`, log in as `ayesha`.
2. Fill in the report form. A blank or invalid form shows field errors and moves focus to the first problem (`../screenshots/04-validation-error.png`).
3. Submit. A confirmation shows the tracking ID and the new card appears in **My reports** without a reload (`../screenshots/05-report-created.png`).
4. Click **Edit** to correct a New report (`../screenshots/07-edit-mode.png`), or **Withdraw** to remove it.
5. Enter a tracking ID to check status. Another student's ID is "not found" (`../screenshots/06-tracking-not-yours.png`).

## Staff

1. Log in as `staff`. The triage dashboard loads reports highest severity first (`../screenshots/12-staff-dashboard.png`).
2. Search or filter. No match shows an empty state (`../screenshots/13-staff-empty.png`).
3. Change a status (only allowed moves are offered) and add a note. The card and audit trail refresh (`../screenshots/14-staff-triage.png`).

## Public

Open `public.php` without logging in to see counts only (`../screenshots/15-public-summary.png`).

## If something fails

If the server cannot be reached the page shows an error message instead of a blank list (`../screenshots/11-error-state.png`). An expired session sends the user back to the login page.
