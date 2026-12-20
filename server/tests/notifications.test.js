import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Client, loggedIn, startTestServer, stopTestServer, validReport } from './helpers.js';

let ayesha, bilal, staff;
before(async () => {
  await startTestServer();
  [ayesha, bilal, staff] = await Promise.all(['ayesha', 'bilal', 'staff'].map(loggedIn));
});
after(stopTestServer);

const inbox = async (client) => (await client.send('GET', '/notifications')).data;
const setStatus = (id, status) => staff.send('PATCH', `/reports/${id}/status`, { status });

test('a status change notifies the owner and nobody else', async () => {
  await setStatus('CSR-1004', 'In review');
  const mine = await inbox(ayesha);
  assert.equal(mine.unread, 1);
  assert.equal(mine.notifications[0].message, 'Your report CSR-1004 (Harassment) moved from New to In review.');
  assert.equal((await inbox(bilal)).notifications.length, 0);
});

test('refused or repeated status changes and staff notes send nothing', async () => {
  const before = (await inbox(bilal)).notifications.length;
  assert.equal((await setStatus('CSR-1002', 'Resolved')).status, 409);
  assert.equal((await setStatus('CSR-1002', 'New')).status, 200);   // already New
  await staff.send('POST', '/reports/CSR-1002/notes', { note: 'Private staff note.' });
  assert.equal((await inbox(bilal)).notifications.length, before);
});

test("a student cannot mark another student's notification as read", async () => {
  const { id } = (await inbox(ayesha)).notifications[0];
  assert.equal((await bilal.send('PATCH', `/notifications/${id}/read`)).status, 404);
  assert.equal((await inbox(ayesha)).unread, 1);
  assert.equal((await ayesha.send('PATCH', '/notifications/banana/read')).status, 404);
});

test('a student marks one, then all notifications as read', async () => {
  await setStatus('CSR-1004', 'Resolved');
  await setStatus('CSR-1004', 'In review');
  const { notifications, unread } = await inbox(ayesha);
  assert.equal(unread, 3);
  assert.equal((await ayesha.send('PATCH', `/notifications/${notifications[0].id}/read`)).status, 204);
  assert.equal((await inbox(ayesha)).unread, 2);
  assert.equal((await ayesha.send('PATCH', '/notifications/read-all')).status, 204);
  assert.equal((await inbox(ayesha)).unread, 0);
});

test('withdrawing a report removes its notifications', async () => {
  const { trackingId } = (await bilal.send('POST', '/reports', validReport)).data.report;
  await setStatus(trackingId, 'In review');
  await setStatus(trackingId, 'New');
  assert.equal((await inbox(bilal)).notifications.length, 2);
  assert.equal((await bilal.send('DELETE', `/reports/${trackingId}`)).status, 204);
  assert.equal((await inbox(bilal)).notifications.length, 0);
});

test('visitors get 401, staff get 403, and a missing CSRF token gets 403', async () => {
  assert.equal((await new Client().send('GET', '/notifications')).status, 401);
  assert.equal((await staff.send('GET', '/notifications')).status, 403);
  assert.equal((await ayesha.send('PATCH', '/notifications/read-all', undefined, { csrf: '' })).status, 403);
});
