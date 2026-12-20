# User flows

## Student

1. Log in as `ayesha`. Wrong details show an error ([screenshot](../screenshots/01-login-error.png)).
2. Fill in the report form. A blank or invalid form shows an error next to each field and moves focus to the first one ([screenshot](../screenshots/03-validation.png)).
3. Submit. A message shows the tracking ID and the report appears under **My reports** ([screenshot](../screenshots/04-report-created.png)).
4. Use **Edit** to correct a New report ([screenshot](../screenshots/05-edit-mode.png)) or **Withdraw** to remove it.
5. Check a tracking ID. Another student's ID is "not found" ([screenshot](../screenshots/06-not-your-report.png)).
6. When staff change the status, an unread count appears next to **Notifications** ([screenshot](../screenshots/12-notifications.png)).

## Staff

1. Log in as `staff`. All reports load with the highest severity first ([screenshot](../screenshots/10-staff-dashboard.png)).
2. Search (locations are suggested while typing), filter, or tick **Only reports still New after 3 days**. No match shows an empty state ([screenshot](../screenshots/11-staff-empty.png)).
3. Change a status (only allowed moves are offered) or add a note. The card and the audit trail update, and the student is notified.

## Admin

1. Log in as `admin`. The accounts and the audit trail load ([screenshot](../screenshots/14-admin-accounts.png)).
2. Create a student or staff account. A taken username or short password shows an error next to the field.
3. The new person can log in straight away.

## Public

Open **Public summary** without logging in to see counts only ([screenshot](../screenshots/13-public-summary.png)).

## If something fails

If the server cannot be reached, the page shows an error with a **Try again** button ([screenshot](../screenshots/09-error-state.png)). When a login expires, the app goes back to the login page.
