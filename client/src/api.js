// One place for every Fetch call. Throws an Error that carries the status and any field errors.
let csrfToken = '';
let onLoggedOut = () => {};

export function setCsrfToken(token) { csrfToken = token; }
export function setLoggedOutHandler(handler) { onLoggedOut = handler; }

function apiError(message, status, fields = {}) {
  return Object.assign(new Error(message), { status, fields });
}

export async function api(method, path, body) {
  const options = { method, headers: { Accept: 'application/json' } };   // the login cookie is sent automatically
  if (method !== 'GET') {
    options.headers['Content-Type'] = 'application/json';
    options.headers['X-CSRF-Token'] = csrfToken;
    options.body = JSON.stringify(body ?? {});
  }

  let response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch {
    throw apiError('Could not reach the server. Check your connection and try again.', 0);
  }
  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));   // an error page may not be JSON
  if (response.ok) return data;

  if (response.status === 401 && !path.startsWith('/auth/')) {
    onLoggedOut();                                        // session expired: App shows the login page
    throw apiError('Please log in again.', 401);
  }
  throw apiError(data.error || `Request failed (${response.status}).`, response.status, data.fields);
}
