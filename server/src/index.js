import { createApp } from './app.js';
import { config } from './config.js';
import { connectDb } from './db.js';

try {
  await connectDb(config.mongoUri);
  createApp().listen(config.port, () => console.log(`API running on http://localhost:${config.port}`));
} catch (err) {
  console.error('Could not start the server:', err.message);
  process.exit(1);
}
