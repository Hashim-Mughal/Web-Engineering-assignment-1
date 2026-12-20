import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Client, loggedIn, startTestServer, stopTestServer } from './helpers.js';

before(startTestServer);
after(stopTestServer);

test('login with correct details returns the role and an HttpOnly cookie', async () => {
  const result = await new Client().login('ayesha', 'ayesha123');
  assert.equal(result.status, 200);
  assert.deepEqual(result.data.user, { username: 'ayesha', role: 'student' });
  assert.match(result.headers.get('set-cookie'), /HttpOnly.*SameSite=Strict/i);
  assert.ok(!JSON.stringify(result.data).includes('$2b$'), 'the password hash is never sent');
});

test('wrong password and unknown user get the same 401 answer', async () => {
  const wrong = await new Client().login('ayesha', 'wrong');
  const unknown = await new Client().login('nobody', 'wrong');
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrong.data.error, unknown.data.error);
});

test('login with missing fields returns 422', async () => {
  assert.equal((await new Client().login('', '')).status, 422);
});

test('login with a MongoDB operator instead of text is rejected (NoSQL injection)', async () => {
  const result = await new Client().login({ $ne: null }, { $ne: null });
  assert.equal(result.status, 422);
});

test('a changed login cookie is rejected', async () => {
  const client = await loggedIn('ayesha');
  client.cookie = client.cookie.slice(0, -4) + 'AAAA';
  assert.equal((await client.send('GET', '/auth/me')).status, 401);
});

test('logout clears the cookie', async () => {
  const client = await loggedIn('ayesha');
  const result = await client.send('POST', '/auth/logout');
  assert.equal(result.status, 204);
  assert.match(result.headers.get('set-cookie'), /csr_session=;/);
});

test('repeated failed logins are blocked with 429', async () => {
  let last;
  for (let i = 0; i < 11; i++) last = await new Client().login('ayesha', 'wrong');
  assert.equal(last.status, 429);
});
