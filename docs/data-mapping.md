# From the PHP data model to MongoDB

Assignment 2 stored its data in four SQLite tables ([ERD](img/erd.png)). Assignment 3 uses five MongoDB collections. Schemas are in `server/src/models/`.

## Tables to collections

| SQLite table (Assignment 2) | MongoDB (Assignment 3) | What changed |
| :--- | :--- | :--- |
| `users` | `users` collection | Same data, plus the new role `admin`. `password_hash` is now `passwordHash`, made with bcrypt |
| `reports` | `reports` collection | `user_id` is now `owner`, a reference to a user |
| `notes` | `notes` array inside each report | Embedded, no longer a separate table |
| `audit_log` | `auditlogs` collection | `user_id` is now `user`, a reference to a user |
| `sqlite_sequence` (automatic) | `counters` collection | MongoDB has no `AUTOINCREMENT`, so a counter gives the next `CSR-` number |
| none | `notifications` collection | New feature in Assignment 3 |

## Report fields

| SQLite column | MongoDB field | Rule |
| :--- | :--- | :--- |
| `id` | `_id` | ObjectId, used inside the database only |
| `tracking_id` | `trackingId` | Unique. Used in URLs instead of the numeric id |
| `user_id` | `owner` | Required reference to `users` |
| `category`, `severity`, `status` | same names | `CHECK (... IN ...)` became `enum` |
| `location` | `location` | 3 to 80 characters |
| `incident_date` | `incidentDate` | `YYYY-MM-DD` text, because it is a calendar day with no time |
| `description` | `description` | 20 to 500 characters |
| `created_at` | `createdAt` | Local time text became a real `Date` (stored in UTC, shown in Pakistan time) |
| rows in `notes` | `notes: [{ body, author, createdAt }]` | 3 to 200 characters each |

## Why notes are embedded and the rest are referenced

- **Notes** belong to exactly one report and are always shown with it. Keeping them inside the report means one read and no join. Deleting the report deletes them too, which replaces `ON DELETE CASCADE`.
- **Users** are shared by many reports, so reports store a reference. `populate()` does the work of the SQL `JOIN`.
- **Audit entries** must stay after a report is withdrawn, so they are separate.
- **Notifications** are read per student, not per report, so they are separate as well.

## Queries compared

| Task | Assignment 2 (PDO) | Assignment 3 (Mongoose) |
| :--- | :--- | :--- |
| Only my reports | `WHERE r.user_id = :uid` | `Report.find({ owner: req.user.id })` |
| Edit only if still New | `UPDATE ... WHERE id = :id AND user_id = :uid AND status = 'New'` | `findOneAndUpdate({ _id, owner, status: 'New' }, ...)` |
| Count by status | `GROUP BY status` | `aggregate([{ $group: ... }])` |
| Injection protection | Prepared statements | Values must be text or from a fixed list before they reach a query |
