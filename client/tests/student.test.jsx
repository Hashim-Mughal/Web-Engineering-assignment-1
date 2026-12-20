import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { fakeApi, loginAs, openApp, sampleReport } from './helpers.jsx';

const student = {
  ...loginAs('ayesha', 'student'),
  'GET /reports': [200, { reports: [], total: 0 }],
  'GET /notifications': [200, { notifications: [], unread: 0 }],
};

test('loading is shown first, then the empty message', async () => {
  fakeApi(student);
  openApp();
  expect(await screen.findByText('Loading your reports...')).toBeInTheDocument();
  expect(await screen.findByText(/You have not submitted any reports yet/)).toBeInTheDocument();
});

test('when the server is down an error appears, and Try again recovers', async () => {
  const answers = { ...student, 'GET /reports': undefined };
  fakeApi(answers);
  openApp();
  const retry = await screen.findByRole('button', { name: 'Try again' });
  expect(screen.getByRole('alert')).toHaveTextContent('Could not reach the server');
  answers['GET /reports'] = [200, { reports: [sampleReport], total: 1 }];
  await userEvent.click(retry);
  expect(await screen.findByRole('heading', { name: 'CSR-1004: Harassment' })).toBeInTheDocument();
});

test('a blank form shows four errors and sends nothing', async () => {
  const requests = fakeApi(student);
  openApp();
  await userEvent.click(await screen.findByRole('button', { name: 'Submit report' }));
  expect(screen.getAllByRole('alert')).toHaveLength(4);
  expect(screen.getByLabelText('Category')).toHaveFocus();
  expect(requests.some((r) => r.call.startsWith('POST'))).toBe(false);
});

test('a valid report is sent with the CSRF token and its tracking ID is shown', async () => {
  const requests = fakeApi({ ...student, 'POST /reports': [201, { report: { ...sampleReport, trackingId: 'CSR-1009' } }] });
  openApp();
  await userEvent.selectOptions(await screen.findByLabelText('Category'), 'Lighting');
  await userEvent.type(screen.getByLabelText('Location'), 'Block A');
  await userEvent.type(screen.getByLabelText('Date it happened'), '2026-10-20');
  await userEvent.type(screen.getByLabelText('What happened?'), 'The corridor light keeps flickering.');
  await userEvent.click(screen.getByRole('button', { name: 'Submit report' }));
  expect(await screen.findByText(/Your tracking ID is CSR-1009/)).toBeInTheDocument();
  const post = requests.find((r) => r.call === 'POST /reports');
  expect(post.headers['X-CSRF-Token']).toBe('test-token');
  expect(post.body).toEqual({ category: 'Lighting', location: 'Block A', date: '2026-10-20', severity: 'Low', description: 'The corridor light keeps flickering.' });
});

test('a report that staff have started on cannot be edited', async () => {
  fakeApi({ ...student, 'GET /reports': [200, { reports: [{ ...sampleReport, status: 'In review', editable: false }], total: 1 }] });
  openApp();
  expect(await screen.findByText(/Locked: staff have started/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Edit CSR-1004' })).not.toBeInTheDocument();
});

test('HTML in a description is shown as text', async () => {
  fakeApi({ ...student, 'GET /reports': [200, { reports: [{ ...sampleReport, description: '<img src=x> broken' }], total: 1 }] });
  const { container } = openApp();
  expect(await screen.findByText('<img src=x> broken')).toBeInTheDocument();
  expect(container.querySelector('img')).toBeNull();
});

test('the header shows how many notifications are unread', async () => {
  fakeApi({ ...student, 'GET /notifications': [200, { notifications: [], unread: 2 }] });
  openApp();
  expect(await screen.findByRole('link', { name: /^Notifications\s*2\s*unread$/ })).toBeInTheDocument();
});
