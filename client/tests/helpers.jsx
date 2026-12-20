import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from '../src/App.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { NotificationsProvider } from '../src/context/NotificationsContext.jsx';

// Replaces the server. Answers look like { 'GET /reports': [200, body] }; change them during a test if needed.
// Returns the list of requests that the app made.
export function fakeApi(answers) {
  const requests = [];
  vi.stubGlobal('fetch', async (url, options) => {
    const path = url.replace('/api', '');
    requests.push({ call: `${options.method} ${path}`, headers: options.headers, body: options.body && JSON.parse(options.body) });
    const answer = answers[`${options.method} ${path.split('?')[0]}`];
    if (!answer) throw new TypeError('Failed to fetch');   // what a browser does when the server is down
    const [status, body] = answer;
    return new Response(status === 204 ? null : JSON.stringify(body), { status });
  });
  return requests;
}

export function loginAs(username, role) {
  return { 'GET /auth/me': [200, { user: { username, role }, csrfToken: 'test-token' }] };
}

export const noUser = { 'GET /auth/me': [401, { error: 'Not logged in' }] };

export function openApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider><NotificationsProvider><App /></NotificationsProvider></AuthProvider>
    </MemoryRouter>,
  );
}

export const sampleReport = {
  trackingId: 'CSR-1004', category: 'Harassment', location: 'Cafeteria entrance', date: '2026-10-09', severity: 'High',
  description: 'A group repeatedly made unwanted comments.', status: 'New', createdAt: '2026-10-09T03:00:00.000Z', editable: true,
};
