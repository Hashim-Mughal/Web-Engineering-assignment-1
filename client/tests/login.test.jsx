import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { fakeApi, loginAs, noUser, openApp } from './helpers.jsx';

const emptyStudent = { 'GET /reports': [200, { reports: [], total: 0 }], 'GET /notifications': [200, { notifications: [], unread: 0 }] };

test('a visitor who opens the dashboard is sent to the login page', async () => {
  fakeApi(noUser);
  openApp('/');
  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
});

test('a wrong password shows the message and clears the password', async () => {
  fakeApi({ ...noUser, 'POST /auth/login': [401, { error: 'Invalid username or password.' }] });
  openApp('/login');
  await userEvent.type(await screen.findByLabelText('Username'), 'ayesha');
  await userEvent.type(screen.getByLabelText('Password'), 'wrong');
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid username or password.');
  expect(screen.getByLabelText('Password')).toHaveValue('');
});

test('a correct login opens the dashboard', async () => {
  fakeApi({ ...noUser, ...emptyStudent, 'POST /auth/login': [200, { user: { username: 'ayesha', role: 'student' }, csrfToken: 'x' }] });
  openApp('/login');
  await userEvent.type(await screen.findByLabelText('Username'), 'ayesha');
  await userEvent.type(screen.getByLabelText('Password'), 'ayesha123');
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
  expect(await screen.findByRole('heading', { name: 'My reports' })).toBeInTheDocument();
});

test.each([
  ['student', 'My reports', 'Triage dashboard'],
  ['staff', 'Triage dashboard', 'Create an account'],
  ['admin', 'Create an account', 'Triage dashboard'],
])('a %s gets their own dashboard', async (role, shown, hidden) => {
  fakeApi({ ...loginAs('someone', role), ...emptyStudent, 'GET /audit': [200, { audit: [] }], 'GET /users': [200, { users: [] }] });
  openApp('/');
  expect(await screen.findByRole('heading', { name: shown })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: hidden })).not.toBeInTheDocument();
});

test('an expired login goes back to the login page', async () => {
  fakeApi({ ...loginAs('ayesha', 'student'), ...emptyStudent, 'GET /reports': [401, { error: 'Not logged in' }] });
  openApp('/');
  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
});
