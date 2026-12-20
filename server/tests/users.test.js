import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Client, loggedIn, startTestServer, stopTestServer } from './helpers.js';

let ayesha, staff, admin;
before(async () => {
  await startTestServer();
  [ayesha, staff, admin] = await Promise.all(['ayesha', 'staff', 'admin'].map(loggedIn));
});
after(stopTestServer);

const account = { username: 'omar', password: 'omar12345', role: 'student' };
const usernames = async () => (await admin.send('GET', '/users')).data.users.map((u) => u.username);

test('admin sees every account, without password hashes', async () => {
  const { status, data } = await admin.send('GET', '/users');
  assert.equal(status, 200);
  assert.deepEqual(data.users.map((u) => u.username), ['admin', 'staff', 'ayesha', 'bilal', 'sara']);
  assert.deepEqual(Object.keys(data.users[0]).sort(), ['role', 'username']);
});

test('admin creates an account, it can log in, and it is in the audit trail', async () => {
  const { status, data } = await admin.send('POST', '/users', account);
  assert.equal(status, 201);
  assert.deepEqual(data.user, { username: 'omar', role: 'student' });
  assert.equal((await new Client().login('omar', 'omar12345')).status, 200);
  assert.equal((await admin.send('GET', '/audit')).data.audit[0].action, 'Account omar created (student)');
});

test('a username that is taken returns 409, also with capital letters', async () => {
  assert.equal((await admin.send('POST', '/users', { ...account, username: 'bilal' })).status, 409);
  assert.equal((await admin.send('POST', '/users', { ...account, username: 'BILAL' })).status, 409);
});

test('an invalid account returns 422 and names every bad field', async () => {
  const { status, data } = await admin.send('POST', '/users', { username: 'a b', password: 'short', role: 'boss' });
  assert.equal(status, 422);
  assert.deepEqual(Object.keys(data.fields).sort(), ['password', 'role', 'username']);
});

test('another admin cannot be created through the API', async () => {
  assert.equal((await admin.send('POST', '/users', { ...account, username: 'boss', role: 'admin' })).status, 422);
  assert.ok(!(await usernames()).includes('boss'));
});

test('students, staff and visitors cannot list or create accounts', async () => {
  for (const [client, expected] of [[ayesha, 403], [staff, 403], [new Client(), 401]]) {
    assert.equal((await client.send('GET', '/users')).status, expected);
    assert.equal((await client.send('POST', '/users', { ...account, username: 'intruder' })).status, expected);
  }
  assert.ok(!(await usernames()).includes('intruder'));
});

test('creating an account without the CSRF token returns 403', async () => {
  assert.equal((await admin.send('POST', '/users', { ...account, username: 'nocsrf' }, { csrf: '' })).status, 403);
  assert.ok(!(await usernames()).includes('nocsrf'));
});

test('an admin cannot open, change or triage reports', async () => {
  assert.equal((await admin.send('GET', '/reports')).status, 403);
  assert.equal((await admin.send('GET', '/reports/CSR-1001')).status, 403);
  assert.equal((await admin.send('DELETE', '/reports/CSR-1002')).status, 403);
  assert.equal((await admin.send('PATCH', '/reports/CSR-1002/status', { status: 'In review' })).status, 403);
});
