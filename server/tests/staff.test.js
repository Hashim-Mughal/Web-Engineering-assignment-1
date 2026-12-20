import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Client, loggedIn, startTestServer, stopTestServer, validReport } from './helpers.js';

let ayesha, staff;
before(async () => {
  await startTestServer();
  [ayesha, staff] = await Promise.all(['ayesha', 'staff'].map(loggedIn));
});
after(stopTestServer);

const setStatus = (client, id, status) => client.send('PATCH', `/reports/${id}/status`, { status });

test('staff moves a report through New, In review and Resolved', async () => {
  assert.equal((await setStatus(staff, 'CSR-1002', 'In review')).status, 200);
  assert.equal((await setStatus(staff, 'CSR-1002', 'Resolved')).status, 200);
  assert.equal((await staff.send('GET', '/reports/CSR-1002')).data.report.status, 'Resolved');
});

test('a report cannot skip review', async () => {
  assert.equal((await setStatus(staff, 'CSR-1006', 'Resolved')).status, 409);
  assert.equal((await staff.send('GET', '/reports/CSR-1006')).data.report.status, 'New');
});

test('an invalid status returns 422 and an unknown report returns 404', async () => {
  assert.equal((await setStatus(staff, 'CSR-1006', 'Closed')).status, 422);
  assert.equal((await setStatus(staff, 'CSR-9999', 'In review')).status, 404);
});

test('staff adds a note and the reporter never receives it', async () => {
  const added = await staff.send('POST', '/reports/CSR-1001/notes', { note: 'Electrician visits on Monday.' });
  assert.equal(added.status, 201);
  assert.equal(added.data.report.notes.at(-1).text, 'Electrician visits on Monday.');
  const seen = await ayesha.send('GET', '/reports/CSR-1001');
  assert.ok(!JSON.stringify(seen.data).includes('Electrician'));
});

test('a note that is too short or too long returns 422', async () => {
  assert.equal((await staff.send('POST', '/reports/CSR-1001/notes', { note: ' a ' })).status, 422);
  assert.equal((await staff.send('POST', '/reports/CSR-1001/notes', { note: 'a'.repeat(201) })).status, 422);
});

test('a student cannot change a status, add a note or read the audit trail', async () => {
  assert.equal((await setStatus(ayesha, 'CSR-1004', 'In review')).status, 403);
  assert.equal((await ayesha.send('POST', '/reports/CSR-1004/notes', { note: 'Hello there' })).status, 403);
  assert.equal((await ayesha.send('GET', '/audit')).status, 403);
});

test('a visitor cannot change a status or read the audit trail', async () => {
  assert.equal((await setStatus(new Client(), 'CSR-1004', 'In review')).status, 401);
  assert.equal((await new Client().send('GET', '/audit')).status, 401);
});

test('a staff write without the CSRF token returns 403', async () => {
  assert.equal((await staff.send('PATCH', '/reports/CSR-1004/status', { status: 'In review' }, { csrf: '' })).status, 403);
});

test('the audit trail records who did what, newest first', async () => {
  await setStatus(staff, 'CSR-1008', 'In review');
  const { status, data } = await staff.send('GET', '/audit');
  assert.equal(status, 200);
  assert.equal(data.audit[0].action, 'CSR-1008 status changed from New to In review');
  assert.equal(data.audit[0].user, 'staff');
});

test('the public summary works without login and contains counts only', async () => {
  const { status, data } = await new Client().send('GET', '/summary');
  assert.equal(status, 200);
  assert.deepEqual(Object.keys(data).sort(), ['byCategory', 'byStatus', 'total']);
  assert.equal(data.total, 8);
  assert.equal(Object.values(data.byStatus).reduce((a, b) => a + b), 8);
});

test('health check is up and an unknown endpoint returns JSON 404', async () => {
  assert.deepEqual((await new Client().send('GET', '/health')).data, { ok: true, database: 'up' });
  assert.equal((await new Client().send('GET', '/nothing')).status, 404);
});

test('staff see which New reports have waited too long, and can filter them', async () => {
  const fresh = (await ayesha.send('POST', '/reports', validReport)).data.report.trackingId;
  const all = (await staff.send('GET', '/reports')).data.reports;
  for (const r of all) {
    const expected = r.status === 'New' && r.trackingId !== fresh;   // the sample reports are from October 2026
    assert.equal(r.waitingDays >= 3, expected, r.trackingId);
  }
  const waiting = (await staff.send('GET', '/reports?waiting=1')).data.reports.map((r) => r.trackingId);
  assert.deepEqual(waiting.sort(), all.filter((r) => r.waitingDays).map((r) => r.trackingId).sort());
  assert.ok(waiting.length > 0);
  assert.equal((await staff.send('GET', '/reports?waiting=1&status=Resolved')).data.reports.length, 0);
});

test('students are not told how long a report has waited', async () => {
  assert.ok(!('waitingDays' in (await ayesha.send('GET', '/reports/CSR-1004')).data.report));
});
