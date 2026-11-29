# Web Development Life Cycle (Assignment 2)

| Stage | Assignment 1 | Assignment 2 additions |
| --- | --- | --- |
| Planning | Define reporter, staff and public workflows for a class demo | Decide the server stack (PHP 8.5, PDO, SQLite) and that Assignment 1 records, look and workflow must carry over |
| Analysis | Report fields, categories, statuses, tracking IDs | Real accounts and roles, ownership rules, status flow, what each role may see ([design-note.md](design-note.md)) |
| Design | Three-viewport wireframe ([wireframe.svg](wireframe.svg)) | ERD, status diagram, JSON API contract with status codes, login page and header with account links |
| Development | Semantic HTML, Grid/Flexbox, vanilla JS events | PHP endpoints with PDO, sessions, CSRF, Fetch with async/await and four UI states, schema and seed script |
| Testing | Manual checks of validation and filters | 25 automated API tests plus browser checks ([../TESTS.md](../TESTS.md)) |
| Deployment | Static files | PHP needs a server: run locally with `php -S`, or deploy with the included Dockerfile (database rebuilt on each start) |
| Maintenance | n/a | Re-run `database/seed.php` to reset demo data. `api/health.php` reports whether PHP and the database are up |
