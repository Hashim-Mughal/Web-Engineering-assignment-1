# Responsive design

Mobile-first CSS with two media-query breakpoints, unchanged from Assignment 1 and extended for the new account bar and My reports list.

| Viewport | Layout | Screenshot |
| --- | --- | --- |
| Below 600px (phone) | Everything stacks in one column. Account links sit under the title. Filters are one column | [mobile](../screenshots/09-student-mobile.png) |
| 600px to 959px (tablet) | Header becomes a row. Filters in two columns. Staff cards in two columns | [tablet](../screenshots/10-student-tablet.png) |
| 960px and above (desktop) | Report form beside the tracking and My reports column. Staff filters in one row. Three card columns | [desktop](../screenshots/03-student-desktop.png), [staff](../screenshots/12-staff-dashboard.png) |

Other choices: visible focus outlines, labels tied to every input, `aria-live` style status messages (`role="status"` and `role="alert"`), and animations switched off for users who prefer reduced motion.
