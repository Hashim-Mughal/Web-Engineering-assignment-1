import { createApp } from './app.js';
import { config } from './config.js';
import { connectDb } from './db.js';

process.on('SIGTERM', () => process.exit(0));   // lets Docker stop the app straight away

try {
  await connectDb(config.mongoUri);
  createApp().listen(config.port, () => console.log(`API running on http://localhost:${config.port}`));
} catch (err) {
  console.error('Could not start the server:', err.message);
  process.exit(1);
}
