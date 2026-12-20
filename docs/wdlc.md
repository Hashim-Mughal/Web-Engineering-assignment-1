# Web Development Life Cycle

| Stage | Assignment 1 | Assignment 2 | Assignment 3 |
| --- | --- | --- | --- |
| Planning | Define reporter, staff and public workflows for a class demo | Choose PHP 8.5, PDO and SQLite. Records, look and workflow carry over | Move the same workflow to React, Express and MongoDB, and pick one new feature |
| Analysis | Report fields, categories, statuses, tracking IDs | Accounts, roles, ownership rules, status flow | Find what students were still missing: news about their reports |
| Design | Three-viewport [wireframe](wireframe.svg) | ERD, status diagram, JSON API | [Data mapping](data-mapping.md), [REST API](api.md), React components |
| Development | Semantic HTML, Grid/Flexbox, vanilla JavaScript | PHP endpoints, sessions, CSRF, Fetch | Express routes, Mongoose models, React pages, notifications |
| Testing | Manual checks of validation and filters | 25 automated API tests | 42 automated API tests and browser checks ([tests](tests.md)) |
| Deployment | Static files | Docker on Render | One Docker image with the API and the built React app, plus a MongoDB database |
| Maintenance | n/a | Re-run `database/seed.php` | `npm run seed` resets the demo data. `/api/health` reports the database state |
