import { CATEGORIES, SEVERITIES, TIME_ZONE } from './constants.js';
import { HttpError } from './errors.js';

// Returns a trimmed string. Anything else (objects, arrays, numbers) becomes '',
// which also stops MongoDB operators such as {"$ne": null} from reaching a query.
export function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Today's date as YYYY-MM-DD on campus, whatever time zone the server runs in.
export function today() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(new Date());
}

function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;   // rejects 2026-02-30
}

// Checks every report field. Throws a 422 listing each problem, or returns the clean values.
export function validateReport(body) {
  const category = text(body?.category);
  const location = text(body?.location);
  const incidentDate = text(body?.date);
  const severity = text(body?.severity);
  const description = text(body?.description);

  const errors = {};
  if (!CATEGORIES.includes(category)) errors.category = 'Choose a category from the list.';
  if (location.length < 3 || location.length > 80) errors.location = 'Location must be 3 to 80 characters.';
  if (!isRealDate(incidentDate)) errors.date = 'Enter a valid date.';
  else if (incidentDate > today()) errors.date = 'The date cannot be in the future.';
  if (!SEVERITIES.includes(severity)) errors.severity = 'Choose Low, Medium or High.';
  if (description.length < 20 || description.length > 500) errors.description = 'Description must be 20 to 500 characters.';

  if (Object.keys(errors).length > 0) throw new HttpError(422, Object.values(errors)[0], errors);
  return { category, location, incidentDate, severity, description };
}

export function validateTrackingId(value) {
  const id = text(value).toUpperCase();
  if (!/^CSR-\d{1,8}$/.test(id)) throw new HttpError(422, 'Tracking IDs look like CSR-1001.');
  return id;
}
