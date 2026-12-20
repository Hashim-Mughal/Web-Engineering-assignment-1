import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { fakeApi, loginAs, noUser, openApp, sampleReport } from './helpers.jsx';

const staffReport = { ...sampleReport, reporter: 'ayesha', notes: [], waitingDays: 72 };
const staff = {
  ...loginAs('staff', 'staff'),
  'GET /reports': [200, { reports: [staffReport], total: 1 }],
  'GET /audit': [200, { audit: [] }],
};
const admin = {
  ...loginAs('admin', 'admin'),
  'GET /users': [200, { users: [{ username: 'admin', role: 'admin' }] }],
  'GET /audit': [200, { audit: [] }],
};

test('staff see a waiting report and only the allowed status moves', async () => {
  fakeApi(staff);
  openApp();
  expect(await screen.findByText('Still New after 72 days')).toBeInTheDocument();
  const menu = document.getElementById('status-CSR-1004');
  expect([...menu.options].map((o) => o.value)).toEqual(['New', 'In review']);
});

test('filters are sent to the API', async () => {
  const requests = fakeApi(staff);
  openApp();
  await userEvent.selectOptions(await screen.findByLabelText('Category'), 'Theft');
  await userEvent.click(screen.getByLabelText(/Only reports still New/));
  await waitFor(() => expect(requests.map((r) => r.call)).toContain('GET /reports?category=Theft&waiting=1&sort=severity'));
});

test('no matching reports shows the empty message', async () => {
  fakeApi({ ...staff, 'GET /reports': [200, { reports: [], total: 8 }] });
  openApp();
  expect(await screen.findByText(/No reports match these filters/)).toBeInTheDocument();
});

test('admin creates an account and the list is loaded again', async () => {
  const requests = fakeApi({ ...admin, 'POST /users': [201, { user: { username: 'omar', role: 'staff' } }] });
  openApp();
  await userEvent.type(await screen.findByLabelText('Username'), 'omar');
  await userEvent.type(screen.getByLabelText('Password'), 'omar12345');
  await userEvent.selectOptions(screen.getByLabelText('Role'), 'staff');
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
  expect(await screen.findByText('Account omar created (staff).')).toBeInTheDocument();
  expect(requests.find((r) => r.call === 'POST /users').body).toEqual({ username: 'omar', password: 'omar12345', role: 'staff' });
  await waitFor(() => expect(requests.filter((r) => r.call === 'GET /users')).toHaveLength(2));
});

test("the server's message appears next to the wrong field", async () => {
  const taken = 'This username is already taken.';
  fakeApi({ ...admin, 'POST /users': [409, { error: taken, fields: { username: taken } }] });
  openApp();
  await userEvent.type(await screen.findByLabelText('Username'), 'bilal');
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
  await waitFor(() => expect(screen.getByLabelText('Username')).toHaveAccessibleDescription(taken));
});

test('the public summary opens without login', async () => {
  fakeApi({ ...noUser, 'GET /summary': [200, { total: 1, byStatus: { New: 1, 'In review': 0, Resolved: 0 }, byCategory: { Theft: 1 } }] });
  openApp('/public');
  expect(await screen.findByRole('heading', { name: 'Reports by category' })).toBeInTheDocument();
});
