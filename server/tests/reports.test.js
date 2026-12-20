import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Client, loggedIn, startTestServer, stopTestServer, validReport } from './helpers.js';

let ayesha, bilal, staff;
before(async () => {
  await startTestServer();
  [ayesha, bilal, staff] = await Promise.all(['ayesha', 'bilal', 'staff'].map(loggedIn));
});
after(stopTestServer);

async function newReport(client = ayesha) {
  const result = await client.send('POST', '/reports', validReport);
  assert.equal(result.status, 201);
  return result.data.report;
}

// ---------- Normal operations ----------
test('student creates a report and gets the next tracking ID', async () => {
  const result = await ayesha.send('POST', '/reports', validReport);
  assert.equal(result.status, 201);
  assert.equal(result.data.report.trackingId, 'CSR-1009');
  assert.equal(result.data.report.status, 'New');
  assert.equal(result.headers.get('location'), '/api/reports/CSR-1009');
});

test('reports sent at the same moment get different tracking IDs', async () => {
  const made = await Promise.all(Array.from({ length: 5 }, () => newReport(bilal)));
  assert.equal(new Set(made.map((r) => r.trackingId)).size, 5);
});

test('student updates their own New report', async () => {
  const { trackingId } = await newReport();
  const result = await ayesha.send('PUT', `/reports/${trackingId}`, { ...validReport, severity: 'High', location: 'Lab 5' });
  assert.equal(result.status, 200);
  const saved = (await ayesha.send('GET', `/reports/${trackingId}`)).data.report;
  assert.equal(saved.severity, 'High');
  assert.equal(saved.location, 'Lab 5');
});

test('student withdraws their own New report', async () => {
  const { trackingId } = await newReport();
  assert.equal((await ayesha.send('DELETE', `/reports/${trackingId}`)).status, 204);
  assert.equal((await ayesha.send('GET', `/reports/${trackingId}`)).status, 404);
});

test('student list has only their own reports and no staff notes', async () => {
  const { status, data } = await ayesha.send('GET', '/reports');
  assert.equal(status, 200);
  const ids = data.reports.map((r) => r.trackingId);
  assert.ok(ids.includes('CSR-1001'));
  assert.ok(!ids.includes('CSR-1002'), "Bilal's report is not in the list");
  assert.ok(data.reports.every((r) => !('notes' in r) && !('reporter' in r)));
});

test('staff list has every report, High severity first, with notes', async () => {
  const { data } = await staff.send('GET', '/reports');
  assert.equal(data.reports.length, data.total);
  const rank = { High: 0, Medium: 1, Low: 2 };
  const order = data.reports.map((r) => rank[r.severity]);
  assert.deepEqual(order, [...order].sort());
  assert.equal(data.reports.find((r) => r.trackingId === 'CSR-1001').notes[0].by, 'staff');
});

test('staff filters and searches reports', async () => {
  const filtered = await staff.send('GET', '/reports?category=Medical&status=Resolved&severity=High');
  assert.deepEqual(filtered.data.reports.map((r) => r.trackingId), ['CSR-1005']);
  const searched = await staff.send('GET', '/reports?q=HANDRAIL');
  assert.deepEqual(searched.data.reports.map((r) => r.trackingId), ['CSR-1003']);
});

// ---------- Invalid input ----------
test('creating a report with bad values returns 422 and names each field', async () => {
  const result = await ayesha.send('POST', '/reports', { category: 'Nope', location: '', date: '2026-02-30', severity: 'Huge', description: 'short' });
  assert.equal(result.status, 422);
  assert.deepEqual(Object.keys(result.data.fields).sort(), ['category', 'date', 'description', 'location', 'severity']);
});

test('a future date is rejected', async () => {
  const result = await ayesha.send('POST', '/reports', { ...validReport, date: '2999-01-01' });
  assert.equal(result.status, 422);
  assert.ok(result.data.fields.date);
});

test('the browser cannot set the status or owner itself', async () => {
  const result = await ayesha.send('POST', '/reports', { ...validReport, status: 'Resolved', owner: 'bilal' });
  assert.equal(result.data.report.status, 'New');
});

test('invalid filter, sort and tracking ID values return 422', async () => {
  assert.equal((await staff.send('GET', '/reports?status=Banana')).status, 422);
  assert.equal((await staff.send('GET', '/reports?status[$ne]=New&sort=random')).status, 422);
  assert.equal((await staff.send('GET', '/reports/banana')).status, 422);
});

test('search text is treated as plain text, not as a pattern', async () => {
  assert.equal((await staff.send('GET', `/reports?q=${encodeURIComponent('.*')}`)).data.reports.length, 0);
});

test('broken JSON returns 400', async () => {
  assert.equal((await ayesha.send('POST', '/reports', '{"category":')).status, 400);
});

// ---------- Unauthorized operations ----------
test('no login: reading and writing return 401', async () => {
  const visitor = new Client();
  assert.equal((await visitor.send('GET', '/reports')).status, 401);
  assert.equal((await visitor.send('POST', '/reports', validReport)).status, 401);
});

test("a student cannot read, edit or withdraw another student's report", async () => {
  const { trackingId } = await newReport(ayesha);
  assert.equal((await bilal.send('GET', `/reports/${trackingId}`)).status, 404);
  assert.equal((await bilal.send('PUT', `/reports/${trackingId}`, validReport)).status, 404);
  assert.equal((await bilal.send('DELETE', `/reports/${trackingId}`)).status, 404);
  assert.equal((await ayesha.send('GET', `/reports/${trackingId}`)).status, 200);
});

test('a write without the CSRF token returns 403', async () => {
  assert.equal((await ayesha.send('POST', '/reports', validReport, { csrf: '' })).status, 403);
  assert.equal((await ayesha.send('POST', '/reports', validReport, { csrf: 'x'.repeat(64) })).status, 403);
});

test('staff cannot create, edit or withdraw reports', async () => {
  assert.equal((await staff.send('POST', '/reports', validReport)).status, 403);
  assert.equal((await staff.send('PUT', '/reports/CSR-1002', validReport)).status, 403);
  assert.equal((await staff.send('DELETE', '/reports/CSR-1002')).status, 403);
});

test('a report that staff have started on is locked', async () => {
  assert.equal((await ayesha.send('PUT', '/reports/CSR-1001', validReport)).status, 409);
  assert.equal((await ayesha.send('DELETE', '/reports/CSR-1001')).status, 409);
});
