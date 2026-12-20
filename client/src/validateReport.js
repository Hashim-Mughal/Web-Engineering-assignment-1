import { CATEGORIES } from './constants.js';
import { today } from './dates.js';

// Browser-side check for quick feedback. The server repeats every rule.
export function validateReport(values) {
  const errors = {};
  const location = values.location.trim();
  const description = values.description.trim();
  if (!CATEGORIES.includes(values.category)) errors.category = 'Choose a category from the list.';
  if (location.length < 3) errors.location = 'Enter a location of at least 3 characters.';
  if (!values.date) errors.date = 'Choose the date it happened.';
  else if (values.date > today()) errors.date = 'The date cannot be in the future.';
  if (description.length < 20) errors.description = 'Describe what happened in at least 20 characters.';
  return errors;
}
