// Same lists and rules as Assignment 2 (src/bootstrap.php and api/triage.php).
export const ROLES = ['student', 'staff', 'admin'];
export const CATEGORIES = ['Harassment', 'Theft', 'Facilities hazard', 'Lighting', 'Medical', 'Other'];
export const STATUSES = ['New', 'In review', 'Resolved'];
export const SEVERITIES = ['Low', 'Medium', 'High'];

// A report must be reviewed before it can be resolved.
export const TRANSITIONS = {
  'New': ['In review'],
  'In review': ['New', 'Resolved'],
  'Resolved': ['In review'],   // reopen
};

// A report still New after this many days is marked for staff.
export const WAITING_DAYS = 3;

export const TIME_ZONE = 'Asia/Karachi';
