import mongoose from 'mongoose';

// The tests wipe their database, so they always use a separate one ending in _test.
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/campus_safety_test';
process.env.JWT_SECRET = 'only-for-automated-tests';
process.env.NODE_ENV = 'test';

const { createApp } = await import('../src/app.js');
export const { config } = await import('../src/config.js');
const { connectDb, disconnectDb } = await import('../src/db.js');
const { seedDatabase } = await import('../src/seedDatabase.js');

let server;
let base;

export async function startTestServer() {
  await connectDb(config.mongoUri);
  if (!mongoose.connection.name.endsWith('_test')) throw new Error('Refusing to run: the test database name must end in _test.');
  await seedDatabase();
  await new Promise((resolve) => { server = createApp().listen(0, '127.0.0.1', resolve); });
  base = `http://127.0.0.1:${server.address().port}/api`;
}

export async function stopTestServer() {
  server?.closeAllConnections();
  server?.close();
  if (mongoose.connection.name?.endsWith('_test')) await mongoose.connection.dropDatabase();
  await disconnectDb();
}

// A small browser stand-in: remembers the login cookie and the CSRF token.
export class Client {
  cookie = '';
  csrf = '';

  async send(method, path, body, { csrf = this.csrf, headers = {} } = {}) {
    const response = await fetch(base + path, {
      method,
      headers: {
        ...(this.cookie && { Cookie: this.cookie }),
        ...(csrf && { 'X-CSRF-Token': csrf }),
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
    });
    const raw = await response.text();
    return { status: response.status, headers: response.headers, data: raw ? JSON.parse(raw) : null };
  }

  async login(username, password) {
    const result = await this.send('POST', '/auth/login', { username, password });
    if (result.status === 200) {
      this.cookie = result.headers.get('set-cookie').split(';')[0];
      this.csrf = result.data.csrfToken;
    }
    return result;
  }
}

export async function loggedIn(username) {
  const client = new Client();
  const result = await client.login(username, `${username}123`);
  if (result.status !== 200) throw new Error(`Test login failed for ${username}`);
  return client;
}

export const validReport = {
  category: 'Lighting',
  location: 'Test corridor',
  date: '2026-10-20',
  severity: 'Low',
  description: 'The ceiling light in this corridor keeps flickering.',
};
