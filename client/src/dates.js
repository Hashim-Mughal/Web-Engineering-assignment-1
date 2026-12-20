import { TIME_ZONE } from './constants.js';

// Today as YYYY-MM-DD on campus
export function today() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(new Date());
}

// "2026-10-03T04:10:00.000Z" -> "3 Oct 2026, 09:10"
export function formatDateTime(value) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(value));
}
