// Kept in step with server/src/constants.js
export const CATEGORIES = ['Harassment', 'Theft', 'Facilities hazard', 'Lighting', 'Medical', 'Other'];
export const STATUSES = ['New', 'In review', 'Resolved'];
export const SEVERITIES = ['Low', 'Medium', 'High'];
export const TRANSITIONS = { 'New': ['In review'], 'In review': ['New', 'Resolved'], 'Resolved': ['In review'] };

export const PUBLIC_MESSAGES = {
  'New': 'Received. Waiting for staff review.',
  'In review': 'A staff member is reviewing this report.',
  'Resolved': 'This report has been resolved.',
};

export const TIME_ZONE = 'Asia/Karachi';
